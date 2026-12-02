import { CircleHelp, Sparkles } from 'lucide-react';
import type { KnowledgeLevel } from '@edu-ai/core/api/knowledgeItem';
import type { LevelCounts } from '@edu-ai/core/api/bookDetails';
import { LearnedPanel } from './LearnedPanel';
import type { AppLang } from '@edu-ai/core/lang';
import { BOOK_WORDS } from '@edu-ai/core/lib/bookWords';
import { textDirection } from '@edu-ai/core/lib/textDirection';

// The header card of the book's items page and of a topic's page, as the
// book page's (BookHero): the path small, the title, what's learned by level
// (LearnedPanel; a topic's average level with it), and Practise, full width
// (on a topic's page, Explain beside it; none on the book's items page).
export function ItemsHeader({ path, title, counts, level, lang, onPractise, onExplain }: {
  path: string;
  title: string;
  // Its items by level (core's levelCounts).
  counts: LevelCounts;
  // Undefined: no level shown (a book has none); null: nothing started.
  level?: KnowledgeLevel | null;
  lang: AppLang;
  // None: no Practise (the book's items page: each topic has its own).
  onPractise?: () => void;
  // A topic's page: the companion explains the topic.
  onExplain?: () => void;
}) {
  const t = BOOK_WORDS[lang];
  return (
    <section className="flex flex-col gap-3 rounded-[28px] bg-surface p-4.5 sm:p-5.5">
      <div className="flex flex-col gap-1.5">
        <span dir={textDirection(path)} className="text-sm text-text-faint">{path}</span>
        <h1 dir={textDirection(title)} className="font-title text-[26px] font-semibold leading-snug text-text sm:text-[30px]">{title}</h1>
      </div>
      <LearnedPanel counts={counts} lang={lang} level={level} />
      {/* Its actions, full width: Practise, and on a topic's page Explain
          (the companion explains the whole topic) beside it. */}
      {(onPractise || onExplain) && (
      <div className="flex gap-2.5">
        {onPractise && (
        <button
          type="button"
          onClick={onPractise}
          className="inline-flex h-13 flex-1 items-center justify-center gap-2 rounded-[18px] bg-primary px-4 text-[15px] font-semibold text-primary-foreground transition-transform duration-100 active:scale-[0.98]"
        >
          <CircleHelp className="size-[18px]" strokeWidth={2} aria-hidden="true" />
          {t.practise}
        </button>
        )}
        {onExplain && (
          <button
            type="button"
            onClick={onExplain}
            className="inline-flex h-13 flex-1 items-center justify-center gap-2 rounded-[18px] bg-accent-tint px-4 text-[15px] font-semibold text-accent transition-transform duration-100 active:scale-[0.98]"
          >
            <Sparkles className="size-[18px]" strokeWidth={2} aria-hidden="true" />
            {t.explainTopic}
          </button>
        )}
      </div>
      )}
    </section>
  );
}
