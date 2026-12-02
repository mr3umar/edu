import { memo } from 'react';
import { mathRtlHtml, overlinedTextHtml } from '../lib/mathRtl';
import { inlineHtml } from '../lib/inlineHtml';
import { textDirection } from '@edu-ai/core/lib/textDirection';

// Plain text (a caption, a chat line) shown as written, except numbers with
// overlined digits (a repeating decimal written as ٣,٨̅): those as MathML,
// right to left and fixed as on the board (see overlinedTextHtml), since no
// font draws the mark over Arabic-Indic digits. `rtl`: the text's direction
// (else from the text itself). Text with MathML in it (the AI's
// `<math><msqrt>…</msqrt></math>` in a line) is drawn as maths, cleaned as
// options are (inlineHtml) and fixed as on the board; it showed as code.
const HAS_MATH = /<math[\s>]/i;
// Memoised (export below): a chat re-rendered every line of every answer,
// its maths parsed again, with each caption change (hundreds of ms).
function MathText({ text, rtl }: { text: string; rtl?: boolean }) {
  const isRtl = rtl ?? textDirection(text) === 'rtl';
  if (HAS_MATH.test(text)) {
    return <span className='math-text' dangerouslySetInnerHTML={{ __html: mathRtlHtml(inlineHtml(text), isRtl) }} />;
  }
  const html = overlinedTextHtml(text, isRtl);
  if (html === undefined) return <>{text}</>;
  return <span className='math-text' dangerouslySetInnerHTML={{ __html: html }} />;
}

export default memo(MathText);
