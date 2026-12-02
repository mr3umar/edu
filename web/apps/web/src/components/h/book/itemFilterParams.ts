import { useSearchParams } from 'react-router-dom';
import { ITEM_FILTER_LEVELS, type BookItemFilter } from '@edu-ai/core/api/bookDetails';
import type { KnowledgeLevel } from '@edu-ai/core/api/knowledgeItem';

export const FILTER_LEVELS = ITEM_FILTER_LEVELS;
const isLevel = (value: string | null): value is KnowledgeLevel | 'none' => !!value && (FILTER_LEVELS as string[]).includes(value);

// The items filters of the book's pages (its items, a topic), kept in the
// URL (?type=, ?level=) so Back and a reload keep them; set in place
// (replace), not as a step of the history.
export function useItemFilterParams(): [BookItemFilter, (key: 'type' | 'level', value: string | undefined) => void] {
  const [search, setSearch] = useSearchParams();
  const level = search.get('level');
  const filter: BookItemFilter = { type: search.get('type') ?? undefined, level: isLevel(level) ? level : undefined };
  const set = (key: 'type' | 'level', value: string | undefined) => {
    const next = new URLSearchParams(search);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearch(next, { replace: true });
  };
  return [filter, set];
}
