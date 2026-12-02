// First: the shared code's settings (API host).
import './coreSetup';
import React from 'react';
import ReactDOM from 'react-dom/client';
// First, before the router: see panelHistory.
import './lib/panelHistory';
import App, { AppProvider } from './App';
import './styles.css';
import { getAppLang, setAppLang } from './lib/appLanguage';
import { initAppTheme } from './lib/appTheme';
import { getArabicFonts } from '@edu-ai/core/lib/arabicFontChoice';
import { BOARD_BASE_HEIGHT, BOARD_DRAW_SIZE } from '@edu-ai/core/lib/boardSize';

// Start in the session language saved from last time (Arabic by default).
setAppLang(getAppLang());
initAppTheme();
// The board boxes' fixed heights follow core's board size (Panel.css,
// --board-cut): shorter boards, shorter boxes.
document.documentElement.style.setProperty('--board-cut', `${BOARD_BASE_HEIGHT - BOARD_DRAW_SIZE.height}px`);
// And a board's shape before it's fitted (the chat's thumbnails keep its
// place meanwhile): most come out this shape, so their box doesn't change
// size as they show.
document.documentElement.style.setProperty('--board-aspect', `${BOARD_DRAW_SIZE.width} / ${BOARD_DRAW_SIZE.height}`);
// (and its width: a chat bubble with a board above its text, on a wide screen, is that wide — Panel.css)
document.documentElement.style.setProperty('--board-draw-width', `${BOARD_DRAW_SIZE.width}px`);

// Hold the first render until the web fonts are ready so text doesn't paint in
// a fallback font and then visibly swap. The timeout keeps a slow or blocked
// font request from delaying the app for long.
const FONT_WAIT_MS = 1500;
// The faces of the user's pairing (styles.css; core's lib/arabicFontChoice).
const PAIRING = getArabicFonts();
const TEXT_FACE = PAIRING === 'readex-plex' ? 'AppBody Arabic' : 'AppNaskh Arabic';
const FONTS = [
  ...[400, 500, 600].map(weight => `${weight} 1em "AppReadex"`),
  ...[400, 500, 600].map(weight => `${weight} 1em "${TEXT_FACE}"`),
  ...(PAIRING === 'plex-naskh' ? [500, 600].map(weight => `${weight} 1em "AppBody Arabic"`) : []),
];

function waitForFonts(): Promise<unknown> {
  if (!document.fonts?.load) return Promise.resolve();
  const loaded = Promise.all(FONTS.map(font => document.fonts.load(font, 'aبc'))).catch(() => {});
  const timeout = new Promise(resolve => setTimeout(resolve, FONT_WAIT_MS));
  return Promise.race([loaded, timeout]);
}

waitForFonts().then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <AppProvider>
      <App />
      </AppProvider>
    </React.StrictMode>
  );
});
