import { useMemo, useState } from 'react';
import type { BookDetails, BookSection } from '../api/bookDetails';
import { lastReadPageIndex } from '../api/readingPosition';
import { storage } from '../storage';

// The book page's sub-sections folded (docs/book-details.md, Sections), for
// every platform: every section with sub-sections starts with them closed,
// however many it has (its title, pages and topics still show), but the one
// where the learner last read, which starts open. What the learner opens or
// closes is kept per book on this device and wins next time.

export const FOLD_MIN_CHILDREN = 1;
const KEY = (bookUid: string) => `sectionFold:${bookUid}`;

type Choices = Record<string, boolean>;

function readChoices(bookUid: string): Choices {
  try {
    return JSON.parse(storage().getItem(KEY(bookUid)) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

export function useSectionFold(details: BookDetails | undefined) {
  const bookUid = details?.book.uid;
  const [choices, setChoices] = useState<{ bookUid?: string; open: Choices }>(() => ({ bookUid, open: bookUid ? readChoices(bookUid) : {} }));
  // Another book: its own choices.
  if (choices.bookUid !== bookUid) setChoices({ bookUid, open: bookUid ? readChoices(bookUid) : {} });

  // The top-level section the last page read is in (the latest starting at
  // or before it).
  const hereIndex = useMemo(() => {
    if (!details || !bookUid) return undefined;
    const at = lastReadPageIndex(bookUid);
    if (at === undefined) return undefined;
    let best: BookSection | undefined;
    for (const section of details.sections) {
      if (section.startIndex === undefined || section.startIndex > at) continue;
      if (!best || section.startIndex > best.startIndex!) best = section;
    }
    return best?.index;
  }, [details, bookUid]);

  const foldable = (section: BookSection) => (section.children?.length ?? 0) >= FOLD_MIN_CHILDREN;
  const isOpen = (section: BookSection) => !foldable(section) || (choices.open[section.index] ?? section.index === hereIndex);
  const toggle = (section: BookSection) => {
    if (!bookUid || !foldable(section)) return;
    const open = { ...choices.open, [section.index]: !isOpen(section) };
    setChoices({ bookUid, open });
    try {
      storage().setItem(KEY(bookUid), JSON.stringify(open));
    } catch {
      // Not kept (no storage): it still folds for now.
    }
  };
  return { foldable, isOpen, toggle };
}
