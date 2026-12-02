# Sailor v2 · art brief

**Base: style N** (the user, 2026-11-29: «البحّار ٢» goes with N, the modern soft-glow look of the canvas board "Sailor v2 ·
home, style N, the reflection as glints"). Per docs/art-consistency.md: one base for every picture; scenes and charts are
two registers of it. The painted base below (round 1) is kept for the record; it is no longer the look.

## The look, style N (every prompt starts with this block, word for word)
```
Style: a modern, colourful, abstract illustration. Smooth, rounded flat shapes, each filled with a soft, luminous
gradient; a gentle glow only on light (the sun, highlights on water); clean and minimal, generous calm space; no
outlines, no texture, no black, no hard shadows. Palette: sea blues #3D9DD3, #5EB7E8, #2E9BDA, #5CC3EE; pale aqua
#B5E8FA, #95D9EB; soft periwinkle bands #96C8F5, #8F89FB; sunny yellow #FFC93D; pale gold #FFE7A0; a sky from pale
aqua #D4F0FB to warm cream #FDF2E6; fresh green #7ACB5A; warm sand #F4D58D; coral #F07A5A; flag violet #8E78FF.
Light from the low sun on the left.
Never: text, letters or numbers (no compass letters), people, faces, characters, animals' faces, logos, UI, frames,
borders, a vignette, boats, buildings other than a small lighthouse where asked. Flags and pennants point right.
```
- **Anchor image**: N's scene, `external/art-requests/09-home-image/attach/N-scene.jpeg`; attached to every request.
- **What's code, not art** (N is mostly shapes): the sea's wave bands (traced from N's plate, drifting), the sun's disc,
  the reflection's glints and flickers, the route, stars, badges, states (done / current / ahead), text. Generated art is
  only what code draws badly: the sky plate, the light layer, **islands**.
- **Registers**: scenes (home's top: eye level, the horizon at the middle) and charts (the plan page: the same base seen
  from above at about 45°, lighter, more open water).
- **Cutting pieces**: N has no outlines, so pieces come on a flat **magenta #FF00FF** background (no colour of the
  palette is near it) and are cut on that colour in code; no shadows under them.

## Round 1 (painted, superseded by N)

A new kids' look, «البحّار ٢» / Sailor v2, copied from Sailor (docs/kids-theme.md) with one change: **real painted art**
in place of the flat, coded drawings. The user's call, 2026-11-28: Sailor's coded art read as "AI slop"; kids need
gamification and detailed drawing and painting. Round 1 covers only **home's top scene** and the **plan page**. The map
waits until these work.

Generated with OpenAI's image model (`gen_images.mjs`). Recraft may make the reward set later, if a vector style is wanted.

### The painted look (round 1)
- Storybook game art for children aged 6–12. Hand-painted: soft gouache and watercolour texture, clean readable
  shapes, gentle edge lighting. Detailed, but calm enough for UI to sit on it.
- Light from the top-left: a warm sun, soft shadows (never black).
- The palette, from Sailor's tokens: sea `#2E9BDA` / `#5CC3EE`, shallows `#B5E8FA`, sand `#F4D58D`, grass `#7ACB5A`,
  coral `#F07A5A`, sun `#FFC93D`, wood `#C98F55`, flag violet `#8E78FF`.
- None of these: text, letters, numbers, logos, people, characters, faces, the companion (the companion appears only
  on the deck: kids-theme.md), UI, frames, borders, a vignette.
- Flags and pennants point **right** (the leading side in Arabic; mirrored for English).
- Islands are seen from one fixed angle: three-quarter, from above, about 45° (as the 3D map's usual view), so pieces
  from different prompts fit together.

## Home's top scene
- What it is (core `lib/sailorScene`): 390 × 300 on a phone, wider screens showing more of the world. Over it:
  - the greeting and the learned total (top, the start side: right in Arabic);
  - the profile picture (top, the end side: left);
  - the week card covering the bottom 86 px.
- So: sky in the top ~45%, the horizon at ~50%, the sea below. The interest goes in the middle band (islands on the
  horizon, a sailing boat). The sun sits left of centre but not in the top-left corner (the profile picture's place).
  The bottom ~30% is calm water.
- Made wide (1536 × 1024): the phone crops the middle; the web shows it all.
- A night version later (the moon, stars). Then layers for depth (sky / far islands / sea / boat), once the look is chosen.

## Plan page
- A tall voyage (the phone's width, ~1300 px of scroll) can't be one picture from this model (it makes at most
  1024 × 1536). So the voyage is built from pieces on a painted sea:
  - **sea**: a portrait painting of open water, calm, with soft light patches. Its top and bottom edges should join
    when stacked (tileable vertically);
  - **islands**: one per stop, each on a transparent background, the same angle and size. Each in a nature
    (tropical, forest, desert, snowy, volcanic), with a small wooden pier where the route lands;
  - **finish**: an island with a big flag and a treasure chest;
  - **rewards**: a star, the chest (closed, open with a soft glow), three badges, each on a transparent background.
- The 2D layer stays as on the hybrid board: white tags, the route, the quests.

## Round 1 → a comparison board
Two or three takes per piece on the canvas's "Plan tasks" page (or a new "Sailor v2" page), then pick. What's picked
becomes the style reference: later prompts pass it as an input image, to keep the set consistent.
