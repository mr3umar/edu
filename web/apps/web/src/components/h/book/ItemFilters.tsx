import type { BookItemFilter } from '@edu-ai/core/api/bookDetails';
import type { AppLang } from '@edu-ai/core/lang';
import { BOOK_WORDS } from '@edu-ai/core/lib/bookWords';
import { LEVEL_NAMES, itemTypeName } from '@edu-ai/core/lib/learningNames';
import { Chip } from '../Chip';
import { FILTER_LEVELS } from './itemFilterParams';

// The book's pages' filters (its items, a topic): a row of type chips (the
// types there are, shown when two or more) and a row of level chips, one of
// each or all; a chip tapped again clears it.
export function ItemFilters({ types, filter, onChange, lang }: {
  types: string[];
  filter: BookItemFilter;
  onChange: (key: 'type' | 'level', value: string | undefined) => void;
  lang: AppLang;
}) {
  const t = BOOK_WORDS[lang];
  return (
    <div className="flex flex-col gap-2.5 py-1">
      {types.length > 1 && (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t.typeFilter}>
          <span className="min-w-14 text-[13px] text-text-faint">{t.typeFilter}</span>
          <Chip on={!filter.type} onClick={() => onChange('type', undefined)} label={t.all} />
          {types.map(value => (
            <Chip key={value} on={filter.type === value} onClick={() => onChange('type', filter.type === value ? undefined : value)} label={itemTypeName(value, lang)} />
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t.levelFilter}>
        <span className="min-w-14 text-[13px] text-text-faint">{t.levelFilter}</span>
        <Chip on={!filter.level} onClick={() => onChange('level', undefined)} label={t.all} />
        {FILTER_LEVELS.map(value => (
          <Chip key={value} on={filter.level === value} onClick={() => onChange('level', filter.level === value ? undefined : value)} label={LEVEL_NAMES[value][lang]} />
        ))}
      </div>
    </div>
  );
}
