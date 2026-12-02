import { View } from 'react-native';
import { Text } from '../ui/text';
import type { ItemDetail } from '@edu-ai/core/lib/learningNames';
import { looksLikeHtml } from '@edu-ai/core/lib/richText';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import type { AppLang } from '@edu-ai/core/lang';
import { HtmlView } from '../HtmlView';
import { plainText } from '../../lib/itemLine';
import { useThemeColors } from '../../lib/theme';
import { textDirStyle } from '../../lib/textDir';

const MATH_IN_BOOK = {
  ar: 'تظهر المعادلة في صفحة الكتاب.',
  en: 'The formula shows on the book’s page.',
} as const;

// What an item holds without a view of its own (core's itemDetails, the
// web's ItemDetailsView): each part under its label.
export function ItemDetailsView({ details, lang }: { details: ItemDetail[]; lang: AppLang }) {
  return (
    <View className="gap-3.5">
      {details.map((detail, i) => (
        <Detail key={i} detail={detail} lang={lang} mathInBook={MATH_IN_BOOK[lang]} />
      ))}
    </View>
  );
}

// One thing the item holds, under its label: a text in its own direction, a
// formula (MathML drawn by HtmlView, the web's way; in an app built without
// the web view, it says it's on the book's page), numbered steps, a list, or
// label/value pairs (core's itemDetails, from the item's presentation).
function Detail({ detail, lang, mathInBook }: { detail: ItemDetail; lang: AppLang; mathInBook: string }) {
  const colors = useThemeColors();
  return (
    <View className="gap-1">
      <Text className="font-body-semibold text-11 text-text-faint">{detail.label[lang]}</Text>
      {detail.kind === 'text' && (
        <Text className="font-body text-[14.5px] leading-6 text-text" style={textDirStyle(textDirection(detail.text))}>
          {looksLikeHtml(detail.text) ? plainText(detail.text) : detail.text}
        </Text>
      )}
      {detail.kind === 'math' &&
        (looksLikeHtml(detail.html) ? (
          <HtmlView
            content={{ html: detail.html }}
            color={colors.text}
            fontSize={17}
            lineHeight={28}
            align="center"
            fallback={<Text className="font-body text-[13px] text-text-muted">{mathInBook}</Text>}
          />
        ) : (
          <Text className="py-1 text-center font-body-medium text-[17px] text-text" style={{ writingDirection: 'ltr' }}>
            {detail.html}
          </Text>
        ))}
      {detail.kind === 'list' &&
        detail.items.map((entry, j) => (
          <View key={j} className="flex-row gap-2">
            <Text className="font-body text-[14.5px] leading-6 text-text-faint">•</Text>
            <Text className="shrink font-body text-[14.5px] leading-6 text-text" style={textDirStyle(textDirection(entry))}>
              {entry}
            </Text>
          </View>
        ))}
      {detail.kind === 'pairs' &&
        detail.pairs.map((pair, j) => (
          <Text key={j} className="font-body text-[14.5px] leading-6 text-text-muted" style={textDirStyle(textDirection(pair.label || pair.value))}>
            {!!pair.label && <Text className="font-body-semibold text-text">{pair.label}</Text>}
            {pair.label && pair.value ? '  ' : ''}
            {pair.value}
          </Text>
        ))}
      {detail.kind === 'steps' &&
        detail.steps.map((step, j) => (
          <View key={j} className="flex-row gap-2">
            <Text className="font-body-medium text-[14.5px] leading-6 text-text-faint" style={{ fontVariant: ['tabular-nums'] }}>
              {j + 1}.
            </Text>
            <Text className="shrink font-body text-[14.5px] leading-6 text-text" style={textDirStyle(textDirection(step))}>
              {step}
            </Text>
          </View>
        ))}
    </View>
  );
}
