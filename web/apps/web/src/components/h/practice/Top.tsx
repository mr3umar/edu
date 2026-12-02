import { X } from 'lucide-react';
import type { QuizQuestion } from '@edu-ai/core/api/practice';
import type { AppLang } from '@edu-ai/core/lang';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { Fraction } from '../Fraction';
import { useAppStyle } from '../../../lib/appStyle';
import { Boat, Flag } from '../../sailor/SeaMarks';

const MAX_DOTS = 12;

// The session's top (the phone's PracticeTop, its × where the web's sheets
// have it: at the end): where it is, then close; cards (or many questions)
// as a bar centred between the count "4/20" and close, in matching slots; a quiz as a dot per question (right teal, not
// right orange, skipped grey, the current one a longer ink dot).
export function PracticeTop({ lang, onClose, index, total, questions }: {
  lang: AppLang;
  onClose: () => void;
  index?: number;
  total?: number;
  questions?: QuizQuestion[];
}) {
  const t = PRACTICE_WORDS[lang];
  const showing = index !== undefined && !!total;
  const dots = !!questions && questions.length <= MAX_DOTS;
  const sailor = useAppStyle() === 'sailor';
  if (sailor) {
    // The kids' theme «البحّار» (docs/kids-theme.md; the canvas's "Sailor ·
    // practice"): the session as a route, as the plan cards': a stop per
    // question (right teal, not right orange, skipped grey, ahead a white
    // ring), the boat at the one being answered, the flag at the end; cards
    // (or many questions) the count, then the boat along the route.
    const at = showing ? (dots ? (index + 0.5) / total : index / total) : 0;
    return (
      <div className="flex h-12 items-center gap-3">
        {showing && !dots && (
          <span className="flex min-w-10 justify-center font-title text-[15px] font-semibold tabular-nums text-text-muted">
            <span aria-hidden="true"><Fraction value={index + 1} total={total} /></span>
            <span className="sr-only">{t.progress(index + 1, total)}</span>
          </span>
        )}
        {showing ? (
          <div role={dots ? 'img' : 'progressbar'} aria-label={t.progress(index + 1, total)} aria-valuemin={dots ? undefined : 0} aria-valuemax={dots ? undefined : total} aria-valuenow={dots ? undefined : index} className="relative me-1.5 h-6 flex-1">
            <span className="sailor-route-ahead absolute start-0 end-1.5 top-[11px]" />
            <span className="sailor-route-walked absolute start-0 top-[11px] transition-[width] duration-300" style={{ width: `${at * 100}%` }} />
            {dots && questions.map((question, i) => {
              if (i === index && !question.result && !question.skipped) return null;
              const color = question.result ? (question.result.correct ? 'var(--color-live)' : 'var(--color-warning)') : question.skipped ? 'var(--color-border-strong)' : undefined;
              const where = { insetInlineStart: `calc(${((i + 0.5) / total) * 100}% - ${color ? 6 : 4}px)` };
              return color
                ? <span key={question.uid} className="absolute top-1.5 size-3 rounded-full shadow-[0_0_0_2.5px_var(--color-surface)]" style={{ ...where, backgroundColor: color }} />
                : <span key={question.uid} className="sailor-route-stop absolute top-2 size-2 rounded-full bg-surface" style={where} />;
            })}
            <span className="absolute -top-3 transition-[inset-inline-start] duration-300 ltr:-scale-x-100" style={{ insetInlineStart: `calc(${at * 100}% - 15px)` }}><Boat /></span>
            <span className="absolute -end-3.5 -top-0.5 ltr:-scale-x-100"><Flag /></span>
          </div>
        ) : (
          <div className="flex-1" />
        )}
        <button type="button" aria-label={t.close} onClick={onClose} className="-me-1 flex size-11 shrink-0 items-center justify-center rounded-full bg-surface text-text-muted shadow-[0_0_0_1px_var(--color-card-ring)] transition-transform duration-100 hover:text-text active:scale-97">
          <X className="size-5" strokeWidth={2.2} />
        </button>
      </div>
    );
  }
  return (
    <div className="flex h-10 items-center gap-3">
      {showing && !dots ? (
        <span className="-ms-1.5 flex w-10 justify-center font-title text-[14px] font-medium text-text-muted">
          <span aria-hidden="true"><Fraction value={index + 1} total={total} /></span>
          <span className="sr-only">{t.progress(index + 1, total)}</span>
        </span>
      ) : (
        <span className="-ms-1.5 w-10" />
      )}
      {showing && dots ? (
        <div role="img" aria-label={t.progress(index + 1, total)} className="flex flex-1 items-center justify-center gap-1.5">
          {questions.map((question, i) => {
            const current = i === index && !question.result && !question.skipped;
            const color = question.result
              ? question.result.correct ? 'var(--color-live)' : 'var(--color-warning)'
              : question.skipped ? 'var(--color-border-strong)' : current ? 'var(--color-text)' : 'var(--color-surface-3)';
            return <span key={question.uid} className="h-2 rounded-full transition-[width] duration-200" style={{ width: current ? 20 : 8, backgroundColor: color }} />;
          })}
        </div>
      ) : showing ? (
        <div role="progressbar" aria-label={t.progress(index + 1, total)} aria-valuemin={0} aria-valuemax={total} aria-valuenow={index} className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3">
          <div className="h-full rounded-full bg-live transition-[width] duration-300" style={{ width: `${Math.round((index / total) * 100)}%` }} />
        </div>
      ) : (
        <div className="flex-1" />
      )}
      {/* As H's sheets' × (components/h/Sheet's users): at the end, on surface-2. */}
      <button type="button" aria-label={t.close} onClick={onClose} className="-me-1.5 flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-text-muted transition-transform duration-100 hover:text-text active:scale-97">
        <X className="size-5" strokeWidth={2} />
      </button>
    </div>
  );
}
