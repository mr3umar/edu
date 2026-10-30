# Device checks

## General
- What's built in the mobile app but not yet seen working on a real device (it type-checks and bundles; that's all). One line per check: what to do, and what should happen.
- **Flags**: `- [ ]` not checked yet; `- [x] Tested <date> (<device>)` once seen working; `- [!] Failed <date>: <what happened>` when it didn't, until it's fixed (then back to `[ ]` to check again).
- Add a line with each phone change that can only be seen on a device; tick it when the user confirms it. A tested line stays, as a record of what was seen working.
- Builds: the user's Android device, a development build (docs/mobile.md, Running it). Lines marked **new build** need a fresh development build first (a native package was added).

## User Story: Checking the phone app on a device
The user installs the latest development build, goes through the list, and reports what works and what doesn't; each line gets its flag.

**Companion**
- [x] Tested 2026-10-25 (Android) **Audio noise** (reported 2026-10-25: a regular "tck tck" in the voice; still there after two fixes, in the live answer only; third fix: finished nodes released, no `[player] underrun` lines came; fourth: jumps at chunk joins smoothed, no change, and the web is clean; fifth: a line's chunks through one queue node: no voice at all, taken out; sixth: a line's chunks merged: still ticking, and it held chunks back, taken out; seventh: no marker nodes or analyser in the live graph (timer markers, levels from the samples), each chunk played as it comes: fixed, with the laser, board, the AI icon's mouth, pause, speed, previous and next all working): ask the companion something; its voice plays clean, without hiss, crackle or ticks, at normal speed and at the other speeds.
- [ ] **Options on the board**: an answer ending on choices shows them on the board tab (the Metro log has `[delegate] showOptions`); tapping one asks with it.
- [ ] **Sheets over or under the companion**: the account, energy balance, profile and password pages and the book's index hide the companion while open (it's back after); an item, a plan, the new-plan and practice start sheets keep it above them.
- [ ] **Energy balance**: account sheet → «رصيد الطاقة» first in the options list (just its name); a tap opens its sheet with what's left this week, its bar and what was used; the same for every profile.
- [ ] **Timeout**: with the backend stalled (or a slow network), a call gives up after 20s with «استغرق الخادم وقتًا طويلًا في الرد، حاول مرة أخرى» where its error shows (e.g. Check in a quiz, Start practice, home's sections), never a spinner forever.
- [ ] **Offline notice**: turn the connection off, type and tap Send: «لا يوجد اتصال» shows once (not again until closed); the same for an option, attaching an image, a book part's action, Explain.
- [ ] **Mic not allowed**: refuse the microphone permission, tap the mic: an alert says it's blocked, with Close, Open settings (opens the app's settings) and Try again.
- [ ] **Mic busy or failing**: with another app recording, tap the mic: "Couldn't turn on the microphone", with Try again.

**Practice** (practice.md; rebuild the icon page first: `npm run build:pages -w @edu-ai/mobile`)
- [ ] **Start**: تدرّب on a subject's tile, a topic's card and a plan's sheet opens the start sheet; Start opens the session's screen (the sheet gone); nothing to practise says so in the sheet.
- [ ] **Preparing**: a placeholder whose lines light up in turn, and «يكتب رفيقك أسئلتك…» while it's written, then the first question (the Metro log has no `[practice] load failed`).
- [ ] **Companion resting**: on an unanswered question or an unturned card, the corner icon's eyes close (flat, monocle faded); they open with the result or the back; a quick pass doesn't flash them.
- [ ] **Cards**: the card turns over sideways, by a tap or a swipe (it follows the finger; a short swipe settles back); a tap turns it back and the ratings stay; rate; «لم أعرفها» brings the card back at the end; the summary after the last.
- [ ] **Wrong answer**: check a wrong choice: no `transform … forEach of null` error (the wrong row's nudge moved to a view of its own, 2026-10-30).
- [ ] **Thinking while prepared**: the corner icon thinks while «يكتب رفيقك…» shows, back to its eyes closed on the first question.
- [ ] **Order by dragging**: drag a step by its handle (or hold it), the others make room as it passes their middle, it settles exactly where let go with no flash; the page doesn't scroll meanwhile; TalkBack/VoiceOver actions move it up / down.
- [ ] **Check after answering**: Check marks the answer; if it can't, the message shows over the buttons (send the `[practice] answered, but no result` log line).
- [ ] **Blanks in a prompt**: no `{{b1}}` braces anywhere; a blank's answer fills in as chosen.
- [ ] **Try first**: on an unanswered question or unturned card, tap the corner icon: «جرّب بنفسك أولًا», the panel doesn't open; after Check (or turning), it opens.
- [ ] **Match colours**: each pair made gets its own colour on both sides; long texts wrap over lines.
- [ ] **Each question type**: single and multiple choice, true/false, fill the blank (chips and typed), order (dragging), match, short answer: Check only once complete; marks and why after.
- [ ] **Practice on a tablet** (portrait and landscape): the session a centred card over the dimmed page (not the whole screen), its buttons inside it, the companion's corner clear of it; a tap outside asks to leave; a card's four ratings in one row and the card's height unchanged when turned; Carry on cards two across on home and the all-practice page; the start sheet a centred card.
- [ ] **All practice**: home's «عرض كل التمارين» opens every session; All / Quiz / Cards filter; not finished first, then completed; Show more loads the next 20; a tap opens it (Carry on, or its summary).
- [ ] **Home's practice**: «تماريني» under the plans; a session left unfinished shows with Carry on (opens where it was left); after ending one, back on home it's in the recent list with its score; the slim header's «تماريني» pill lights while the section's in view and a tap scrolls to it.
- [ ] **Leaving**: × with something done asks; Carry on later goes back; End shows the summary.
- [ ] **Test me** on an item's sheet starts a quiz on it.

**Panel**
- [ ] **List of conversations**: no back in its head.
- [ ] **Black box on opening a conversation** (seen 2026-10-25, over the messages by the spinner; the boards' web views, waiting on board thumbnails, waiting.md): still there?
- [ ] **Opened again**: the list, a chat and its files show at once, then update by themselves.
- [ ] **Panel opens at once**: tapping a tab icon, the area starts opening straight away.
- [ ] **Page with the panel**: in the reader, opening and closing the panel's area, the page moves up and back with it, as one.
- [ ] **AI icon on an answer**: while it thinks, a tap stops; speaking, pauses; paused, plays (on the bar and in the corner), and never opens an area.
- [ ] **Back (Android)**: with a conversation open, back goes to the list of conversations; again, to the bar; again, the screen goes back (e.g. the reader to home).
- [ ] **Swipe on the board**: on the board tab, drag down on the board: the panel closes; taps, buttons and options on the board still work.
- [ ] **Swipe on a list (iOS)**: in the conversation (or the list of them), at the top, drag down: the panel moves; lower down, the list scrolls.

**Home**
- [ ] **Smoothness**: scroll home, open my learning, a subject and the reader, in a release build; if it lags, note which Perf Monitor number drops (JS or UI).

**Reader**
- [x] Tested 2026-10-25 (Android) **Pinch and drag at once**: pinching, move both fingers: the page follows them while it zooms; the point you started pinching on stays under your fingers.
- [x] Tested 2026-10-25 (Android) **Part menu when zoomed** (reported 2026-10-25: zoomed in, a part's menu came out twice as big, then its shadow stayed behind a moment as it closed; fixed): zoom in (pinch or double tap), tap a part's sparkle: the sparkle and its menu are their usual size, the menu just under the sparkle; the same zoomed out.
- [ ] **Settling**: free scrolling lands on a page without dragging on (at most 0.7s after a fast flick).
- [ ] **Marks above the open area** (reported 2026-10-25: with the area open, the page didn't go up into the empty space above it; then it moved one step late, still on opening and up on closing; fixed, to check): opening the board or the chat over a page, the page rises into the empty space above it as far as the area covers it (and back as it closes); ask about something low on the page: the page glides up so the laser or spotlight sits in the middle of what's left above the area; closing the area, the page glides back.
- [ ] **Laser**: the laser moving word to word doesn't move the page while its words are in view; it glides only when they'd go under the area or off the page.
- [ ] **Index sheet**: open ⋯ in the reader with the panel on its bar: it opens with no error (a hook-order bug made it crash, fixed 2026-10-25).
- [ ] **Collapsing in the reader**: collapsing and opening the bar doesn't change the page's size.
- [ ] **Processing book**: open a book still being processed, tap ⋯: the index shows what's being done and how far (moving on by itself), and the sections once it's ready.

**Learning**
- [ ] **Formulas**: a subject → a formula item → its sheet: the formula is drawn under «القانون» (MathML, in the text colour, not cut off), in light and dark.
- [ ] **Formulas in tiles**: on a subject's page and in the reader's knowledge tab, a formula item's tile shows its formula under the name (two lines at most, in the muted colour), not an empty line.

**Maths in the chat**
- [ ] **Options with maths**: an answer whose options hold MathML or a drawing: on the board and in the chat they're drawn (not run-together text); tapping one sends it, and the user's bubble shows it drawn too.
- [ ] **Repeating decimals**: a companion line with an overlined digit (٣,٨̅) shows the bar over the digit in the chat (not a box).
- [ ] **Many formulas**: a long conversation with many formulas still scrolls smoothly (each is its own web view).
- [ ] **Font**: drawn text is in the app's font (Readex Pro), also on a slow connection (it comes from Google Fonts).

**Subjects**
- [ ] **From the backend**: home's subject tiles, the subjects page, a subject page and My learning's chips show the backend's names and colours (light and dark).

**Tablet** (Android)
- [ ] **Home**: portrait and landscape, the cards in a centred column as TabletHome (banner beside this week, plans 3 across, library 4 across, subjects bento).
- [ ] **Reader, landscape**: the companion is a column beside the page, always open; tabs switch, Back leaves the reader; the page fits beside it.
- [ ] **Turning the screen** in the reader: column ↔ bottom sheet, no flash of an open sheet on the way back.
- [ ] **Sheet, portrait**: the companion's sheet centred, 640 wide; item / plan / account sheets' content centred.
- [ ] **Navigation bar** (Android, after rebuilding): hidden in the reader, back on leaving it; a swipe up shows it for a moment.
- [ ] **Arabic fonts** (after npm install + rebuild): Account → «خط النص العربي»: each row in its own fonts; picking one reloads the app in it; Naskh text not clipped in buttons, chips and tiles.
- [ ] **Dialog in the reader**: a message or permission dialog doesn't shrink the page or the panel; turning the screen still fits them.
- [ ] **Edge swipe in the reader**: from either side edge goes back, not a page turn; from just inside the edge still turns the page; zoomed, an edge drag still pans.
- [ ] **Navigation bar look** (after prebuild --clean + rebuild): see-through on every screen, buttons light in dark mode and dark in light, also after switching Appearance in the account.
- [ ] **Tablet sheets**: item, plan, plan form, account and index open as a centred card (not screen-wide), clear of the side column and the panel bar; tap outside or Back closes.
- [ ] **Scroll indicators** (after prebuild --clean + rebuild): grey, not light, in dark mode on a light device.
