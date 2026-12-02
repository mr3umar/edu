# Art consistency (any look)

## General
- **What**: the rules for making illustrated art that stays one world across screens and over time. They hold for any look with painted or generated art: Sailor, Sailor v2, any later one. Each look keeps its own style guide (the values: palette, medium, line, texture); this doc is how such a guide is written and used. Written 2026-11-28 (the user: "so we don't have to discuss this topic every time"); adjusted whenever a screen shows a gap.
- **Where**: generator `design/sailor-v2/gen_images.mjs` (OpenAI image API; the key in `/workspace/.env.local`, never printed or saved elsewhere); every image's prompt and settings logged in `out/prompts.json`; the look's brief beside it (`design/sailor-v2/brief.md`). Requests the user runs by hand in other tools (ChatGPT, Gemini, Kling): `external/art-requests/<NN-name>/` (`prompt.md`, `attach/`, `output/`).

### One world, two registers
- A look has **one base** shared by every picture: medium (e.g. ink line + watercolour), a fixed palette (a short list of hex values), light (direction and warmth), paper or surface texture, and a "never" list.
- On top, up to **two registers**: **scenes** (home's top, celebrations, a map's views: painted, atmospheric, deeper colour) and **charts / objects** (the plan page, rewards, icons: lighter washes, more line). Registers may differ in camera and angle (the user, 2026-11-28: eye level for a scene, from above for a chart is fine); they never differ in the base.
- **Shared objects** (star, chest, seal, flag, boat…) are made **once** and used on every screen, so the same reward looks the same everywhere.

### The never list (every look)
Text, letters or numbers in images, compass points and labels on maps included (the app draws all text; anything written in a picture is scribbled lines; the model adds N/E/S/W to a compass unless told not to); people, faces, characters, the companion (it appears only on the deck); logos, UI, frames, vignettes; anything the look's base forbids (e.g. glossy 3D, photo realism, black outlines). Flags and pennants point to the leading side (drawn pointing right, mirrored for English).

### Making images
1. **The style guide text opens every prompt**, word for word.
2. **An approved reference image goes in with every new piece** (the edit endpoint, several input images allowed): the layout reference for what to draw, the look's anchor picture for palette and brush. The model copies a picture far better than a description.
3. **Fixed settings**: one model and quality per look; transparent backgrounds for every piece that isn't a background.
4. **A kit, not pages**: separate pieces composed in code, so any plan (any number of stops, any state) is built from them. Backgrounds in three parts: top, a repeating middle tile (its seam joined in code), bottom. Small items on **sheets**: a clear grid with space between items, cut apart in code. Each prompt states a piece's size against a known one.
5. **States in code, not images**: done / current / ahead are overlays, tints, fog, glow and ticks over the same piece. Text, numbers, ticks placed by data, the route drawn in code.
6. **Sketch first**: a new idea starts as cheap sketches (medium quality), then one detailed reference, then the kit.

### Pieces from other tools (2026-11-28)
- Tools without transparency (Kling, Gemini…): sheets on a **plain white background, no drop shadows, each piece with a closed ink outline**; cut out in code (`design/sailor-v2/kit/cut_sheet.cjs`: everything outside a piece's ink outline goes, its baked shadow with it), the watermark cropped off.
- A piece made to sit on a colour (an island on the sea) **ends in water that fades to nothing**, never a pale rim (it read as white on the sea): asked for in the prompt, else faded in code (`kit/feather_water.cjs`, water pixels only). Check each piece on its screen's own background, not on white.
- **Video** for the apps: H.264 High, 4:2:0 (`-pix_fmt yuv420p -profile:v high -level 4.0`), no sound, its join crossfaded to loop; phones' hardware decoders refuse 4:4:4 (browsers don't, so the web hides it). Image-to-video with the start frame = the end frame (Kling) keeps the painting itself; Gemini repainted it.

### Checking
- Each piece is judged against the reference **and** beside the other screens' boards (not alone): line colour and thickness, saturation, paper tone, light, scale.
- One piece drifts: remake only that piece. Small tone differences are evened out in code (colour, brightness); a different drawing style can't be, so it's remade.
- Small pieces can often be cut from the approved reference itself (free, and a perfect match).

### Cost
Paid generation: ask before each run, one piece at a time (`n=1`); sketches at medium quality. The account's image models: gpt-image-1.5 (in use; transparent backgrounds), gpt-image-2.6-sunburst also works; gpt-image-2 can't do transparency; no video model.

## User Story: A new screen gets art
The screen's pieces are listed as a kit (backgrounds, sheets, shared objects it reuses); a sketch or two settles the idea; one detailed reference is made from the look's anchor and the sketch; once approved, the kit's pieces are made one by one from it, checked beside the other screens, and composed in code with the states and text from data.
