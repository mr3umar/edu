import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { BookOpen, CalendarRange, Gauge, Hourglass, Loader2, Pencil, Trash2, X } from 'lucide-react';
import { Button } from '../ui/button';
import { PracticeButton } from './PracticeButton';
import { showMessage } from '../ui/message-dialog';
import { deleteTarget, type LearningTarget } from '@edu-ai/core/api/learning';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import type { AppLang } from '../../lib/appLanguage';
import { STATUS_TONE, formatRate, formatTargetDate, pageLabel } from '@edu-ai/core/lib/targetLabels';
import { PLAN_WORDS, planOutlook, planWhenLong, type PlanWords } from '@edu-ai/core/lib/planWords';
import { cn } from '../../lib/utils';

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
    <Dialog.Root open={!!openTarget} onOpenChange={open => !open && !removing && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content
          className={cn(
            'fixed z-50 max-h-[90dvh] overflow-y-auto bg-surface p-6 shadow-e3 focus:outline-none',
            'inset-x-0 bottom-0 rounded-t-xl',
            'sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-[calc(100%-32px)] sm:max-w-[520px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl',
          )}
        >
          <div aria-hidden="true" className="mx-auto -mt-2 mb-3 h-1 w-10 rounded-full bg-surface-3 sm:hidden" />
          {target && <TargetDetails target={target} t={t} lang={lang} navigate={navigate} onClose={onClose} onEdit={onEdit} removing={removing} setRemoving={setRemoving} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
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
  const book = target.book;
  const title = book?.title || '';
  const { status, learned, total, percent, timePercent, canContinue, showsPace } = planOutlook(target);
  const tone = status ? STATUS_TONE[status] : undefined;
  const from = pageLabel(book, target.fromPageIndex);
  const to = pageLabel(book, target.toPageIndex);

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
          <Dialog.Title className="min-w-0 flex-1 text-[20px] font-bold leading-snug text-text">{title}</Dialog.Title>
          <Dialog.Close
            aria-label={t.close}
            className="-me-2 -mt-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface-2 hover:text-text"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </Dialog.Close>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[13px] text-text-muted">
          {status && tone && (
            <span className={cn('inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-bold', tone.chip)}>
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
              {t.status[status]}
            </span>
          )}
          {from && <span>{t.pages(from, to || from)}</span>}
        </div>
        <Dialog.Description className="sr-only">
          {status ? `${t.status[status]}. ` : ''}{from ? t.pages(from, to || from) : ''}
        </Dialog.Description>
      </div>

      {target.progress && (total > 0 ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[34px] font-extrabold leading-none tabular-nums text-text">{percent}%</span>
            <span className="text-[13px] text-text-muted">{t.itemsLearned(learned, total)}</span>
          </div>
          <div
            role="progressbar"
            aria-label={t.itemsLearned(learned, total)}
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={learned}
            className="h-3 overflow-hidden rounded-full bg-surface-2"
          >
            <div className={cn('h-full rounded-full transition-[width] duration-500 ease-out', tone?.bar ?? 'bg-accent-600')} style={{ width: `${percent}%` }} />
          </div>
        </div>
      ) : (
        <p className="text-[13px] text-text-muted">{t.noItems}</p>
      ))}

      <ul className="flex flex-col gap-2.5 text-[13.5px] text-text">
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
          <Meter label={t.learned} percent={percent} className={tone?.bar ?? 'bg-accent-600'} />
          {status && <p className="text-[13px] leading-relaxed text-text-muted">{status === 'behind' ? t.behindNote : t.aheadNote}</p>}
        </div>
      )}

      <div className="flex flex-wrap gap-2.5">
        {canContinue && (
          <Button
            onClick={() => {
              onClose();
              navigate(`/book/${encodeURIComponent(target.bookUid!)}?at=${target.fromPageIndex}`);
            }}
          >
            <BookOpen className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
            {t.continue}
          </Button>
        )}
        <PracticeButton lang={lang} what={title} size="md" />
        <Button
          variant="secondary"
          onClick={() => onEdit(target)}
          disabled={!book?.pages?.length}
        >
          <Pencil className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
          {t.edit}
        </Button>
        <Button variant="ghost" className="text-danger hover:bg-danger-bg hover:text-danger" onClick={remove} disabled={removing}>
          {removing ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.25} /> : <Trash2 className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />}
          {t.remove}
        </Button>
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
        <span className="font-semibold text-text-muted">{label}</span>
        <span className="font-bold tabular-nums text-text">{percent}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
        <div className={cn('h-full rounded-full', className)} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
