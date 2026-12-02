// On trial (see trialOption): the app's Arabic font, from Google Fonts.
// 'noto' (Noto Sans Arabic, loaded by index.html) as it's always been;
// 'readex' (Readex Pro: Lexend, a font made for easier reading, extended to
// Arabic) for Arabic and English alike; 'plex' (IBM Plex Sans Arabic) and
// 'almarai' for Arabic only, English staying in Plus Jakarta Sans;
// 'readex-plex' (the phone's, design-system.md Type): Arabic text at every
// weight in IBM Plex Sans Arabic one size up (the phone's files,
// public/fonts/AppBodyArabic-*, by @font-face), titles in Readex Pro. Applied as
// <html data-font>, styled in styles.css. Only the chosen font is loaded:
// here when it's picked, by index.html before the first paint after that.
// Unset: 'noto'.

import { createTrialOption } from './trialOption';

export type AppFont = 'noto' | 'readex' | 'plex' | 'almarai' | 'readex-plex';

const option = createTrialOption<AppFont>('app-font', 'data-font', ['noto', 'readex', 'plex', 'almarai', 'readex-plex']);

// Each one's family name and stylesheet (index.html has the same list).
export const APP_FONTS: Record<AppFont, { family: string; href?: string }> = {
  noto: { family: 'Noto Sans Arabic' },
  readex: { family: 'Readex Pro', href: 'https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300..700&display=swap' },
  plex: { family: 'IBM Plex Sans Arabic', href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap' },
  almarai: { family: 'Almarai', href: 'https://fonts.googleapis.com/css2?family=Almarai:wght@300;400;700;800&display=swap' },
  'readex-plex': { family: 'Readex Pro', href: 'https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300..700&display=swap' },
};

// Adds the font's stylesheet once.
function load(font: AppFont) {
  const href = APP_FONTS[font].href;
  if (!href || document.querySelector(`link[href="${href}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  document.head.appendChild(link);
}

export const appFont = {
  ...option,
  set: (font: AppFont) => {
    load(font);
    option.set(font);
  },
};
