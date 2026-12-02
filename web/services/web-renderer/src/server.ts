// The web renderer (docs/web-renderer.md): the web's own code run on the server, for what the backend needs drawn as
// the apps draw it. First job: pictures of the companion's chat boards, drawn by the web's own board in headless
// Chrome (dist/board-page.html, built by scripts/build-page.mjs). POST /renderBoard, in the backend's shape
// ({"params": …} in; {"data": …} out, or a 500 with an error code): a step's board and lines as kept, the state its
// board is wanted in (start or end) and the session's attributes (its language); back a PNG of it, base64, at 2×. The backend
// calls it as an answer is saved and keeps the pictures; the conversation (getConversationLite) then gives their
// URLs. GET /health says it's up.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import { hostname } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type Page } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 8787);
// How many boards are drawn at once (a page each).
const PAGES = Number(process.env.BOARD_RENDER_PAGES ?? 2);
// The boards' drawing size (core's lib/boardSize: BOARD_DRAW_SIZE) and the picture's scale (2: sharp at a phone's
// thumbnail size; 1–3).
const BOARD_SIZE = { width: 350, height: 200 };
const DEFAULT_SCALE = 2;
const BODY_MAX = 10 * 1024 * 1024;
const APP = 'web-renderer';
const SERVICE = 'renderBoard';

type ErrorCode = 'InvalidParams' | 'NoBoard' | 'RenderTimeout' | 'RenderFailed' | 'NotFound';
type RenderParams = { board: unknown; lines: unknown[]; state: 'start' | 'end'; session?: { lang?: 'ar' | 'en' } };

class RenderError extends Error {
  constructor(readonly code: ErrorCode, description: string) {
    super(description);
  }
}

// ── the browser and its pages: one browser, a page per scale, at most PAGES drawing at once

let browser: Browser | undefined;
let pageHtml = '';
let fontsCss = '';
const idle = new Map<number, Page[]>();
let busy = 0;
const waiting: (() => void)[] = [];

async function pageAt(scale: number): Promise<Page> {
  const free = idle.get(scale)?.pop();
  if (free) return free;
  const context = await browser!.newContext({ viewport: BOARD_SIZE, deviceScaleFactor: scale });
  const page = await context.newPage();
  await page.setContent(pageHtml, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.renderStep === 'function');
  await page.evaluate(css => {
    window.boardFontsCss = css;
  }, fontsCss);
  return page;
}

async function withPage<T>(scale: number, use: (page: Page) => Promise<T>): Promise<T> {
  while (busy >= PAGES) await new Promise<void>(resolve => waiting.push(resolve));
  busy += 1;
  let page: Page | undefined;
  try {
    page = await pageAt(scale);
    const result = await use(page);
    idle.set(scale, [...(idle.get(scale) ?? []), page]);
    return result;
  } catch (error) {
    // (a page that failed isn't used again)
    await page?.context().close().catch(() => {});
    throw error;
  } finally {
    busy -= 1;
    waiting.shift()?.();
  }
}

// ── rendering

function paramsOf(body: unknown): RenderParams {
  const params = (body as { params?: Partial<RenderParams> } | undefined)?.params;
  if (!params || typeof params !== 'object') throw new RenderError('InvalidParams', 'Expected {"params": {...}}');
  if (!params.board || typeof params.board !== 'object') throw new RenderError('InvalidParams', "`board`: the step's boardContent, as kept");
  if (!Array.isArray(params.lines)) throw new RenderError('InvalidParams', "`lines`: the step's lines, as kept");
  if (params.state !== 'start' && params.state !== 'end') throw new RenderError('InvalidParams', "`state`: 'start' or 'end'");
  // The session's attributes the backend has (core's BoardSession): each optional; anything else left aside.
  const session = params.session as { lang?: unknown } | undefined;
  if (session !== undefined && (typeof session !== 'object' || session === null)) throw new RenderError('InvalidParams', '`session`: an object of the session\'s attributes');
  if (session?.lang !== undefined && session.lang !== 'ar' && session.lang !== 'en') throw new RenderError('InvalidParams', "`session.lang`: 'ar' or 'en'");
  return { board: params.board, lines: params.lines, state: params.state, session: session?.lang ? { lang: session.lang } : undefined };
}

async function render(params: RenderParams): Promise<{ image: string; width: number; height: number; scale: number }> {
  const scale = DEFAULT_SCALE;
  return withPage(scale, async page => {
    const result = await page.evaluate(request => window.renderStep!(request as never), {
      board: params.board,
      lines: params.lines,
      state: params.state,
      session: params.session,
    });
    if ('error' in result) throw new RenderError(result.error, result.description);
    const png = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, ...BOARD_SIZE } });
    return { image: png.toString('base64'), width: BOARD_SIZE.width * scale, height: BOARD_SIZE.height * scale, scale };
  });
}

// ── HTTP

function send(res: ServerResponse, status: number, body: unknown) {
  const json = JSON.stringify(body);
  res.writeHead(status, { 'content-type': 'application/json', 'content-length': Buffer.byteLength(json) });
  res.end(json);
}

// The backend's error shape (CLAUDE.md, API Specs): a 500 with the error's code and what it means.
function sendError(res: ServerResponse, code: ErrorCode, description: string) {
  send(res, code === 'NotFound' ? 404 : 500, { app: APP, service: SERVICE, warnings: [], data: {}, error: { code, description }, instanceId: hostname() });
}

function readBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > BODY_MAX) {
        reject(new RenderError('InvalidParams', `The request is over ${BODY_MAX / 1024 / 1024} MB`));
        req.destroy();
      } else chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new RenderError('InvalidParams', 'The body is not JSON'));
      }
    });
    req.on('error', reject);
  });
}

const server = createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/health') return send(res, 200, { app: APP, ok: !!browser });
  if (req.method !== 'POST' || req.url !== '/renderBoard') return sendError(res, 'NotFound', `${req.method} ${req.url}: only POST /renderBoard`);
  const started = Date.now();
  try {
    const params = paramsOf(await readBody(req));
    const data = await render(params);
    send(res, 200, { app: APP, service: SERVICE, warnings: [], data, instanceId: hostname() });
    console.log(`[render] ${params.state} ${Date.now() - started}ms`);
  } catch (error) {
    if (error instanceof RenderError) return sendError(res, error.code, error.message);
    console.error('[render] failed', error);
    sendError(res, 'RenderFailed', error instanceof Error ? error.message : String(error));
  }
});

pageHtml = await readFile(path.resolve(here, '../dist/board-page.html'), 'utf8').catch(() => {
  throw new Error('dist/board-page.html is missing: run `npm run build:page -w @edu-ai/web-renderer` first');
});
// Its own fonts (fonts/), whatever the server has, handed to each page as @font-face rules with the fonts inline: the
// page sets them on each board's document (pointing Chromium's fontconfig at them didn't take: it kept the system's).
// Maths in STIX Two Math (Chrome's maths on a Mac); the Arabic letters of Arial (boards often ask for it; Arial's own
// Arabic isn't free) in Noto Sans Arabic, by its unicode-range, its Latin left as it is.
const fontsDir = path.resolve(here, '../fonts');
const inline = async (file: string, type: string) => `url(data:${type};base64,${(await readFile(path.join(fontsDir, file))).toString('base64')})`;
const ARABIC_RANGE = 'U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF';
fontsCss = [
  `@font-face { font-family: 'Board Math'; src: ${await inline('STIXTwoMath-Regular.otf', 'font/otf')}; }`,
  `@font-face { font-family: 'Arial'; font-weight: 400; src: ${await inline('NotoSansArabic-Regular.ttf', 'font/ttf')}; unicode-range: ${ARABIC_RANGE}; }`,
  `@font-face { font-family: 'Arial'; font-weight: 700; src: ${await inline('NotoSansArabic-Bold.ttf', 'font/ttf')}; unicode-range: ${ARABIC_RANGE}; }`,
  `math { font-family: 'Board Math', math; }`,
].join('\n');
browser = await chromium.launch({ args: ['--font-render-hinting=none'] });
server.listen(PORT, () => console.log(`[web-renderer] on :${PORT}, ${PAGES} pages`));
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, async () => {
    server.close();
    await browser?.close();
    process.exit(0);
  });
}

// (the page's own: page/main.tsx)
declare global {
  interface Window {
    renderStep?: (request: unknown) => Promise<{ ok: true } | { error: 'NoBoard' | 'RenderTimeout'; description: string }>;
    boardFontsCss?: string;
  }
}
