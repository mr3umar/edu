import { useState } from 'react';
import { useLearnerUid } from '../api/knowledge';
import { createTarget, targetDueAt, updateTarget, type LearningTarget, type TargetBookInfo, type TargetDurationUnit } from '../api/learning';
import { errorMessage } from '../api/rest/apiError';
import type { AppLang } from '../lang';
import { PLAN_WORDS } from '../lib/planWords';

// The plan dialog, for every platform (moved from the web's TargetDialog): a
// book (the library's books that have pages), its first and last page as
// printed (the book's first and last by default; a page it doesn't have, or a
// range the wrong way round, says so and can't be saved), and how long (a
// number, up to 90 days, 26 weeks or 12 months; the unit changing keeps it
// in range), the date that makes and the number of pages. New, or `editing`
// a plan: its pages and how long filled in, its book fixed (a plan can't
// change book), the date counted from its start. Mount it afresh for each
// plan edited: it starts from it.

const LIMIT: Record<TargetDurationUnit, number> = { day: 90, week: 26, month: 12 };

export function usePlanForm({ books, editing, lang, onSaved }: {
  books: TargetBookInfo[];
  editing?: LearningTarget;
  lang: AppLang;
  onSaved: () => void;
}) {
  const w = PLAN_WORDS[lang];
  const profileUid = useLearnerUid();
  const choices = (editing ? (editing.book ? [editing.book] : []) : books).filter(book => book.pages?.length);
  const editPages = editing?.book?.pages;
  const printed = (index: number | undefined) => (index !== undefined && editPages?.[index] ? String(editPages[index].index) : '');
  const [bookUid, setBookUid] = useState<string>();
  const [from, setFrom] = useState(() => printed(editing?.fromPageIndex));
  const [to, setTo] = useState(() => printed(editing?.toPageIndex));
  const [value, setValue] = useState(editing?.duration.value ?? 2);
  const [unit, setUnitState] = useState<TargetDurationUnit>(editing?.duration.unit ?? 'week');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  const book = choices.find(b => b.uid === bookUid) ?? choices[0];
  const pages = book?.pages ?? [];
  const fromText = from || (pages.length ? String(pages[0].index) : '');
  const toText = to || (pages.length ? String(pages[pages.length - 1].index) : '');
  const fromIndex = pages.findIndex(p => String(p.index) === fromText.trim());
  const toIndex = pages.findIndex(p => String(p.index) === toText.trim());
  const problem = !book
    ? undefined
    : fromIndex < 0
      ? w.noPage(fromText)
      : toIndex < 0
        ? w.noPage(toText)
        : fromIndex > toIndex
          ? w.badRange
          : undefined;
  const due = targetDueAt(editing ? new Date(editing.startAt) : new Date(), value, unit);
  const max = LIMIT[unit];

  // Another book: its own first and last pages.
  const chooseBook = (uid: string) => {
    setBookUid(uid);
    setFrom('');
    setTo('');
  };
  const setUnit = (next: TargetDurationUnit) => {
    setUnitState(next);
    setValue(v => Math.min(v, LIMIT[next]));
  };

  const reset = () => {
    if (editing) return;
    setBookUid(undefined);
    setFrom('');
    setTo('');
    setValue(2);
    setUnitState('week');
    setError(undefined);
  };

  const canSave = !!book && !!profileUid && !problem && !saving;
  const save = async () => {
    if (!book || !profileUid || problem || saving) return;
    setSaving(true);
    setError(undefined);
    try {
      const range = { fromPageIndex: fromIndex, toPageIndex: toIndex, duration: { value, unit } };
      if (editing) await updateTarget(editing, range);
      else await createTarget(profileUid, { bookUid: book.uid, ...range });
      onSaved();
      reset();
    } catch (err) {
      setError(errorMessage(err, lang));
    } finally {
      setSaving(false);
    }
  };

  return {
    choices, book, chooseBook,
    fromText, setFrom, toText, setTo,
    value, less: () => setValue(v => Math.max(1, v - 1)), more: () => setValue(v => Math.min(max, v + 1)), canLess: value > 1, canMore: value < max,
    unit, setUnit,
    due, pageCount: problem ? undefined : toIndex - fromIndex + 1,
    problem, error, saving, canSave, save, reset,
  };
}
