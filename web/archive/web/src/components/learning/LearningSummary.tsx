import { Link } from 'react-router-dom';
import { COMPANION_WORDS } from '@edu-ai/core/lib/companionWords';
import { ChevronRight, Route, Sparkles } from 'lucide-react';
import type { AppLang } from '../../lib/appLanguage';
import { useLearningHistory, useLearningProgress, type LearningProgress } from '@edu-ai/core/api/learning';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { formatDay, subjectName } from '../../lib/learningLabels';
import { useSubjects } from '@edu-ai/core/api/subjects';
import { LEARNING_WORDS, userSubjects } from '@edu-ai/core/lib/learningWords';
import { cn } from '../../lib/utils';
import { JourneyBars, WeekCard } from './LearningCards';
import { TargetsSection, type TargetBook } from './Targets';
import { SubjectIcon } from './SubjectIcon';

const COPY = {
  en: {
    title: 'My learning',
    seeAll: 'See all',
    subjects: 'Subjects',
    learned: 'learned',
    topics: (n: number) => (n === 1 ? '1 topic' : `${n} topics`),
    journey: 'Your journey',
    total: (n: number) => `${n} learned in all`,
    started: 'Your journey started this week: each week you learn shows here.',
    startedOn: (date: string) => `Your journey started the week of ${date}: each week you learn shows here.`,
    emptyTitle: 'Your learning shows here',
    emptyText: COMPANION_WORDS.en.learningEmpty,
    loadError: 'Could not load your learning',
    retry: 'Try again',
  },
  ar: {
    title: 'تعلم',
    seeAll: 'عرض الكل',
    subjects: 'المواد',
    learned: 'تعلّمت',
    topics: (n: number) => `${n} ${n === 1 ? 'موضوع' : n === 2 ? 'موضوعان' : n <= 10 ? 'مواضيع' : 'موضوعاً'}`,
    journey: 'رحلتك',
    total: (n: number) => `تعلّمت ${n} إجمالاً`,
    started: 'بدأت رحلتك هذا الأسبوع: كل أسبوع تتعلّم فيه يظهر هنا.',
    startedOn: (date: string) => `بدأت رحلتك أسبوع ${date}: كل أسبوع تتعلّم فيه يظهر هنا.`,
    emptyTitle: 'هنا يظهر ما تتعلّمه',
    emptyText: COMPANION_WORDS.ar.learningEmpty,
    loadError: 'تعذّر تحميل تقدّمك',
    retry: 'حاول مجدداً',
  },
} as const;

const CARD = 'rounded-lg bg-surface shadow-card';


// The home page's "My learning": the week and streak, the journey, the
// subjects, and the targets (which say where to go on, so there's no
// separate Continue).
// Loads in the background (cached between visits); a first load shows a
// placeholder of the same size, paced so it doesn't flicker.
// `books`: the library's, for the targets (their pages' printed numbers).
export function LearningSummary({ lang, books }: { lang: AppLang; books: TargetBook[] }) {
  const t = COPY[lang];
  const progress = useLearningProgress();
  const history = useLearningHistory('week');
  const data = progress.data;
  const phase = useLoadingPlaceholder(progress.loading && !data);

  if (!data) {
    if (phase !== 'hidden') {
      return (
        <section aria-busy="true" className={cn('mb-10 transition-opacity duration-180', phase === 'leaving' && 'opacity-0')}>
          <div className="mb-4 h-6 w-32 animate-pulse rounded-md bg-surface-2" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="h-[212px] animate-pulse rounded-xl bg-surface-2" />
            <div className="hidden h-[212px] animate-pulse rounded-lg bg-surface-2 sm:block" />
            <div className="hidden h-[212px] animate-pulse rounded-lg bg-surface-2 lg:block" />
          </div>
        </section>
      );
    }
    if (progress.error) {
      return (
        <section className="mb-10">
          <div className={cn(CARD, 'flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-[14px] text-text-muted')}>
            <span role="alert">{t.loadError}: {errorMessage(progress.error, lang)}</span>
            <button type="button" onClick={progress.reload} className="text-[13px] font-semibold text-accent-600 hover:text-accent-700">
              {t.retry}
            </button>
          </div>
        </section>
      );
    }
    return null;
  }

  const nothingYet = data.learned === 0;
  const activeWeeks = history.data?.buckets.filter(b => b.learned > 0) ?? [];
  const lastWeek = history.data?.buckets[history.data.buckets.length - 1];

  return (
    <section className="mb-10" aria-labelledby="learning-title">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 id="learning-title" className="text-[26px] font-bold text-text">{t.title}</h2>
        {!nothingYet && (
          <Link to="/learning" className="inline-flex items-center gap-1 py-2 text-[13px] font-semibold text-accent-600 hover:text-accent-700">
            {t.seeAll}
            <ChevronRight className="h-4 w-4 rtl:-scale-x-100" strokeWidth={2.25} aria-hidden="true" />
          </Link>
        )}
      </div>

      {nothingYet ? (
        <div className={cn(CARD, 'flex items-start gap-4 p-5')}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent-50 text-accent-600">
            <Sparkles className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-text">{t.emptyTitle}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-text-muted">{t.emptyText}</p>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Link to={`/learning?period=${encodeURIComponent(data.week.start)}`} className="block transition-transform duration-150 active:scale-[0.99]">
              <WeekCard progress={data} lang={lang} className="h-full" />
            </Link>

            {/* The journey beside the week: learned per week, the last 8, as
                the learning page's chart (its counts above the bars). */}
            <Link
              to="/learning"
              className={cn(CARD, 'flex flex-col gap-4 p-5 transition-shadow duration-200 hover:shadow-card-hover')}
            >
              <span className="flex items-start justify-between gap-3">
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-[15px] font-bold text-text">{t.journey}</span>
                  <span className="text-xs text-text-muted">{t.total(history.data?.total ?? data.learned)}</span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-text-faint rtl:-scale-x-100" strokeWidth={2} aria-hidden="true" />
              </span>
              {/* With fewer than 2 weeks of learning the chart says little
                  (one bar among stubs): a line instead, until there's more. */}
              {history.data && (activeWeeks.length >= 2 ? (
                <div className="mt-auto" aria-hidden="true">
                  <JourneyBars history={history.data} granularity="week" lang={lang} />
                </div>
              ) : (
                // Centred in the card (as tall as the week beside it), with
                // an icon, rather than a box at its foot.
                <span className="flex flex-1 flex-col items-center justify-center gap-3 px-2 py-4 text-center">
                  <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-50 text-accent-600">
                    <Route className="h-5 w-5" strokeWidth={2} />
                  </span>
                  <span className="max-w-[260px] text-[13.5px] leading-relaxed text-text-muted">
                    {activeWeeks[0] && activeWeeks[0].start !== lastWeek?.start
                      ? t.startedOn(formatDay(activeWeeks[0].start, lang))
                      : t.started}
                  </span>
                </span>
              ))}
            </Link>
          </div>

          <SubjectCards progress={data.subjects} lang={lang} />
        </>
      )}

      <TargetsSection lang={lang} books={books} />
    </section>
  );
}

// The learner's subjects (listSubjects, core's userSubjects: every one,
// learned in or not) as compact cards, the most learned first, each opening
// its page: its icon on its colour, its name and topics (or not started),
// and what was learned. Shown once the list is back, so it isn't reshuffled
// as it comes.
function SubjectCards({ progress, lang }: { progress: LearningProgress['subjects']; lang: AppLang }) {
  const t = COPY[lang];
  const listed = useSubjects();
  const subjects = userSubjects(listed, progress);
  if (listed.status === 'loading' || subjects.length === 0) return null;
  return (
    <section className="mt-8" aria-labelledby="subjects-title">
      <div className="mb-3 flex items-center justify-between gap-4">
        <h3 id="subjects-title" className="text-[17px] font-bold text-text">{t.subjects}</h3>
        <Link to="/subjects" className="inline-flex items-center gap-1 py-2 text-[13px] font-semibold text-accent-600 hover:text-accent-700">
          {t.seeAll}
          <ChevronRight className="h-4 w-4 rtl:-scale-x-100" strokeWidth={2.25} aria-hidden="true" />
        </Link>
      </div>
      {/* Compact rows: the icon at the start, the name and its topics, the
          count at the end; 1 across on a phone, 2 then 3 wider. */}
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {subjects.map(subject => {
          const name = subjectName(subject.subjectKey, lang, listed);
          return (
            <li key={subject.subjectKey}>
              <Link
                to={`/subjects/${encodeURIComponent(subject.subjectKey)}`}
                className={cn(CARD, 'flex min-h-[72px] items-center gap-3.5 px-4 py-3 transition-[box-shadow,transform] duration-200 hover:shadow-card-hover active:scale-[0.99]')}
              >
                <SubjectIcon subjectKey={subject.subjectKey} size={44} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-[15px] font-bold text-text">{name}</span>
                  <span className="text-xs text-text-muted">{subject.learned > 0 ? t.topics(subject.topics) : LEARNING_WORDS[lang].notStarted}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end leading-tight">
                  <span className="text-[22px] font-extrabold tabular-nums text-text">{subject.learned}</span>
                  <span className="text-[11px] text-text-muted">{t.learned}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
