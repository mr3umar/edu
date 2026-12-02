import { Link } from 'react-router-dom';
import type { LearningHistory } from '@edu-ai/core/api/learning';
import type { AppLang } from '@edu-ai/core/lang';
import { formatDay, formatMonth } from '@edu-ai/core/lib/learningNames';
import { LEARNING_WORDS } from '@edu-ai/core/lib/learningWords';
import { JourneyChart } from '../JourneyChart';

// The journey on home (look H's HomeV2, «منذ أغسطس», the total, «رحلتك»):
// since when, everything learned large, the last weeks as small bars; it
// opens the learning page. With fewer than 2 weeks learned in, the bars say
// little: when it started instead (the web's own, kept).
export function JourneyTile({ history, lang }: { history: LearningHistory; lang: AppLang }) {
  const t = LEARNING_WORDS[lang];
  const active = history.buckets.filter(bucket => bucket.learned > 0);
  const last = history.buckets[history.buckets.length - 1];
  return (
    <Link to="/learning" aria-label={`${t.journey}: ${t.totalAll(history.total)}`} className="flex flex-col gap-2.5 rounded-xl bg-surface p-4 transition-transform duration-100 active:scale-[0.99]">
      <span className="text-[13px] text-text-muted">{history.since ? t.sinceShort(formatMonth(history.since, lang)) : t.journey}</span>
      {active.length >= 2 ? (
        <span className="flex items-end justify-between gap-4">
          <span className="font-title text-[44px] font-medium leading-[46px] tracking-tight text-text tabular-nums">{history.total}</span>
          <span className="mb-2 max-w-40 flex-1" aria-hidden><JourneyChart history={history} granularity="week" lang={lang} compact /></span>
        </span>
      ) : (
        <span className="flex items-end gap-4">
          <span className="font-title text-[44px] font-medium leading-[46px] tracking-tight text-text tabular-nums">{history.total}</span>
          <span className="mb-1 text-[13px] leading-5 text-text-muted">
            {active[0] && active[0].start !== last?.start ? t.startedOn(formatDay(active[0].start, lang)) : t.started}
          </span>
        </span>
      )}
      <span className="text-xs font-medium text-accent">{t.journey}</span>
    </Link>
  );
}
