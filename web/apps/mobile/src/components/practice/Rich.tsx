import { Text } from '../ui/text';
import { looksLikeHtml, needsHtmlView } from '@edu-ai/core/lib/richText';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { HtmlView } from '../HtmlView';
import { plainText } from '../../lib/itemLine';
import { textDirStyle } from '../../lib/textDir';

// A card's or question's text (RichText: HTML that may hold MathML): plain
// text as a Text in its own direction; HTML drawn as the web draws it
// (HtmlView), its plain text meanwhile and without the web view.
export function Rich({
  text,
  color,
  size,
  lineHeight,
  weight = 'regular',
  align,
  plainUnlessMath = false,
}: {
  text: string;
  color: string;
  size: number;
  lineHeight: number;
  weight?: 'regular' | 'medium' | 'semibold';
  align?: 'start' | 'center';
  // HTML without maths or a drawing as plain text (wrapping as text does: a
  // narrow tile's).
  plainUnlessMath?: boolean;
}) {
  const font = weight === 'semibold' ? 'font-body-semibold' : weight === 'medium' ? 'font-body-medium' : 'font-body';
  const plain = looksLikeHtml(text) ? plainText(text) : text;
  const asText = (
    <Text className={font} style={{ color, fontSize: size, lineHeight, ...textDirStyle(textDirection(plain)), textAlign: align === 'center' ? 'center' : undefined }}>
      {plain}
    </Text>
  );
  if (!looksLikeHtml(text) || (plainUnlessMath && !needsHtmlView(text))) return asText;
  return (
    <HtmlView
      content={{ html: text }}
      color={color}
      fontSize={size}
      lineHeight={lineHeight}
      fontWeight={weight === 'semibold' ? 600 : weight === 'medium' ? 500 : 400}
      align={align}
      fallback={asText}
      loading={asText}
    />
  );
}
