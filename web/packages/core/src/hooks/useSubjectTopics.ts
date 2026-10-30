import { useMemo, useState } from 'react';
import { useKnowledgeItems, useLearningProgress, type KnowledgeItem } from '../api/learning';
import type { KnowledgeTopic } from '../api/knowledgeItem';
import type { AppLang } from '../lang';
import { topicLabel } from '../lib/learningNames';

// A subject's page, for every platform (the web's SubjectView and its
// TopicGroup, which the phone had written again): everything in the subject,
// learned or not, each topic a group of item tiles, a few at first. One
// request for the subject (its groups: a count per topic; its topics; its
// newest items, shared out to the groups, newest learned first, so a topic
// whose items are all older shows only Show all); a topic's Show all asks
// for that topic alone.

// Items in the subject's one request.
const SUBJECT_PAGE = 100;
// A topic's tiles before Show all.
export const TOPIC_PREVIEW = 6;
// A topic's page once it's shown whole.
const TOPIC_PAGE = 30;

export function useSubjectTopics(subjectKey: string) {
  const progress = useLearningProgress();
  const subject = progress.data?.subjects.find(s => s.subjectKey === subjectKey);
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
  // Every topic of the subject (its groups), in the topics' order, else the
  // largest first; each with its first items and what's known of it.
  const groups = useMemo(() => {
    const order = (uid?: string) => (uid ? overview.topics.get(uid)?.order : undefined) ?? Number.MAX_SAFE_INTEGER;
    return overview.groups
      .filter(g => g.subjectKey === subjectKey)
      .sort((a, b) => order(a.topicUid) - order(b.topicUid) || b.count - a.count)
      .map(group => ({
        topicUid: group.topicUid,
        count: group.count,
        previewItems: itemsByTopic.get(group.topicUid ?? '') ?? [],
        knownTopic: group.topicUid ? overview.topics.get(group.topicUid) : undefined,
      }));
  }, [overview.groups, overview.topics, itemsByTopic, subjectKey]);
  return { subject, loading: overview.loading, error: overview.error, reload: overview.reload, groups };
}

export type SubjectTopicGroup = ReturnType<typeof useSubjectTopics>['groups'][number];

// One topic's tiles: the first few from the subject's request; Show all asks
// for the topic alone (a page at a time, Show more for the next; the first
// few stay while it loads), Show less closes them.
export function useTopicGroup({ subjectKey, topicUid, count, previewItems, knownTopic, lang }: SubjectTopicGroup & { subjectKey: string; lang: AppLang }) {
  const [expanded, setExpanded] = useState(false);
  const filter = useMemo(() => ({ subjectKey, ...(topicUid && { topicUid }) }), [subjectKey, topicUid]);
  const full = useKnowledgeItems(filter, TOPIC_PAGE, expanded, false);
  // Shown whole (Show all asked, and it's in).
  const fullShown = expanded && !full.loading;
  const topic: KnowledgeTopic | undefined = (topicUid && full.topics.get(topicUid)) || knownTopic;
  const name = topicLabel(topic, lang, previewItems[0]?.topicId ?? full.items[0]?.topicId);
  const description = topic && (topic.translated?.[lang]?.description || topic.description);
  // Show all asked and it failed, with nothing to show.
  const failed = fullShown && !!full.error && full.items.length === 0;
  const items = failed ? [] : fullShown ? full.items : previewItems.slice(0, TOPIC_PREVIEW);
  return {
    topic, name, description, items, failed,
    error: full.error, retry: full.reload,
    // Show all: there's more than the first few; waiting once asked.
    canShowAll: !fullShown && count > Math.min(previewItems.length, TOPIC_PREVIEW),
    showingAll: expanded && full.loading,
    showAll: () => setExpanded(true),
    canShowMore: fullShown && full.hasMore,
    loadingMore: full.loadingMore,
    showMore: full.loadMore,
    canShowLess: fullShown,
    showLess: () => setExpanded(false),
  };
}
