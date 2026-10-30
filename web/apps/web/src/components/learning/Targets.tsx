import { useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, BookOpen, ChevronRight, Loader2, Minus, Plus, Target as TargetIcon } from 'lucide-react';
import type { AppLang } from '../../lib/appLanguage';
import { useTargets, type LearningTarget, type TargetBookInfo } from '@edu-ai/core/api/learning';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { PLAN_WORDS, planOutlook, planWhen, type PlanWords } from '@edu-ai/core/lib/planWords';
import { usePlanForm } from '@edu-ai/core/hooks/usePlanForm';
import { Button } from '../ui/button';
import { Field, inputClass } from '../ui/field';
import { cn } from '../../lib/utils';
import { Segmented } from './LearningCards';
import { TargetSheet } from './TargetSheet';
import { STATUS_TONE, formatRate, formatTargetDate, pageLabel } from '@edu-ai/core/lib/targetLabels';

// A book as the targets need it: its pages' printed numbers (`index`), to
// show a target's page range and to turn the numbers typed into positions.
export type TargetBook = TargetBookInfo;

// What a plan says, and works out: core's (shared with the mobile app).
const COPY = PLAN_WORDS;
type Copy = PlanWords;

const CARD = 'rounded-lg bg-surface shadow-card';

// The home page's targets: a card per target, with New target; with none,
// one card inviting to set one.
export function TargetsSection({ lang, books }: { lang: AppLang; books: TargetBook[] }) {
  const t = COPY[lang];
  const targets = useTargets();
  const [creating, setCreating] = useState(false);
  const [openedUid, setOpenedUid] = useState<string>();
  const [editing, setEditing] = useState<LearningTarget>();
  const booksByUid = useMemo(() => new Map(books.map(book => [book.uid, book])), [books]);
  // One object per target loaded (the sheet keeps the last one it was given).
  const opened = useMemo(() => {
    const target = openedUid ? targets.data?.find(item => item.uid === openedUid) : undefined;
    if (!target || target.book || !target.bookUid) return target;
    return { ...target, book: booksByUid.get(target.bookUid) };
  }, [openedUid, targets.data, booksByUid]);

  // Nothing until the first load (no placeholder: the section just comes).
  if (!targets.data && !targets.error) return null;

  return (
    <section className="mt-8" aria-labelledby="targets-title">
      <div className="mb-3 flex items-center justify-between gap-4">
        <h3 id="targets-title" className="text-[17px] font-bold text-text">{t.title}</h3>
        {!!targets.data?.length && (
          <Button variant="primary" size="sm" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
            {t.newPlan}
          </Button>
        )}
      </div>

      {targets.error && !targets.data ? (
        <div className={cn(CARD, 'flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-[13px] text-text-muted')}>
          <span role="alert">{t.loadError}: {errorMessage(targets.error, lang)}</span>
          <Button variant="secondary" size="sm" onClick={targets.reload}>{t.retry}</Button>
        </div>
      ) : targets.data!.length === 0 ? (
        <div className={cn(CARD, 'flex flex-wrap items-center gap-4 p-5')}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent-50 text-accent-600">
            <TargetIcon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 basis-56">
            <p className="text-[15px] font-semibold text-text">{t.emptyTitle}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-text-muted">{t.emptyText}</p>
          </div>
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
            {t.newPlan}
          </Button>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {targets.data!.map(target => (
            <li key={target.uid}>
              <TargetCard
                target={target}
                book={target.book ?? (target.bookUid ? booksByUid.get(target.bookUid) : undefined)}
                t={t}
                lang={lang}
                onOpen={() => setOpenedUid(target.uid)}
              />
            </li>
          ))}
        </ul>
      )}

      <TargetDialog open={creating} onClose={() => setCreating(false)} books={books} lang={lang} />

      {/* The opened target, from the list (it updates as the list loads
          again); its book the list's, else the library's copy. Edit closes
          the sheet and opens the target dialog. */}
      <TargetSheet
        target={opened}
        lang={lang}
        onClose={() => setOpenedUid(undefined)}
        onEdit={target => {
          setOpenedUid(undefined);
          setEditing(target);
        }}
      />
      {editing && (
        <TargetDialog key={editing.uid} open onClose={() => setEditing(undefined)} books={[]} lang={lang} editing={editing} />
      )}
    </section>
  );
}

function TargetCard({ target, book, t, lang, onOpen }: { target: LearningTarget; book?: TargetBook; t: Copy; lang: AppLang; onOpen: () => void }) {
  // The book's title: the target's book (`include: ['books']`), else the
  // library's copy.
  const title = book?.title || '';
  const progress = target.progress;
  const { status, learned, total, percent, canContinue, showsPace } = planOutlook(target);
  const tone = status ? STATUS_TONE[status] ?? STATUS_TONE.onTrack : undefined;
  const from = pageLabel(book, target.fromPageIndex);
  const to = pageLabel(book, target.toPageIndex);
  const navigate = useNavigate();
  const when = planWhen(target, lang);


  return (
    // The card opens the target's sheet (its details and options): its title
    // is the button, stretched over the card (after:inset-0), so Continue can
    // sit on the card as its own button.
    <article
      className={cn(CARD, 'relative flex h-full flex-col gap-3 p-4 transition-[box-shadow,transform] duration-200 hover:shadow-card-hover active:scale-[0.99]')}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={onOpen}
          aria-label={t.open(title)}
          className="line-clamp-2 min-w-0 flex-1 text-start text-[15px] font-bold leading-snug text-text after:absolute after:inset-0 after:rounded-lg after:content-['']"
        >
          {title}
        </button>
        <ChevronRight className="-me-1 mt-0.5 h-5 w-5 shrink-0 text-text-faint rtl:-scale-x-100" strokeWidth={2} aria-hidden="true" />
      </div>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-text-muted">
        {status && tone && (
          <span className={cn('inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 font-bold', tone.chip)}>
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
            {t.status[status] ?? status}
          </span>
        )}
        <span>
          {from && <>{t.pages(from, to || from)} · </>}
          {when}
        </span>
      </div>

      {!progress ? null : total > 0 ? (
        <>
          <div
            role="progressbar"
            aria-label={t.itemsOf(learned, total)}
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={learned}
            className="mt-1 h-2.5 overflow-hidden rounded-full bg-surface-2"
          >
            <div className={cn('h-full rounded-full transition-[width] duration-500 ease-out', tone?.bar ?? 'bg-accent-600')} style={{ width: `${percent}%` }} />
          </div>
          <div className="mt-auto flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-text-muted">
            <span>
              <span className="font-bold tabular-nums text-text">{percent}%</span> · {t.itemsOf(learned, total)}
            </span>
            {showsPace && (
              <span>{t.pace(formatRate(progress.neededPerDay, lang), formatRate(progress.pacePerDay, lang))}</span>
            )}
          </div>
        </>
      ) : (
        <p className="mt-auto text-xs text-text-muted">{t.noItems}</p>
      )}

      {/* Straight to the book at the target's first page, without opening
          the target (above the stretched link). */}
      {canContinue && (
        <Button
          size="sm"
          className="relative z-10 self-start"
          onClick={() => navigate(`/book/${encodeURIComponent(target.bookUid!)}?at=${target.fromPageIndex}`)}
        >
          <BookOpen className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
          {t.continue}
        </Button>
      )}
    </article>
  );
}

// The target dialog: a book, its first and last page (as printed), and how
// long (a number of days, weeks or months); it shows the date that makes.
// New, or `editing` a target: its pages and how long filled in, its book
// fixed (a target can't change book), the date counted from its start.
// Mount it afresh for each target edited (a `key`): it starts from them.
export function TargetDialog({ open, onClose, books, lang, editing }: {
  open: boolean;
  onClose: () => void;
  books: TargetBook[];
  lang: AppLang;
  editing?: LearningTarget;
}) {
  const t = COPY[lang];
  // What's asked, checked and saved (core's, shared with the mobile app).
  const form = usePlanForm({ books, editing, lang, onSaved: onClose });
  const { choices, book, fromText, toText, value, unit, due, problem, error, saving, reset } = form;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void form.save();
  };

  return (
    <Dialog.Root open={open} onOpenChange={next => { if (!next && !saving) { onClose(); reset(); } }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60" />
        <Dialog.Content
          className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-[420px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-border bg-surface p-6 shadow-e3 focus:outline-none"
        >
          <Dialog.Title className="text-[17px] font-bold text-text">{editing ? t.editTitle : t.dialogTitle}</Dialog.Title>
          <Dialog.Description className="mt-1 text-[13px] text-text-muted">{t.dialogText}</Dialog.Description>

          {choices.length === 0 ? (
            <p className="mt-5 text-[14px] text-text-muted">{t.noBooks}</p>
          ) : (
            <form onSubmit={submit} className="mt-5 flex flex-col gap-4">
              <Field label={t.book}>
                <select
                  className={inputClass}
                  disabled={!!editing}
                  value={book?.uid}
                  onChange={e => form.chooseBook(e.target.value)}
                >
                  {choices.map(choice => <option key={choice.uid} value={choice.uid}>{choice.title || choice.uid}</option>)}
                </select>
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label={t.fromPage}>
                  <input className={inputClass} inputMode="numeric" dir="ltr" value={fromText} onChange={e => form.setFrom(e.target.value)} />
                </Field>
                <Field label={t.toPage}>
                  <input className={inputClass} inputMode="numeric" dir="ltr" value={toText} onChange={e => form.setTo(e.target.value)} />
                </Field>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-text-muted">{t.finishWithin}</span>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex h-10 items-center rounded-lg border border-border bg-surface-2">
                    <button
                      type="button"
                      aria-label={t.less}
                      disabled={!form.canLess}
                      onClick={form.less}
                      className="flex h-10 w-10 items-center justify-center text-text disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" strokeWidth={2.25} />
                    </button>
                    <span className="min-w-6 text-center text-[15px] font-bold tabular-nums text-text" aria-live="polite">{value}</span>
                    <button
                      type="button"
                      aria-label={t.more}
                      disabled={!form.canMore}
                      onClick={form.more}
                      className="flex h-10 w-10 items-center justify-center text-text disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" strokeWidth={2.25} />
                    </button>
                  </div>
                  <Segmented
                    label={t.unit}
                    value={unit}
                    onChange={form.setUnit}
                    options={(['day', 'week', 'month'] as const).map(u => ({ value: u, label: t.units[u] }))}
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-lg bg-accent-50 px-4 py-3">
                <TargetIcon className="h-5 w-5 shrink-0 text-accent-600" strokeWidth={2} aria-hidden="true" />
                <div className="min-w-0 text-[13px]">
                  <p className="font-semibold text-text">{t.by(formatTargetDate(due, lang))}</p>
                  {form.pageCount !== undefined && <p className="text-text-muted">{t.pageCount(form.pageCount)}</p>}
                </div>
              </div>

              {(problem || error) && (
                <div role="alert" className="flex items-start gap-2 rounded-md bg-danger-bg px-3 py-2.5 text-xs text-danger">
                  <AlertCircle className="mt-px h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>{problem ?? `${t.createError}: ${error}`}</span>
                </div>
              )}

              <Button type="submit" size="lg" disabled={!form.canSave}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.25} aria-hidden="true" />}
                {saving ? (editing ? t.saving : t.creating) : editing ? t.save : t.create}
              </Button>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
