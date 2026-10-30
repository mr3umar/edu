import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/ui/button';
import { ItemDialog, TopicCard } from '../components/learning/KnowledgeItems';
import { PracticeButton } from '../components/learning/PracticeButton';
import type { KnowledgeItem } from '@edu-ai/core/api/learning';
import { useSubjectTopics, useTopicGroup } from '@edu-ai/core/hooks/useSubjectTopics';
import type { KnowledgeTopic } from '@edu-ai/core/api/knowledgeItem';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { getAppLang, type AppLang } from '../lib/appLanguage';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { subjectName } from '../lib/learningLabels';
import { useSubjects } from '@edu-ai/core/api/subjects';
import { cn } from '../lib/utils';
import { SubjectIcon } from '../components/learning/SubjectIcon';

const COPY = {
  en: {
    learned: (n: number) => `${n} learned`,
    topics: (n: number) => (n === 1 ? '1 topic' : `${n} topics`),
    showAll: (n: number) => `Show all ${n}`,
    itemsCount: (n: number) => (n === 1 ? '1 item' : `${n} items`),
    showMore: 'Show more',
    showLess: 'Show less',
    empty: 'Nothing in this subject yet.',
    loadError: 'Could not load',
    retry: 'Try again',
  },
  ar: {
    learned: (n: number) => `تعلّمت ${n}`,
    topics: (n: number) => `${n} ${n === 1 ? 'موضوع' : n === 2 ? 'موضوعان' : n <= 10 ? 'مواضيع' : 'موضوعاً'}`,
    showAll: (n: number) => `عرض الكل (${n})`,
    itemsCount: (n: number) => (n === 1 ? 'عنصر واحد' : n === 2 ? 'عنصران' : n <= 10 ? `${n} عناصر` : `${n} عنصراً`),
    showMore: 'عرض المزيد',
    showLess: 'عرض أقل',
    empty: 'لا يوجد شيء في هذه المادة بعد.',
    loadError: 'تعذّر التحميل',
    retry: 'حاول مجدداً',
  },
} as const;

type Copy = (typeof COPY)[AppLang];

const CARD = 'rounded-lg bg-surface shadow-card';

// One subject: everything in it, learned or not (a tile shows its level when
// the item has an assessment), each topic a group of item tiles (a few at
// first, Show all for the rest), tapping a tile opening the item. The topics come from the subject's groups (a count
// per topic, `topicUid`). One request for the subject: its groups, topics
// and newest items, shared out to the groups; a topic's Show all asks for
// that topic alone.
export default function SubjectView() {
  const { subjectKey = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const lang = getAppLang();
  const t = COPY[lang];
  const listed = useSubjects();
  const name = subjectName(subjectKey, lang, listed);
  // Its topics, each with its first items (core's, shared with the mobile app).
  const { subject, loading, error, reload, groups } = useSubjectTopics(subjectKey);
  const phase = useLoadingPlaceholder(loading);
  const [opened, setOpened] = useState<{ item: KnowledgeItem; topic?: KnowledgeTopic }>();

  useEffect(() => {
    document.title = name;
  }, [name]);

  // Back where the user came from (home, the subjects), else the subjects.
  const back = () => (location.key !== 'default' ? navigate(-1) : navigate('/subjects'));


  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <PageHeader title={name} onBack={back} wide />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-6 sm:px-6 sm:py-8">
        <section className={cn(CARD, 'flex items-center gap-4 p-5')}>
          <SubjectIcon subjectKey={subjectKey} size={48} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[20px] font-bold text-text">{name}</h1>
            {subject && (
              <p className="text-[13px] text-text-muted">
                {t.learned(subject.learned)} · {t.topics(subject.topics)}
              </p>
            )}
          </div>
          <PracticeButton lang={lang} what={name} size="md" />
        </section>

        {loading || phase !== 'hidden' ? (
          <div aria-busy="true" className={cn('flex flex-col gap-4 transition-opacity duration-180', phase === 'leaving' && 'opacity-0')}>
            {phase !== 'hidden' && [0, 1].map(i => <div key={i} className="h-56 animate-pulse rounded-lg bg-surface-2" />)}
          </div>
        ) : error && groups.length === 0 ? (
          <div className={cn(CARD, 'flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-[13px] text-text-muted')}>
            <span role="alert">{t.loadError}: {errorMessage(error, lang)}</span>
            <Button variant="secondary" size="sm" onClick={reload}>{t.retry}</Button>
          </div>
        ) : groups.length === 0 ? (
          <p className={cn(CARD, 'px-5 py-10 text-center text-[14px] text-text-muted')}>{t.empty}</p>
        ) : (
          groups.map(group => (
            <TopicGroup
              key={group.topicUid ?? ''}
              subjectKey={subjectKey}
              topicUid={group.topicUid}
              count={group.count}
              previewItems={group.previewItems}
              knownTopic={group.knownTopic}
              t={t}
              lang={lang}
              onOpen={(item, topic) => setOpened({ item, topic })}
            />
          ))
        )}
      </main>

      <ItemDialog item={opened?.item} topic={opened?.topic} lang={lang} onClose={() => setOpened(undefined)} />
    </div>
  );
}

// A topic: its name, description and count, and its items as tiles: the
// first few from the subject's request; Show all asks for the topic alone (a
// page at a time; the first few stay shown while it loads), Show less closes
// them.
function TopicGroup({
  subjectKey,
  topicUid,
  count,
  previewItems,
  knownTopic,
  t,
  lang,
  onOpen,
}: {
  subjectKey: string;
  topicUid?: string;
  // Its items, all of them (the group's count).
  count: number;
  previewItems: KnowledgeItem[];
  knownTopic?: KnowledgeTopic;
  t: Copy;
  lang: AppLang;
  onOpen: (item: KnowledgeItem, topic?: KnowledgeTopic) => void;
}) {
  // Its tiles, and Show all / more / less (core's, shared with the mobile app).
  const group = useTopicGroup({ subjectKey, topicUid, count, previewItems, knownTopic, lang });
  const { topic, name, description } = group;

  return (
    <TopicCard
      name={name}
      description={description}
      countLabel={t.itemsCount(count)}
      subjectKey={subjectKey}
      items={group.items}
      lang={lang}
      onOpen={item => onOpen(item, topic)}
    >
      {group.failed && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-text-muted">
          <span role="alert">{t.loadError}: {errorMessage(group.error, lang)}</span>
          <Button variant="secondary" size="sm" onClick={group.retry}>{t.retry}</Button>
        </div>
      )}
      <div className="flex flex-wrap justify-center gap-2 empty:hidden">
        {group.canShowAll && (
          <Button variant="secondary" size="sm" onClick={group.showAll} disabled={group.showingAll}>
            {group.showingAll && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.25} aria-hidden="true" />}
            {t.showAll(count)}
          </Button>
        )}
        {group.canShowMore && (
          <Button variant="secondary" size="sm" onClick={group.showMore} disabled={group.loadingMore}>
            {group.loadingMore && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.25} aria-hidden="true" />}
            {t.showMore}
          </Button>
        )}
        {group.canShowLess && (
          <Button variant="ghost" size="sm" onClick={group.showLess}>{t.showLess}</Button>
        )}
      </div>
    </TopicCard>
  );
}
