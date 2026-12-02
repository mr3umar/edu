# Dev setup

## Build & type-check
- `tsc -b` / `npm run build` already fail on unrelated errors: `App.tsx` (`Mic` state typing, unused import), `socket.ts`, `api/book*`, `* copy*` files. Filter `npx tsc -b` output to the files you touched.

## Lint
- Existing errors: `HomeView.tsx` (`react-hooks/set-state-in-effect`), `token.ts` (`prefer-const`), `createRestService.ts` (unused `_scope`).

## Patched dependencies
- `patches/` (patch-package, run by the root `postinstall` on every `npm install`): **react-native-screens 4.30.0**, `SheetDelegate.kt` (marked `[edu-ai patch]`): a one-height Android sheet with a nested-scrolling list settled in a state it had no case for and crashed; it goes back to open instead (overlays.md, Sheet sizes; 2026-11-30). Native code: a new dev build after it changes. Upgrading react-native-screens: check whether upstream fixed it (then delete the patch), else re-make it for the new version (`npx patch-package react-native-screens --exclude '(\.cxx|/build/|package\.json$)'`).

## Environment
- Vite "Cannot find native binding" (`@rolldown/binding-linux-x64-gnu`) = `node_modules` installed on another OS. Fix: `rm -rf node_modules && npm i`.
- **JavaScript stalls (mobile, development only)**: `lib/jsStalls.ts` logs `[perf] JS blocked …ms, after: …` when the JavaScript thread misses frames for over 100ms, naming what came just before (a screen, a page settling, the panel opening; `markJs`). The new Perf Monitor shows only the UI thread. With it, `[perf] render <part> …ms (mount|update|own)` for a part whose render took over a frame (React's `Profiler` round the panel, its chat and the screens; the companion provider's own hooks timed by hand), and `[perf] touch → <result>: …ms` from a finger touching the screen to a new screen's first frame or the panel's area starting to open (it includes the tap itself, ~100ms).
- **React Compiler (mobile, since 2026-10-25)**: on (`app.json` `experiments.reactCompiler`; the plugin comes with `babel-preset-expo`): it memoises components and hooks by itself, in the app and in core as Metro bundles them. It skips a function that disables a React lint rule (`eslint-disable … react-hooks/…`), sets a Reanimated value by `.value =` in what it compiles (`.set()` / `.get()` are its compatible form), reads a ref during render, or has `try … finally`. `node apps/mobile/scripts/check-react-compiler.cjs` lists what it skips and why (154 compiled, 50 skipped at first: the panel, chat, reader, page strip and most of core's hooks, which are memoised by hand). After turning it on or off, start Metro with a clear cache (`npx expo start -c`).
- **The Arabic body font (mobile and web)**: `python3 apps/mobile/scripts/make-body-arabic-font.py` (from the repo's root, packages installed) makes `AppBodyArabic-Regular.ttf` in `apps/mobile/assets/fonts` and `apps/web/public/fonts` from IBM Plex Sans Arabic: 7% larger glyphs, renamed (its licence, OFL, beside it). Run it again only to change the size (`UNITS_PER_EM`).
- **Reanimated worklets (mobile)**: a worklet captures the module constants used in its body, not in a default parameter (`duration = ZOOM_MS` failed on the UI thread: "Property 'ZOOM_MS' doesn't exist"); put defaults in the body. A shared value set from JavaScript and read straight back there can give its old value: set and read it on the UI thread (`runOnUI`). Neither shows in the type check or the bundle, only when it runs.
- **Window scroll across pages (web)**: `lib/useScrollRestore.ts`: a new page starts at the top, Back/Forward restore, a query-only change keeps the scroll.
- **Dialogs jumped the page to the top (web)**: Radix's scroll lock sets `overflow: hidden` on a 100%-high body, clipping the page. `styles.css` overrides it (`html body[data-scroll-locked]`, `overflow: visible`).
- **Slow taps (web)**: item tiles and topic cards are memoised; `inlineHtml` and `mathRtlHtml` cache per text.
