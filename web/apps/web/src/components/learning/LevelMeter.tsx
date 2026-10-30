import type { AppLang } from '../../lib/appLanguage';
import type { KnowledgeLevel } from '@edu-ai/core/api/knowledgeItem';
import { cn } from '../../lib/utils';

const LEVEL_LABELS: Record<KnowledgeLevel | 'none', Record<AppLang, string>> = {
  none: { en: 'Not started', ar: 'لم يبدأ' },
  low: { en: 'Beginning', ar: 'مبتدئ' },
  medium: { en: 'Getting there', ar: 'متوسط' },
  high: { en: 'Mastered', ar: 'متقن' },
};

const STEPS: Record<KnowledgeLevel, number> = { low: 1, medium: 2, high: 3 };

// The learner's level on an item, the same everywhere (the panel's knowledge
// tab, the subject page's tiles, the item view): three short bars, as many
// lit (the accent) as the level, none for not started. Its name is the
// tooltip and the screen-reader label; `withName` shows it beside the bars.
export function LevelMeter({
  level,
  lang,
  withName = false,
  className,
}: {
  level: KnowledgeLevel | undefined;
  lang: AppLang;
  withName?: boolean;
  className?: string;
}) {
  const key = level && level in STEPS ? level : 'none';
  const steps = key === 'none' ? 0 : STEPS[key];
  const label = LEVEL_LABELS[key][lang];
  const bars = (
    <span
      className={cn('inline-flex flex-none gap-0.5', !withName && className)}
      data-level={key}
      role={withName ? undefined : 'img'}
      aria-label={withName ? undefined : label}
      title={withName ? undefined : label}
    >
      {[1, 2, 3].map(step => (
        // `data-on`: the panel's own rule (Panel.css, .knowledge-level) is
        // more specific than these classes, and lights the bars by it.
        <span
          key={step}
          data-on={step <= steps ? '' : undefined}
          className={cn(
            'h-1 w-2.5 rounded-[2px]',
            step <= steps ? 'bg-accent-600' : 'bg-[color-mix(in_oklch,var(--color-text)_14%,transparent)]',
          )}
        />
      ))}
    </span>
  );
  if (!withName) return bars;
  return (
    <span className={cn('inline-flex items-center gap-2 text-xs font-semibold text-text-muted', className)}>
      {bars}
      {label}
    </span>
  );
}
