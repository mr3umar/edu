import type { HistoryGranularity, LearningHistory } from '@edu-ai/core/api/learning';
import type { AppLang } from '@edu-ai/core/lang';
import { formatDay, formatMonth } from '@edu-ai/core/lib/learningNames';
import { journeyBars } from '@edu-ai/core/hooks/useLearningPage';
import { LEARNING_WORDS } from '@edu-ai/core/lib/learningWords';
import { cn } from '../../lib/utils';

// The journey's bars (the phone's components/learning/JourneyChart): learned
// per week or month, oldest first, the latest (or the chosen one) in the
// accent, its count over it; an empty one a faint stub. With `onSelect`, a
// bar is a button. `compact`: home's tile (short, no counts or dates).
export function JourneyChart({ history, granularity, lang, selected, onSelect, compact = false }: {
  history: LearningHistory;
  granularity: HistoryGranularity;
  lang: AppLang;
  selected?: string;
  onSelect?: (start: string) => void;
  compact?: boolean;
}) {
  const t = LEARNING_WORDS[lang];
  const bars = journeyBars(history.buckets, selected);
  if (bars.length === 0) return null;
  const area = compact ? 18 : 120;
  const label = (start: string) => (granularity === 'month' ? formatMonth(start, lang) : formatDay(start, lang));
  return (
    <div className="flex flex-col gap-2">
      <div className={cn('flex items-end', compact ? 'gap-1' : 'gap-2')} style={{ height: area + (compact ? 0 : 20) }}>
        {bars.map(bar => {
          const height = bar.empty ? (compact ? 3 : 4) : Math.max(compact ? 4 : 6, Math.round(bar.share * area));
          const inner = (
            <>
              {!compact && <span className={cn('mb-1 h-4 text-[11px] font-semibold tabular-nums', bar.on ? 'text-text' : 'text-text-muted')}>{bar.empty ? '' : bar.learned}</span>}
              <span className={cn('block w-full rounded-md', !compact && 'max-w-6', bar.empty ? 'bg-surface-3' : bar.on ? 'bg-accent-fill' : 'bg-accent-tint')} style={{ height }} />
            </>
          );
          const name = t.learnedOn(label(bar.start), bar.learned);
          return onSelect ? (
            <button key={bar.start} type="button" aria-pressed={selected === bar.start} aria-label={name} onClick={() => onSelect(bar.start)} className="flex h-full flex-1 flex-col items-center justify-end transition-transform duration-100 active:scale-97">
              {inner}
            </button>
          ) : (
            <span key={bar.start} className="flex h-full flex-1 flex-col items-center justify-end" title={compact ? undefined : name}>{inner}</span>
          );
        })}
      </div>
      {!compact && (
        <div className="flex justify-between text-[11px] text-text-faint">
          <span>{label(bars[0].start)}</span>
          <span>{label(bars[bars.length - 1].start)}</span>
        </div>
      )}
    </div>
  );
}
