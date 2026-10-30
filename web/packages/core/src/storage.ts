// Where the shared code keeps small values that must survive a restart (the
// session tokens, the active profile). Synchronous, as localStorage: the web
// uses localStorage (the default); the mobile app passes a synchronous store
// (MMKV or SecureStore's sync API) through configureCore.
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

let _storage: KeyValueStorage | undefined;

export function setStorage(storage: KeyValueStorage): void {
  _storage = storage;
}

// Throws when there's none (as localStorage can); callers already catch that.
export function storage(): KeyValueStorage {
  const s = _storage ?? (globalThis as { localStorage?: KeyValueStorage }).localStorage;
  if (!s) throw new Error('No storage configured');
  return s;
}
