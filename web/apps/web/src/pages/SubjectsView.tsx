import { useEffect } from 'react';
import { COMPANION_WORDS } from '@edu-ai/core/lib/companionWords';
import { LEARNING_WORDS, userSubjects } from '@edu-ai/core/lib/learningWords';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/ui/button';
import { useLearningProgress } from '@edu-ai/core/api/learning';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { getAppLang } from '../lib/appLanguage';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { subjectName } from '../lib/learningLabels';
import { useSubjects } from '@edu-ai/core/api/subjects';
import { cn } from '../lib/utils';
import { SubjectIcon } from '../components/learning/SubjectIcon';


const CARD = 'rounded-lg bg-surface shadow-card';

// Every subject of the learner (listSubjects), learned in or not, the most
// learned first, each opening its page (its topics and items).
export default function SubjectsView() {
  const navigate = useNavigate();
  const lang = getAppLang();
  const listed = useSubjects();
  const t = LEARNING_WORDS[lang];
  const progress = useLearningProgress();
  const phase = useLoadingPlaceholder((progress.loading && !progress.data) || listed.status === 'loading');
  const subjects = userSubjects(listed, progress.data?.subjects);

  useEffect(() => {
    document.title = t.subjectsTitle;
  }, [t.subjectsTitle]);

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <PageHeader title={t.subjectsTitle} onBack={() => navigate('/')} wide />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {!progress.data || listed.status === 'loading' ? (
          phase !== 'hidden' ? (
            <div aria-busy="true" className={cn('grid grid-cols-1 gap-4 transition-opacity duration-180 sm:grid-cols-2', phase === 'leaving' && 'opacity-0')}>
              {[0, 1, 2, 3].map(i => <div key={i} className="h-24 animate-pulse rounded-lg bg-surface-2" />)}
            </div>
          ) : progress.error ? (
            <div className={cn(CARD, 'flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-[13px] text-text-muted')}>
              <span role="alert">{t.loadError}: {errorMessage(progress.error, lang)}</span>
              <Button variant="secondary" size="sm" onClick={progress.reload}>{t.retry}</Button>
            </div>
          ) : null
        ) : subjects.length === 0 ? (
          <p className={cn(CARD, 'px-5 py-10 text-center text-[14px] leading-relaxed text-text-muted')}>{COMPANION_WORDS[lang].subjectsEmpty}</p>
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {subjects.map(subject => {
              const name = subjectName(subject.subjectKey, lang, listed);
              return (
                <li key={subject.subjectKey}>
                  <Link
                    to={`/subjects/${encodeURIComponent(subject.subjectKey)}`}
                    className={cn(CARD, 'flex items-center gap-4 p-4 transition-[box-shadow,transform] duration-200 hover:shadow-card-hover active:scale-[0.99]')}
                  >
                    <SubjectIcon subjectKey={subject.subjectKey} size={48} />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-[15px] font-bold text-text">{name}</span>
                      <span className="text-[13px] text-text-muted">{subject.learned > 0 ? t.topicsCount(subject.topics) : t.notStarted}</span>
                    </span>
                    <span className="shrink-0 text-[15px] font-bold tabular-nums text-text">{subject.learned}</span>
                    <ChevronRight className="h-5 w-5 shrink-0 text-text-faint rtl:-scale-x-100" strokeWidth={2} aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
