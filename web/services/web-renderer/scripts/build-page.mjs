// Builds the web renderer's board page (page/main.tsx: the web's BoardView and core's boardRender) into one HTML file,
// dist/board-page.html, React, the code and its CSS inlined, as apps/mobile/scripts/build-web-pages.mjs builds the
// phone's board page (the same way, so the pictures are the board the apps draw). Run after changing the web's board.
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import react from '@vitejs/plugin-react';

const here = path.dirname(fileURLToPath(import.meta.url));
const web = path.resolve(here, '../../../apps/web');
const core = path.resolve(here, '../../../packages/core/src');
const out = await mkdtemp(path.join(tmpdir(), 'web-renderer-'));
await build({
  root: web,
  configFile: false,
  logLevel: 'warn',
  plugins: [react()],
  resolve: { alias: [{ find: /^@edu-ai\/core\//, replacement: core + '/' }] },
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    outDir: out,
    emptyOutDir: true,
    cssCodeSplit: false,
    lib: { entry: path.resolve(here, '../page/main.tsx'), formats: ['iife'], name: 'BoardRenderer', fileName: () => 'page.js' },
  },
});
const files = await readdir(out);
const js = await readFile(path.join(out, 'page.js'), 'utf8');
const css = (await Promise.all(files.filter(f => f.endsWith('.css')).map(f => readFile(path.join(out, f), 'utf8')))).join('\n');
await rm(out, { recursive: true, force: true });
// Kept out of a closing tag inside the page's own script and style.
const safe = text => text.replace(/<\/(script|style)/gi, '<\\/$1');
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>${safe(css)}</style></head><body><div id="root"></div><script>${safe(js)}</script></body></html>`;
await mkdir(path.resolve(here, '../dist'), { recursive: true });
await writeFile(path.resolve(here, '../dist/board-page.html'), html);
console.log(`board-page.html: ${(html.length / 1024).toFixed(0)} KB`);
