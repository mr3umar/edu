import { looksLikeHtml } from '@edu-ai/core/lib/richText';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { inlineHtml } from '../../../lib/inlineHtml';
import { cn } from '../../../lib/utils';

// A card's or question's text (RichText: HTML that may hold MathML): plain
// text in its own direction; HTML cleaned (inlineHtml) and drawn as is, the
// browser drawing its MathML. The phone's components/practice/Rich.
export function Rich({ text, className }: { text: string; className?: string }) {
  if (!looksLikeHtml(text)) return <span dir={textDirection(text)} className={cn('block whitespace-pre-line', className)}>{text}</span>;
  return <span className={cn('block', className)} dangerouslySetInnerHTML={{ __html: inlineHtml(text) }} />;
}
