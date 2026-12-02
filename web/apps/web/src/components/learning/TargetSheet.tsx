import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { BookOpen, CalendarRange, Gauge, Hourglass, Pencil, Trash2, X } from 'lucide-react';
import { Button } from '../h/Button';
import { PlanFlag } from '../h/PlanFlag';
import { GemIcon } from '../h/GemIcon';
import { Sheet } from '../h/Sheet';
import { PracticeButton } from './PracticeButton';
import { showMessage } from '../ui/message-dialog';
import { deleteTarget, type LearningTarget } from '@edu-ai/core/api/learning';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import type { AppLang } from '../../lib/appLanguage';
import { STATUS_TONE, formatRate, formatTargetDate } from '@edu-ai/core/lib/targetLabels';
import { PLAN_WORDS, planOutlook, planPlace, planTitle, planWhenLong, type PlanWords } from '@edu-ai/core/lib/planWords';
import { cn } from '../../lib/utils';
import { Fraction } from '../h/Fraction';

// What a plan says, and works out: core's (shared with the mobile app).
const COPY = PLAN_WORDS;

// A target opened from its card: a dialog, a sheet from the bottom on a
// phone (as the item view). The book, status and pages; how much is learned;
// short lines for the days left and due date, its span and the pace it needs
// against the learner's; time passed against what's learned; and its
// actions: Continue (the book at the target's first page), Edit (`onEdit`:
// the sheet closes and the target dialog opens, rather than one on the
// other), Delete (after a confirmation over the sheet). The target as the
// list loaded it (with its progress and book): no request of its own.
export function TargetSheet({
  target: openTarget,
  lang,
  onClose,
  onEdit,
}: {
  target: LearningTarget | undefined;
  lang: AppLang;
  onClose: () => void;
  onEdit: (target: LearningTarget) => void;
}) {
  const t = COPY[lang];
  const navigate = useNavigate();
  const [removing, setRemoving] = useState(false);
  // Keep the last target while the sheet animates closed.
  const [shown, setShown] = useState(openTarget);
  if (openTarget && openTarget !== shown) setShown(openTarget);
  const target = openTarget ?? shown;

  return (
    <Sheet open={!!openTarget} onOpenChange={open => !open && !removing && onClose()} lang={lang}>
      <div className="px-5 pb-6 pt-5 sm:px-6 sm:pt-6">
        {target && <TargetDetails target={target} t={t} lang={lang} navigate={navigate} onClose={onClose} onEdit={onEdit} removing={removing} setRemoving={setRemoving} />}
      </div>
    </Sheet>
  );
}

type Copy = PlanWords;

function TargetDetails({
  target,
  t,
  lang,
  navigate,
  onClose,
  onEdit,
  removing,
  setRemoving,
}: {
  target: LearningTarget;
  t: Copy;
  lang: AppLang;
  navigate: ReturnType<typeof useNavigate>;
  onClose: () => void;
  onEdit: (target: LearningTarget) => void;
  removing: boolean;
  setRemoving: (removing: boolean) => void;
}) {
  const title = planTitle(target, lang);
  const { status, learned, total, percent, timePercent, canContinue, showsPace } = planOutlook(target);
  const tone = status ? STATUS_TONE[status] : undefined;
  const place = planPlace(target, lang);

  const remove = async () => {
    const choice = await showMessage({
      tone: 'danger',
      title: t.removeTitle,
      description: t.removeText(title),
      actions: [
        { id: 'remove', label: t.remove, variant: 'danger' },
        { id: 'cancel', label: t.cancel, variant: 'secondary' },
      ],
    });
    if (choice !== 'remove') return;
    setRemoving(true);
    try {
      await deleteTarget(target.uid);
      setRemoving(false);
      onClose();
    } catch (err) {
      setRemoving(false);
      void showMessage({ tone: 'danger', title: t.removeError, description: errorMessage(err, lang) });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <div className="flex items-start gap-3">
          <Dialog.Title className="min-w-0 flex-1 text-[22px] font-semibold leading-8 text-text">{title}</Dialog.Title>
          <Dialog.Close
            aria-label={t.close}
            className="-me-1.5 -mt-1 flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-text-muted transition-transform duration-100 hover:text-text active:scale-97"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </Dialog.Close>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[13px] text-text-muted">
          {status && tone && (
            <span className={cn('inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium', tone.chip, tone.ink)}>
              {t.status[status]}
            </span>
          )}
          {place && <span>{place}</span>}
        </div>
        <Dialog.Description className="sr-only">
          {status ? `${t.status[status]}. ` : ''}{place ?? ''}
        </Dialog.Description>
      </div>

      {target.progress && (total > 0 ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-title text-[36px] font-medium leading-10 tracking-tight tabular-nums text-text">{percent}%</span>
            {/* Learned of all with the knowledge icon (the words for screen readers). */}
            <span className="flex items-center gap-1.5 pe-6 text-[13px] tabular-nums">
              <GemIcon size={16} />
              <span aria-hidden="true"><Fraction value={learned} total={total} valueClass="font-semibold text-text" totalClass="text-text-faint" /></span>
              <span className="sr-only">{t.itemsLearned(learned, total)}</span>
            </span>
          </div>
          {/* The bar with its goal's pennant, as home's plan cards. */}
          <div className="relative">
            <div
              role="progressbar"
              aria-label={t.itemsLearned(learned, total)}
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={learned}
              className="h-1.5 overflow-hidden rounded-full bg-surface-3"
            >
              <div className={cn('h-full rounded-full transition-[width] duration-500 ease-[var(--ease-enter)]', tone?.bar ?? 'bg-live')} style={{ width: `${percent}%` }} />
            </div>
            <PlanFlag color={status === 'done' && tone ? `var(--color-${tone.stroke})` : 'var(--color-surface-3)'} />
          </div>
        </div>
      ) : (
        <p className="text-[13px] text-text-muted">{t.noItems}</p>
      ))}

      <ul className="flex flex-col gap-3 text-[13.5px] text-text tabular-nums">
        <InfoLine icon={Hourglass}>
          {planWhenLong(target, lang)}
        </InfoLine>
        <InfoLine icon={CalendarRange}>
          {t.span(formatTargetDate(target.startAt, lang), formatTargetDate(target.dueAt, lang), t.duration(target.duration.value, target.duration.unit))}
        </InfoLine>
        {showsPace && target.progress && (
          <InfoLine icon={Gauge}>
            {t.pace(formatRate(target.progress.neededPerDay, lang), formatRate(target.progress.pacePerDay, lang))}
          </InfoLine>
        )}
      </ul>

      {/* Time passed against what's learned, while it runs: the plainest
          way to see on track or not; the line said as the status (the
          backend's, by pace) says, not by the two bars. */}
      {showsPace && (
        <div className="flex flex-col gap-3 border-t border-border pt-4">
          <Meter label={t.timePassed} percent={timePercent} className="bg-text-faint" />
          <Meter label={t.learned} percent={percent} className={tone?.bar ?? 'bg-live'} />
          {status && <p className="text-[13px] leading-5 text-text-muted">{status === 'behind' ? t.behindNote : t.aheadNote}</p>}
        </div>
      )}

      {/* Its actions (the phone's order): Continue, Practice, then Edit and Delete side by side. */}
      <div className="flex flex-col gap-2.5">
        {canContinue && (
          <Button
            onClick={() => {
              onClose();
              navigate(`/book/${encodeURIComponent(target.bookUid!)}?at=${target.fromPageIndex}`);
            }}
          >
            <BookOpen className="size-4" strokeWidth={2.25} aria-hidden="true" />
            {t.continue}
          </Button>
        )}
        <PracticeButton lang={lang} what={title} entry={{ from: 'scope', scope: { targetUid: target.uid }, what: title }} before={onClose} className="h-13 w-full justify-center rounded-button" />
        <div className="flex gap-2.5">
          <Button variant="secondary" className="flex-1" onClick={() => onEdit(target)} disabled={target.scope.books.length === 1 && !target.book?.pages?.length}>
            <Pencil className="size-4" strokeWidth={2.25} aria-hidden="true" />
            {t.edit}
          </Button>
          <Button variant="tonal" className="flex-1 text-danger-ink" onClick={remove} loading={removing}>
            {!removing && <Trash2 className="size-4" strokeWidth={2.25} aria-hidden="true" />}
            {t.remove}
          </Button>
        </div>
      </div>
    </div>
  );
}

function InfoLine({ icon: Icon, children }: { icon: typeof Hourglass; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2.5">
      <Icon className="h-[18px] w-[18px] shrink-0 text-text-faint" strokeWidth={2} aria-hidden="true" />
      <span>{children}</span>
    </li>
  );
}

function Meter({ label, percent, className }: { label: string; percent: number; className: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between text-xs">
        <span className="font-medium text-text-muted">{label}</span>
        <span className="font-semibold tabular-nums text-text">{percent}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-surface-3" aria-hidden="true">
        <div className={cn('h-full rounded-full', className)} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
