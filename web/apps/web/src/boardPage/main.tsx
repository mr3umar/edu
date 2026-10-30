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
// `renderBoard({ board, dir, lines })`, and is told it's ready by a 'ready'
// message.
type Props = { board?: BoardData; dir: 'rtl' | 'ltr'; lines?: BoardLines };

declare global {
  interface Window {
    renderBoard?: (props: Props) => void;
    ReactNativeWebView?: { postMessage: (message: string) => void };
  }
}

function Page() {
  const [props, setProps] = useState<Props>({ dir: 'rtl' });
  window.renderBoard = setProps;
  // Told it's ready once drawn (told earlier, a first board could be lost).
  useEffect(() => {
    window.ReactNativeWebView?.postMessage('ready');
  }, []);
  const box = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useBoardFit(box, content, props.board);
  return (
    <div ref={box} className="board-page">
      <div ref={content} className="board-page-content">
        <BoardView board={props.board} dir={props.dir} lines={props.lines} />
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
