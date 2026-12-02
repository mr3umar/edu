import { useEffect, useMemo, useRef, useState } from 'react';
import { useResourceSummary } from '../api/knowledge';
import { itemPageIndexes } from '../api/knowledgeItem';
import { setKnowledgeCardOpen } from '../lib/knowledgeCard';

// A topic's link opens the reader at it (every platform; docs/book-details.md):
// at the first page one of its items is on, the knowledge's docked sheet
// open. Opened at a topic, the book opens right at that page (its start),
// once the learner's items are in: the reader waits for them, up to
// TOPIC_WAIT_MS, rather than turning there after it has opened (its own
// first scroll would undo that). A topic picked with the reader already open
// turns it there (useTopicStart).
export const TOPIC_WAIT_MS = 4000;

type Summary = NonNullable<ReturnType<typeof useResourceSummary>['summary']>;

// The first page (its position) one of the topic's items is on.
export function topicFirstPage(summary: Summary, topicUid: string): number | undefined {
  const pages = summary.items.filter(item => item.topicUid === topicUid).flatMap(item => itemPageIndexes(item));
  return pages.length ? Math.min(...pages) : undefined;
}

// The reader opened at `topicUid` (undefined: not): whether it's still
// waiting for the learner's items, and the page to open at.
export function useTopicOpening(bookUid: string | undefined, topicUid: string | undefined): { waiting: boolean; startAt?: number } {
  const { summary } = useResourceSummary(topicUid ? bookUid : undefined);
  const [waitOver, setWaitOver] = useState(false);
  useEffect(() => {
    if (!topicUid) return;
    const timer = setTimeout(() => setWaitOver(true), TOPIC_WAIT_MS);
    return () => clearTimeout(timer);
  }, [topicUid]);
  const startAt = useMemo(() => (topicUid && summary ? topicFirstPage(summary, topicUid) : undefined), [topicUid, summary]);
  return { waiting: !!topicUid && !summary && !waitOver, startAt };
}

// Once the book and the learner's items are in: to the topic's first page
// (`turn` false: it opened there already), and the knowledge's docked sheet
// opened. Once per mount (key it by each time a topic is picked).
export function useTopicStart({ bookUid, topicUid, bookReady, turn, goTo }: {
  bookUid: string | undefined;
  topicUid: string | undefined;
  bookReady: boolean;
  turn: boolean;
  goTo: (pageIndex: number) => void;
}): void {
  const { summary } = useResourceSummary(topicUid ? bookUid : undefined);
  const done = useRef(false);
  const goToRef = useRef(goTo);
  goToRef.current = goTo;
  useEffect(() => {
    if (done.current || !topicUid || !bookReady || !summary) return;
    done.current = true;
    const first = topicFirstPage(summary, topicUid);
    if (turn && first !== undefined) goToRef.current(first);
    setKnowledgeCardOpen(true);
  }, [bookReady, summary, topicUid, turn]);
}
