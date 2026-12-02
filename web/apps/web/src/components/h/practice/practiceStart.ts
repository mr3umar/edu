import { useSyncExternalStore } from 'react';
import type { PracticeKind } from '@edu-ai/core/api/practice';
import type { PracticeEntry } from '@edu-ai/core/hooks/usePracticeWizard';

// The practice wizard's state (PracticeWizard, mounted once in App): where
// it was opened from (home, a subject, a book, a topic, or a scope already
// given: a plan's), opened from a Practise button anywhere (the phone's
// lib/openedPractice).
export type OpenedPractice = PracticeEntry;

let opened: OpenedPractice | undefined;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach(listener => listener());

export function openPracticeStart(entry: PracticeEntry): void {
  opened = entry;
  changed();
}

export function closePracticeStart(): void {
  opened = undefined;
  changed();
}

export function useOpenedPractice(): OpenedPractice | undefined {
  return useSyncExternalStore(
    listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => opened,
  );
}

// A session's own page: what it's on and its kind in the address (the
// summary's words; the preparing words before it loads).
export const practicePath = (uid: string, what: string, kind: PracticeKind) =>
  `/practice/${encodeURIComponent(uid)}?${new URLSearchParams({ what, kind })}`;
