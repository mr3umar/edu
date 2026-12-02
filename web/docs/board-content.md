# Board content

## General
- The AI writes each board as HTML (`boardContent.richHtmlWithSVGAndMathML`), shown in a sandboxed frame (`apps/web/src/components/board/HtmlBoard.tsx`; the phone shows the same page, `npm run build:pages -w @edu-ai/mobile` after a change).
- **The board kit** (`apps/web/src/components/board/boardKit.css`, 2026-10-31): a few classes and colour variables from the design system (`design-system.md`), loaded into the frame ahead of the board's HTML, so the AI starts from the app's look. It may still write its own styles for anything else (2026-10-31: forbidding them left boards unorganized); they win over the kit where they overlap.
- SVG colours go in `style` (`fill: var(--accent)`): `var()` in a presentation attribute (`fill="var(--accent)"`) isn't reliable across browsers.
- Light values only: boards stay white in dark mode. Sizes are in `em`, as the Arabic text face is one size up.
- The frame already handles fonts (the user's pairing), text direction (RTL/LTR, English inside Arabic), MathML in RTL (`mathml.md`), revealing parts line by line (`line-…` classes), effects (a line's `effects`, by element id) and button taps (`tutor-panel.md`). The kit is only the look.
- The guideline for the AI's prompt is in `specs/board-guideline.md`. Keep it short: add a class only when boards keep needing it.
- **Board size** (2026-11-20, the user's call: 200 tall, was 250): core `lib/boardSize.ts`, `BOARD_DRAW_SIZE` 350 × 200, the one setting to change. The web fits boards at it (`lib/fitToBox`) and its board boxes follow (`--board-cut`, `--board-aspect`, set by `main.tsx`). The backend's prompt must ask for the same size. The phone's boxes follow too (`BOARD_CUT`); its board page takes the fit at the next `build:pages`.
- An effect's `atWord` must be a word of its own line (`textToSay`); otherwise it starts mid-line and `[board] the word … isn't in the line` is logged. A known issue with the AI's boards (2026-11-20), on the backend (waiting.md).

- **`later`** (2026-11-02): an element that an entrance brings in (docs/slides.md); hidden while lines play until its entrance, even before its line arrives. No look of its own in the kit.

## Guideline for the AI
In `specs/board-guideline.md`: the rules for the backend's board prompt, and an example. Change it with the kit (a class added or renamed in `boardKit.css` goes there too). The user's rules for that file (2026-10-31), kept when it's rewritten:
- Styling rules only: the classes, colours by meaning, SVG colours. Don't forbid the AI its own styles (layout, sizes, drawings): restricted, it wrote unorganized boards. Only two limits (2026-10-31, after it redefined the kit's classes in its own `<style>`, which come later and win, and set Arial on a grey root): don't redefine the kit's classes, and no font-family or background of its own on the board. Nothing on content (how much to say, MathML, `line-…` reveal, button ids): the prompt has that elsewhere.
- One layout rule (2026-11-01, the user's call): numbers as one piece of text, no flex rows of digits or text (a flex row runs right to left on an Arabic board and reversed ٠،٦; the board fixes such numbers too, `numberPiecesLtr`, see `mathml.md`).
- No board dimensions. Don't suggest a box or a layout system (no `box`, `stack`, `row`, `grid`, `center` classes; taken out of the kit, 2026-10-31): the AI lays out and draws its own boxes, with one short line on their look (fill, border, corners, padding, gap).
- No intro or notes for the reader (where it goes, where the CSS is): just the title, the rules and the example.
- Plain markdown, no code fences (the example's HTML too); write "button elements", not a bare `<button>` tag.

## User Story: Boards in the app's look
The companion explains on the board; its titles, boxes, steps, tables and buttons look like the rest of the app (the same colours by meaning, the same fonts and corners), whatever the answer.
