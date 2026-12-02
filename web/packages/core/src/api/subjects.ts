import { useEffect, useSyncExternalStore } from 'react';
import { createRestService } from './rest/createRestService';
import { unwrap } from './auth';
import type { AppLang } from '../lang';
import type { ListSubjects } from '../domain';
import { useLearnerUid } from './knowledge';

// The subjects (listSubjects, docs/learning.md): each one's names, colour,
// light and dark tints, icon and order, for the learner acting now (the
// active profile, else the account: it takes their `userUid`). Asked for
// once per learner per app run, when the first screen showing subjects
// opens (no stored copy: a new run asks again); asked again on the next
// screen if it failed. Until it's back, and
// for a key it doesn't list, the apps fall back to their own looks and
// learningNames' names.

export type Subject = ListSubjects['Data']['items'][number];
export type SubjectScheme = 'light' | 'dark';
// `status`: loading until the first answer; failed (empty) until a later
// screen asks again.
export type SubjectList = { items: Subject[]; byKey: ReadonlyMap<string, Subject>; status: 'loading' | 'done' | 'failed' };

const listSubjects = createRestService<ListSubjects>('listSubjects', params => ({
  method: 'POST',
  path: '/api/listSubjects',
  body: { params },
}));

const PAGE = 100;
const LOADING: SubjectList = { items: [], byKey: new Map(), status: 'loading' };
const FAILED: SubjectList = { ...LOADING, status: 'failed' };

// Per learner: their list, and whether it's asked for.
const _lists = new Map<string, SubjectList>();
const _states = new Map<string, 'loading' | 'done'>();
const _listeners = new Set<() => void>();

// Every page (followed by `next`), in their order.
async function loadAll(userUid: string): Promise<Subject[]> {
  const items: Subject[] = [];
  let offset: string | undefined;
  do {
    const data = await unwrap(listSubjects({ userUid, query: { limit: PAGE, offset } }, {}));
    items.push(...data.items);
    offset = data.next;
  } while (offset);
  return items.sort((a, b) => a.order - b.order);
}

function load(userUid: string) {
  if (_states.has(userUid)) return;
  _states.set(userUid, 'loading');
  loadAll(userUid).then(
    items => {
      _lists.set(userUid, { items, byKey: new Map(items.map(subject => [subject.key.toLowerCase(), subject])), status: 'done' });
      _states.set(userUid, 'done');
      console.log('[subjects] listed', items.length, items.map(subject => subject.key).join(', '));
      _listeners.forEach(listener => listener());
    },
    error => {
      _states.delete(userUid);
      if (!_lists.has(userUid)) _lists.set(userUid, FAILED);
      console.warn('[subjects] listSubjects failed', error);
      _listeners.forEach(listener => listener());
    },
  );
}

function subscribe(listener: () => void) {
  _listeners.add(listener);
  return () => {
    _listeners.delete(listener);
  };
}

// The learner's subjects (empty until they're back); asks for them the
// first time, and again after a failure.
export function useSubjects(): SubjectList {
  const userUid = useLearnerUid();
  useEffect(() => {
    if (userUid) load(userUid);
  }, [userUid]);
  return useSyncExternalStore(subscribe, () => (userUid && _lists.get(userUid)) || LOADING, () => LOADING);
}

// Keys asked for once the list is back but not in it, said once each (a
// key the progress or items use that listSubjects doesn't have).
const _unlisted = new Set<string>();

export function subjectOf(subjects: SubjectList | undefined, key: string | undefined): Subject | undefined {
  if (!key) return undefined;
  const subject = subjects?.byKey.get(key.toLowerCase());
  if (!subject && subjects?.items.length && !_unlisted.has(key)) {
    _unlisted.add(key);
    console.warn('[subjects] not listed:', key);
  }
  return subject;
}

// Its name in the language (none when the backend has none for it).
export function subjectListedName(subjects: SubjectList | undefined, key: string | undefined, lang: AppLang): string | undefined {
  return subjectOf(subjects, key)?.name?.[lang] || undefined;
}

// Its colours in the scheme: `color` for dots and charts, `tint` a card's
// fill with `ink` its text (design-system.md, Colour roles).
export function subjectLook(subjects: SubjectList | undefined, key: string, scheme: SubjectScheme): { color: string; tint: string; ink: string } | undefined {
  const subject = subjectOf(subjects, key);
  if (!subject?.tints?.[scheme]) return undefined;
  return { color: subject.color, ...subject.tints[scheme] };
}

// A pick from the apps' own set, the same for a key everywhere: for a
// subject the backend doesn't list (yet).
export function subjectFallbackIndex(key: string, count: number): number {
  let hash = 0;
  for (const ch of key.toLowerCase()) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return hash % count;
}
