import type { BoardData, BoardLines } from '../../types/book';
import HtmlBoard from './HtmlBoard';
import LongDivisionBoard from './LongDivisionBoard';
import LongMultiplicationBoard from './LongMultiplicationBoard';

// Draws whatever the tutor put on the whiteboard, by its type. With `lines`,
// a 'general' board reveals its parts line by line; without, it shows all.
// `onElementClick`: a button on a 'general' board was tapped (see HtmlBoard).
// `sounds`: its effects' sounds play (the main board, not muted).
// `source`: whose board it is (a step's key, or the live answer's): when it
// changes, the board takes its new state at once, not animated to it.
export default function BoardView({ board, dir, lines, arabicText, onElementClick, sounds, source }: { board: BoardData | undefined; dir: 'rtl' | 'ltr'; lines?: BoardLines; arabicText?: 'plex' | 'naskh'; onElementClick?: (elementId: string, text: string) => void; sounds?: boolean; source?: string }) {
  if (!board) return null;

  switch (board.type) {
    case 'general':
      return <HtmlBoard html={board.content.html} dir={dir} lines={lines} arabicText={arabicText} onElementClick={onElementClick} transition={board.transition} sounds={sounds} source={source} />;
    case 'math.longDivision':
      return <LongDivisionBoard content={board.content} dir={dir} />;
    case 'longMultiplication':
      return <LongMultiplicationBoard content={board.content} dir={dir} />;
  }
}
