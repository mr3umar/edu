import { Pressable, View } from 'react-native';
import { Text } from '../ui/text';
import { itemGemFill } from '@edu-ai/core/api/bookDetails';
import { explainFor, type KnowledgeItem } from '@edu-ai/core/api/knowledgeItem';
import type { AppLang } from '@edu-ai/core/lang';
import { explainToCompanion } from '@edu-ai/core/lib/explainToCompanion';
import { itemDetails, itemText } from '@edu-ai/core/lib/learningNames';
import { presentationView } from '@edu-ai/core/lib/presentation';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { requireConnection } from '../../lib/connection';
import { useSailorColors, useSailorTheme, useThemeColors } from '../../lib/theme';
import { COMPANION_COPY } from '../companion/copy';
import { SparkleIcon } from '../companion/icons';
import { DifficultyChip, GemIcon } from './GemIcon';
import { ItemDetailsView } from './ItemDetailsView';
import { PresentationView } from './PresentationView';
import { TypeBadge } from './TypeBadge';
import { textDirStyle } from '../../lib/textDir';

// An item open in the reader's knowledge (the web's ItemSummary, compact): a
// card on the surface's second tone, its name with its type, difficulty and
// gem beside it, then what it holds as reading text (its own view for the
// kinds that have one, flat; else the generic shapes), and Explain, an icon
// in the card's bottom trailing corner (in as the gem above it is).
// `onExplained`: after Explain was asked. `tone`: its fill on a tinted sheet
// (the docked sheet's: the surface's second tone read muddy on it).
export function ItemSummaryCard({ item, lang, onExplained, tone }: { item: KnowledgeItem; lang: AppLang; onExplained?: () => void; tone?: string }) {
  const colors = useThemeColors();
  const { name } = itemText(item, lang);
  const view = presentationView(item);
  const explain = explainFor(item);
  const label = COMPANION_COPY[lang].explain;
  const sailor = useSailorTheme(), pairs = useSailorColors().pairs;
  return (
    <View className="gap-3 rounded-2xl bg-surface-2 px-[18px] py-4" style={[{ direction: lang === 'ar' ? 'rtl' : 'ltr' }, tone ? { backgroundColor: tone } : null]}>
      <View className="flex-row items-center gap-2.5">
        <Text className="shrink font-body-semibold text-[16px] leading-7 text-text" style={textDirStyle(textDirection(name))}>
          {name}
        </Text>
        <TypeBadge type={item.type} lang={lang} />
        <View className="me-1 ms-auto flex-row items-center gap-1.5">
          <DifficultyChip difficulty={item.difficulty} lang={lang} />
          <GemIcon size={24} fill={itemGemFill(item.level)} level={item.difficulty} />
        </View>
      </View>
      <View className={explain && !sailor ? 'pb-6' : ''}>
        {view ? <PresentationView view={view} lang={lang} flat reading /> : <ItemDetailsView details={itemDetails(item, lang)} lang={lang} />}
      </View>
      {explain && sailor && (
        // The kids' theme (the board's): a pill under the content, on violet (the web's)
        <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${name}`}
          onPress={() => { if (explainToCompanion(explain, requireConnection)) onExplained?.(); }}
          className="h-10 flex-row items-center gap-1.5 self-start rounded-full pe-3.5 ps-2.5 active:scale-97" style={{ backgroundColor: pairs['violet-tint'] }}>
          <SparkleIcon color={pairs['violet-ink']} size={16} />
          <Text className="font-body-semibold text-[15px]" style={{ color: pairs['violet-ink'] }}>{label}</Text>
        </Pressable>
      )}
      {explain && !sailor && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${name}`}
          hitSlop={6}
          onPress={() => {
            if (explainToCompanion(explain, requireConnection)) onExplained?.();
          }}
          className="absolute bottom-4 end-[22px] size-8 items-center justify-center rounded-full bg-accent-tint active:scale-97"
        >
          <SparkleIcon color={colors.accent} size={16} />
        </Pressable>
      )}
    </View>
  );
}
