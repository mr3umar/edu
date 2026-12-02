import { useMemo, useState } from 'react';
import type { BookDetails } from '../api/bookDetails';
import type { KnowledgeTopic } from '../api/knowledgeItem';
import type { PracticeScope } from '../api/practice';

// The practice start sheet's "what to practise" on a book (docs/book-details.md,
// step 6): its sections, each with its topics, to pick from. A section is
// picked whole, partly or not; picking it picks all its topics. Everything
// picked practises the whole book; some, those topics (`topicUids`); none
// can't start. Every platform's sheet draws it; the picking is here.

export type PickGroup = { key: string; title: string; topics: KnowledgeTopic[] };
export type PickState = 'on' | 'part' | 'off';

export function useTopicPicker(details: BookDetails | undefined, initial: readonly string[] | undefined) {
  const groups = useMemo<PickGroup[]>(() => {
    if (!details) return [];
    return [
      // Sections with topics only (nothing to practise in the others).
      ...details.sections.filter(section => section.topics.length > 0).map(section => ({ key: `s${section.index}`, title: section.title, topics: section.topics.map(entry => entry.topic) })),
      ...(details.otherTopics.length ? [{ key: 'other', title: '', topics: details.otherTopics.map(entry => entry.topic) }] : []),
    ];
  }, [details]);
  const allUids = useMemo(() => [...new Set(groups.flatMap(group => group.topics.map(topic => topic.uid)))], [groups]);

  // Undefined until the book is in: then the given topics (a topic's page),
  // else all of them.
  const [picked, setPicked] = useState<ReadonlySet<string>>();
  const current = picked ?? (allUids.length ? new Set(initial?.length ? initial.filter(uid => allUids.includes(uid)) : allUids) : new Set<string>());

  const stateOf = (group: PickGroup): PickState => {
    const n = group.topics.filter(topic => current.has(topic.uid)).length;
    return n === 0 ? 'off' : n === group.topics.length ? 'on' : 'part';
  };
  const countOf = (group: PickGroup) => group.topics.filter(topic => current.has(topic.uid)).length;
  const toggleTopic = (uid: string) => {
    const next = new Set(current);
    if (next.has(uid)) next.delete(uid);
    else next.add(uid);
    setPicked(next);
  };
  // A section not wholly picked becomes wholly picked; wholly picked, none.
  const toggleGroup = (group: PickGroup) => {
    const next = new Set(current);
    const on = stateOf(group) === 'on';
    for (const topic of group.topics) {
      if (on) next.delete(topic.uid);
      else next.add(topic.uid);
    }
    setPicked(next);
  };
  const pickAll = () => setPicked(new Set(allUids));
  const allPicked = allUids.length > 0 && allUids.every(uid => current.has(uid));
  const none = current.size === 0;

  // What to send: the whole book when everything is picked (or the book has
  // no topics to pick), else the picked topics within it.
  const scopeFor = (bookUid: string): PracticeScope =>
    allPicked || allUids.length === 0 ? { books: [{ bookUid }] } : { books: [{ bookUid }], topicUids: allUids.filter(uid => current.has(uid)) };

  return { ready: !!details, groups, picked: current, stateOf, countOf, toggleTopic, toggleGroup, pickAll, allPicked, none, scopeFor };
}
