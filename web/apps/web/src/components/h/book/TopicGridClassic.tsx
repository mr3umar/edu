import { Link } from 'react-router-dom';
import type { BookTopic } from '@edu-ai/core/api/bookDetails';
import type { AppLang } from '@edu-ai/core/lang';
import { BOOK_WORDS } from '@edu-ai/core/lib/bookWords';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { LevelMeter } from '../../learning/LevelMeter';
import { GemIcon } from '../GemIcon';

// Kept to revert to (2026-11-07; not used): the book page's topic cards
// before the compact rows (BookParts' TopicGrid): name, learned of all with
// the gem (dim: none learned yet), and the average level's bar with its
// name (the backend's; "Not started" when nothing in it is). To go back,
// use this in place of TopicGrid in BookSections.
export function TopicGridClassic({ topics, bookUid, lang }: { topics: BookTopic[]; bookUid: string; lang: AppLang }) {
  const t = BOOK_WORDS[lang];
  return (
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {topics.map(entry => (
        <li key={entry.topic.uid}>
          <Link
            to={`/books/${encodeURIComponent(bookUid)}/topics/${encodeURIComponent(entry.topic.uid)}`}
            className="flex h-full flex-col gap-1.5 rounded-2xl bg-surface-2 px-3.5 py-2.5 transition-transform duration-100 hover:bg-surface-3 active:scale-[0.98]"
          >
            <span dir={textDirection(entry.topic.name)} className="line-clamp-2 text-[14.5px] font-semibold leading-6 text-text">{entry.topic.translated?.[lang]?.name || entry.topic.name}</span>
            <span className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              {entry.summary && (
                // Learned of every item, the gem icon before it (dim: none learned yet).
                <span className="flex items-center gap-1.5" aria-label={`${t.learned} ${entry.summary.learnedCount} ${t.learnedOf(entry.summary.itemsCount)}`}>
                  <GemIcon size={16} dim={entry.summary.learnedCount === 0} />
                  <span className="font-title text-[14px] font-semibold tabular-nums text-text">{entry.summary.learnedCount}</span>
                  <span className="text-[13px] text-text-muted">{t.ofTotal(entry.summary.itemsCount)}</span>
                </span>
              )}
              <LevelMeter level={entry.summary?.averageLevel ?? undefined} lang={lang} withName />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
