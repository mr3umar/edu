import type { LevelCounts } from '@edu-ai/core/api/bookDetails';
import type { KnowledgeLevel } from '@edu-ai/core/api/knowledgeItem';
import type { AppLang } from '@edu-ai/core/lang';
import { BOOK_WORDS } from '@edu-ai/core/lib/bookWords';
import { LEVEL_NAMES } from '@edu-ai/core/lib/learningNames';
import { GemIcon } from '../GemIcon';
import { useAppStyle } from '../../../lib/appStyle';
import { cn } from '../../../lib/utils';

// What's learned (the canvas's HeaderB, the user's pick): the gem, the learned
// count large, "learned of N", a topic's average level at the end; then one
// bar split by level (mastered to not started, the accent's shades, from the
// tokens so dark mode follows) and a legend of the counts.
const SEGMENTS: { key: keyof LevelCounts; color: string }[] = [
  { key: 'high', color: 'var(--color-accent)' },
  { key: 'medium', color: 'color-mix(in oklch, var(--color-accent-fill) 65%, transparent)' },
  { key: 'low', color: 'color-mix(in oklch, var(--color-accent-fill) 30%, transparent)' },
  { key: 'none', color: 'var(--color-surface-3)' },
];
// The kids' theme «البحّار» (docs/kids-theme.md): the sea's shades, on the sea's tint.
const SAILOR_SEGMENTS: typeof SEGMENTS = [
  { key: 'high', color: 'var(--sailor-level-high)' },
  { key: 'medium', color: 'var(--sailor-level-medium)' },
  { key: 'low', color: 'var(--sailor-level-low)' },
  { key: 'none', color: 'var(--sailor-level-none)' },
];

export function LearnedPanel({ counts, lang, level, action }: {
  counts: LevelCounts;
  lang: AppLang;
  // A topic's average level (undefined: none shown, a book has none).
  level?: KnowledgeLevel | null;
  // At the end of the top row instead (the book page: a link to its items).
  action?: React.ReactNode;
}) {
  const t = BOOK_WORDS[lang];
  const total = counts.high + counts.medium + counts.low + counts.none;
  const learned = counts.high + counts.medium;
  const sailor = useAppStyle() === 'sailor';
  const segments = sailor ? SAILOR_SEGMENTS : SEGMENTS;
  if (!total) return null;
  return (
    <div className={cn('flex flex-col gap-2.5 px-4 py-3.5', sailor ? 'sailor-learned rounded-[20px]' : 'rounded-[22px] bg-surface-2')}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="flex items-center gap-2">
          <GemIcon size={sailor ? 24 : 22} />
          <span className="font-title text-[28px] font-semibold leading-none tabular-nums text-text">{learned}</span>
          <span className="text-sm text-text-muted">{t.learnedOfShort(total)}</span>
        </span>
        {action}
        {level !== undefined && (
          <span className="text-[13px] text-text-muted">
            {t.averageLevel}: <b className="font-semibold text-text">{LEVEL_NAMES[level ?? 'none'][lang]}</b>
          </span>
        )}
      </div>
      <span
        role="img"
        aria-label={segments.map(seg => `${LEVEL_NAMES[seg.key][lang]} ${counts[seg.key]}`).join('، ')}
        className={cn('flex overflow-hidden rounded-full', sailor ? 'h-3 gap-[3px] [&>span]:rounded-full' : 'h-2.5 gap-0.5')}
      >
        {segments.filter(seg => counts[seg.key] > 0).map(seg => (
          <span key={seg.key} className="h-full" style={{ flexGrow: counts[seg.key], background: seg.color }} />
        ))}
      </span>
      <span aria-hidden="true" className="flex flex-wrap gap-x-4 gap-y-1.5">
        {segments.map(seg => (
          <span key={seg.key} className={cn('inline-flex items-center gap-1.5 text-text-muted', sailor ? 'text-[13px]' : 'text-[12.5px]')}>
            <span className={cn('size-2.5', sailor ? 'rounded-[4px]' : 'rounded-[3px]')} style={{ background: seg.color }} />
            {LEVEL_NAMES[seg.key][lang]} <b className="font-semibold tabular-nums text-text">{counts[seg.key]}</b>
          </span>
        ))}
      </span>
    </div>
  );
}
