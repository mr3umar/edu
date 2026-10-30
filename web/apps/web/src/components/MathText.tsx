import { overlinedTextHtml } from '../lib/mathRtl';
import { textDirection } from '@edu-ai/core/lib/textDirection';

// Plain text (a caption, a chat line) shown as written, except numbers with
// overlined digits (a repeating decimal written as ٣,٨̅): those as MathML,
// right to left and fixed as on the board (see overlinedTextHtml), since no
// font draws the mark over Arabic-Indic digits. `rtl`: the text's direction
// (else from the text itself).
export default function MathText({ text, rtl }: { text: string; rtl?: boolean }) {
  const html = overlinedTextHtml(text, rtl ?? textDirection(text) === 'rtl');
  if (html === undefined) return <>{text}</>;
  return <span className='math-text' dangerouslySetInnerHTML={{ __html: html }} />;
}
