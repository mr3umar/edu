// The web renderer's board page (services/web-renderer, built into one HTML file by scripts/build-page.mjs): the web's
// own BoardView, fitted to its box as the apps' boards are (useBoardFit), so a picture of it is the board the apps
// draw. The server hands it a step to draw (`renderStep`); what to draw — the step's board in a state, and what the
// session changes about it — is core's (lib/boardRender), as the chat works it out.
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import BoardView from '../../../apps/web/src/components/board/BoardView';
import { useBoardFit } from '../../../apps/web/src/lib/useBoardFit';
import type { BoardData, BoardLines } from '../../../apps/web/src/types/book';
import { boardPictureState, boardSessionProps, type BoardPictureLine, type BoardSession, type BoardState } from '@edu-ai/core/lib/boardRender';

type Shown = { board: BoardData; dir: 'rtl' | 'ltr'; lines: BoardLines | undefined; arabicText?: 'plex' | 'naskh'; key: number };
export type RenderRequest = { board: unknown; lines: BoardPictureLine[]; state: BoardState; session?: BoardSession };
export type RenderResult = { ok: true } | { error: 'NoBoard' | 'RenderTimeout'; description: string };

declare global {
  interface Window {
    renderStep?: (request: RenderRequest) => Promise<RenderResult>;
    // The renderer's own fonts as @font-face rules (the server's: src/server.ts), set on each board's document.
    boardFontsCss?: string;
  }
}

const DRAWN_AT_MOST_MS = 8000;
let show: ((shown: Shown | undefined) => void) | undefined;
let drawnCount = 0;

// Drawn and showing: an HTML board's frame there, sized, fully shown (it fades in once loaded), its document in with
// its fonts and images; another kind (long division…), laid out. Then two frames painted. (Looked for at once, the
// frame wasn't there yet, and a blank picture was taken: 2026-11-26.)
async function settled(root: HTMLElement, html: boolean): Promise<void> {
  const until = Date.now() + DRAWN_AT_MOST_MS;
  const nextFrame = () => new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));
  const ready = () => {
    if (!html) return (root.querySelector('.board-page-content') as HTMLElement | null)?.offsetHeight;
    const frame = root.querySelector('iframe');
    const doc = frame?.contentDocument;
    return !!frame && frame.offsetWidth > 0 && frame.offsetHeight > 0 && getComputedStyle(frame).opacity === '1'
      && !!doc && doc.readyState === 'complete' && doc.fonts?.status !== 'loading' && [...doc.images].every(image => image.complete);
  };
  await document.fonts.ready;
  while (!ready()) {
    if (Date.now() >= until) throw new Error('timeout');
    await new Promise(resolve => setTimeout(resolve, 40));
  }
  // The renderer's fonts on the board's own document (maths, Arial's Arabic), then fitted again to them (its
  // frame's load: useBoardFit) once they're in.
  const frame = root.querySelector('iframe');
  const doc = frame?.contentDocument;
  if (frame && doc && window.boardFontsCss && !doc.getElementById('web-renderer-fonts')) {
    const style = doc.createElement('style');
    style.id = 'web-renderer-fonts';
    style.textContent = window.boardFontsCss;
    doc.head.appendChild(style);
    // (the faces in use are fetched as the text lays out with them)
    void doc.body.offsetHeight;
    await doc.fonts.ready;
    frame.dispatchEvent(new Event('load'));
    await nextFrame();
  }
  // (fitted again as it loaded: useBoardFit; then painted)
  await nextFrame();
  await nextFrame();
  await new Promise(resolve => setTimeout(resolve, 60));
}

window.renderStep = async ({ board, lines, state, session }) => {
  const shown = boardPictureState(board, lines, state, session);
  if (!shown) return { error: 'NoBoard', description: 'The board can\'t be drawn (not a board this app draws)' };
  drawnCount += 1;
  show?.({ board: shown.board, lines: shown.lines, dir: shown.dir, ...boardSessionProps(session), key: drawnCount });
  await new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));
  try {
    await settled(document.getElementById('root')!, shown.board.type === 'general');
  } catch {
    return { error: 'RenderTimeout', description: `The board didn't finish drawing in ${DRAWN_AT_MOST_MS / 1000}s` };
  }
  return { ok: true };
};

function Page() {
  const [shown, setShown] = useState<Shown>();
  useEffect(() => {
    show = setShown;
  }, []);
  const box = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useBoardFit(box, content, shown?.board);
  return (
    <div ref={box} className="board-page">
      <div ref={content} className="board-page-content">
        {/* (a new board each time, drawn at once: `source`) */}
        {shown && <BoardView key={shown.key} board={shown.board} dir={shown.dir} lines={shown.lines} arabicText={shown.arabicText} source={String(shown.key)} />}
      </div>
    </div>
  );
}

// The phone's board page's box (apps/web/src/boardPage): the board on white, 4 in from its edges.
const style = document.createElement('style');
style.textContent = `
html, body, #root { margin: 0; height: 100%; background: #fff; }
.board-page { position: fixed; inset: 0; box-sizing: border-box; padding: 4px; display: flex; align-items: center; justify-content: center; overflow: hidden; background: #fff; color: #1a1a1a; }
.board-page-content { flex: none; }
`;
document.head.appendChild(style);
createRoot(document.getElementById('root')!).render(<Page />);
