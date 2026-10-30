import { setApiBaseUrl } from './api/rest/http';
import { setStorage, type KeyValueStorage } from './storage';
import type { DocumentLang } from './lang';

// A message the shared code needs the user to see (e.g. the companion can't
// be reached): each app shows it its own way (the web's message dialog, a
// native alert).
export type CoreMessage = { tone: 'danger' | 'info'; title: string; description?: string };

type CoreSettings = {
  // The companion's live connection (WebSocket).
  wsUrl: string;
  // The language the user is seeing now, sent with every message so the
  // companion answers in it.
  documentLang: () => DocumentLang;
  showMessage: (message: CoreMessage) => void;
};

const settings: CoreSettings = {
  wsUrl: '',
  documentLang: () => 'ar',
  showMessage: message => console.warn('[core]', message.title, message.description ?? ''),
};

export function coreSettings(): Readonly<CoreSettings> {
  return settings;
}

// What each app gives the shared code at startup, before anything else runs:
// the API host, and on mobile its storage (the web's default is
// localStorage); for the companion, its socket's address, the language, and
// how to show a message.
export function configureCore(options: {
  apiBaseUrl: string | undefined;
  storage?: KeyValueStorage;
  wsUrl?: string;
  documentLang?: () => DocumentLang;
  showMessage?: (message: CoreMessage) => void;
}): void {
  setApiBaseUrl(options.apiBaseUrl);
  if (options.storage) setStorage(options.storage);
  if (options.wsUrl !== undefined) settings.wsUrl = options.wsUrl;
  if (options.documentLang) settings.documentLang = options.documentLang;
  if (options.showMessage) settings.showMessage = options.showMessage;
}
