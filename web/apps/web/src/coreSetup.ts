import { configureCore } from '@edu-ai/core/config';
import { showMessage } from './components/ui/message-dialog';
import { currentDocumentLang } from './lib/useDocumentLang';

// The shared code's settings for the web, imported first in main.tsx.
configureCore({
  apiBaseUrl: import.meta.env.VITE_API_HOST,
  wsUrl: import.meta.env.VITE_WS_HOST,
  documentLang: currentDocumentLang,
  showMessage: message => void showMessage(message),
});
