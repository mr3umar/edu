# 11-plan-n

Sailor 2's plan page in **style N** (the user, 2026-11-29: Sailor 2's base is N). Per docs/art-consistency.md: the style
block opens every prompt word for word (from `design/sailor-v2/brief.md`), N's scene goes in with every request (the
anchor), and the page is a kit composed in code: the sea, route, stars, badges and states are code; only the
**islands** are art. Two steps, in order; step 2 only after you approve step 1.

**Tool:** Gemini. **Attach:** `attach/anchor-N-scene.jpeg` (N's scene, for the look).

## Step 1 · A reference of the whole page (a sketch, one image)
Settles the look of islands seen from above in N, before making the kit. Not used in the app.
**Aspect:** 9:16 portrait (a phone page). **Save as:** `output/ref-gemini-<n>.png`.
```
Style: a modern, colourful, abstract illustration. Smooth, rounded flat shapes, each filled with a soft, luminous
gradient; a gentle glow only on light (the sun, highlights on water); clean and minimal, generous calm space; no
outlines, no texture, no black, no hard shadows. Palette: sea blues #3D9DD3, #5EB7E8, #2E9BDA, #5CC3EE; pale aqua
#B5E8FA, #95D9EB; soft periwinkle bands #96C8F5, #8F89FB; sunny yellow #FFC93D; pale gold #FFE7A0; a sky from pale
aqua #D4F0FB to warm cream #FDF2E6; fresh green #7ACB5A; warm sand #F4D58D; coral #F07A5A; flag violet #8E78FF.
Light from the low sun on the left.
Never: text, letters or numbers (no compass letters), people, faces, characters, animals' faces, logos, UI, frames,
borders, a vignette, boats, buildings other than a small lighthouse where asked. Flags and pennants point right.

Use the attached picture only for its look (colours, soft glowing gradients, flat rounded shapes). Draw a new picture: a tall view of a calm sea seen from above at about 45 degrees, for a children's learning journey page. The sea is made of soft layered wave bands in the palette's blues and periwinkles, calm and open. Five small islands sit down the page in a gentle zigzag (right, left, right, left, right), with plenty of open water between them; each island is small (about a fifth of the width) and different: a tropical island with palms; a forest island with round trees; a desert island with dunes and a cactus; a snowy island with white peaks; a volcano island with a soft glow at the top. At the bottom, a slightly larger finish island with a small violet flag pointing right. Each island sits in its own pale aqua shallows that fade into the sea. No route, no lines, no boats, no text.
```

## Step 1b · Refine the reference (same Gemini chat, an edit)
Result 1 (`output/ref-gemini-1.jpeg`) has the right look. Send this in the same chat, so Gemini edits that picture
instead of drawing a new one. **Save as:** `output/ref-gemini-2.png`.
```
Keep this picture exactly as it is: the same style, colours, sky, sun, glints, wave bands, angle, and the same six
islands drawn the same way. Change only this:
1. Make the five small islands the same size as each other: about the size of the desert island now (the palm island
   grows a little, the forest island shrinks a little).
2. Space them evenly down the page in the same zigzag (right, left, right, left, right), with the same open water
   between each pair.
3. Move the finish island up so it is whole, with sea all around it and below it; it is a little larger than the
   others. Its violet flag still points right.
4. Give every island the same pale aqua shallows: one soft ring that fades into the sea.
5. The snowy island sits on a small shore like the others (white peaks on land, not floating on the water).
6. The volcano uses the palette: warm sand and coral slopes with a pale gold glow, no muddy brown.
No text, no route, no boats.
```

## Step 1c · Follow-up (same chat, after result 2)
Result 2 fixed the snowy shore and the volcano; the layout didn't change. **Save as:** `output/ref-gemini-3.png`.
```
Better, thank you. Keep everything as it is now, and change only the layout:
1. The finish island at the bottom is cut off by the edge. Make it smaller, about one and a half times the size of
   the desert island, and move it up so the whole island and its shallows are inside the picture, with open sea
   below it.
2. The palm island at the top is too small. Make it the same size as the desert island.
```

## Step 1d · A better finish island (same chat, after result 3)
Result 3 placed the finish island well, but it's a flat sand blob with a tiny flag: no height, no goal feel.
**Save as:** `output/ref-gemini-4.png`.
```
Keep everything as it is now. Redraw only the finish island at the bottom, in the same place and size, so it looks
like the prize at the end of the journey:
- the same low angle as the other islands, with height: a soft green hill rising from a sand beach;
- on top of the hill, a tall violet flag (#8E78FF) pointing right, clearly bigger than now;
- beside the flag, a small treasure chest, open, with a warm gold glow (#FFE7A0) rising from it;
- two small palms at the beach, and the same pale aqua shallows fading into the sea.
Flat, rounded shapes with soft gradients, like the other islands; no outlines, no text.
```

## Step 1e · Four islands redrawn (same chat, after result 4)
Result 4: the snowy island is hazy (pale peaks melt into the sea like a cloud, on a summer beach); the user asked for
an oasis on the palm island pine trees on the forest island, and more detail on the finish island. **Save as:** `output/ref-gemini-5.png`.
```
Keep everything as it is now: the sky, sun, sea, and the desert and volcano islands. Redraw only
these four islands, each in the same place and size:
1. The palm island (top right): make it an oasis. A small round pool of clear turquoise water (#5CC3EE with a pale
   aqua edge) in the middle of the sand, with the palms gathered around it and a little green grass at its edge.
2. The forest island (top left): instead of round trees, a forest of tall, rounded pine trees (cone shapes made of
   soft stacked tiers) in fresh greens, standing close together on green ground with a sand edge.
3. The snowy island: three crisp, rounded mountain peaks with clear shapes, soft periwinkle (#96C8F5 to #8F89FB)
   slopes with bright white snowcaps, each peak lit from the left so they stand out against the sea. The ground is
   white snow with a pale aqua edge (#B5E8FA), not sand or grass. No trees.
4. The finish island (bottom): keep its place, size, hill, flag and palms, and give it more detail so it feels like
   the prize: a winding path of round sand stepping stones from the beach up to the top of the hill; the open
   treasure chest in coral and sunny yellow (no brown), a little bigger, with gold coins spilling onto the grass and
   a few soft sparkles in its pale gold glow; small coral and yellow flowers and a few round rocks along the path;
   a bigger, waving violet flag (#8E78FF) pointing right.
Every island keeps the same pale aqua shallows fading into the sea. Sharp, clean, flat rounded shapes with soft
gradients like the other islands; no haze, no blur, no outlines, no text.
```

## Step 2 · The island sheet (after step 1 is approved)
The pieces the app uses. Attach the approved reference too (`output/ref-gemini-5.jpeg`), so the islands match it.
**Aspect:** 16:9 landscape (each grid cell comes out a little wider than tall, which suits the islands). **Background:** flat magenta #FF00FF (I cut the islands on that colour). **Save as:**
`output/isles-gemini-<n>.png`.
```
Style: a modern, colourful, abstract illustration. Smooth, rounded flat shapes, each filled with a soft, luminous
gradient; a gentle glow only on light (the sun, highlights on water); clean and minimal, generous calm space; no
outlines, no texture, no black, no hard shadows. Palette: sea blues #3D9DD3, #5EB7E8, #2E9BDA, #5CC3EE; pale aqua
#B5E8FA, #95D9EB; soft periwinkle bands #96C8F5, #8F89FB; sunny yellow #FFC93D; pale gold #FFE7A0; a sky from pale
aqua #D4F0FB to warm cream #FDF2E6; fresh green #7ACB5A; warm sand #F4D58D; coral #F07A5A; flag violet #8E78FF.
Light from the low sun on the left.
Never: text, letters or numbers (no compass letters), people, faces, characters, animals' faces, logos, UI, frames,
borders, a vignette, boats, buildings other than a small lighthouse where asked. Flags and pennants point right.

Use the attached pictures for the look, and draw the islands exactly as they are in the tall sea picture (same shapes, colours, trees, peaks, volcano and flag), only separated. A sheet of six separate islands in a 3 by 2 grid, with generous empty space between them, on a perfectly flat, plain magenta background (#FF00FF) with no shadows, no glow and no gradient on the background: (1) a palm oasis island as in the tall sea picture: palms around a small round turquoise pool on sand, (2) a forest island of tall, rounded pine trees, (3) a desert island with dunes and a cactus, (4) a snowy island as in the tall sea picture: crisp periwinkle peaks with white snowcaps on snowy ground, no trees, (5) a volcano island with a bright pale gold crater (no glow around it), (6) a slightly larger finish island as in the tall sea picture: a green hill on a sand beach with two small palms, a stepping-stone path up the hill, coral and yellow flowers, round rocks in soft periwinkle (not grey), a tall waving violet flag pointing right on top, and beside it an open treasure chest in coral and sunny yellow (no brown) with coins (no glow and no sparkles around it). Every island is seen at the same low angle as in the tall sea picture, all the same size (the finish island a little larger, and whole), centred in its cell. Each island ends cleanly at its own sand or snow edge: no water, no shallows, no rings, no glow, no halo and no sparkles around it; the magenta touches the island's edge directly. No text, no boats, no route.
```

## Notes
- Why magenta: N has no outlines to cut along, and no colour of N's palette is near magenta, so the background goes
  cleanly. Anything soft at the edge (shallows, glows, sparkles) mixes with the magenta and turns lilac or pink
  (sheet 1 did this), so the sheet has none: the islands end at their edge, and the shallows, glows and sparkles
  are drawn in code.
- After the sheet: I cut the islands, put them on the canvas over N's coded sea with the route, stars and badges from
  code (beside islands A1), and rebuild the plan card (1b) from the same islands on coded N sea.
- What I check: the look matches N's scene (flat, glowing, no outlines), all islands the same angle and size, nothing
  written, shallows fading out.
