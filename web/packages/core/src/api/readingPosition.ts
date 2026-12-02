import { saveBookReadingPosition } from './rest/services/books';
import { getActiveProfileUid, getStoredUser } from './rest/token';
import { getLoadedProfile } from './profiles';
import { storage } from '../storage';

// Where the learner left off in each book (docs/book-details.md, Open book):
// the reader opens there when no page is asked for, and saves the page as
// it's read (useOpenBook). Per learner: the active profile, else the account,
// each a user whose `booksState[bookUid].lastReadPosition` the backend keeps
// (saveBookReadingPosition). What's saved here is also kept on the device
// until the user object is loaded again with it (the account's is stored at
// sign-in, a profile's when loaded), the latest of the two winning.

type Position = { pageIndex: number; at: string };
type BooksState = Record<string, { lastReadPosition?: Position } | undefined>;

const STORAGE_KEY = 'readingPositions';
const SAVE_DELAY_MS = 1500;

const learnerUid = (): string | undefined => getActiveProfileUid() ?? getStoredUser()?.uid;

// Saved from this device: learner → book → position.
let _local: Record<string, Record<string, Position>> | undefined;
function local(): Record<string, Record<string, Position>> {
  if (!_local) {
    try {
      _local = JSON.parse(storage().getItem(STORAGE_KEY) ?? '{}') ?? {};
    } catch {
      _local = {};
    }
  }
  return _local!;
}
function keepLocal(learner: string, bookUid: string, position: Position) {
  const all = local();
  all[learner] = { ...all[learner], [bookUid]: position };
  try {
    storage().setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Not kept on the device; the backend still has it.
  }
}

function fromUser(learner: string, bookUid: string): Position | undefined {
  const account = getStoredUser();
  const user = learner === account?.uid ? account : getLoadedProfile(learner);
  const state = (user as { booksState?: BooksState } | undefined)?.booksState;
  return state?.[bookUid]?.lastReadPosition;
}

const later = (a: Position | undefined, b: Position | undefined) => (!a ? b : !b ? a : Date.parse(b.at) > Date.parse(a.at) ? b : a);

// The page (its position in the book) where the learner left off, if known.
export function lastReadPageIndex(bookUid: string): number | undefined {
  const learner = learnerUid();
  if (!learner) return undefined;
  const position = later(fromUser(learner, bookUid), local()[learner]?.[bookUid]);
  return position && Number.isInteger(position.pageIndex) && position.pageIndex >= 0 ? position.pageIndex : undefined;
}

// The reader's page changed: kept at once on the device, sent once the page
// has settled (not every page flicked past). The same page again (NoChanges)
// and a failure are quiet: the next page sends again.
const _timers = new Map<string, ReturnType<typeof setTimeout>>();
export function noteReadingPosition(bookUid: string, pageIndex: number): void {
  const learner = learnerUid();
  if (!learner || !Number.isInteger(pageIndex) || pageIndex < 0) return;
  const known = local()[learner]?.[bookUid];
  if (known?.pageIndex === pageIndex) return;
  keepLocal(learner, bookUid, { pageIndex, at: new Date().toISOString() });
  const key = `${learner}:${bookUid}`;
  clearTimeout(_timers.get(key));
  _timers.set(
    key,
    setTimeout(() => {
      _timers.delete(key);
      saveBookReadingPosition({ userUid: learner, bookUid, pageIndex }, {}).catch(() => {});
    }, SAVE_DELAY_MS),
  );
}
