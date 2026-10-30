# Design system (H)

## General

### Status and sources
- **Chosen look: H** (decided 2026-10-23/24, from mocks of directions A–G). G's bento home, F's companion banner and input sheets, ink-black main actions, a neutral graphite dark mode. **Nothing here is built yet**: the app still has the previous look. It rolls out page by page (order below).
- **Mocks**: the "My Learning – phone cards" design canvas (claude.ai/artifact/JFLPhnzasWqgXp7DBXshwj). The main page has H; the old directions are under "Explorations". Artboards: `FinalHome`, `FinalHomeGraphite` (dark), `FinalTarget` (new plan sheet), `HomeV2` / `HomeV2Scrolled` (current home and its scrolled header), `SubjectTop` / `SubjectScrolled` (inner page), `HPanel*` (companion panel, light and dark, bar and conversation), `HMotion` (interactive motion), `TabletHome`, `TabletReader`, `Practice*` (2026-10-30, approved and built on the phone: start sheet, preparing, flashcards front/back/summary, a quiz board per question type, answered, summary). Mocks show the look; this doc wins where they differ.
- **UI system**: built today with shadcn/ui + Radix + Tailwind on Material 3 principles. The system may be replaced later; the tokens and rules here don't depend on it. A React Native app will follow (see React Native).
- **Design lab** (`theme.md`): every option stays. H only changes which value is the default as each part is built (Sheet position, Solid panel, Readex font, dark tutor bubbles, AI duo accent, dim pages on, collapse to icon on).

### Principles
- **AI-native and calm**: cool neutral surfaces, colour used sparingly, the AI as the only thing that glows. It fits the AI icon (dark tile, teal→violet face, warm lamp).
- **The companion is always within reach**, and is never covered by the app's own overlays.
- **The interface reacts, the AI lives**: screens move only when the user acts; only the companion (icon, glow, banner aurora) moves on its own, slowly.
- **Bento for overview, calm for reading**: tiles of mixed sizes and big numbers on home and stats; plain, quiet surfaces in the reader and sheets.
- **App-like on the web**: phone patterns everywhere (bottom sheets, a bottom-edge companion, big touch targets, safe areas, installable).

### Colour roles
**Source of truth for values: `packages/tokens/tokens.json`** (with `theme.css` generated from it for the web); the tables here explain them. Same token names as today (`styles.css`); H changes their values. Danger (not in the mocks) is in the tokens file. Every text pair there is checked at ≥4.5:1. Light / graphite dark:

| Role | Token | Light | Dark |
|---|---|---|---|
| Page | `--color-bg` | #F3F4F8 | #0F1012 |
| Card, sheet, panel | `--color-surface` | #FFFFFF | #1A1B1F |
| Controls, tracks, segmented bg | `--color-surface-2` | #F1F2F6 | #26282D |
| Hairlines, empty tracks | `--color-surface-3` | #ECEEF3 | #2A2C31 |
| Field and secondary-button edge | `--color-border` | #E3E5EC | #2A2C31 |
| Card ring (light only) | `--shadow-card` | 0 0 0 1px #E6E8EF | none: depth from the surface step |
| Text | `--color-text` | #12141C | #ECEDF0 |
| Secondary text | `--color-text-muted` | #5B6072 | #A0A3AD |
| Faint text (≥4.5:1 still) | `--color-text-faint` | #646A7E | #8E919B |
| **Primary action** (ink) | new `--color-primary` / `-foreground` | #12141C / #FFFFFF | #ECEDF0 / #0F1012 |
| Accent: links, small accents | `--color-accent` (text) | #5B2BD0 | #B7A8FF |
| Accent fill / tint | `--color-accent-600` / `-50` | #6D28D9 / #EEEAFF | #A897F5 / #25213A |
| Live, progress, on track | `--color-live` / `-ink` / tint | #14B8A6 / #0F766E / #E2F6F3 | #3FBFB0 / #6FD6C9 / #1B2D2B |
| Behind | `--color-warning` / ink / tint | #F59E0B / #9A5800 / #FEF3E2 | #E0A44A / #F0B866 / #3A2C17 |
| Done | accent | #7C5CFA ring / #5B2BD0 ink / #EEEAFF | #9C88F2 / #B7A8FF / #25213A |

- **Status**: behind = orange, on track = teal, done = violet. A chip is tint plus ink; a ring or bar uses the fill.
- **Subjects**: each subject's soft tint with deep ink text, light and dark, comes from the backend (`listSubjects`: `tints`, plus a `color` for dots and charts), all in one lightness band (tint ≈ L 95%, ink ≈ L 34%; dark tint ≈ L 27%, ink ≈ L 90%), ink on tint ≥ 4.5:1. A subject it doesn't list falls back to the token set, picked by key: violet #EEEAFF/#2E1A78, teal #E2F6F3/#0B4F48, blue #E8EFFB/#1E3F7A (dark #25213A/#D9D1FF, #1B2D2B/#BFEDE6, #1D2533/#C9D8F5). Never loud fills.
- **Reserved for the AI**: the face gradient rgb(96,225,210) → rgb(168,150,255) (`config/aiIcon.ts`), its glow, and the **aurora** (two blurred radial blobs, teal 28% and violet 30%, half that in dark) behind the companion's banner and plan box. Never on buttons, tiles or backgrounds elsewhere.
- **Dark mode is graphite**: no borders on tiles, no glows on tiles or rings, and slightly muted status colours. Book pages stay white, dimmed to 86% (Dim pages); boards stay white. A blue-ink dark with glowing tiles ("Night lab") and a warm charcoal were tried and rejected (too noisy; too warm).

### Type
- **Readex Pro for titles only** (page, section, sheet and dialog titles, the greeting, the reader's book title; 2026-10-26: **not** the names of things in lists and grids, a plan's, a book's, a subject's, a topic's, the account's name: those are the text font, semibold; tab and segmented-control labels are the title font, semibold selected and medium otherwise) **and display numbers** (Display, Number L, M), and for all English text. **Arabic text in IBM Plex Sans Arabic, one size up, at every weight**: body, labels, buttons, chips, options, list rows (a conversation in the history is a row, not a title) (2026-10-25; decided 2026-10-25: Readex reads wide and geometric over several lines of Arabic, Plex's more traditional shapes are easier on long text; Plex draws its Arabic smaller, so its glyphs are 7% larger at the same size, 14.5 reading as 15.5: the font file itself, "AppBody Arabic", as the sizes are set everywhere). **Arabic font pairings** (2026-10-26, the phone's account settings, under the language; core's `lib/arabicFontChoice`): «عصري» (the default: titles Readex Pro, text Plex one size up), «كتابي» (titles Readex Pro, text **Noto Naskh Arabic**, the style of printed school books, easier over long text), «كتابي بعناوين هادئة» (titles Plex one size up, text Naskh). Chosen from a comparison page (claude.ai/artifact/3D1iWgqTfuUQgwCEQu57da) with Naskh over Vazirmatn, Noto Sans Arabic and Almarai. English stays Readex Pro. **Western digits**, tabular (`font-variant-numeric: tabular-nums`) wherever numbers line up.

| Style | Size / weight | Use |
|---|---|---|
| Display | 64–88 / 500, −0.04em, line 0.9 | The hero number (this week) |
| Number L | 44–56 / 500, −0.03em | Stat tiles, subject counts |
| Number M | 30–36 / 500 | Plan and topic percentages |
| Title L | 26–30 / 600 | Greeting, an inner page's large title |
| Title | 19–20 / 600 | Section headers |
| Title S | 15–17 / 600 | Card titles |
| Body | 14–15 / 400, line 1.6–1.7 | Text, bubbles |
| Label | 13–14 / 500 | Buttons, chips, field labels |
| Caption | 12 / 400–500 | Card meta, status chips |
| Micro | 10–11 | Day letters under charts |

### Shape, spacing, elevation
- **Radius**: 28 hero tiles and sheets' top corners; 24 cards; 20–22 tiles inside sheets; 14–18 buttons and fields; full for chips and round buttons. Add `--radius-2xl: 1.75rem` (28) to the existing sm–xl.
- **Spacing** on a 4px grid. Phone: 14–16 side gutter, 10 between tiles, 16–18 inside cards, 14 above a section header. Tablet and desktop: 32 gutter, 14 between tiles, 18–22 inside cards.
- **Elevation**: cards are flat (a 1px ring in light, a surface step in dark). Only floating layers have shadows: sheets and the companion panel cast theirs upward (dark: a lit hairline on the open edge), and the collapsed companion has a soft lift.
- **Touch targets** at least 44px; the main buttons are 46–56 tall.

### Components (to build in `src/components/ui`)
- **Button**: primary (ink), secondary (surface with a 1px border), tonal (surface-2), link (accent text). **IconButton**: round 44. Press feedback is a 0.97 scale with a slight tint; no rings (CLAUDE.md).
- **Chip** (40 tall, pill; selected = ink), **SegmentedControl** (surface-2 track, selected = surface with a hairline shadow), **StatusChip** (tint and ink).
- **Card / Tile**, **StatTile** (label, big number, optional mini chart), **ProgressRing** and **ProgressBar** (with an empty state), **SectionHeader** (title plus an optional action: "عرض الكل", "خطة جديدة"), **BookCard** (cover, reading-progress line, page and items), **SubjectTile**.
- **PageHeader** (large title that becomes a compact bar), **HomeHeader** (greeting that becomes a chip bar), **Sheet** (bottom sheet, `vaul` on the web), **EmptyState**, skeleton **Placeholder**s, **Toast**, **OverlayPill**.
- **CompanionHint** (the companion icon plus a bubble or banner; tapping opens the companion with that prompt): the one way the companion speaks outside its panel.
- Fields (see CLAUDE.md): neutral focus cue, never the accent.

### Layout and navigation
- **No bottom tab bar** for now: home is the hub, and the bottom edge belongs to the companion. Revisit when sections grow; then a tab bar with the companion in its centre.
- **Home**: header (greeting, profile avatar) → companion banner → this week → streak and journey → **خططي** (my plans) → **مكتبتي** (my library) → by subject. No Practice section.
- **Home scrolled**: once the greeting has scrolled away, a compact 64px header slides in (the page colour with a hairline): chips **خططي** and **مكتبتي** (jump to the section; the one in view is selected) and the profile avatar. No search box: searching goes through the companion. It goes away at the top.
- **Inner pages**: round back and ⋯ buttons, then a large title with a subtitle. On scroll: a compact bar with back, the title centred, and ⋯. The same on every inner page.
- **Breakpoints**: phone ≤600 (single column); 601–1023 (content in a centred column ≤770, 2–4 columns of tiles); ≥1024 desktop and tablet landscape (the same column for app pages).
- **Tablet** (Android, 2026-10-25; the phone app, mobile.md): pages in the centred column; home as TabletHome (banner and this week side by side, plans three across, the library four across, the subjects a bento: the most learned wide, then four across), with home v2's content; tiles two across in lists; sheets as a centred card (at most 560 wide, 82% tall, over the scrim, clear of the companion's panel); the companion's sheet at most 640 wide, centred (Material 3's large-screen bottom sheet), taller. A tablet is a 600+ shorter side; a phone turned sideways stays a phone.
- **Reader with the companion**: a **side column** (≈420px, on the trailing side: left in Arabic) whenever the page fits beside it at a comfortable size (from about 1024px wide), on desktop too; otherwise the **bottom panel**, against the bottom edge (Sheet position). Switches live on resize. The column (TabletReader) is always open: its head, the tab's content, then the bar and the field; 12 from the screen's edges and the page, radius 24, a hairline ring and a soft shadow. Built on the phone app (tablets in landscape); the web doesn't have it yet.
- **English** mirrors Arabic (logical start/end only).

### The companion
- It's an **AI companion**, never a teacher or tutor, in anything user-facing. Its name and nature are still to be decided; the stand-in is «رفيقك» / "your companion".
- **Icon**: the live `AiCharacter` only, never a static copy. Sizes: 40 in the bar, 44–48 inline, 52–60 in a banner, 64 collapsed. **At most one per screen.**
- **Starts collapsed** (the icon in the bottom corner). On home's first load it sits in the banner and **docks to the corner** as the banner scrolls away: the same icon flies there (≈320ms), once the banner is mostly out of view, and returns once it's mostly back (no jitter at the edge). Its status carries on in flight. With reduced motion it fades instead of flying. Pages without a banner start in the corner.
- It speaks outside its panel only through **CompanionHint**: a real suggestion that opens the companion with that context; no fake states.
- The status-change rules (`theme.md`) and its gestures (thinking lean, "got it" hop, welcome) are unchanged.

### Overlays and the companion panel
- **Layers**, bottom to top: page → content overlays (knowledge item, image viewer with previous/next, quiz, the new-plan sheet) → **the companion panel** → blocking dialogs only (confirm, payment, session expired) → toasts. The panel is always usable, even with an overlay open.
- **Which sheets are over it, which under** (decided 2026-10-30): a sheet is **under the panel** when it's about what's being learned and the companion can help with it (a knowledge item with Explain, a plan, the new-plan and practice start sheets, the quiz, the image viewer): the companion stays within reach above it. A sheet is **over the panel** when it's about the app or the account, not the learning (the account, the energy balance, profile and password pages), or a picker that needs the whole bottom of the screen (the book's index): the panel steps aside while it's open (the phone's `STEPS_ASIDE`, CompanionPanel.tsx) and is back when it closes. Blocking dialogs are always over everything. A new sheet picks one of the two by this rule.
- **Phone**: an overlay ends at the top of the panel's bar; the page behind it is dimmed, the bar isn't. Opening the panel's chat while an overlay is open **folds the overlay into a pill** above the panel ("جمع الكسور ×"); tapping it unfolds it, × closes it. **Side column**: no fold (both fit), and overlays cover the page area only.
- **One overlay at a time** (a new one replaces it). **Back**: closes the chat (the overlay unfolds), then the overlay, then the panel's area.
- **Context**: while an overlay is open (or folded) the companion's input shows a removable chip ("حول: الصورة 2"), so "explain this" means what's open.
- **Knowledge item**: content, Explain (answers in the panel; the item stays), Open page. **Image viewer**: swipe or ‹ ›, "2 / 5", close; the image shown is the one discussed. **Quiz**: one question per card, big answer buttons, progress dots; the companion can hint but doesn't give the answer; a wrong answer gets a calm shake and tint.

### Motion
- **Source**: use the UI system's standard motion (today Material 3's tokens and shadcn/Radix enter and exit patterns; `vaul`'s sheet motion) wherever it doesn't conflict with the current animation logic (Waiting and status; the panel's layout sequence and instant tab switches, `tutor-panel.md`). Keep custom animations only for specific cases (the AI icon, the knowledge bulb and ring, chat messages rising, the panel sequence), adapting a standard one when it's similar.
- **Today's values**: enter `cubic-bezier(0.2, 0, 0, 1)`; exits shorter; 100ms press, ~160–240ms small things, 320ms sheets, pages and the panel opening, 600ms rings and count-ups, 14s ambient loops (the icon's colour turn, the aurora drift).
- **Patterns**: a press is a 0.97 scale; sheets rise from the bottom; inner pages slide in from the reading side (from the left in Arabic) and back out; home tiles fade up one after another (30ms apart) on the session's first view only; rings and big numbers fill and count up once when first visible, and later only when the value changes.
- **Reduced motion**: short fades only (no slides, scales, count-ups or aurora drift); rings show their value; the icon keeps only its lean.

### Waiting and status
One principle (CLAUDE.md): don't show a wait or a state straight away, keep it up long enough to read, one thing out before the next comes in. The values differ by purpose:

| What | Wait before showing | Shown at least | Out | Source |
|---|---|---|---|---|
| Loading placeholder or spinner | 150ms (300ms for the Files list and the knowledge ring's analysis spin) | 300ms (600ms until 2026-10-26) | 180ms fade | `useLoadingPlaceholder` |
| The AI icon's states | until it settles | one animation cycle | old face out, then new in | `theme.md`, "Status changes" |
| The icon's badge | 350ms | 900ms | 130ms swap | `theme.md`, badge |

- **Arrival**: after a fast load (no placeholder), content arrives with its entrance (tiles fading up, count-ups, rings). After a placeholder, the content fades in once, without its entrance. Count-ups and rings start when the content is visible, not when the screen mounts.

### Gamification and celebrations
- Reward learning, not tapping: daily streak, plans, item levels (existing); to add: milestones (first plan done, 7-day streak, 100 items, a topic mastered), a weekly recap from the companion, a streak freeze (once a week), personal bests. No leaderboards by default (stress, minors' privacy). Needs backend support (none yet).
- **Three sizes**: small (an item learned: its ring ticks, a soft vibration on phones); medium (a plan done, a topic mastered: the ring closes, the check draws, the companion hops, one line from it); large (a milestone: one full-screen moment with a badge card and the companion's welcome, optional share). **No confetti.**
- Never during reading or a playing answer (they wait for a pause); one at a time; sound off by default; reduced motion gets fades.

### Subscription and limits (early assumptions)
- **Wording**: the subscription (اشتراكي, "My subscription") with tiers **الأساسي** (Basic) and **Pro**; «ترقية إلى Pro» (Upgrade to Pro); «جرّب Pro مجاناً لمدة 3 أيام» (Try Pro free for 3 days). Never "plans" (those are learning plans), never «الباقة».
- **Decided (2026-10-30)**: the energy word is **الطاقة**, its balance **رصيد الطاقة** (Energy balance), shown as a number (this week's percent left, `getUserBalance`); one balance shared by the account and its profiles.
- **Assumed**: Basic has a low daily energy cap and no voice; Pro has a high cap and voice; a 3-day Pro trial. Energy is spent by the companion and by page analysis. Payment through Apple and Google first. The **main account** pays (profiles).
- **Rules**: reading the book is always free; never cut off mid-answer (the current answer finishes); at the limit the companion says so in its own bubble, with when it resets and Upgrade; on Basic, voice buttons stay visible with a small Pro mark that explains it and offers the trial. Only the main account sees Upgrade and the paywall; an additional profile at the limit is told to ask the main account's holder. The Pro mark is ink, never the AI gradient. No usage meter until the metrics are defined.
- Backend needed (none yet): plan, usage, a quota error code, purchase checks.

### Wording
- **Plans**, not targets: «خططي», «خطة جديدة», «أنشئ الخطة»; «خطة مذاكرة» once in the new-plan sheet's subtitle or onboarding. «تحدٍّ» (challenge) is kept for gamification. Code and API names keep `target` until that UI is touched.
- **مكتبتي** (my library) for the books section. **رفيقك** for the companion (stand-in).

### React Native
- The phone app will be React Native. Plan for it: one token source (`packages/tokens/tokens.json`) generating the web theme and the mobile one (Uniwind, Tailwind v4); React Native Reusables (shadcn's port, same names and props); Reanimated for motion with the same tokens; `@gorhom/bottom-sheet`; lucide-react-native; the AI icon via Skia. Shared code: `api/`, `domain.d.ts`, stores, `lib`. Only logical start/end styles; no web-only effects in shared components.

### Rollout
- Directly, page by page, each finished before the next: tokens and dark mode → shared components → home → learning and subject pages → plan and item sheets → companion panel → reader header, profile, sign-in.

### Open (placeholders until decided)
- The companion's name and nature; the exact side-column breakpoint; the backend for milestones, plans and quotas.

## User Story: Open the app
The student opens the app: home's tiles fade up one after another, this week's number counts up, the plan rings fill. The companion sits in its banner with a suggestion ("3 items get you back on track in science"). Scrolling down, the banner's icon goes under the header and the companion rises into the bottom corner (a hand-over: one icon at a time, never two, no flight across the screen); a slim header with خططي, مكتبتي and the avatar slides in. Scrolling back up reverses both.

## User Story: Ask about what's open
In the reader on a phone, the student opens a knowledge item, then taps the companion: the item folds into a pill above the panel and the input shows "حول: جمع الكسور". They ask, read the answer, tap the pill: the item unfolds. On a wide screen the companion is a side column and nothing folds.

## User Story: Finish a plan
The student learns the last item of a plan: when the answer ends, the plan's ring closes, its check draws itself, the companion hops and says one line. Nothing interrupts while the answer is playing.

## User Story: Reach the daily limit
On Basic, the student's energy runs out mid-session: the current answer finishes; the companion then says the energy is used up for today, when it comes back, and offers Upgrade (or, on an additional profile, to ask the main account). Reading the book carries on.
