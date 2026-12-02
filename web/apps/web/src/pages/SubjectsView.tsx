import { useEffect } from 'react';
import { COMPANION_WORDS } from '@edu-ai/core/lib/companionWords';
import { LEARNING_WORDS, userSubjects } from '@edu-ai/core/lib/learningWords';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/h/Button';
import { useLearningProgress } from '@edu-ai/core/api/learning';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { getAppLang } from '../lib/appLanguage';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { subjectName } from '../lib/learningLabels';
import { useSubjects } from '@edu-ai/core/api/subjects';
import { cn } from '../lib/utils';
import { SubjectIcon } from '../components/learning/SubjectIcon';


const CARD = 'rounded-xl bg-surface';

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

      <main className="mx-auto w-full max-w-[834px] flex-1 px-3.5 pb-28 pt-2 sm:px-8">
        {!progress.data || listed.status === 'loading' ? (
          phase !== 'hidden' ? (
            <div aria-busy="true" className={cn('grid grid-cols-1 gap-2.5 transition-opacity duration-180 sm:grid-cols-2 sm:gap-3.5', phase === 'leaving' && 'opacity-0')}>
              {[0, 1, 2, 3].map(i => <div key={i} className="h-24 rounded-2xl bg-surface" />)}
            </div>
          ) : progress.error ? (
            <div className={cn(CARD, 'flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-[13px] text-text-muted')}>
              <span role="alert">{t.loadError}: {errorMessage(progress.error, lang)}</span>
              <Button variant="tonal" onClick={progress.reload}>{t.retry}</Button>
            </div>
          ) : null
        ) : subjects.length === 0 ? (
          <p className={cn(CARD, 'px-5 py-10 text-center text-[14px] leading-relaxed text-text-muted')}>{COMPANION_WORDS[lang].subjectsEmpty}</p>
        ) : (
          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3.5">
            {subjects.map(subject => {
              const name = subjectName(subject.subjectKey, lang, listed);
              return (
                <li key={subject.subjectKey}>
                  <Link
                    to={`/subjects/${encodeURIComponent(subject.subjectKey)}`}
                    className={cn(CARD, 'flex items-center gap-3.5 p-3.5 transition-transform duration-100 active:scale-97')}
                  >
                    <SubjectIcon subjectKey={subject.subjectKey} size={56} />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-[15px] font-semibold text-text">{name}</span>
                      <span className="text-[13px] text-text-muted">{subject.learned > 0 ? t.topicsCount(subject.topics) : t.notStarted}</span>
                    </span>
                    <span className="shrink-0 font-title text-[17px] font-medium tabular-nums text-text">{subject.learned}</span>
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
