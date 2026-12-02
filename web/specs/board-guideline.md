# Board guideline for the AI

- Use these classes where they fit, and write your own styles for anything else (layout, boxes, sizes, drawings):
  - Text: title (one per board), text, note (secondary), big (a key result), mark (a highlighted word)
  - chip (small label; add accent, good, warn or bad for a tint), divider, ol.steps (numbered steps), table.table
  - Buttons: button elements, with class primary for the main one
- Use the kit's classes as they are: don't redefine them in your own styles; give your own classes other names.
- Don't set font-family, and keep the board's background white.
- Write each number as one piece of text (or one mn element); to mark a digit, wrap just that digit in an inline span inside it. Don't lay numbers or text out in flex rows or one box per digit.
- A line's replacement keeps the replaced element's own attributes (class, style): only its content changes. To change how it looks, style what's inside it.
- Boxes you draw: a soft fill (var(--soft), or a tint by meaning), no border or a 1px var(--line) one, corners 12–14px, padding 10–14px, 8–12px apart.
- Colours by meaning: accent = the key idea, good = correct, warn = careful, bad = wrong. Prefer these colours, in your own styles too.
  - Text colour: c-accent, c-good, c-warn, c-bad, c-muted.
  - In SVG put the variables in style (not in fill/stroke attributes): style="fill: var(--accent-tint); stroke: var(--accent)".
  - Strong: var(--accent) var(--good) var(--warn) var(--bad). Soft fills: var(--accent-tint) var(--good-tint) var(--warn-tint) var(--bad-tint). Lines: var(--line). Light background: var(--soft). Black: var(--ink).

## Example

<div style="display: flex; flex-direction: column; gap: 10px">
  <div class="title">Simplify <math><mfrac><mn>32</mn><mn>99</mn></mfrac></math></div>
  <div style="display: flex; gap: 10px">
    <div class="big" style="padding: 12px; border-radius: 14px; background: var(--soft)"><math><mn>32</mn><mo>=</mo><msup><mn>2</mn><mn>5</mn></msup></math></div>
    <div class="big" style="padding: 12px; border-radius: 14px; background: var(--soft)"><math><mn>99</mn><mo>=</mo><msup><mn>3</mn><mn>2</mn></msup><mo>×</mo><mn>11</mn></math></div>
  </div>
  <div style="padding: 12px; border-radius: 14px; background: var(--good-tint)">No common factor, so <span class="mark"><math><mfrac><mn>32</mn><mn>99</mn></mfrac></math></span> is already in simplest form.</div>
</div>
