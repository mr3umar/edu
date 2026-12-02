# Design system (H)

## General

### Status and sources
- **Look H** (decided 2026-10-23/24 from directions A–G): bento home, the companion's banner, ink-black main actions, graphite dark mode. Built on the web and the phone (rollout done 2026-11-13; the old web: git tag `web-before-h`).
- **Mocks**: the design canvas (claude.ai/artifact/JFLPhnzasWqgXp7DBXshwj), page "H – chosen" (home, inner pages, panel, tablet, practice, book pages), "Plan creation", "Plan trail". This doc wins where they differ.
- **Values**: `packages/tokens/tokens.json` (colours light and dark, trail colours, radii, motion, AI icon sizes); `theme.css` (web) and `uniwind.css` (phone) are generated from it (`npm run build:css -w @edu-ai/tokens`).
- **UI kit**: web `components/h/` (shadcn/Radix/Tailwind), phone `components/ui` (Uniwind). Every text pair ≥4.5:1.
- **Kids theme**: an optional look per profile, «البحّار» / Sailor, over H (its tokens in `tokens.json` → `sailor`, on `<html data-style='sailor'>`): kids-theme.md.

### Principles
- **AI-native and calm**: cool neutrals, colour used sparingly; only the AI glows.
- **The companion is always within reach**, never covered by the app's own overlays.
- **The interface reacts, the AI lives**: screens move when the user acts; only the companion moves on its own, slowly.
- **Bento for overview, calm for reading.** **App-like on the web** (bottom sheets, big targets, safe areas).

### Colour roles
- Page, surface (cards, sheets, panel), surface-2 (controls, tracks), surface-3 (hairlines); text, muted, faint.
- **Primary action is ink** (`primary`); the accent (violet) for links and small accents.
- **Status**: behind orange, on track teal (`live`), done violet. A chip is tint + ink; a bar or ring the fill.
- **Gems**: by difficulty, basic teal, intermediate amber, advanced violet (gems.md).
- **Subjects**: their tint and ink from the backend (`listSubjects`, plus a `color` for dots and charts), in one lightness band (tint ≈ L 95%, ink ≈ L 34%; dark ≈ 27% / 90%); one it doesn't list falls back to the tokens' violet, teal or blue by key. Never loud fills. **Subjects keep their icons** (the user's call): core `lib/subjectIcon` picks the name; in the subject's ink on its tint.
- **Reserved for the AI**: its face gradient, glow, the aurora (banner, the companion's bubble). Nowhere else.
- **Dark is graphite**: no borders or glows on tiles, status colours a little muted; book pages and boards stay white (pages dimmed). Tried and rejected: a blue-ink dark with glowing tiles ("Night lab", too noisy) and a warm charcoal (too warm).

### Type
- **Titles and display numbers** in the title font (Readex Pro, or the pairing's); everything else in the text font (names in lists are text, semibold). English always Readex Pro.
- **Hide tashkeel** (2026-11-30, the user; core `lib/tashkeel`, per device, off until chosen): a switch in the account sheet under the Arabic font; the marks (fatha, shadda, tanween…) dropped in the conversation list and a conversation's history, every platform, the live answer's lines too from the moment they show (2026-12-01; they kept them until the saved copy came); its words still light up as said (core's `useCaptionWord` matches the caption with or without marks); the letters stay. Captions and the bubble outside the chat keep them.
- **Arabic pairings** (core `lib/arabicFontChoice`, the account sheet): «عصري» Readex / Plex (the default), «كتابي» Readex / Noto Naskh (printed school books' style), «كتابي بعناوين هادئة» Plex / Naskh. Plex is one size up: its Arabic draws about 7% smaller (the font file itself scaled, "AppBody Arabic"). Readex reads wide over long Arabic, hence a text face. Naskh chosen over Vazirmatn, Noto Sans Arabic and Almarai (comparison: claude.ai/artifact/3D1iWgqTfuUQgwCEQu57da). The web self-hosts the faces (`public/fonts`, the Arabic ones Arabic-only by `unicode-range`); boards load the same faces from Google Fonts (the phone's board page can't reach the app's files). **Western digits**, tabular where numbers line up.
- **A book's own words** (its title, subtitle, sections, what comes from its pages) keep their own direction, whatever the session's language — an English book read in Arabic lays out left to right (core `lib/textDirection`, `contentDirection`: the string's own script leads, the book's declared `textDir` / `language` decides when it has no letters of its own). The face follows the script by itself on the web, the Arabic ones being Arabic-only by `unicode-range`; React Native has no such fallback, so the phone picks the family per script where it matters.
- **Scale**: Display 64–88/500 (the hero number); Number L 44–56/500, M 30–36/500; Title L 26–30/600 (greeting, large titles), Title 19–20/600 (section headers), Title S 15–17/600 (card titles); Body 14–15/400 (line 1.6–1.7); Label 13–14/500; Caption 12; Micro 10–11.
- **Reading text** (the reader's knowledge cards): 16 on a 1.8 line, about 60 letters wide.

### Shape, spacing, elevation
- **Radius**: 28 hero tiles and sheets, 24 cards, 20–22 tiles in sheets, 14–18 buttons and fields, full for chips.
- **Spacing**: a 4px grid; phone gutter 14–16, wider 32; sections apart by 32 above each section's title plus the 10 between blocks (about 42 on a phone; 36 + 14 wider). Both apps from 2026-11-20 (the user, over 24 + 10), every page with section titles.
- **Corners inside a card**: a control pinned to a card's corner sits at the card's own padding from both edges; corners on one side line up.
- **Elevation**: cards flat: white on the grey page, no hairline round them (the later boards; the user, 2026-11-25), a surface step in dark; a hairline only on round buttons and pills (back, ⋯, profile, the total). Only floating layers cast shadows.
- **Lists in the panel** (the conversations, 2026-11-25, the user's call; both apps): rows without lines; the day titles and a little room part them; rows edge to edge across the panel, square, their content lined up with the day's title (2026-11-30, the user's call, every look: the day cards gone; before, rounded 14 with room each side; the web stops 5px short of a real scrollbar), a surface-2 hover only with a real pointer, pressed as every list row (Press, below); the current one in the accent (title, icon, «الحالية»), no fill or ring. The line under the head only while something is scrolled under it, in the list and in a conversation alike (2026-11-26, the user's call: the platforms' own, iOS's scroll edge and Material's raised bar; before, the list had none and the conversation always one): a conversation opens at its newest, so with older messages above it shows, at the list's top it doesn't (web: `data-scrolled`; phone: the showing tab's at-its-top, the panel's swipe's); the one over the tools only while more of the list is below. Sailor's keep their lines. Rejected: a hairline under every row and inset surface-3 hairlines (Sailor's).
- **Touch targets** ≥44 (a smaller circle keeps a 44 tap area).

### Components
- Buttons: primary (ink), secondary, tonal (surface-2), link (accent), danger; IconButton round 44. Press: a 0.97 scale; no rings (CLAUDE.md). **Rows in lists** (2026-11-26, the user's call; both looks): each platform's standard instead, nothing moving — the phone: Android's ripple (behind the content, in the row's corners), iOS's grey highlight while pressed (`components/ui/row-press`, set in `config/listPress`: `ripple` / `none` / `scale` to try on a phone); the web: a tint (surface-2, surface-3 under a hovering pointer). **A row in a card or a sheet** (2026-11-30, the user's call, every look, over a little room each side): its press fills the whole row, edge to edge, the card clipping it at its corners; the row's padding keeps its content in place; the line between rows starts where the text starts (after the icon or tile) and runs to the far edge, never across both edges (a card without a hairline would read as separate slabs). The lines' colour is the look's (H: surface-3; Sailor's: kids-theme.md). Buttons, chips, cards, tiles and answer options keep the 0.97 scale (a ripple on Android's buttons could be a later trial). Why: a row usually opens another view, and its shrink easing back showed as the new one came in (the conversations). Chip (40, pill, selected = ink), segmented control (its labels Label 13/500 in the text font, Sailor 14; the one open told by its raised fill, not heavier text: 2026-11-20, the user's call), status chip, StatTile, progress bar and ring (with an empty state), section header, sheet, notice, skeleton, empty state, toast.
- **CompanionHint** (the icon with a bubble or banner; a tap opens the companion with that prompt): the only way the companion speaks outside its panel, with a real suggestion, no fake states.
- Fields: a neutral focus cue, never the accent.

### Layout and navigation
- **No bottom tab bar**: home is the hub; the bottom edge belongs to the companion. Revisit when sections grow (then a tab bar with the companion in its centre).
- **Home** (2026-11-30, the user's calls, every look): greeting → learning days (and the companion's banner, hidden for now: 2026-11-14, it may not be used; core `lib/homeBlocks` `HOME_COMPANION_BANNER`, its code kept) → مكتبتي (books as a grid in every look) → خططي. Practice moved to the book page (book-details.md); the knowledge map hidden (`SHOW_MAP`, code kept). **No slim header** (`SHOW_SLIM_HEADER`, code kept: home is short now): the greeting still stays pinned and fades as the week card reaches it; on the phone a strip of the page's colour then sits behind the status bar. (When on, its pills scroll when they don't fit and none is on until its section is reached.) Section names: Arabic «ـي» (personal; «ال» reads as a catalogue), English without "My" (Plans, Library, Practice, Knowledge map). Words: core `lib/homeWords`.
- **Learning days** (2026-10-31, both apps; core `lib/learningDays`): this week's days learned against a light goal of 3 (`WEEK_GOAL`); no streak, daily or weekly (missing a day or a week loses nothing). Encouraging until the goal, praise once there with a «✓ هدف الأسبوع» tag; reaching it celebrates once a week per device (`useWeekCelebration`). The learning page has the same card. Laid out as Sailor's in both looks (2026-11-25, the user): the title with one line under it (the count, then the encouragement or praise), the goal's tag beside; a mark a day (H: a round mark, learned the live teal with a check, missed on surface-2, the days to come dashed; today's letter underlined); this week's learned count at the foot. No big number.
- **Home's top** (2026-11-25, both apps; canvas page "Home hero · H", option O): the page's colour at the top, the accent's light (name's side) and a soft blue (the other side) rising to a straight edge, the week card over that edge (86 up), as Sailor's over its scene. Depth as Sailor's: the edge scrolls with the page, the light lags at half the scroll (still with reduced motion). The greeting («أهلاً بك» + the name, one greeting at every hour) sits where the brand was, beside the profile picture, with the learned total as a pill under it (H: white with a hairline). Both looks: the greeting, the total and the profile picture stay pinned while the cards slide over them, then fade out (as the slim header came in, while it was on), when the week card reaches the greeting's foot (before covering it) — the greeting's foot is the **total's**, not the block's (the block is stretched down to the hero's edge). On the phone it waits for the later of that and the card reaching the slim header's own foot (the user, 2026-11-25: it still came in too soon), so the header only arrives as the card is about to slide under it; the web still comes in on the greeting's foot alone — **open**: whether the web follows. A `[home] slim header at …px of scroll` log in dev says where each is. On the web the profile picture rides a layer of its own over the cards: home's `main` is isolated and paints above the bar, so a card sliding up took the taps meant for it (the bar keeps a spacer in its place). Rejected: the greeting lagging with the scroll (text is content; it would slide under the card), fading it on scroll, and heroes with shapes or rings (A–C), a plain tint, ink, teal tint, a corner glow and a white fade (D–N).
- **Plans on home and the book page** (2026-11-25, both looks, both apps): one row to swipe, snapping to each card; on a phone a card 78% wide with the next peeking, wider 43%; a single plan the whole width on a phone. Chosen over H's grid of two / three and Sailor's stacked cards. No page range on any plan card (the plan's page keeps them; core `planPlace(…, { pages: false })`); the book page heads each card with what it covers (sections or topics), else the plan's name. Its route's dots small and close (1.6 every 5, 2026-11-25, the user's call), those ahead in the card's route colour (`trail.card-route`: light a sea blue, as small white dots were lost on the pale sea).
- **Practice on home and the book page** (2026-11-25): H takes Sailor's shape and order in its own look: the rings (to carry on, then the latest ended, ending with a tile to every session; H: Sailor's two icons drawn as the start cards' pictures — paper, the accent on the «؟» and the ✓, no writing lines by the «؟», the card behind in the cards icon the accent's tint, nothing on it (2026-11-26, over the line icons) — and the ring in the accent, no hairline), then a card to start each type (H: the drawing of what that type gives, on one neutral panel for both, the accent on the «؟» and the ✓ alone — 2026-11-25, over the small type mark and over a tint per type; core `lib/practiceArt`). practice.md.
- **Library (H)**: the cover's open button white with the book in the accent (the ink one was heavy, 2026-11-25), sitting at the card's own padding from the corner; more room between the cards (14 across, 20 down on a phone's grid; 20 / 24 wider). The card is a 24 card like the rest (it was 12) and its title Title S (15, 16 wider). In light, a faint grey wash runs down the picture — nothing at its head, `surface-3` at its foot — so a pale cover doesn't melt into the card's white; multiplied on the web, laid on more gently on the phone (no such blend there). Not by night (the card is already darker than any cover), not in Sailor (its cover is a sticker).
- **خريطة معرفتي / Knowledge map**: on the web, the plan and practice wizards' subject cards (the user's call, 2026-11-18; replacing the bento of tiles), each opening that subject's map in 3D (sailor-3d-island.md). The cards come from one shared component (`components/h/SubjectCard`). The phone still has the bento (web first).
- **Inner pages**: round back and ⋯, a large title; a compact bar on scroll.
- **Breakpoints**: phone ≤600; a centred column ≤770 above; ≥1024 the reader's side column. A tablet is a 600+ shorter side; a phone turned sideways stays a phone. Tablet: two-up tiles, sheets as centred cards (≤560, 82% tall). The companion's sheet is at most 560 wide (`COMPANION_SHEET_MAX`; Material's 640 felt too wide).
- **Reader with the companion**: a side column (≈420, trailing side, 12 from the edges, radius 24) when the page fits beside it (core `lib/companionSide`), else the bottom panel; switches live. In the column the board and captions take its width, the board down by the bar. English mirrors Arabic (logical start/end only).

### The companion
- An **AI companion**, never a teacher or tutor; stand-in name «رفيقك».
- **Icon**: the live `AiCharacter` only (the phone draws the web's in a web view). Its tile white in dark mode (the default). At most one per screen; home's banner icon and the deck's may both show.
- **The deck** (2026-11-14): collapsed, the companion sits on a solid pill at the bottom centre with notes and search either side; the panel opens round it and it becomes the panel's bottom row (tutor-panel.md). It replaced the corner icon (a web Design lab option still).
- **Panel** (tutor-panel.md): its Design-lab trials decided and removed (solid, a bottom sheet, one column at every width: board then captions; white companion bubbles; no page dim; the violet accent). "Playback over the board" stays a trial.
- **Account**: one account sheet on both apps (the active profile, switching and adding profiles, appearance, language, edit profile, password, sign out); the language choice moved there from home's bar (profiles.md).

### Overlays and the companion panel
- **Kinds, by name key**: overlays.md (`menu`, `list-popover`, `action-menu`, `part-menu`, `sheet`, `over-sheet`, `docked-sheet`, `small-sheet`, `sheet-screen`, `dialog`).
- **Layers**: page → content overlays → the companion panel → blocking dialogs → toasts.
- **Under the panel**: sheets about what's learned (an item, a plan, the wizards, the quiz, the image viewer): the companion stays within reach above them. **Over it**: the account, energy, profile, password, and pickers needing the whole bottom (the phone's `STEPS_ASIDE`). A new sheet picks one by this rule.
- **Planned, not built**: opening the chat over an overlay folds it into a pill above the panel («جمع الكسور ×»); one overlay at a time; Back closes the chat, then the overlay, then the area; a context chip in the field («حول: الصورة 2»). The context is sent today without a chip (core `lib/viewContext`).
- **Docked sheet** (the reader's knowledge, or a conversation's images: one at a time, opening one closes the other, 2026-11-16): non-modal, no scrim, on the panel's top edge, as wide as it, ≤40% of the screen; its × at the end of its title row, the normal sheet's round (2026-11-14; it floated above its corner). With the panel open it stays plain, as collapsed (2026-11-26, the user's call: its accent tint, and the white cards and tiles on it, removed; the panel's rounded top and lift set the two apart); Sailor's too. Beside the page, it's the side column's upper half. **Both open, the page dimmed** (2026-11-26, the user's call: asking the companion about the sheet, two layers over the page made it a distraction): the docked sheet with the panel open in front of it dims the page behind (the scrim, under both, coming and going with the panel; a tap on it does nothing — it keeps the dimmed page from being used; 2026-11-28, the user's call: it put the panel away). The sheet alone stays undimmed and the page usable, as before.
- **Swipe to close** (2026-11-13, both apps; core `lib/swipeToClose.ts`): a sheet from the bottom, the docked sheet too, follows a drag down from its grabber strip; let go past a quarter of its height, or flicked, it closes, else it settles back. The phone's small sheets (`components/ui/bottom-sheet.tsx`: menus, rename, the + sheet) take the drag anywhere on them; its native sheets swipe by themselves. A centred card (wide screens) doesn't swipe.

### Motion
- Use the UI kit's standard motion (Material 3, Radix, sheets') unless it conflicts with the app's own logic; custom animation only for specific cases (the AI icon, the knowledge gem, chat messages rising, the panel). Enter `cubic-bezier(0.2, 0, 0, 1)`, exits shorter; 100ms press, 160–240ms small things, 320ms sheets and the panel, 600ms rings and count-ups, 14s ambient loops. Prefer transforms over height.
- Sheets rise from the bottom; inner pages slide in from the reading side; home tiles fade up once per session (30ms apart); numbers count up when first seen, later only when they change.
- **Reduced motion**: short fades only; rings show their value; the icon keeps only its lean.

### Waiting and status
Don't show a wait or a state straight away, keep it up long enough to read, one thing out before the next in (CLAUDE.md).

| What | Wait | At least | Source |
|---|---|---|---|
| Loading placeholder or spinner | 150ms (300ms some) | 300ms | `useLoadingPlaceholder` |
| The AI icon's states | until it settles | one cycle | `theme.md` |
| The icon's badge | 350ms | 900ms | `theme.md` |

After a placeholder, content fades in once, without its own entrance.

### Gamification and celebrations
- Reward learning, not tapping. To add: milestones (first plan done, 100 items, a topic mastered), a weekly recap from the companion, personal bests. No leaderboards by default (stress, minors' privacy). Needs backend support.
- **Three sizes**: small (an item learned: its gem fills, a soft vibration on phones), medium (a plan done, a topic mastered: the ring closes, the companion hops, one line from it), large (a milestone: one full-screen moment, optional share). No confetti; never during reading or a playing answer; one at a time; sound off by default.

### Subscription and limits (early assumptions)
- «اشتراكي» with **الأساسي** / **Pro**; «ترقية إلى Pro»; «جرّب Pro مجاناً لمدة 3 أيام». Never "plans", never «الباقة». Energy: **الطاقة**, «رصيد الطاقة» (this week's percent, `getUserBalance`), one balance for the account and its profiles.
- **Assumed**: Basic a low daily cap and no voice; Pro a high cap and voice; energy spent by the companion and by page analysis; Apple and Google payments first; the main account pays.
- **Rules**: reading is always free; never cut off mid-answer; at the limit the companion says so in its bubble, with when it resets and Upgrade; on Basic, voice buttons show a small Pro mark (ink, never the AI gradient) that explains and offers the trial; only the main account sees Upgrade (an extra profile is told to ask). No usage meter until the metrics are defined. Backend needed: plan, usage, a quota error, purchase checks.

### Wording
- **The learner's gender** (2026-11-15, the user's call): in Arabic, home's words speak to a girl in the feminine and to a boy, or when no gender is set, in the masculine (the active profile's `user.gender`; core `lib/gender`, `useHomeWords` / `usePlanWords` / `usePracticeWords`). Both looks; the rest of the app's words to follow.
- **Plans**, not targets (code keeps `target`): «خططي», «خطة جديدة», «أنشئ الخطة»; «خطة مذاكرة» once (onboarding or a subtitle). «تحدٍّ» is kept for gamification. «مكتبتي», «رفيقك». A knowledge item «معلومة» / "learned"; never "gem".

### Open
- The companion's name; the backend for milestones and quotas.

## User Story: Open the app
Home's tiles fade up, numbers count up. Scrolling, the greeting fades as the cards reach it.

## User Story: Ask about what's open
In the reader, the learner opens an item or a quiz question and asks the companion: what's open is sent with the question, the answer shows in the panel and the item stays.

## User Story: Finish a plan
The learner learns a plan's last item: when the answer ends, its progress completes, the companion hops and says one line. Nothing interrupts a playing answer.

## User Story: Reach the daily limit
On Basic, energy runs out mid-session: the answer finishes, then the companion says it's used up, when it returns, and offers Upgrade (an extra profile: ask the main account). Reading carries on.
