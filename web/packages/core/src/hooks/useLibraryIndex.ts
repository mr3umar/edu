import { useMyBooks } from '../api/learning';

// Where a book stands in the library (0 first), for every platform: the kids'
// theme «البحّار» colours covers in turn by it (docs/kids-theme.md), so the
// book's page shows its cover in the library's colour. 0 until the library
// has loaded, or for a book not in it.
export function useLibraryIndex(bookUid: string | undefined): number {
  const books = useMyBooks(!!bookUid);
  const index = books.data?.findIndex(book => book.uid === bookUid) ?? -1;
  return Math.max(0, index);
}
