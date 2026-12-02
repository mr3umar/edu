import { useEffect, useState } from 'react';
import { errorMessage } from '../api/rest/apiError';
import { searchContent, type SearchHit } from '../api/search';
import type { AppLang } from '../lang';

// The panel's search, for every platform: as the learner types (a pause of
// SEARCH_DELAY_MS, at least SEARCH_MIN letters), the books' content searched,
// in one book or all (`resourceUid`); a later search replaces an earlier one
// still on its way. `status`: 'idle' (nothing to search yet), 'loading',
// 'ready' (its hits, maybe none) or 'error'.
export const SEARCH_DELAY_MS = 350;
export const SEARCH_MIN = 2;

export type ContentSearch =
  | { status: 'idle' }
  | { status: 'loading'; hits?: SearchHit[] }
  | { status: 'ready'; hits: SearchHit[]; text: string }
  | { status: 'error'; message: string };

export function useContentSearch({ text, resourceUid, enabled, lang, retryKey = 0 }: { text: string; resourceUid?: string; enabled: boolean; lang: AppLang; retryKey?: number }): ContentSearch {
  const query = text.trim();
  const [state, setState] = useState<ContentSearch>({ status: 'idle' });
  useEffect(() => {
    if (!enabled || query.length < SEARCH_MIN) {
      setState({ status: 'idle' });
      return;
    }
    let cancelled = false;
    // What showed stays while the next search runs (no flash of empty).
    setState(current => ({ status: 'loading', hits: current.status === 'ready' ? current.hits : current.status === 'loading' ? current.hits : undefined }));
    const timer = setTimeout(() => {
      searchContent(query, resourceUid).then(
        hits => { if (!cancelled) setState({ status: 'ready', hits, text: query }); },
        err => { if (!cancelled) setState({ status: 'error', message: errorMessage(err, lang) }); },
      );
    }, SEARCH_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, resourceUid, enabled, lang, retryKey]);
  return state;
}
