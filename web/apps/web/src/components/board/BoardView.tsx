import type { BoardData, BoardLines } from '../../types/book';
import HtmlBoard from './HtmlBoard';
import LongDivisionBoard from './LongDivisionBoard';
import LongMultiplicationBoard from './LongMultiplicationBoard';

// Draws whatever the tutor put on the whiteboard, by its type. With `lines`,
// a 'general' board reveals its parts line by line; without, it shows all.
export default function BoardView({ board, dir, lines }: { board: BoardData | undefined; dir: 'rtl' | 'ltr'; lines?: BoardLines }) {
  if (!board) return null;

  switch (board.type) {
    case 'general':
      return <HtmlBoard html={board.content.html} dir={dir} lines={lines} />;
    case 'math.longDivision':
      return <LongDivisionBoard content={board.content} dir={dir} />;
    case 'longMultiplication':
      return <LongMultiplicationBoard content={board.content} dir={dir} />;
  }
}
