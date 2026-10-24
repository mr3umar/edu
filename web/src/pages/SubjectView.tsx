import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/ui/button';
import { ItemDialog, TopicCard } from '../components/learning/KnowledgeItems';
import { PracticeButton } from '../components/learning/PracticeButton';
import { useKnowledgeItems, useLearningProgress, type KnowledgeItem } from '../api/learning';
import type { KnowledgeTopic } from '../api/knowledgeItem';
import { errorMessage } from '../api/rest/apiError';
import { getAppLang, type AppLang } from '../lib/appLanguage';
import { useLoadingPlaceholder } from '../lib/useLoadingPlaceholder';
import { subjectName, topicLabel } from '../lib/learningLabels';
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
// A topic's tiles before Show all.
const TOPIC_PREVIEW = 6;
// Items in the subject's one request, shared out to its topics (newest
// learned first, so a topic whose items are all older shows only Show all).
const SUBJECT_PAGE = 100;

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
  const name = subjectName(subjectKey, lang);
  const progress = useLearningProgress();
  const subject = progress.data?.subjects.find(s => s.subjectKey === subjectKey);
  // Every item in the subject, learned or not (a level on those assessed).
  const overview = useKnowledgeItems(useMemo(() => ({ subjectKey }), [subjectKey]), SUBJECT_PAGE, true, false);
  const itemsByTopic = useMemo(() => {
    const map = new Map<string, KnowledgeItem[]>();
    for (const item of overview.items) {
      const key = item.topicUid ?? '';
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    return map;
  }, [overview.items]);
  const phase = useLoadingPlaceholder(overview.loading);
  const [opened, setOpened] = useState<{ item: KnowledgeItem; topic?: KnowledgeTopic }>();

  useEffect(() => {
    document.title = name;
  }, [name]);

  // Back where the user came from (home, the subjects), else the subjects.
  const back = () => (location.key !== 'default' ? navigate(-1) : navigate('/subjects'));

  // The topics in their order (`order`, else the most learned first).
  // Every topic of the subject (the groups: a count per topic, every item),
  // in the topics' order, else the largest first.
  const groups = useMemo(() => {
    const list = overview.groups.filter(g => g.subjectKey === subjectKey);
    const order = (uid?: string) => (uid ? overview.topics.get(uid)?.order : undefined) ?? Number.MAX_SAFE_INTEGER;
    return [...list].sort((a, b) => order(a.topicUid) - order(b.topicUid) || b.count - a.count);
  }, [overview.groups, overview.topics, subjectKey]);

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

        {overview.loading || phase !== 'hidden' ? (
          <div aria-busy="true" className={cn('flex flex-col gap-4 transition-opacity duration-180', phase === 'leaving' && 'opacity-0')}>
            {phase !== 'hidden' && [0, 1].map(i => <div key={i} className="h-56 animate-pulse rounded-lg bg-surface-2" />)}
          </div>
        ) : overview.error && groups.length === 0 ? (
          <div className={cn(CARD, 'flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-[13px] text-text-muted')}>
            <span role="alert">{t.loadError}: {errorMessage(overview.error, lang)}</span>
            <Button variant="secondary" size="sm" onClick={overview.reload}>{t.retry}</Button>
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
              previewItems={itemsByTopic.get(group.topicUid ?? '') ?? []}
              knownTopic={group.topicUid ? overview.topics.get(group.topicUid) : undefined}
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
  const [expanded, setExpanded] = useState(false);
  const filter = useMemo(() => ({ subjectKey, ...(topicUid && { topicUid }) }), [subjectKey, topicUid]);
  const full = useKnowledgeItems(filter, 30, expanded, false);
  const fullShown = expanded && !full.loading;
  const topic = (topicUid && full.topics.get(topicUid)) || knownTopic;
  const name = topicLabel(topic, lang, previewItems[0]?.topicId ?? full.items[0]?.topicId);
  const description = topic && (topic.translated?.[lang]?.description || topic.description);
  const shown = fullShown ? full.items : previewItems.slice(0, TOPIC_PREVIEW);

  return (
    <TopicCard
      name={name}
      description={description}
      countLabel={t.itemsCount(count)}
      subjectKey={subjectKey}
      items={fullShown && full.error && full.items.length === 0 ? [] : shown}
      lang={lang}
      onOpen={item => onOpen(item, topic)}
    >
      {fullShown && !!full.error && full.items.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-text-muted">
          <span role="alert">{t.loadError}: {errorMessage(full.error, lang)}</span>
          <Button variant="secondary" size="sm" onClick={full.reload}>{t.retry}</Button>
        </div>
      )}
      <div className="flex flex-wrap justify-center gap-2 empty:hidden">
        {!fullShown && count > Math.min(previewItems.length, TOPIC_PREVIEW) && (
          <Button variant="secondary" size="sm" onClick={() => setExpanded(true)} disabled={expanded}>
            {expanded && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.25} aria-hidden="true" />}
            {t.showAll(count)}
          </Button>
        )}
        {fullShown && full.hasMore && (
          <Button variant="secondary" size="sm" onClick={full.loadMore} disabled={full.loadingMore}>
            {full.loadingMore && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.25} aria-hidden="true" />}
            {t.showMore}
          </Button>
        )}
        {fullShown && (
          <Button variant="ghost" size="sm" onClick={() => setExpanded(false)}>{t.showLess}</Button>
        )}
      </div>
    </TopicCard>
  );
}
