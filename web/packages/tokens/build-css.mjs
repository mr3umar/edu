// Writes theme.css (CSS custom properties) from tokens.json, for the web.
// Run: npm run build:css -w @edu-ai/tokens (docs/design-system.md, Status and sources).
import fs from 'node:fs';

const t = JSON.parse(fs.readFileSync(new URL('./tokens.json', import.meta.url)));
const block = (selector, vars) =>
  `${selector} {\n${Object.entries(vars).map(([k, v]) => `  --${k}: ${v};`).join('\n')}\n}\n`;
const colors = scheme => Object.fromEntries(Object.entries(t.color[scheme]).map(([k, v]) => [`color-${k}`, v]));
const subjects = scheme => Object.fromEntries(t.color.subjects.flatMap(s => [
  [`color-subject-${s.name}-tint`, s[scheme].tint], [`color-subject-${s.name}-ink`, s[scheme].ink]]));
const elevation = scheme => Object.fromEntries(Object.entries(t.elevation[scheme]).map(([k, v]) => [`shadow-${k}`, v]));
const trail = scheme => Object.fromEntries(Object.entries(t.trail[scheme]).map(([k, v]) => [`trail-${k}`, v]));
const bezier = p => `cubic-bezier(${p.join(', ')})`;

const shared = {
  'font-sans': `'${t.font.family}', ui-sans-serif, system-ui, sans-serif`,
  ...Object.fromEntries(Object.entries(t.radius).map(([k, v]) => [`radius-${k}`, `${v}px`])),
  ...Object.fromEntries(Object.entries(t.motion.duration).map(([k, v]) => [`duration-${k}`, `${v}ms`])),
  ...Object.fromEntries(Object.entries(t.motion.easing).map(([k, v]) => [`ease-${k}`, bezier(v)])),
  'ai-gradient': `linear-gradient(135deg, ${t.ai.gradientFrom}, ${t.ai.gradientTo})`,
};

const css = `/* Generated from tokens.json by build-css.mjs — don't edit by hand. */\n\n`
  + block(':root', shared) + '\n'
  + block(":root, :root[data-theme='light']", { ...colors('light'), ...subjects('light'), ...elevation('light'), ...trail('light') }) + '\n'
  + block(":root[data-theme='dark']", { ...colors('dark'), ...subjects('dark'), ...elevation('dark'), ...trail('dark') });
// The kids' theme «البحّار» / Sailor (docs/kids-theme.md), on <html data-style='sailor'>: H's colour roles it changes, and its own (world, week card, deck, companion).
const sv = scheme => ({
  ...Object.fromEntries(Object.entries(t.sailor[scheme]).map(([k, v]) => [`color-${k}`, v])),
  ...Object.fromEntries(Object.entries(t.sailor.world).map(([k, v]) => [`sailor-${k}`, v])),
  ...Object.fromEntries(Object.entries(t.sailor.week[scheme]).map(([k, v]) => [`sailor-week-${k}`, v])),
  ...Object.fromEntries(Object.entries(t.sailor.deck[scheme]).map(([k, v]) => [`sailor-deck-${k}`, v])),
  ...Object.fromEntries(Object.entries(t.sailor.companion[scheme]).map(([k, v]) => [`sailor-companion-${k}`, v])),
  'sailor-progress': t.sailor.progress[scheme],
  ...Object.fromEntries(Object.entries(t.sailor.levels[scheme]).map(([k, v]) => [`sailor-level-${k}`, v])),
  'sailor-sky': t.sailor.sky[scheme],
  ...Object.fromEntries(Object.entries(t.sailor.practice[scheme]).map(([k, v]) => [`sailor-${k}`, v])),
  // A symbol on a white button (the cover's): the soft navy in both themes.
  'sailor-ink': t.sailor.ink,
  // Words and chips over a daylight painting (Sailor 2's plan cards): the same in both themes.
  ...Object.fromEntries(Object.entries(t.sailor.painted).filter(([k]) => !k.startsWith('$')).map(([k, v]) => [`sailor-painted-${k}`, v])),
  ...Object.fromEntries(Object.entries(t.sailor.pairs[scheme]).map(([k, v]) => [`sailor-${k}`, v])),
  ...Object.fromEntries(Object.entries(t.sailor.avatar).flatMap(([who, c]) => [[`sailor-avatar-${who}-fill`, c.fill], [`sailor-avatar-${who}-ink`, c.ink]])),
  'radius-sheet': `${t.sailor.radius.sheet}px`,
  'sailor-shadow-sticker': t.sailor.shadow[scheme === 'dark' ? 'sticker-dark' : 'sticker'],
  'sailor-shadow-float': t.sailor.shadow[scheme === 'dark' ? 'float-dark' : 'float'],
});
const sailorCss = '\n' + block(":root[data-style='sailor'], :root[data-style='sailor'][data-theme='light']", sv('light')) + '\n'
  + block(":root[data-style='sailor'][data-theme='dark']", sv('dark'));
fs.writeFileSync(new URL('./theme.css', import.meta.url), css + sailorCss);

// The mobile app's theme (Uniwind, Tailwind v4): per-theme colours as
// @variant blocks (every theme defines the same variables), the rest as
// @theme. Fonts: React Native needs one family per weight (loaded in
// apps/mobile), so they're utilities of their own. The text's (font-body,
// font-body-medium, font-body-semibold: everything but titles) are names the
// app registers as it starts (apps/mobile/src/lib/appFonts.ts), each under a
// name of its own; these are Readex Pro's, the default, and the app sets the
// variables to the faces of the user's language and Arabic pairing (core's
// lib/arabicFontChoice: text in Plex one size up or Noto Naskh Arabic, titles
// in Readex Pro or that Plex). Titles and display numbers only: font-title,
// font-title-medium.
const indent = (vars, pad) => Object.entries(vars).map(([k, v]) => `${pad}--${k}: ${v};`).join('\n');
// Sailor's own colours as colour utilities on the phone (bg-sailor-sky, text-sailor-ink…): every theme defines them
// (the standard themes with Sailor's values, unused there), so each @variant has the same variables.
// (Uniwind wants every theme to have the same variables: a name either scheme has, in both; a value that isn't a
// colour, as the night week card's ring ('none'), is transparent.)
const isColor = val => typeof val === 'string' && /^#|^rgba?\(|^transparent$/.test(val);
const sailorNames = [...new Set(['light', 'dark'].flatMap(sc => Object.entries(sv(sc)).filter(([k, val]) => k.startsWith('sailor-') && (isColor(val) || val === 'none')).map(([k]) => k)))];
const sailorOwn = scheme => {
  const v = sv(scheme);
  return Object.fromEntries(sailorNames.map(k => [`color-${k}`, isColor(v[k]) ? v[k] : 'transparent']));
};
// The small text sizes (text-xs, text-11, text-11h, text-12, text-12h): the standard's as named; Sailor's a step up,
// 13 (the web's styles.css does the same for its classes; docs/kids-theme.md).
const smallText = sailor => sailor
  ? { 'text-xs': '13px', 'text-11': '13px', 'text-11h': '13px', 'text-12': '13px', 'text-12h': '13px' }
  : { 'text-xs': '12px', 'text-11': '11px', 'text-11h': '11.5px', 'text-12': '12px', 'text-12h': '12.5px' };
const variant = scheme => `    @variant ${scheme} {\n${indent({ ...colors(scheme), ...subjects(scheme), ...sailorOwn(scheme), ...smallText(false) }, '      ')}\n    }`;
// The kids' theme «البحّار» / Sailor on the phone: two themes of its own (Uniwind's extraThemes), H's colours with
// Sailor's roles over them.
const sailorVariant = scheme => `    @variant sailor-${scheme} {\n${indent({ ...colors(scheme), ...subjects(scheme), ...Object.fromEntries(Object.entries(t.sailor[scheme]).map(([k, v]) => [`color-${k}`, v])), ...sailorOwn(scheme), ...smallText(true) }, '      ')}\n    }`;
const uniwind = `/* Generated from tokens.json by build-css.mjs — don't edit by hand. */\n\n`
  + `@layer theme {\n  :root {\n${variant('light')}\n${variant('dark')}\n${sailorVariant('light')}\n${sailorVariant('dark')}\n  }\n}\n\n`
  + `@theme {\n${indent({
    'font-body': 'ReadexPro_400Regular',
    'font-body-medium': 'ReadexPro_500Medium',
    'font-body-semibold': 'ReadexPro_600SemiBold',
    'font-title': 'ReadexPro_600SemiBold',
    'font-title-medium': 'ReadexPro_500Medium',
    ...Object.fromEntries(Object.entries(t.radius).filter(([k]) => k !== 'full').map(([k, v]) => [`radius-${k}`, `${v}px`])),
  }, '  ')}\n}\n`;
fs.writeFileSync(new URL('./uniwind.css', import.meta.url), uniwind);
console.log('theme.css and uniwind.css written');
