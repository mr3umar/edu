import { useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, BookOpen, ChevronRight, Loader2, Minus, Plus, Target as TargetIcon } from 'lucide-react';
import type { AppLang } from '../../lib/appLanguage';
import {
  createTarget,
  updateTarget,
  targetDueAt,
  useTargets,
  type LearningTarget,
  type TargetBookInfo,
  type TargetDurationUnit,
  type TargetStatus,
} from '../../api/learning';
import { useLearnerUid } from '../../api/knowledge';
import { errorMessage } from '../../api/rest/apiError';
import { Button } from '../ui/button';
import { Field, inputClass } from '../ui/field';
import { cn } from '../../lib/utils';
import { Segmented } from './LearningCards';
import { TargetSheet } from './TargetSheet';
import { STATUS_TONE, formatRate, formatTargetDate, pageLabel, targetCounts, targetStatus } from '../../lib/targetLabels';

// A book as the targets need it: its pages' printed numbers (`index`), to
// show a target's page range and to turn the numbers typed into positions.
export type TargetBook = TargetBookInfo;

const COPY = {
  en: {
    title: 'My targets',
    newTarget: 'New target',
    emptyTitle: 'Set yourself a target',
    emptyText: 'Choose pages of a book and when to finish them: you see here whether you’re on track.',
    status: { ahead: 'Ahead', onTrack: 'On track', behind: 'Behind', overdue: 'Overdue', done: 'Done' } as Record<TargetStatus, string>,
    pages: (from: string, to: string) => (from === to ? `Page ${from}` : `Pages ${from}–${to}`),
    daysLeft: (n: number) => (n <= 0 ? 'Due today' : n === 1 ? '1 day left' : `${n} days left`),
    finished: (date: string) => `Finished ${date}`,
    wasDue: (date: string) => `Was due ${date}`,
    itemsOf: (learned: number, total: number) => `${learned} of ${total} items`,
    pace: (needed: string, pace: string) => `Needs ${needed} a day · you do ${pace}`,
    noItems: 'No items found on these pages yet',
    remove: 'Remove target',
    options: 'Target options',
    removeTitle: 'Remove this target?',
    removeText: (title: string) => `Your target for “${title}” will be removed. What you learned stays.`,
    removeConfirm: 'Remove',
    cancel: 'Cancel',
    removeError: 'Could not remove the target',
    loadError: 'Could not load your targets',
    retry: 'Try again',
    // The dialog
    dialogTitle: 'New target',
    dialogText: 'Learn what’s on a range of pages by a date.',
    book: 'Book',
    noBooks: 'Add a book to your library first.',
    fromPage: 'From page',
    toPage: 'To page',
    finishWithin: 'Finish within',
    less: 'Less',
    more: 'More',
    units: { day: 'Days', week: 'Weeks', month: 'Months' } as Record<TargetDurationUnit, string>,
    unit: 'Unit',
    by: (date: string) => `Finish by ${date}`,
    pageCount: (n: number) => (n === 1 ? '1 page' : `${n} pages`),
    noPage: (n: string) => `This book has no page ${n}.`,
    badRange: 'The first page comes after the last one.',
    create: 'Set target',
    creating: 'Setting…',
    createError: 'Could not set the target',
    editTitle: 'Edit target',
    save: 'Save',
    saving: 'Saving…',
    open: (title: string) => `Open target: ${title}`,
    continue: 'Continue',
  },
  ar: {
    title: 'أهدافي',
    newTarget: 'هدف جديد',
    emptyTitle: 'ضع لنفسك هدفاً',
    emptyText: 'اختر صفحات من كتاب وموعد إنهائها: ترى هنا إن كنت على المسار.',
    status: { ahead: 'متقدّم', onTrack: 'على المسار', behind: 'متأخر', overdue: 'فات موعده', done: 'مكتمل' } as Record<TargetStatus, string>,
    pages: (from: string, to: string) => (from === to ? `صفحة ${from}` : `الصفحات ${from}–${to}`),
    daysLeft: (n: number) => (n <= 0 ? 'موعده اليوم' : n === 1 ? 'بقي يوم' : n === 2 ? 'بقي يومان' : n <= 10 ? `بقيت ${n} أيام` : `بقي ${n} يوماً`),
    finished: (date: string) => `اكتمل ${date}`,
    wasDue: (date: string) => `كان موعده ${date}`,
    itemsOf: (learned: number, total: number) => `${learned} من ${total}`,
    pace: (needed: string, pace: string) => `المطلوب ${needed} يومياً · معدّلك ${pace}`,
    noItems: 'لم يُعثر على ما يُتعلَّم في هذه الصفحات بعد',
    remove: 'حذف الهدف',
    options: 'خيارات الهدف',
    removeTitle: 'حذف هذا الهدف؟',
    removeText: (title: string) => `سيُحذف هدفك في «${title}». ما تعلّمته يبقى.`,
    removeConfirm: 'حذف',
    cancel: 'إلغاء',
    removeError: 'تعذّر حذف الهدف',
    loadError: 'تعذّر تحميل أهدافك',
    retry: 'حاول مجدداً',
    dialogTitle: 'هدف جديد',
    dialogText: 'تعلّم ما في مجموعة من الصفحات قبل موعد تحدّده.',
    book: 'الكتاب',
    noBooks: 'أضف كتاباً إلى مكتبتك أولاً.',
    fromPage: 'من صفحة',
    toPage: 'إلى صفحة',
    finishWithin: 'أنهِه خلال',
    less: 'أقل',
    more: 'أكثر',
    units: { day: 'أيام', week: 'أسابيع', month: 'أشهر' } as Record<TargetDurationUnit, string>,
    unit: 'الوحدة',
    by: (date: string) => `ينتهي في ${date}`,
    pageCount: (n: number) => (n === 1 ? 'صفحة واحدة' : n === 2 ? 'صفحتان' : n <= 10 ? `${n} صفحات` : `${n} صفحة`),
    noPage: (n: string) => `لا توجد صفحة ${n} في هذا الكتاب.`,
    badRange: 'الصفحة الأولى بعد الأخيرة.',
    create: 'حدّد الهدف',
    creating: 'جارٍ التحديد…',
    createError: 'تعذّر تحديد الهدف',
    editTitle: 'تعديل الهدف',
    save: 'حفظ',
    saving: 'جارٍ الحفظ…',
    open: (title: string) => `فتح الهدف: ${title}`,
    continue: 'تابع',
  },
} as const;

type Copy = (typeof COPY)[AppLang];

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
            {t.newTarget}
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
            {t.newTarget}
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
  const status = targetStatus(target);
  const tone = status ? STATUS_TONE[status] ?? STATUS_TONE.onTrack : undefined;
  const { learned, total, percent } = targetCounts(target);
  const from = pageLabel(book, target.fromPageIndex);
  const to = pageLabel(book, target.toPageIndex);

  const navigate = useNavigate();
  const canContinue = !!target.bookUid && target.fromPageIndex !== undefined;

  const when = status === 'done'
    ? t.finished(formatTargetDate(target.completedAt ?? target.dueAt, lang))
    : status === 'overdue'
      ? t.wasDue(formatTargetDate(target.dueAt, lang))
      : t.daysLeft(target.daysLeft);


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
            {status !== 'done' && status !== 'overdue' && (
              <span>{t.pace(formatRate(progress.neededPerDay, lang), formatRate(progress.pacePerDay, lang))}</span>
            )}
          </div>
        </>
      ) : (
        <p className="mt-auto text-xs text-text-muted">{t.noItems}</p>
      )}

      {/* Straight to the book at the target's first page, without opening
          the target (above the stretched link). */}
      {canContinue && status !== 'done' && (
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
  const profileUid = useLearnerUid();
  const choices = (editing ? (editing.book ? [editing.book] : []) : books).filter(book => book.pages?.length);
  const editPages = editing?.book?.pages;
  const [bookUid, setBookUid] = useState<string>();
  const [from, setFrom] = useState(() => (editing?.fromPageIndex !== undefined && editPages?.[editing.fromPageIndex] ? String(editPages[editing.fromPageIndex].index) : ''));
  const [to, setTo] = useState(() => (editing?.toPageIndex !== undefined && editPages?.[editing.toPageIndex] ? String(editPages[editing.toPageIndex].index) : ''));
  const [value, setValue] = useState(editing?.duration.value ?? 2);
  const [unit, setUnit] = useState<TargetDurationUnit>(editing?.duration.unit ?? 'week');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  const book = choices.find(b => b.uid === bookUid) ?? choices[0];
  const pages = book?.pages ?? [];
  const firstLabel = pages.length ? String(pages[0].index) : '';
  const lastLabel = pages.length ? String(pages[pages.length - 1].index) : '';
  const fromText = from || firstLabel;
  const toText = to || lastLabel;
  const fromIndex = pages.findIndex(p => String(p.index) === fromText.trim());
  const toIndex = pages.findIndex(p => String(p.index) === toText.trim());
  const problem = !book
    ? undefined
    : fromIndex < 0
      ? t.noPage(fromText)
      : toIndex < 0
        ? t.noPage(toText)
        : fromIndex > toIndex
          ? t.badRange
          : undefined;
  const due = targetDueAt(editing ? new Date(editing.startAt) : new Date(), value, unit);

  const reset = () => {
    if (editing) return;
    setBookUid(undefined);
    setFrom('');
    setTo('');
    setValue(2);
    setUnit('week');
    setError(undefined);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!book || !profileUid || problem || saving) return;
    setSaving(true);
    setError(undefined);
    try {
      const range = { fromPageIndex: fromIndex, toPageIndex: toIndex, duration: { value, unit } };
      if (editing) await updateTarget(editing, range);
      else await createTarget(profileUid, { bookUid: book.uid, ...range });
      onClose();
      reset();
    } catch (err) {
      setError(errorMessage(err, lang));
    } finally {
      setSaving(false);
    }
  };

  const max = unit === 'day' ? 90 : unit === 'week' ? 26 : 12;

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
                  onChange={e => {
                    setBookUid(e.target.value);
                    setFrom('');
                    setTo('');
                  }}
                >
                  {choices.map(choice => <option key={choice.uid} value={choice.uid}>{choice.title || choice.uid}</option>)}
                </select>
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label={t.fromPage}>
                  <input className={inputClass} inputMode="numeric" dir="ltr" value={fromText} onChange={e => setFrom(e.target.value)} />
                </Field>
                <Field label={t.toPage}>
                  <input className={inputClass} inputMode="numeric" dir="ltr" value={toText} onChange={e => setTo(e.target.value)} />
                </Field>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-text-muted">{t.finishWithin}</span>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex h-10 items-center rounded-lg border border-border bg-surface-2">
                    <button
                      type="button"
                      aria-label={t.less}
                      disabled={value <= 1}
                      onClick={() => setValue(v => Math.max(1, v - 1))}
                      className="flex h-10 w-10 items-center justify-center text-text disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" strokeWidth={2.25} />
                    </button>
                    <span className="min-w-6 text-center text-[15px] font-bold tabular-nums text-text" aria-live="polite">{value}</span>
                    <button
                      type="button"
                      aria-label={t.more}
                      disabled={value >= max}
                      onClick={() => setValue(v => Math.min(max, v + 1))}
                      className="flex h-10 w-10 items-center justify-center text-text disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" strokeWidth={2.25} />
                    </button>
                  </div>
                  <Segmented
                    label={t.unit}
                    value={unit}
                    onChange={next => {
                      setUnit(next);
                      setValue(v => Math.min(v, next === 'day' ? 90 : next === 'week' ? 26 : 12));
                    }}
                    options={(['day', 'week', 'month'] as const).map(u => ({ value: u, label: t.units[u] }))}
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-lg bg-accent-50 px-4 py-3">
                <TargetIcon className="h-5 w-5 shrink-0 text-accent-600" strokeWidth={2} aria-hidden="true" />
                <div className="min-w-0 text-[13px]">
                  <p className="font-semibold text-text">{t.by(formatTargetDate(due, lang))}</p>
                  {!problem && <p className="text-text-muted">{t.pageCount(toIndex - fromIndex + 1)}</p>}
                </div>
              </div>

              {(problem || error) && (
                <div role="alert" className="flex items-start gap-2 rounded-md bg-danger-bg px-3 py-2.5 text-xs text-danger">
                  <AlertCircle className="mt-px h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>{problem ?? `${t.createError}: ${error}`}</span>
                </div>
              )}

              <Button type="submit" size="lg" disabled={!!problem || saving || !profileUid}>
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
