import { createRestService } from './rest/createRestService';
import { unwrap } from './auth';
import type { SearchContent } from '../domain';

// Searching the books' content (searchContent): passages (a page's
// explanation, question or title) matching the text, ranked; in one book
// (`resourceUid`) or across all of them.

export type SearchHit = SearchContent['Data']['result'][number];

const searchContentService = createRestService<SearchContent>('searchContent', params => ({
  method: 'POST',
  path: '/api/searchContent',
  body: { params },
}));

export async function searchContent(text: string, resourceUid?: string): Promise<SearchHit[]> {
  const data = await unwrap(searchContentService({ text, ...(resourceUid ? { resourceUid } : {}) }, {}));
  // Best first (as ranked).
  return [...(data.result ?? [])].sort((a, b) => b.score - a.score);
}
