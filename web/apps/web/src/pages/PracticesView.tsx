import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, Plus } from 'lucide-react';
import type { PracticeKind } from '@edu-ai/core/api/practice';
import { usePracticeList } from '@edu-ai/core/hooks/usePracticeList';
import { usePracticeName } from '@edu-ai/core/hooks/usePracticeName';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/h/Button';
import { Segmented } from '../components/h/Chip';
import { Loaded, Skeleton } from '../components/h/Loaded';
import { Notice } from '../components/h/Notice';
import { SectionHeader } from '../components/h/SectionHeader';
import { CarryOnCard, RecentRow } from '../components/h/home/PracticeSection';
import { openPracticeStart } from '../components/h/practice/practiceStart';
import { getAppLang } from '../lib/appLanguage';
import { goBack } from '../lib/goBack';
import { useAppStyle } from '../lib/appStyle';
import { cn } from '../lib/utils';

const KINDS: (PracticeKind | undefined)[] = [undefined, 'quiz', 'flashcards'];
// The kinds' switch (All, quizzes, cards): hidden for now (the user, 2026-11-30), every session shown; kept in code.
const SHOW_KINDS = false;

// Every practice session (docs/practice.md, See all my practice; the
// phone's app/practices), from home's «عرض كل التمارين»: all, quizzes or
// cards; those not finished as home's cards, then the completed as rows,
// newest first, a page at a time (Show more). Core's usePracticeList.
// `archive`: the sessions older than a month (/practices/archive; the user, 2026-11-30), the page's own list being the
// month's (core's usePracticeList), a row at its end to the archive.
export default function PracticesView({ archive = false }: { archive?: boolean }) {
  const navigate = useNavigate();
  const lang = getAppLang();
  const t = PRACTICE_WORDS[lang];
  const [kind, setKind] = useState<PracticeKind>();
  const list = usePracticeList({ kind, lang, archive });
  const whatOf = usePracticeName(lang);
  const { load } = list;
  const empty = load.status === 'ready' && !list.unfinished.length && !list.completed.length;
  // The kids' theme «البحّار» (docs/kids-theme.md; the canvas's "Sailor · all
  // my practice"): the sky's tint at the top; the kinds as one switch (the
  // chosen a raised white pill, never a ring); the lists' cards with the hairline. H takes the same layout (the user,
  // 2026-11-26): one switch for the kinds, the compact carry-on cards, the rounder list, Show more a round button.
  const sailor = useAppStyle() === 'sailor';
  return (
    <div className={cn('flex min-h-dvh flex-col bg-bg', sailor && 'sailor-sky-page')}>
      <PageHeader title={archive ? t.archive : t.myPractice} onBack={() => goBack(navigate, archive ? '/practices' : '/')} wide />
      <main className="mx-auto flex w-full max-w-[834px] flex-1 flex-col gap-2.5 px-3.5 pb-28 pt-2 sm:gap-3.5 sm:px-8">
        {!archive && <div className="flex items-center justify-between gap-3">
          {!SHOW_KINDS ? <span /> : sailor ? (
            <div role="radiogroup" className="flex flex-1 gap-1 rounded-full bg-surface-3 p-1 sm:max-w-[420px]">
              {KINDS.map(value => (
                <button
                  key={value ?? 'all'}
                  type="button"
                  role="radio"
                  aria-checked={value === kind}
                  onClick={() => setKind(value)}
                  className={cn('h-10 flex-1 rounded-full text-[15px] font-semibold transition-[transform,background-color] duration-100 active:scale-97', value === kind ? 'bg-surface text-text shadow-[var(--sailor-shadow-sticker)]' : 'text-text-muted')}
                >
                  {value ? t.kinds[value].name : t.allKinds}
                </button>
              ))}
            </div>
          ) : (
            // H (the user, 2026-11-26: Sailor's layout here, in H's look): the kinds as H's segmented track across
            // the row, as Sailor's one switch, not three chips
            <div className="flex-1 sm:max-w-[420px]">
              <Segmented onPage value={kind ?? 'all'} onChange={value => setKind(value === 'all' ? undefined : value as PracticeKind)} options={KINDS.map(value => ({ value: value ?? 'all', label: value ? t.kinds[value].name : t.allKinds }))} />
            </div>
          )}
          <button type="button" aria-label={t.practiceLabel(t.everything)} onClick={() => openPracticeStart({ from: 'home' })} className={cn('flex shrink-0 items-center justify-center rounded-full bg-surface text-text transition-transform duration-100 active:scale-97', sailor ? 'size-11 shadow-[0_0_0_1px_var(--color-card-ring)]' : 'size-10')}>
            <Plus className="size-5" strokeWidth={2.25} />
          </button>
        </div>}
        <Loaded loading={load.status === 'loading'} placeholder={<div className="flex flex-col gap-3.5"><Skeleton className="h-24" /><Skeleton className="h-60" /></div>}>
          {load.status === 'error' ? (
            <Notice text={load.message} action={{ label: t.tryAgain, onClick: list.retry }} />
          ) : empty && archive ? (
            <Notice text={t.archiveEmpty} />
          ) : empty ? (
            kind ? <Notice text={t.noneOfKind} /> : (
              <div className="flex flex-col items-start gap-3 rounded-2xl bg-surface p-4.5">
                <p className="text-base font-semibold text-text">{t.emptyTitle}</p>
                <p className="text-[13px] leading-5 text-text-muted">{t.emptyText}</p>
                <Button className="mt-1" onClick={() => openPracticeStart({ from: 'home' })}>{t.practice}</Button>
              </div>
            )
          ) : (
            <div className="flex flex-col gap-2.5 sm:gap-3.5">
              {list.unfinished.length > 0 && (
                <section className="flex flex-col gap-2.5">
                  <SectionHeader title={t.notFinished} />
                  <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3.5">
                    {list.unfinished.map(session => <CarryOnCard key={session.uid} session={session} what={whatOf(session)} lang={lang} />)}
                  </div>
                </section>
              )}
              {list.completed.length > 0 && (
                <section className="flex flex-col gap-2.5">
                  <SectionHeader title={t.completed} />
                  <div className={cn('overflow-hidden rounded-3xl bg-surface', sailor && 'shadow-[0_0_0_1px_var(--color-card-ring)]')}>
                    {list.completed.map((session, i) => <RecentRow key={session.uid} session={session} what={whatOf(session)} lang={lang} first={i === 0} />)}
                  </div>
                </section>
              )}
              {load.status === 'ready' && !!load.next && <Button variant="tonal" className={cn('h-11 self-center rounded-full bg-surface', sailor && 'shadow-[0_0_0_1px_var(--color-card-ring)]')} loading={load.loadingMore} onClick={list.loadMore}>{t.showMore}</Button>}
              {load.status === 'ready' && !!load.moreError && <Notice text={load.moreError} action={{ label: t.tryAgain, onClick: list.loadMore }} />}
            </div>
          )}
          {/* the archive: the sessions older than a month, at the list's end */}
          {list.hasArchive && (
            <Link to="/practices/archive" className={cn('mt-2.5 flex min-h-12 items-center justify-between gap-2 rounded-3xl bg-surface px-4.5 text-[14px] font-semibold text-text transition-colors duration-100 active:bg-surface-2 sm:mt-3.5', sailor && 'shadow-[0_0_0_1px_var(--color-card-ring)]')}>
              {t.archiveLink}
              <ChevronRight className="size-[18px] text-text-muted rtl:-scale-x-100" strokeWidth={2} />
            </Link>
          )}
        </Loaded>
      </main>
    </div>
  );
}
