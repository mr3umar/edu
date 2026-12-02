import { Text } from '../ui/text';
import Svg, { Path } from 'react-native-svg';
import type { GemFill } from '@edu-ai/core/api/bookDetails';
import type { ItemDifficulty } from '@edu-ai/core/api/knowledgeItem';
import type { AppLang } from '@edu-ai/core/lang';
import { DIFFICULTY_WORDS } from '@edu-ai/core/lib/itemDifficulty';
import { useThemeColors } from '../../lib/theme';

// The learned-item icon (docs/gems.md; the web's components/h/GemIcon): a
// cut gem. `fill`: progress (core's gemFill, itemGemFill): a faint outline
// (nothing learned yet), an outline in its colour (some), or full (all). Its
// colour: the app's violet (learning in general), or, for a single item, its
// `level` of difficulty (basic the live teal, intermediate the amber,
// advanced the violet).
export type GemLevel = ItemDifficulty;

type Palette = { top: string; body: string; lower: string; stripe: string };
const GENERAL: Palette = { top: '#B9A6FF', body: '#8B6CFF', lower: '#6D45F0', stripe: '#5B2BD0' };
const PALETTES: Record<GemLevel, Palette> = {
  basic: { top: '#7ADBCF', body: '#14B8A6', lower: '#0F9A8B', stripe: '#0F766E' },
  intermediate: { top: '#FCD27A', body: '#F59E0B', lower: '#D98606', stripe: '#9A5800' },
  advanced: GENERAL,
};
const OUTLINE = 'M6 3h12l4 6-10 13L2 9z';
const FACETS = 'M2 9h20M9 9l3 13 3-13M6 3l3 6h6l3-6';

// `ink`: an empty one's outline in this colour instead (a button's ink).
export function GemIcon({ size = 18, fill = 'full', level, ink }: { size?: number; fill?: GemFill; level?: GemLevel; ink?: string }) {
  const colors = useThemeColors();
  const palette = level ? PALETTES[level] : GENERAL;
  if (fill === 'full') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d={OUTLINE} fill={palette.body} />
        <Path d="M2 9h20L12 22z" fill={palette.lower} />
        <Path d="M6 3l3 6h6l3-6z" fill={palette.top} />
        <Path d="M9 9l3 13 3-13z" fill={palette.stripe} opacity={0.5} />
      </Svg>
    );
  }
  // Some: its colour's outline (the theme's tokens for the levels); none: the
  // faint text's, lighter (it shouldn't compete with the coloured ones).
  const stroke = fill === 'empty'
    ? ink ?? colors['text-faint']
    : level === 'basic' ? colors.live : level === 'intermediate' ? colors.warning : '#8B6CFF';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" opacity={fill === 'empty' && !ink ? 0.5 : 1}>
      <Path d={OUTLINE} fill="none" stroke={stroke} strokeWidth={1.8} strokeLinejoin="round" />
      <Path d={FACETS} fill="none" stroke={stroke} strokeWidth={1.8} strokeLinejoin="round" />
    </Svg>
  );
}

// An item's difficulty in words (core's, «سهل / معتدل / صعب»), a chip in its
// colours: the design system's tint and ink, no border; beside the gem in the
// item's own views (the sheet, a detailed card).
const CHIP: Record<GemLevel, string> = {
  basic: 'bg-live-tint text-live-ink',
  intermediate: 'bg-warning-tint text-warning-ink',
  advanced: 'bg-accent-tint text-accent',
};

export function DifficultyChip({ difficulty, lang }: { difficulty?: ItemDifficulty; lang: AppLang }) {
  if (!difficulty) return null;
  return (
    <Text className={`overflow-hidden rounded-full px-2 py-0.5 font-body-semibold text-12 ${CHIP[difficulty]}`}>
      {DIFFICULTY_WORDS[lang][difficulty]}
    </Text>
  );
}
