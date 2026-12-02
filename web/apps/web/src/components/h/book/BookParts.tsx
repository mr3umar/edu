import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { AlertCircle, BookOpen, ChevronDown, ChevronRight, CircleHelp, Flag, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { gemFill, levelCounts, sectionCounts, type BookDetails, type BookSection } from '@edu-ai/core/api/bookDetails';
import { useBookPlans, useBookPractices } from '@edu-ai/core/api/learning';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { useSectionFold } from '@edu-ai/core/hooks/useSectionFold';
import type { AppLang } from '@edu-ai/core/lang';
import { BOOK_WORDS } from '@edu-ai/core/lib/bookWords';
import { LIBRARY_WORDS } from '@edu-ai/core/lib/libraryWords';
import { PLAN_WORDS, planPlace } from '@edu-ai/core/lib/planWords';
import { contentDirection, textDirection } from '@edu-ai/core/lib/textDirection';
import { PlanWizard } from '../plan/PlanWizard';
import type { TargetBook } from '../../learning/Targets';
import { Button } from '../Button';
import { GemIcon } from '../GemIcon';
import { cn } from '../../../lib/utils';
import { Field, fieldClass } from '../Field';
import { Cover, SailorCover } from '../home/Library';
import { PlanCard, PlanRow } from '../home/Plans';
import { PracticeSection } from '../home/PracticeSection';
import { Loaded, Skeleton } from '../Loaded';
import { Notice } from '../Notice';
import { SectionHeader } from '../SectionHeader';
import { openPracticeStart } from '../practice/practiceStart';
import { SmallDialog } from './BookDialogs';
import { Fraction } from '../Fraction';
import { useAppStyle } from '../../../lib/appStyle';
import { useLibraryIndex } from '@edu-ai/core/hooks/useLibraryIndex';
import { planNatures, planSeas } from '@edu-ai/core/lib/sailorPlanLayers';

// The book page's parts (docs/book-details.md; the canvas's BookDetails
// artboard), drawn in look H. What they show is core's (api/bookDetails,
// useBookPlans, useBookPractices); they only draw it.

// --- The header card ---------------------------------------------------------

// New plan and Practise in the book's header: hidden (the user, 2026-11-30: practice is the page's own section now);
// kept in code. With Open alone, the foot is one row: Open, then what's learned (HeroFoot).
const BOOK_NEW_PLAN = false;
const BOOK_PRACTISE = false;
const BOOK_OPEN_ALONE = !BOOK_NEW_PLAN && !BOOK_PRACTISE;

// The book's knowledge in its header (the user, 2026-11-30, in place of the learned panel and its bar): a link to its
// items, the gem and a line of how many are learned (medium or high): «تعلّمت ١٣ معلومة في هذا الكتاب».
function KnowledgeLink({ details, lang, short = false }: { details: BookDetails; lang: AppLang; short?: boolean }) {
  const t = BOOK_WORDS[lang];
  const sailor = useAppStyle() === 'sailor';
  const counts = levelCounts(details.items);
  const learned = counts.high + counts.medium;
  return (
    <Link
      to={`/books/${encodeURIComponent(details.book.uid)}/items`}
      className={cn('flex min-h-12 min-w-0 items-center gap-2.5 px-4 text-[15px] font-semibold text-text transition-transform duration-100 active:scale-[0.98]', short && 'flex-1', sailor ? 'sailor-learned rounded-[20px]' : 'rounded-[18px] bg-surface-2 hover:bg-surface-3')}
    >
      <GemIcon size={sailor ? 22 : 20} />
      <span className="min-w-0 flex-1 truncate tabular-nums">{short ? t.learnedHere(learned) : t.learnedInBook(learned)}</span>
      <ChevronRight className="size-4 shrink-0 text-text-muted rtl:-scale-x-100" strokeWidth={2.25} aria-hidden="true" />
    </Link>
  );
}

// The header's foot with Open alone (the user, 2026-12-01: the canvas's "Book header" B, the two swapped): Open first
// (the main action, its own width), then what's learned in the book, short, taking the rest of the row.
function HeroFoot({ details, lang }: { details: BookDetails; lang: AppLang }) {
  const t = BOOK_WORDS[lang];
  const book = details.book;
  return (
    <div className="flex gap-2">
      <Link to={`/book/${encodeURIComponent(book.uid)}`} className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-[18px] bg-primary px-5 text-[15px] font-semibold text-primary-foreground transition-transform duration-100 active:scale-97">
        <BookOpen className="size-[18px] shrink-0" strokeWidth={2} aria-hidden="true" />
        {t.openBook}
      </Link>
      <KnowledgeLink details={details} lang={lang} short />
    </div>
  );
}

// The cover, the title and subtitle, its pages; the Book knowledge link (its
// items, how many collected); Open (the reader, at its start until reading positions ship:
// specs/book-details.d.ts, 4) and Practise (the start sheet on this book).
export function BookHero({ details, lang }: { details: BookDetails; lang: AppLang }) {
  const t = BOOK_WORDS[lang];
  const { book } = details;
  const title = book.title ?? '';
  const [creating, setCreating] = useState(false);
  const sailor = useAppStyle() === 'sailor';
  const coverIndex = useLibraryIndex(book.uid);
  if (sailor) {
    // The kids' theme «البحّار» (docs/kids-theme.md; the canvas's "Sailor ·
    // book page"): the library's cover (its colour, the sticker), the title,
    // subtitle and pages beside it; the learned panel on the sea's tint under
    // them, the whole card wide; Practise on the sea's tint, New plan on
    // sand, Open the main one, in one row.
    const tonal = 'inline-flex h-13 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[18px] px-2 text-[15px] font-semibold transition-transform duration-100 active:scale-97';
    return (
      <section className="flex flex-col gap-3.5 rounded-[28px] bg-surface p-4 shadow-[0_0_0_1px_var(--color-card-ring)] sm:p-5">
        <div className="flex items-stretch gap-4 sm:gap-5">
          <SailorCover uid={book.uid} title={title} url={book.thumbnailUrl} index={coverIndex} small className="w-26 shrink-0 self-start sm:w-33" />
          <div className="flex min-w-0 flex-1 flex-col gap-1 pt-1.5">
            <h1 dir={contentDirection(title, book)} className="font-title text-[22px] font-semibold leading-snug text-text sm:text-[26px]">{title}</h1>
            {book.subtitle?.trim() && <p dir={contentDirection(book.subtitle, book)} className="text-[15px] leading-6 text-text-muted">{book.subtitle.trim()}</p>}
            {!!book.pages?.length && <p className="text-[13px] tabular-nums text-text-faint">{t.pages(book.pages.length)}</p>}
          </div>
        </div>
        {BOOK_OPEN_ALONE ? <HeroFoot details={details} lang={lang} /> : <KnowledgeLink details={details} lang={lang} />}
        {!BOOK_OPEN_ALONE && <div className="flex gap-2 sm:gap-2.5">
          {BOOK_PRACTISE && <button type="button" onClick={() => openPracticeStart({ from: 'book', bookUid: book.uid })} className={cn(tonal, 'sailor-start-quiz')}>
            <CircleHelp className="size-[18px] shrink-0" strokeWidth={2} aria-hidden="true" />
            <span className="truncate">{t.practise}</span>
          </button>}
          {BOOK_NEW_PLAN && <button type="button" onClick={() => setCreating(true)} className={cn(tonal, 'sailor-start-cards')}>
            <Flag className="size-[18px] shrink-0" strokeWidth={2} aria-hidden="true" />
            <span className="truncate">{PLAN_WORDS[lang].newPlan}</span>
          </button>}
          <Link to={`/book/${encodeURIComponent(book.uid)}`} className={cn(tonal, 'flex-[1.15] bg-primary text-primary-foreground')}>
            <BookOpen className="size-[18px] shrink-0" strokeWidth={2} aria-hidden="true" />
            <span className="truncate">{t.openBook}</span>
          </Link>
        </div>}
        <PlanWizard open={creating} entry={{ from: 'book', bookUid: book.uid }} lang={lang} onClose={() => setCreating(false)} />
      </section>
    );
  }
  return (
    // The cover beside the text; the three buttons in one row under the text
    // (on a phone across the whole card: the text column is too narrow).
    <section className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-3.5 rounded-[28px] bg-surface p-4 sm:gap-x-5.5 sm:gap-y-2.5 sm:p-5">
      <Cover url={book.thumbnailUrl} className="aspect-[132/184] w-24 self-start rounded-2xl sm:row-span-2 sm:w-33" />
      <div className="flex min-w-0 flex-col gap-2.5">
        <h1 dir={contentDirection(title, book)} className="font-title text-[22px] font-semibold leading-snug text-text sm:text-[26px]">{title}</h1>
        {book.subtitle?.trim() && <p dir={contentDirection(book.subtitle, book)} className="-mt-1 text-[15px] leading-6 text-text-muted">{book.subtitle.trim()}</p>}
        {!BOOK_OPEN_ALONE && <KnowledgeLink details={details} lang={lang} />}
      </div>
      {/* (Open alone: the foot row, across the card on a phone, in the title's column wider) */}
      {BOOK_OPEN_ALONE && <div className="col-span-2 self-end sm:col-span-1 sm:col-start-2"><HeroFoot details={details} lang={lang} /></div>}
      {/* Practise, New plan (both hidden for now), then Open (the main one, last): equal, one row. */}
      {!BOOK_OPEN_ALONE && <div className={cn('col-span-2 grid gap-2 self-end sm:col-span-1 sm:col-start-2 sm:gap-2.5', BOOK_NEW_PLAN && BOOK_PRACTISE ? 'grid-cols-3' : 'grid-cols-2')}>
        {BOOK_PRACTISE && <button type="button" onClick={() => openPracticeStart({ from: 'book', bookUid: book.uid })} className="inline-flex h-13 min-w-0 items-center justify-center gap-1.5 rounded-[18px] px-2 text-sm font-semibold transition-transform duration-100 active:scale-97 sm:gap-2 sm:text-[15px] bg-surface-2 text-text hover:bg-surface-3">
          <CircleHelp className="size-4 shrink-0 sm:size-[18px]" strokeWidth={2} aria-hidden="true" />
          <span className="truncate">{t.practise}</span>
        </button>}
        {BOOK_NEW_PLAN && <button type="button" onClick={() => setCreating(true)} className="inline-flex h-13 min-w-0 items-center justify-center gap-1.5 rounded-[18px] px-2 text-sm font-semibold transition-transform duration-100 active:scale-97 sm:gap-2 sm:text-[15px] bg-surface-2 text-text hover:bg-surface-3">
          <Flag className="size-4 shrink-0 sm:size-[18px]" strokeWidth={2} aria-hidden="true" />
          <span className="truncate">{PLAN_WORDS[lang].newPlan}</span>
        </button>}
        <Link to={`/book/${encodeURIComponent(book.uid)}`} className="inline-flex h-13 min-w-0 items-center justify-center gap-1.5 rounded-[18px] px-2 text-sm font-semibold transition-transform duration-100 active:scale-97 sm:gap-2 sm:text-[15px] bg-primary text-primary-foreground">
          <BookOpen className="size-4 shrink-0 sm:size-[18px]" strokeWidth={2} aria-hidden="true" />
          <span className="truncate">{t.openBook}</span>
        </Link>
      </div>}
      <PlanWizard open={creating} entry={{ from: 'book', bookUid: book.uid }} lang={lang} onClose={() => setCreating(false)} />
    </section>
  );
}

// --- The ⋯ menu: Rename, Remove ------------------------------------------------

export function BookMenu({ lang, onRename, onRemove }: { lang: AppLang; onRename: () => void; onRemove: () => void }) {
  const t = BOOK_WORDS[lang];
  const lib = LIBRARY_WORDS[lang];
  return (
    <DropdownMenu.Root dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={t.options}
          className="flex size-11 items-center justify-center rounded-full bg-surface text-text shadow-[0_0_0_1px_var(--color-card-ring)] transition-transform duration-100 active:scale-97"
        >
          <MoreHorizontal className="size-5" strokeWidth={2} />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} className="z-50 w-56 rounded-[18px] bg-surface p-1.5 shadow-[var(--shadow-floating)]">
          <DropdownMenu.Item onSelect={onRename} className="flex h-11 cursor-pointer items-center gap-2.5 rounded-xl px-3 text-[15px] text-text outline-none data-[highlighted]:bg-surface-2">
            <Pencil className="size-[18px]" strokeWidth={2} />
            {t.rename}
          </DropdownMenu.Item>
          <DropdownMenu.Item onSelect={onRemove} className="flex h-11 cursor-pointer items-center gap-2.5 rounded-xl px-3 text-[15px] text-danger-ink outline-none data-[highlighted]:bg-danger-tint">
            <Trash2 className="size-[18px]" strokeWidth={2} />
            {lib.removeBook}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

// Rename: the name field (the current title), Cancel and Save (core's
// useBookRename does the saving; empty can't be saved).
export function RenameDialog({ open, title, lang, saving, error, onCancel, onSave }: {
  open: boolean;
  title: string;
  lang: AppLang;
  saving: boolean;
  error?: string;
  onCancel: () => void;
  onSave: (title: string) => void;
}) {
  const t = BOOK_WORDS[lang];
  const [value, setValue] = useState(title);
  // A fresh field each time it opens.
  const [openedFor, setOpenedFor] = useState<string>();
  if (open && openedFor !== title) {
    setOpenedFor(title);
    setValue(title);
  }
  if (!open && openedFor !== undefined) setOpenedFor(undefined);
  const empty = !value.trim();
  return (
    <SmallDialog open={open} onOpenChange={next => !next && !saving && onCancel()} blocking={saving} lang={lang}>
      <form
        className="flex flex-col gap-4"
        onSubmit={event => {
          event.preventDefault();
          if (!empty) onSave(value);
        }}
      >
        <Dialog.Title className="font-title text-[22px] font-semibold text-text">{t.renameTitle}</Dialog.Title>
        <Dialog.Description className="sr-only">{t.nameLabel}</Dialog.Description>
        <Field label={t.nameLabel}>
          <input
            autoFocus
            value={value}
            onChange={event => setValue(event.target.value)}
            dir={textDirection(value || title)}
            disabled={saving}
            className={fieldClass}
          />
        </Field>
        {error && (
          <p role="alert" className="flex items-start gap-2 rounded-lg bg-danger-tint px-3 py-2.5 text-xs text-danger-ink">
            <AlertCircle className="mt-px size-4 shrink-0" strokeWidth={2} />
            <span>{error}</span>
          </p>
        )}
        <div className="flex gap-2">
          <Button variant="tonal" className="flex-1" onClick={onCancel} disabled={saving}>{t.cancel}</Button>
          <Button type="submit" className="flex-1" loading={saving} disabled={empty}>{t.save}</Button>
        </div>
      </form>
    </SmallDialog>
  );
}

// --- خططي: this book's plans ---------------------------------------------------

// Home's plan cards narrowed to the book, each headed by what it covers in the book (its sections or topics; the
// book's title would repeat the page's), else the plan's name: no page range on the cards (the user, 2026-11-25);
// hidden when the book has none.
// New plan is in the header card, so none here.
export function BookPlans({ book, lang }: { book: TargetBook; lang: AppLang }) {
  const t = PLAN_WORDS[lang];
  const b = BOOK_WORDS[lang];
  const plans = useBookPlans(book.uid);
  const navigate = useNavigate();
  const withBook = useMemo(() => plans.data?.map(plan => (plan.book || plan.scope.books.length > 1 ? plan : { ...plan, book })), [plans.data, book]);
  const coversOf = (plan: NonNullable<typeof withBook>[number]) => planPlace(plan, lang, { pages: false });
  // The kids' theme: the cards' pictures differ along the list (as home's).
  const uids = useMemo(() => (withBook ?? []).map(plan => plan.uid), [withBook]);
  const seas = useMemo(() => planSeas(uids), [uids]);
  const natures = useMemo(() => planNatures(uids), [uids]);

  // Shown only with plans in it (none, or still loading: nothing at all);
  // a failed load says so.
  if (!withBook?.length && !plans.error) return null;
  return (
    <section aria-label={t.title} className="flex flex-col gap-2.5 sm:gap-3.5">
      <SectionHeader title={t.title} subtitle={b.plansLine} />
      <Loaded loading={plans.loading && !plans.data} placeholder={<PlanRow single={false}><Skeleton className="h-[132px] rounded-3xl" /><Skeleton className="h-[132px] rounded-3xl" /></PlanRow>}>
        {withBook ? (
          // One row to swipe, both looks (as home's).
          <PlanRow single={withBook.length === 1}>
            {withBook.map((plan, i) => <PlanCard key={plan.uid} target={plan} lang={lang} title={coversOf(plan)} seaAt={seas[i]} nature={natures[i]} onOpen={() => navigate(`/plans/${encodeURIComponent(plan.uid)}`)} />)}
          </PlanRow>
        ) : (
          !!plans.error && <Notice text={errorMessage(plans.error, lang)} action={{ label: b.retry, onClick: plans.reload }} />
        )}
      </Loaded>
    </section>
  );
}

// --- تماريني: this book's practice --------------------------------------------

// Sessions to carry on (home's cards) beside the last ended ones (rows) and
// the row to every session; hidden when the book has none. Practise is in the
// header card, so none here.
export function BookPractice({ bookUid, lang }: { bookUid: string; lang: AppLang }) {
  const practices = useBookPractices(bookUid);
  // Home's section, moved here (the user, 2026-11-30): the rings of this book's sessions, then a card to start each type
  // on this book; shown at once (the start cards need no list; waiting, the contents came first and were pushed down
  // as it loaded, the user 2026-11-30).
  return <PracticeSection lang={lang} practices={practices} entry={{ from: 'book', bookUid }} subtitle={BOOK_WORDS[lang].practiceLine} />;
}

// --- الأقسام: the sections ------------------------------------------------------

// The book's sections in one card, a divider between them: each its title
// (the title font) with its learned of all and gem and its pages, a pill
// that opens the book at the section's start; under it its sub-sections as
// indented lines. No topics (2026-11-13, the user's call, both apps: the
// book page and the reader's contents; topics are on the items page). A
// section's sub-sections fold, however many (core's useSectionFold): its
// title, with a chevron after it, opens them, sliding open.
// `onOpenPage`: a section's pages open there (the reader's contents: turns
// its page) instead of opening the reader. `bare`: no heading of its own
// (the reader's popover has its title).
export function BookSections({ details, lang, onOpenPage, bare = false }: { details: BookDetails; lang: AppLang; onOpenPage?: (pageIndex: number) => void; bare?: boolean }) {
  const t = BOOK_WORDS[lang];
  const bookUid = details.book.uid;
  const fold = useSectionFold(details);
  const sailor = useAppStyle() === 'sailor';
  if (details.sections.length === 0) return <Notice text={t.noTopics} />;
  // The kids' theme, on the book's page (the reader's contents keep the list).
  if (sailor && !bare) return <SailorSectionRoute details={details} lang={lang} />;
  const anyFolds = details.sections.some(section => fold.foldable(section));
  return (
    <section aria-label={t.sections} className="@container flex flex-col gap-3.5">
      {!bare && <h2 className="mt-2.5 px-1 font-title text-[22px] font-semibold text-text">{t.sections}</h2>}
      {/* One card, a section after another with a divider between them
          (the contents read as one list, not a stack of cards). */}
      <div className="flex flex-col divide-y divide-border rounded-3xl bg-surface px-4 sm:px-4.5">
        {details.sections.map(section => (
          // Its parts spaced by their own margins (not the card's gap): a
          // closed fold takes no room at all. Close lines: a list of sections.
          <div key={`s${section.index}`} className="flex flex-col py-2.5">
            <SectionHead
              section={section}
              bookUid={bookUid}
              lang={lang}
              onOpenPage={onOpenPage}
              fold={fold.foldable(section) ? { open: fold.isOpen(section), onToggle: () => fold.toggle(section) } : undefined}
              chevronRoom={anyFolds && !fold.foldable(section)}
            />
            {!!section.children?.length && (fold.foldable(section) ? (
              <Fold open={fold.isOpen(section)}><div className="pt-2"><SubSections section={section} bookUid={bookUid} lang={lang} onOpenPage={onOpenPage} /></div></Fold>
            ) : (
              <div className="pt-2"><SubSections section={section} bookUid={bookUid} lang={lang} onOpenPage={onOpenPage} /></div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

// The kids' theme «البحّار»'s contents (docs/kids-theme.md; the user's pick,
// 2026-11-16, idea 2 on the canvas's "Sailor · book page"; its numbered stops down a dotted route dropped, 2026-11-30,
// the user: the titles get the width): each section its name, its
// sub-sections as one line, learned of all, and its pages, a pill that opens
// the book there. Its title, the learned count right under it, then its sub-sections as the standard look's (indented
// rows with their pages; folding as there, the title with a chevron opening them: the user, 2026-11-20).
function SailorSectionRoute({ details, lang }: { details: BookDetails; lang: AppLang }) {
  const t = BOOK_WORDS[lang];
  const bookUid = details.book.uid;
  const fold = useSectionFold(details);
  return (
    <section aria-label={t.sections} className="flex flex-col gap-3.5">
      <h2 className="mt-2.5 px-1 font-title text-[20px] font-semibold text-text">{t.sections}</h2>
      <ol className="flex flex-col rounded-3xl bg-surface px-4 py-1.5 shadow-[0_0_0_1px_var(--color-card-ring)]">
        {details.sections.map(section => {
          const counts = sectionCounts(section);
          const pages = section.fromPage ? t.pageRange(section.fromPage, section.toPage) : undefined;
          const folds = fold.foldable(section), open = fold.isOpen(section), hasChildren = !!section.children?.length;
          return (
            // (no route or numbered stops any more, Sailor 1 & 2: their room given to the titles; the user, 2026-11-30)
            <li key={`s${section.index}`} className="relative flex items-start py-2.5">
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                {/* its title and its pages on one line, the pages at the column's end, lined up with its sub-sections' */}
                <span className="flex min-h-9 items-center justify-between gap-3">
                  {folds ? (
                    <h3 className="min-w-0 font-body! text-base font-normal text-text">
                      <button type="button" aria-expanded={open}
                        aria-label={`${open ? t.hideSection(section.title) : t.showSection(section.title)} (${t.subSections(section.children?.length ?? 0)})`}
                        onClick={() => fold.toggle(section)}
                        className="-mx-1.5 inline-flex min-h-8 items-center gap-1.5 rounded-xl px-1.5 text-start transition-[transform,background-color] duration-100 hover:bg-surface-2 active:scale-[0.98]">
                        <ChevronDown className={cn('size-[18px] shrink-0 text-text-muted transition-transform duration-200 ease-[var(--ease-enter)] motion-reduce:transition-none', open && 'rotate-180')} strokeWidth={2.25} aria-hidden="true" />
                        <span dir={textDirection(section.title)}>{section.title}</span>
                      </button>
                    </h3>
                  ) : (
                    <span role="heading" aria-level={3} dir={textDirection(section.title)} className="text-base text-text">{section.title}</span>
                  )}
                  {pages && (section.startIndex !== undefined ? (
                    <Link
                      to={`/book/${encodeURIComponent(bookUid)}?at=${section.startIndex}`}
                      aria-label={t.openSection(section.title, pages)}
                      className="sailor-start-quiz inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold tabular-nums transition-transform duration-100 active:scale-97"
                    >
                      <BookOpen className="size-4" strokeWidth={2} aria-hidden="true" />
                      {pages}
                    </Link>
                  ) : (
                    <span className="shrink-0 text-[13px] tabular-nums text-text-faint">{pages}</span>
                  ))}
                </span>
                {counts.total > 0 && (
                  <span aria-label={`${t.learned} ${counts.learned} ${t.learnedOf(counts.total)}`} className="flex items-center gap-1 text-[13px] tabular-nums text-text-muted">
                    <GemIcon size={14} fill={gemFill(counts.learned, counts.total)} />
                    <span aria-hidden="true">{counts.learned} {t.ofTotal(counts.total)}</span>
                  </span>
                )}
                {/* its sub-sections, as the standard look's: folding with the title, or always shown */}
                {hasChildren && (folds ? (
                  <Fold open={open}><div className="pt-1.5"><SubSections section={section} bookUid={bookUid} lang={lang} /></div></Fold>
                ) : (
                  <div className="pt-1.5"><SubSections section={section} bookUid={bookUid} lang={lang} /></div>
                ))}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

// Its sub-sections as indented lines (title, pages); their topics are in the
// section's one set of cards below.
function SubSections({ section, bookUid, lang, onOpenPage }: { section: BookSection; bookUid: string; lang: AppLang; onOpenPage?: (pageIndex: number) => void }) {
  return (
    <ul className="flex flex-col ps-4">
      {(section.children ?? []).map((child, i) => (
        <li key={`c${child.index}`} className={i > 0 ? 'border-t border-surface-3' : undefined}>
          <div className="py-2">
            <SectionHead section={child} bookUid={bookUid} lang={lang} child onOpenPage={onOpenPage} />
          </div>
        </li>
      ))}
    </ul>
  );
}

// The folding part: it slides open (its rows from none to its height) and
// fades in; closed, out of the tab order and hidden from screen readers.
function Fold({ open, children }: { open: boolean; children: React.ReactNode }) {
  return (
    <div
      inert={!open}
      className={cn(
        'grid transition-[grid-template-rows,opacity] duration-200 ease-[var(--ease-enter)] motion-reduce:transition-none',
        open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
      )}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

// A section's heading: its title (the text font, regular: a row of the list,
// not a title, 2026-11-13; a child's a step smaller and muted) and its pages, a
// pill that opens the book at its first page. `fold`: its sub-sections fold,
// so the title is the button that opens and closes them, a chevron before
// it (its leading edge) turning as they open (pressed, a slight scale, never a ring).
function SectionHead({ section, bookUid, lang, child = false, fold, onOpenPage, chevronRoom = false }: {
  section: BookSection;
  bookUid: string;
  lang: AppLang;
  child?: boolean;
  onOpenPage?: (pageIndex: number) => void;
  fold?: { open: boolean; onToggle: () => void };
  // Some sections in the card fold (their chevron leads): keep its room, so the titles line up.
  chevronRoom?: boolean;
}) {
  const t = BOOK_WORDS[lang];
  const pages = section.fromPage ? t.pageRange(section.fromPage, section.toPage) : undefined;
  const title = <span dir={textDirection(section.title)}>{section.title}</span>;
  // A main section's learned of all and its gem, as a topic's row shows
  // them (core's sectionCounts: its topics', its children's included).
  const counts = !child ? sectionCounts(section) : undefined;
  return (
    <div className="flex items-center justify-between gap-3">
      {fold ? (
        // (font-body! over the headings' title font, styles.css: these are rows of a list.)
        <h3 className="min-w-0 font-body! text-base font-normal text-text">
          <button
            type="button"
            aria-expanded={fold.open}
            aria-label={`${fold.open ? t.hideSection(section.title) : t.showSection(section.title)} (${t.subSections(section.children?.length ?? 0)})`}
            onClick={fold.onToggle}
            className="-mx-1.5 inline-flex min-h-11 items-center gap-2 rounded-xl px-1.5 text-start transition-[transform,background-color] duration-100 hover:bg-surface-2 active:scale-[0.98]"
          >
            {/* The chevron on the leading edge, before the title. */}
            <ChevronDown className={cn('size-[18px] shrink-0 text-text-muted transition-transform duration-200 ease-[var(--ease-enter)] motion-reduce:transition-none', fold.open && 'rotate-180')} strokeWidth={2.25} aria-hidden="true" />
            {title}
          </button>
        </h3>
      ) : (
        // Lined up with its folding neighbours' titles (`chevronRoom`: their chevron's room kept).
        // The same box as a folding one's (its 44 row, the name centred in it), without the button.
        <h3 dir={textDirection(section.title)} className={cn(child ? 'min-w-0 font-body! text-[15px] font-normal text-text-muted' : 'flex min-h-11 min-w-0 items-center font-body! text-base font-normal text-text', chevronRoom && 'ps-[26px]')}>{section.title}</h3>
      )}
      <div className="flex shrink-0 items-center gap-2.5">
      {counts && counts.total > 0 && (
        <span aria-label={`${t.learned} ${counts.learned} ${t.learnedOf(counts.total)}`} className="flex shrink-0 items-center gap-1 text-[13px]">
          <Fraction value={counts.learned} total={counts.total} valueClass="font-semibold text-text" totalClass="text-text-faint" />
          <GemIcon size={16} fill={gemFill(counts.learned, counts.total)} />
        </span>
      )}
      {pages && (section.startIndex !== undefined ? (() => {
        const pill = `inline-flex shrink-0 items-center gap-1.5 rounded-full bg-surface-2 font-medium tabular-nums text-text transition-transform duration-100 hover:bg-surface-3 active:scale-97 ${child ? 'h-8 px-2.5 text-xs' : 'h-9 px-3 text-[13px]'}`;
        const inner = (
          <>
            <BookOpen className={child ? 'size-3.5 text-text-muted' : 'size-4 text-text-muted'} strokeWidth={2} aria-hidden="true" />
            {pages}
          </>
        );
        const startIndex = section.startIndex;
        return onOpenPage ? (
          <button type="button" onClick={() => onOpenPage(startIndex)} aria-label={t.openSection(section.title, pages)} className={pill}>{inner}</button>
        ) : (
          <Link to={`/book/${encodeURIComponent(bookUid)}?at=${startIndex}`} aria-label={t.openSection(section.title, pages)} className={pill}>{inner}</Link>
        );
      })() : (
        <span className="shrink-0 text-[13px] tabular-nums text-text-faint">{pages}</span>
      ))}
      </div>
    </div>
  );
}
