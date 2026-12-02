import type { ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AlertCircle, BookOpen, Check, ChevronLeft, ChevronRight, Minus, Plus, X } from 'lucide-react';
import type { AppLang } from '@edu-ai/core/lang';
import type { ScopeStep, ScopeSteps } from '@edu-ai/core/hooks/useScopeSteps';
import { gemFill } from '@edu-ai/core/api/bookDetails';
import { PLAN_WORDS } from '@edu-ai/core/lib/planWords';
import { PLAN_WIZARD_WORDS } from '@edu-ai/core/lib/planWizardWords';
import { scopeTags } from '@edu-ai/core/lib/scopeLines';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { cn } from '../../../lib/utils';
import { Chip } from '../Chip';
import { GemIcon } from '../GemIcon';
import { Cover, SailorCover } from '../home/Library';
import { RING, useSailor, useStepperClass } from './wizardStyle';
import { useLibraryIndex } from '@edu-ai/core/hooks/useLibraryIndex';
import { Flag } from '../../sailor/SeaMarks';
import { Loaded, Skeleton } from '../Loaded';
import { Notice } from '../Notice';
import { useSubjectInfo } from '../useSubjectInfo';
import { SubjectCard } from '../SubjectCard';

// The wizards' shared parts (docs/plan-wizard.md; the canvas's PlanScope*
// boards): the frame (Back, "step n of m", the step's title, ×; the
// progress; the step; the footer with what's picked so far and the next
// action) and the scope's four steps (subject, books, one book's sections or
// pages, topics), for the new-plan wizard (plan/PlanWizard) and the practice
// wizard (practice/PracticeWizard). What each step offers and does is core's
// (useScopeSteps); these draw it.

// The kids' theme «البحّار» (docs/kids-theme.md; the canvas's "Sailor ·
// practice and plan wizards"): the steps as a route, cards with the
// hairline, what's picked on the sea's tint with a round sea tick (never a
// ring), round steppers, taller softer buttons (helpers: ./wizardStyle).

// The kids' theme's subject stickers lean a little, each its own way.

const ROUND = 'flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-text transition-transform duration-100 hover:bg-surface-3 active:scale-97';

// The progress: a bar per step in groups (the type; the scope's four; the
// plan's or the session's own), a gap between groups and each group's name
// under it; done in the accent, the current one in ink, a skipped one
// hatched, ahead grey. Steps before where it starts count as done.
export type ProgressGroup = { label: string; steps: string[] };

export function WizardFrame({ lang, stepLine, title, canBack, onBack, groups, current, skipped, loading, error, onRetry, empty, footer, action, children }: {
  lang: AppLang;
  stepLine: string;
  title: string;
  canBack: boolean;
  onBack: () => void;
  groups: ProgressGroup[];
  current: string;
  skipped: readonly string[];
  loading: boolean;
  // Failed to load (Try again), or nothing to pick from (no books).
  error?: boolean;
  onRetry: () => void;
  empty?: boolean;
  footer: ReactNode;
  action: ReactNode;
  children: ReactNode;
}) {
  const t = PLAN_WIZARD_WORDS[lang];
  const p = PLAN_WORDS[lang];
  const Back = lang === 'ar' ? ChevronRight : ChevronLeft;
  const all = groups.flatMap(g => g.steps);
  const at = all.indexOf(current);
  const sailor = useSailor();
  const round = sailor ? cn(ROUND, 'size-11') : ROUND;
  return (
    <div className="flex min-h-full flex-col">
      <div className="sticky top-0 z-10 flex flex-col gap-3.5 bg-surface px-5 pb-3.5 pt-5 sm:px-5.5">
        <div className="flex items-center gap-3">
          {canBack ? (
            <button type="button" aria-label={t.back} onClick={onBack} className={round}><Back className="size-[18px]" strokeWidth={2.25} /></button>
          ) : (
            <span className={cn('shrink-0', sailor ? 'w-11' : 'w-10')} />
          )}
          <span className="flex min-w-0 flex-1 flex-col gap-px">
            <span className={cn('text-text-faint', sailor ? 'text-[13px]' : 'text-[12.5px]')}>{stepLine}</span>
            <Dialog.Title className="font-title text-[22px] font-semibold leading-8 text-text">{title}</Dialog.Title>
          </span>
          <Dialog.Close aria-label={p.close} className={round}>
            <X className="size-[18px]" strokeWidth={2.25} />
          </Dialog.Close>
        </div>
        {sailor ? <WizardRoute groups={groups} all={all} at={at} skipped={skipped} /> : (
        <div aria-hidden="true" className="flex gap-2.5">
          {groups.map(group => (
            <div key={group.label} className="flex flex-col gap-1.5" style={{ flex: group.steps.length }}>
              <div className="flex gap-1">
                {group.steps.map(step => {
                  const i = all.indexOf(step);
                  const hatched = skipped.includes(step);
                  return (
                    <span
                      key={step}
                      className={cn('h-[5px] flex-1 rounded-full', hatched ? undefined : i < at ? 'bg-accent' : i === at ? 'bg-primary' : 'bg-surface-3')}
                      style={hatched ? { background: 'repeating-linear-gradient(135deg, var(--color-surface-3) 0 4px, var(--color-surface) 4px 7px)' } : undefined}
                    />
                  );
                })}
              </div>
              <span className="truncate text-[11.5px] text-text-faint">{group.label}</span>
            </div>
          ))}
        </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 px-5 pb-4.5 pt-1 sm:px-5.5">
        <Loaded loading={loading} placeholder={<Skeleton className="h-60 bg-surface-2" />}>
          {error ? (
            <Notice text={t.loadError} action={{ label: t.retry, onClick: onRetry }} />
          ) : empty ? (
            <p className="text-[14.5px] text-text-muted">{t.noBooks}</p>
          ) : (
            children
          )}
        </Loaded>
      </div>

      <div className="sticky bottom-0 flex items-center gap-3.5 border-t border-surface-3 bg-surface px-5 pb-5 pt-3.5 sm:px-5.5">
        <span className={cn('flex min-w-0 flex-1 items-center gap-1.5 text-text-muted', sailor ? 'text-[15px] leading-[22px]' : 'text-[13.5px] leading-5')}>{footer}</span>
        {action}
      </div>
    </div>
  );
}

// The kids' theme's progress: the steps as a route, as the plan cards' and
// the session's (no boat here): done stops in the sea, a skipped one a small grey dot, ahead
// white rings; a pin at this step, the flag at the end; each group's name
// under its part.
function WizardRoute({ groups, all, at, skipped }: { groups: ProgressGroup[]; all: string[]; at: number; skipped: readonly string[] }) {
  const total = all.length;
  const here = (at + 0.5) / total;
  return (
    <div aria-hidden="true" className="flex flex-col gap-1 pe-2 ps-3.5">
      <div className="relative h-6">
        <span className="sailor-route-ahead absolute start-0 end-1.5 top-[11px]" />
        <span className="sailor-route-walked absolute start-0 top-[11px] transition-[width] duration-300" style={{ width: `${here * 100}%` }} />
        {all.map((step, i) => {
          if (i === at) return null;
          const where = { insetInlineStart: `calc(${((i + 0.5) / total) * 100}% - ${i < at && !skipped.includes(step) ? 6 : 4}px)` };
          if (skipped.includes(step)) return <span key={step} className="absolute top-2 size-2 rounded-full bg-border-strong" style={where} />;
          return i < at
            ? <span key={step} className="absolute top-1.5 size-3 rounded-full bg-[var(--sailor-sea)] shadow-[0_0_0_2.5px_var(--color-surface)]" style={where} />
            : <span key={step} className="sailor-route-stop absolute top-2 size-2 rounded-full bg-surface" style={where} />;
        })}
        {/* This step: a pin (white, the sea in its middle); the boat is the practice session's only (the user's call, 2026-11-16). */}
        <span className="absolute top-0.5 flex size-5 items-center justify-center rounded-full bg-surface shadow-[0_0_0_2px_var(--sailor-route),var(--sailor-shadow-sticker)] transition-[inset-inline-start] duration-300" style={{ insetInlineStart: `calc(${here * 100}% - 10px)` }}>
          <span className="size-2.5 rounded-full bg-[var(--sailor-sea)]" />
        </span>
        <span className="absolute -end-3.5 -top-0.5 ltr:-scale-x-100"><Flag /></span>
      </div>
      <div className="flex">
        {groups.map(group => <span key={group.label} className="min-w-0 truncate text-center text-[13px] text-text-faint" style={{ flex: group.steps.length }}>{group.label}</span>)}
      </div>
    </div>
  );
}

export function ScopeStepView({ wiz, step, lang }: { wiz: ScopeSteps; step: ScopeStep; lang: AppLang }) {
  switch (step) {
    case 'subject':
      return <SubjectStep wiz={wiz} lang={lang} />;
    case 'books':
      return <BooksStep wiz={wiz} lang={lang} />;
    case 'sections':
      return <SectionsStep wiz={wiz} lang={lang} />;
    case 'topics':
      return <TopicsStep wiz={wiz} lang={lang} />;
  }
}

// What it covers, on the last step: the subject, the books, the sections or
// pages, the topics when some are left out, then its items (and pages);
// Edit goes back to where the scope starts.
export function ScopeCard({ wiz, lang, onEdit }: { wiz: ScopeSteps; lang: AppLang; onEdit?: () => void }) {
  const info = useSubjectInfo(lang);
  // (Core's words: scopeTags.)
  const { tags, line } = scopeTags(wiz, lang, info.name);
  return <ScopeSummary lang={lang} tags={tags} line={line} onEdit={onEdit} />;
}

export function ScopeSummary({ lang, tags, line, onEdit }: { lang: AppLang; tags: string[]; line?: ReactNode; onEdit?: () => void }) {
  const t = PLAN_WIZARD_WORDS[lang];
  const sailor = useSailor();
  return (
    <div className={cn('flex flex-col gap-2 px-3.5 py-3', sailor ? 'sailor-start-quiz rounded-[22px]' : 'rounded-[18px] bg-surface-2')}>
      <span className="flex min-h-8 items-center justify-between">
        <span className={cn('font-semibold', sailor ? 'text-[13px]' : 'text-[12.5px] text-text-faint')}>{t.scope}</span>
        {onEdit && <button type="button" onClick={onEdit} className={cn('h-8 px-1 transition-opacity duration-100 active:opacity-70', sailor ? 'text-[15px] font-semibold underline underline-offset-4' : 'text-[13.5px] font-medium text-accent')}>{t.editScope}</button>}
      </span>
      <div className="flex flex-wrap gap-1.5">
        {tags.map((tag, i) => (
          <span key={i} dir={textDirection(tag)} className={cn('inline-flex items-center rounded-full bg-surface px-3 text-[13px] text-text', sailor ? 'h-8 font-medium' : 'h-7.5')}>{tag}</span>
        ))}
      </div>
      {line && <span className={cn('flex items-center gap-1.5', sailor ? 'text-[13px]' : 'text-[13.5px] text-text-muted')}><GemIcon size={14} /> {line}</span>}
    </div>
  );
}

export function Ask({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <p className={cn('leading-6 text-text-muted', useSailor() ? 'text-[15px]' : 'text-[14.5px]')}>{children}</p>
      {action}
    </div>
  );
}

export function LinkButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={cn('shrink-0 px-1 transition-opacity duration-100 active:opacity-70', useSailor() ? 'h-10 text-[15px] font-semibold text-[var(--sailor-sea-ink)]' : 'h-9 text-sm font-medium text-accent')}>
      {children}
    </button>
  );
}

// --- 1 · The subject ----------------------------------------------------------

export function SubjectStep({ wiz, lang }: { wiz: ScopeSteps; lang: AppLang }) {
  const t = PLAN_WIZARD_WORDS[lang];
  const sailor = useSailor();
  return (
    <>
      <Ask>{t.subjectAsk}</Ask>
      <div role="radiogroup" className="grid grid-cols-2 gap-2.5">
        {wiz.subjectRows.map((row, i) => {
          const on = row.subjectKey === wiz.subjectKey;
          return <SubjectCard key={row.subjectKey} subjectKey={row.subjectKey} learned={row.learned} index={i} lang={lang} on={on} mark={sailor ? <Tick state="on" /> : <Box state="on" />} onSelect={() => wiz.chooseSubject(row.subjectKey)} />;
        })}
      </div>
    </>
  );
}

// --- 2 · The books ------------------------------------------------------------

export function BooksStep({ wiz, lang }: { wiz: ScopeSteps; lang: AppLang }) {
  const t = PLAN_WIZARD_WORDS[lang];
  const sailor = useSailor();
  return (
    <>
      <Ask action={wiz.bookRows.length > 1 && !wiz.allBooksPicked && <LinkButton onClick={wiz.pickAllBooks}>{t.pickAll}</LinkButton>}>{t.booksAsk}</Ask>
      <div className="flex flex-col gap-2">
        {wiz.bookRows.map(book => (
          <button
            key={book.uid}
            type="button"
            role="checkbox"
            aria-checked={book.picked}
            onClick={() => wiz.toggleBook(book.uid)}
            className={cn('flex items-center gap-3 px-3 py-2.5 text-start transition-transform duration-100 active:scale-[0.99]', sailor ? cn('rounded-[20px]', book.picked ? 'bg-[var(--sailor-sea-tint)]' : cn('bg-surface', RING)) : cn('rounded-[18px]', book.picked ? 'bg-accent-tint' : 'bg-surface-2'))}
          >
            {sailor ? <RowCover uid={book.uid} title={book.title} url={book.thumbnailUrl} /> : <Cover url={book.thumbnailUrl} className="aspect-auto h-13 w-10 shrink-0 rounded-lg" />}
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span dir={textDirection(book.title)} className="text-[15px] font-semibold text-text">{book.title}</span>
              {/* Its pages, then its items with the knowledge gem (core's gemFill;
                  the words for screen readers). */}
              <span className={cn('flex items-center gap-1.5 text-text-muted tabular-nums', sailor ? 'text-[13px]' : 'text-[12.5px]')}>
                <span aria-hidden="true">{t.pagesCount(book.pages)} ·</span>
                <GemIcon size={14} fill={gemFill(book.learned, book.items)} />
                <span aria-hidden="true">{book.items}</span>
                <span className="sr-only">{t.bookMeta(book.pages, book.items)}</span>
              </span>
            </span>
            <Mark state={book.picked ? 'on' : 'off'} />
          </button>
        ))}
      </div>
    </>
  );
}

// --- 3 · One book's sections, or pages --------------------------------------------

export function SectionsStep({ wiz, lang }: { wiz: ScopeSteps; lang: AppLang }) {
  const t = PLAN_WIZARD_WORDS[lang];
  const info = useSubjectInfo(lang);
  const book = wiz.books[0];
  const sailor = useSailor();
  return (
    <>
      {/* Opened from the book: what's already chosen. */}
      {wiz.entry.from !== 'home' && book && (
        <div className="flex flex-wrap gap-1.5">
          {wiz.subjectKey && <Tag>{info.name(wiz.subjectKey)}</Tag>}
          <Tag><span dir={textDirection(book.book.title ?? '')}>{book.book.title}</span></Tag>
        </div>
      )}
      {wiz.pagesMode ? (
        <>
          <Ask>{t.pagesAsk}</Ask>
          {wiz.hasSections && <PagesSwitch wiz={wiz} lang={lang} />}
          <div className="flex gap-3">
            <PageField label={t.fromPage} value={wiz.fromShown} onChange={wiz.setFromText} onLess={() => wiz.stepPage('from', -1)} onMore={() => wiz.stepPage('from', 1)} canLess={wiz.canPageLess('from')} canMore={wiz.canPageMore('from')} lang={lang} />
            <PageField label={t.toPage} value={wiz.toShown} onChange={wiz.setToText} onLess={() => wiz.stepPage('to', -1)} onMore={() => wiz.stepPage('to', 1)} canLess={wiz.canPageLess('to')} canMore={wiz.canPageMore('to')} lang={lang} />
          </div>
          {wiz.pageProblem ? (
            <p role="alert" className="flex items-start gap-2 rounded-lg bg-danger-tint px-3 py-2.5 text-[13px] text-danger-ink">
              <AlertCircle className="mt-px size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              {wiz.pageProblem}
            </p>
          ) : wiz.pageSpan && (
            <p className={cn('flex items-center gap-2 px-3.5 py-3', sailor ? 'sailor-start-quiz rounded-[20px] text-[15px]' : 'rounded-2xl bg-accent-tint text-[14px] text-subject-violet-ink')}>
              <BookOpen className="size-[18px] shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>
                {t.pagesCount(wiz.pageSpan.pages)}
                {wiz.pageSpan.fromSection && wiz.pageSpan.toSection && ` · ${t.fromTo(wiz.pageSpan.fromSection, wiz.pageSpan.toSection)}`}
              </span>
            </p>
          )}
        </>
      ) : (
        <>
          <Ask>{t.sectionsAsk}</Ask>
          {/* (each row's press edge to edge, the card clipping its corners; the line between from where the text starts: the platforms' grouped lists; the user, 2026-11-30, every look, over a little room each side) */}
          <div className={cn('flex flex-col overflow-hidden bg-surface', sailor ? cn('rounded-3xl', RING) : 'rounded-[18px] shadow-[0_0_0_1px_var(--color-border)]')}>
            {wiz.sections.map((section, i) => {
              const on = wiz.sectionIndexes.includes(section.index);
              return (
                <button
                  key={section.index}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => wiz.toggleSection(section.index)}
                  className={cn('relative flex items-center gap-3 px-4.5 py-3 text-start transition-colors duration-100 active:bg-surface-2', i > 0 && cn("before:absolute before:end-0 before:start-[52px] before:top-0 before:h-px before:content-['']", sailor ? 'before:bg-[var(--color-card-ring)]' : 'before:bg-surface-3'))}
                >
                  <Mark state={on ? 'on' : 'off'} />
                  <span dir={textDirection(section.title)} className={cn('flex-1 text-text', sailor ? 'text-base' : 'text-[15px] font-semibold')}>{section.title}</span>
                  <span className="shrink-0 text-[13px] text-text-faint tabular-nums">{t.pageRange(section.fromPage, section.toPage)}</span>
                </button>
              );
            })}
          </div>
          <PagesSwitch wiz={wiz} lang={lang} />
        </>
      )}
    </>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="inline-flex h-8 items-center rounded-full bg-surface-2 px-3 text-xs font-medium text-text">{children}</span>;
}

function PagesSwitch({ wiz, lang }: { wiz: ScopeSteps; lang: AppLang }) {
  const t = PLAN_WIZARD_WORDS[lang];
  const on = wiz.pagesMode;
  const sailor = useSailor();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => wiz.setPagesMode(!on)}
      className={cn('flex items-center gap-3 px-3.5 py-3 text-start transition-transform duration-100 active:scale-[0.99]', sailor ? cn('rounded-[20px] bg-surface', RING) : 'rounded-2xl bg-surface-2')}
    >
      <span className="flex flex-1 flex-col gap-px">
        <span className={cn('font-semibold text-text', sailor ? 'text-[15px]' : 'text-[14.5px]')}>{t.byPages}</span>
        <span className={cn('text-text-muted', sailor ? 'text-[13px]' : 'text-[12.5px]')}>{t.byPagesLine}</span>
      </span>
      <span aria-hidden="true" className={cn('relative h-6.5 w-11 shrink-0 rounded-full transition-colors duration-150', on ? (sailor ? 'bg-[var(--sailor-sea)]' : 'bg-primary') : 'bg-border-strong')}>
        <span className={cn('absolute top-[3px] size-5 rounded-full bg-surface transition-[inset-inline-start] duration-150', on ? 'start-[21px]' : 'start-[3px]')} />
      </span>
    </button>
  );
}

function PageField({ label, value, onChange, onLess, onMore, canLess, canMore, lang }: {
  label: string;
  value: string;
  onChange: (text: string) => void;
  onLess: () => void;
  onMore: () => void;
  canLess: boolean;
  canMore: boolean;
  lang: AppLang;
}) {
  const t = PLAN_WIZARD_WORDS[lang];
  const box = useStepperClass();
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1.5">
      <span className="text-[13px] font-medium text-text-muted">{label}</span>
      <span className={box}>
        <StepButton label={t.less} disabled={!canLess} onClick={onLess}><Minus className="size-4" strokeWidth={2.25} /></StepButton>
        <input
          inputMode="numeric"
          dir="ltr"
          value={value}
          onChange={e => onChange(e.target.value)}
          className="h-10 w-full min-w-0 flex-1 rounded-lg bg-transparent text-center font-title text-[22px] font-semibold tabular-nums text-text outline-none focus:bg-surface/60"
        />
        <StepButton label={t.more} disabled={!canMore} onClick={onMore}><Plus className="size-4" strokeWidth={2.25} /></StepButton>
      </span>
    </label>
  );
}

export function StepButton({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn('flex shrink-0 items-center justify-center transition-transform duration-100 active:scale-97 disabled:opacity-40', useSailor() ? 'sailor-start-quiz size-11 rounded-full' : 'size-10 rounded-xl bg-surface text-text')}
    >
      {children}
    </button>
  );
}

// --- 4 · The topics -----------------------------------------------------------

export function TopicsStep({ wiz, lang }: { wiz: ScopeSteps; lang: AppLang }) {
  const t = PLAN_WIZARD_WORDS[lang];
  const sailor = useSailor();
  if (!wiz.topicGroups.length) return <Ask>{t.noTopics}</Ask>;
  return (
    <>
      <Ask action={!wiz.allTopicsPicked && <LinkButton onClick={wiz.pickAllTopics}>{t.pickAll}</LinkButton>}>{t.topicsAsk}</Ask>
      <div className={cn('flex flex-col', sailor && cn('rounded-3xl bg-surface px-3.5 [&>*:first-child]:border-t-0', RING))}>
        {wiz.topicGroups.map(group => {
          const state = wiz.groupState(group);
          const title = group.title || t.otherTopics;
          return (
            <div key={group.key} className="flex flex-col gap-2.5 border-t border-surface-3 py-3">
              <button
                type="button"
                role="checkbox"
                aria-checked={state === 'part' ? 'mixed' : state === 'on'}
                onClick={() => wiz.toggleGroup(group)}
                className="flex min-h-8 items-center gap-2.5 text-start"
              >
                <Mark state={state} />
                <span dir={textDirection(title)} className={cn('flex-1 font-semibold text-text', sailor ? 'text-base' : 'text-[15px]')}>{title}</span>
                <span className={cn('tabular-nums text-text-faint', sailor ? 'text-[13px]' : 'text-xs')}>{t.pickedOf(wiz.groupCount(group), group.topics.length)}</span>
              </button>
              <div className={cn('flex flex-wrap gap-1.5', sailor ? 'ps-[38px]' : 'ps-8')}>
                {group.topics.map(entry => sailor ? (
                  // The kids' theme: picked on the sea's tint, else white with the hairline.
                  <button
                    key={entry.topic.uid}
                    type="button"
                    aria-pressed={wiz.isPicked(group.bookUid, entry.topic.uid)}
                    onClick={() => wiz.toggleTopic(group.bookUid, entry.topic.uid)}
                    className={cn('inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[15px] font-medium transition-transform duration-100 active:scale-97', wiz.isPicked(group.bookUid, entry.topic.uid) ? 'sailor-start-quiz' : cn('bg-surface text-text-muted', RING))}
                  >
                    <GemIcon size={14} fill={gemFill(entry.learned, entry.count)} />
                    {entry.topic.translated?.[lang]?.name || entry.topic.name}
                    <span className="tabular-nums opacity-70">{entry.count}</span>
                  </button>
                ) : (
                  <Chip
                    key={entry.topic.uid}
                    small
                    on={wiz.isPicked(group.bookUid, entry.topic.uid)}
                    onClick={() => wiz.toggleTopic(group.bookUid, entry.topic.uid)}
                    // The topic with its knowledge gem (core's gemFill: outline, half, full).
                    label={<span className="inline-flex items-center gap-1.5"><GemIcon size={14} fill={gemFill(entry.learned, entry.count)} />{entry.topic.translated?.[lang]?.name || entry.topic.name}</span>}
                    count={entry.count}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {wiz.noTopicsPicked && <p aria-live="polite" className="px-1 text-[13px] text-text-muted">{t.noneLeft}</p>}
    </>
  );
}

export function Box({ state }: { state: 'on' | 'part' | 'off' }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-[22px] shrink-0 items-center justify-center rounded-[7px]',
        state === 'off' ? 'shadow-[inset_0_0_0_1.5px_var(--color-border-strong)]' : 'bg-primary text-primary-foreground',
      )}
    >
      {state === 'on' && <Check className="size-[15px]" strokeWidth={2.75} />}
      {state === 'part' && <Minus className="size-[15px]" strokeWidth={2.75} />}
    </span>
  );
}


// The picked mark: H's box, or the kids' theme's round tick.
export function Mark({ state }: { state: 'on' | 'part' | 'off' }) {
  return useSailor() ? <Tick state={state} /> : <Box state={state} />;
}

// The kids' theme's: a round sea bubble with a tick (or a dash for some),
// an empty ring when not picked; `ink`: in the main colour (on a subject's tint).
export function Tick({ state, ink = false }: { state: 'on' | 'part' | 'off'; ink?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-7 shrink-0 items-center justify-center rounded-full',
        state === 'off' ? 'shadow-[inset_0_0_0_2px_var(--color-border-strong)]' : ink ? 'bg-primary text-primary-foreground' : 'bg-[var(--sailor-sea)] text-white',
      )}
    >
      {state === 'on' && <Check className="size-4" strokeWidth={3} />}
      {state === 'part' && <Minus className="size-4" strokeWidth={3} />}
    </span>
  );
}

// A book row's cover in the kids' theme: the library's (its colour by its place there), small and tilted.
function RowCover({ uid, title, url }: { uid: string; title: string; url?: string }) {
  const index = useLibraryIndex(uid);
  return <SailorCover uid={uid} title={title} url={url} index={index} bare className="w-11 shrink-0 rounded-[10px] border-2 p-1 aspect-[3/4]" />;
}
