import { BookOpen, LoaderCircle, RefreshCw } from 'lucide-react';
import { useMemo } from 'react';
import { useMyBooks } from '@edu-ai/core/api/learning';
import type { SearchHit } from '@edu-ai/core/api/search';
import type { ContentSearch } from '@edu-ai/core/hooks/useContentSearch';
import type { AppLang } from '@edu-ai/core/lang';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { SEARCH_WORDS, markedParts } from '@edu-ai/core/lib/searchWords';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { cn } from '../lib/utils';
import { searchScores } from '../lib/searchScores';

// The panel's search results (core's useContentSearch: the books' content,
// searchContent), as the conversations' list: a row a passage, its text
// (the words searched for marked), then its kind, page and book; a tap opens
// the book at its page. Before anything's typed, a line on what it does;
// none found, says so; failed, why and Try again. The loading indicator
// paced (useLoadingPlaceholder): no flash on a quick search.
export function SearchResults({ search, lang, showBook, onOpen, onRetry }: {
  search: ContentSearch;
  lang: AppLang;
  // Each row's book (searching all of them).
  showBook: boolean;
  onOpen: (hit: SearchHit) => void;
  onRetry: () => void;
}) {
  const t = SEARCH_WORDS[lang];
  const books = useMyBooks(search.status !== 'idle');
  // Each book's title and its pages' printed numbers.
  const byUid = useMemo(() => new Map((books.data ?? []).map(book => [book.uid, book])), [books.data]);
  const hits = search.status === 'ready' ? search.hits : search.status === 'loading' ? search.hits : undefined;
  const spinner = useLoadingPlaceholder(search.status === 'loading' && !hits);
  const query = search.status === 'ready' ? search.text : '';
  // Development aid (Design lab): each result's score.
  const showScores = searchScores.use() === 'on';

  if (search.status === 'idle') return <p className='search-note'>{t.hint}</p>;
  if (search.status === 'error') {
    return (
      <div className='search-note'>
        <p>{search.message}</p>
        <button type='button' className='search-retry' onClick={onRetry}>
          <RefreshCw strokeWidth={2} aria-hidden='true' />
          {t.retry}
        </button>
      </div>
    );
  }
  if (!hits) {
    return spinner === 'hidden' ? null : (
      <p className={cn('search-note search-loading', spinner === 'leaving' && 'leaving')} role='status'>
        <LoaderCircle strokeWidth={2.25} aria-hidden='true' />
        {t.searching}
      </p>
    );
  }
  if (!hits.length) return <p className='search-note'>{t.none}</p>;

  return (
    <ul className='search-results' aria-busy={search.status === 'loading'}>
      {hits.map(hit => {
        const book = byUid.get(hit.resourceUid);
        const pages = (book?.pages ?? []) as { pageNumber?: string | null }[];
        const label = pages[hit.pageIndex]?.pageNumber || String(hit.pageIndex + 1);
        return (
          <li key={hit.id}>
            <button type='button' className='search-hit' onClick={() => onOpen(hit)}>
              <span dir={textDirection(hit.content)} className='search-hit-text'>
                <Marked text={hit.content} query={query} />
              </span>
              <span className='search-hit-meta'>
                <span className='search-hit-kind' data-kind={hit.chunkType}>{t.kinds[hit.chunkType] ?? hit.chunkType}</span>
                <span className='search-hit-page'>
                  <BookOpen strokeWidth={2} aria-hidden='true' />
                  {t.page(label)}
                </span>
                {showBook && book?.title && <span dir={textDirection(book.title)} className='search-hit-book'>{book.title}</span>}
                {showScores && <span dir='ltr' className='search-hit-score'>{hit.score.toFixed(3)}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

// The text with the words searched for marked (core's markedParts).
function Marked({ text, query }: { text: string; query: string }) {
  return (
    <>
      {markedParts(text, query).map((part, i) => (part.marked ? <mark key={i}>{part.text}</mark> : part.text))}
    </>
  );
}
