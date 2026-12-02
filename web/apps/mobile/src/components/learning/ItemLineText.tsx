import { Text } from '../ui/text';
import type { KnowledgeItem } from '@edu-ai/core/api/knowledgeItem';
import type { AppLang } from '@edu-ai/core/lang';
import { itemLine } from '@edu-ai/core/lib/learningNames';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { plainText } from '../../lib/itemLine';
import { useThemeColors } from '../../lib/theme';
import { HtmlView } from '../HtmlView';
import { textDirStyle } from '../../lib/textDir';

// An item's line under its name, cut to 2 lines (core's itemLine, the web's
// tile's): text as text; MathML or a drawing drawn as the web draws it.
export function ItemLineText({ item, lang, fontSize, lineHeight }: { item: KnowledgeItem; lang: AppLang; fontSize: number; lineHeight: number }) {
  const colors = useThemeColors();
  const line = itemLine(item, lang);
  if (!line) return null;
  const text = 'html' in line ? plainText(line.html) : line.text;
  const asText = (
    <Text numberOfLines={2} className="font-body text-text-muted" style={{ fontSize, lineHeight, ...textDirStyle(textDirection(text)) }}>
      {text}
    </Text>
  );
  if (!('html' in line)) return asText;
  return <HtmlView content={{ html: line.html }} color={colors['text-muted']} fontSize={fontSize} lineHeight={lineHeight} maxLines={2} fallback={text ? asText : null} loading={text ? asText : undefined} />;
}
