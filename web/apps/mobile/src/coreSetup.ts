import { LogBox } from 'react-native';
import { configureCore } from '@edu-ai/core/config';
import { getAppLang } from './lib/appLanguage';
import { kvStorage } from './lib/storage';

// The shared code's settings for mobile, imported first by the root layout.
configureCore({
  apiBaseUrl: process.env.EXPO_PUBLIC_API_HOST,
  storage: kvStorage,
  wsUrl: process.env.EXPO_PUBLIC_WS_HOST,
  documentLang: getAppLang,
  // Not shown: the only one is the companion not being reached, which the AI
  // icon shows already (offline: its searching wifi).
  showMessage: message => console.log('[core]', message.title, message.description ?? ''),
});

// Development builds show warnings on screen (LogBox): the socket's, while
// it's offline or reconnecting, are the AI icon's to show (its wifi), in
// the terminal only.
LogBox.ignoreLogs(['[socket]', '[core]']);
