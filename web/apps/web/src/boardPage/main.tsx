import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import BoardView from '../components/board/BoardView';
import { useBoardFit } from '../lib/useBoardFit';
import type { BoardData, BoardLines } from '../types/book';

// The board as a page of its own, for the mobile app's web view (built into
// one HTML string by apps/mobile/scripts/build-board-page.mjs): the web's
// BoardView (an HTML board with its Arabic maths fixes and line-by-line
// reveal, long division, long multiplication) in a box filling the page,
// fitted to it as the panel's board is (useBoardFit). The app draws it with
// `renderBoard({ board, dir, lines })` (and `updateBoard({ lines })` for a part), and is told it's ready by a 'ready'
// message. Taps are told too (2026-11-01): a button on the board as
// {"tap":"element","id","text"} (the app asks the companion about it, the
// web's onElementClick), anywhere else as {"tap":"board"} (the app's tap on
// the board: playing, it pauses).
// `arabicText`: the app's Arabic text face (its fonts' pairing).
// `sounds`: the board's effects' sounds play (the panel's board, the
// companion not muted; made here, in the page: web's lib/boardSounds).
// `source`: whose board it is (a step's key; see the web's BoardView): a new one is marked at once.
type Props = { board?: BoardData; dir: 'rtl' | 'ltr'; lines?: BoardLines; arabicText?: 'plex' | 'naskh'; sounds?: boolean; source?: string };

declare global {
  interface Window {
    renderBoard?: (props: Props) => void;
    updateBoard?: (props: Partial<Props>) => void;
    ReactNativeWebView?: { postMessage: (message: string) => void };
  }
}

function Page() {
  const [props, setProps] = useState<Props>({ dir: 'rtl' });
  window.renderBoard = setProps;
  // Only what changed (the line it's at, as the chat's reading moves): merged into what it has, the board not sent
  // again with each line (2026-11-26: sent whole, each line cost the app ~35ms).
  window.updateBoard = (next: Partial<Props>) => setProps(current => ({ ...current, ...next }));
  // Told it's ready once drawn (told earlier, a first board could be lost).
  useEffect(() => {
    window.ReactNativeWebView?.postMessage('ready');
  }, []);
  const box = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useBoardFit(box, content, props.board);
  const tell = (message: object) => window.ReactNativeWebView?.postMessage(JSON.stringify(message));
  return (
    // A tap on the board (an HTML board's frame passes one on as a click on
    // itself, see HtmlBoard), not one on a button.
    <div ref={box} className="board-page" onClick={() => tell({ tap: 'board' })}>
      <div ref={content} className="board-page-content">
        <BoardView
          board={props.board}
          dir={props.dir}
          lines={props.lines}
          arabicText={props.arabicText}
          sounds={props.sounds}
          source={props.source}
          onElementClick={(id, text) => tell({ tap: 'element', id, text })}
        />
      </div>
    </div>
  );
}

const style = document.createElement('style');
style.textContent = `
html, body, #root { margin: 0; height: 100%; background: #fff; }
.board-page { position: fixed; inset: 0; box-sizing: border-box; padding: 4px; display: flex; align-items: center; justify-content: center; overflow: hidden; background: #fff; color: #1a1a1a; }
.board-page-content { flex: none; }
`;
document.head.appendChild(style);
createRoot(document.getElementById('root')!).render(<Page />);
