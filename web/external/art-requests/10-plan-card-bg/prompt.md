# 10-plan-card-bg

A painted background for home's plan card in Sailor v2: idea 1, "Pale bands, slim", on the canvas board "Sailor v2 · home's plan cards, lighter and smaller" (Plan tasks page). The card is small (about 280 × 92 on a phone, 20 corners). The plan's name, its tasks line and a thin progress bar sit on top of the painting, so it must stay calm and simple.

**Tool:** Gemini (or any image tool).
**Save as:** `output/<nature>-<tool>-r2-<n>.png`, e.g. `output/forest-gemini-r2-1.png`
**Aspect:** 21:9 if offered (the widest), else 16:9. I crop it to the card's strip in code.
**Attach:** `attach/style-home-d.jpeg`, home's painting D, as the style reference.
**Natures:** two, which take turns along the row of plans (forest, desert), so neighbouring cards differ. Make one of each; more natures (snow, volcano) later if these work.

## Round 1 (failed, 2026-11-29)
`output/Gemini_forest.jpeg`, `output/Gemini_desert.jpeg`: far too washed out. Mostly empty sky, the island tiny and faded, so nothing reads at card size. My prompt asked for "very light, washed-out, low contrast"; Gemini took it literally. (The round 2 results were saved over these names.) Round 2 asks for D's full colours and a tight strip, and the readability is handled in code (a soft light wash behind the text only).

## Prompt · forest (round 2)
```
Match the style of the attached painting exactly: a soft hand-painted animated-film background, visible brush strokes, warm morning light, and the SAME clear, fresh colours as the attached painting (not faded, not washed out, not foggy).

A panoramic landscape strip for a small card in a children's learning app, seen from the side, close up. Everything sits in one horizontal band across the middle of the image; above it only a little plain sky, below it only plain grass, so the image can be cropped to a thin strip about three times wider than tall.

On the left third: a green island with three or four palm trees and round bushes, clearly drawn and in full colour, its sandy shore meeting bright turquoise shallow water. From there to the right: gentle rolling meadow hills in clear bands of fresh greens and soft cream, each band a slightly different green, getting simpler and calmer toward the right edge, but still in colour, never fading to white.

No text, no letters, no numbers, no boats, no lighthouse, no sun, no people, no characters, no animals, no frame, no border, no vignette, no fog, no haze.
```

## Prompt · desert (round 2)
```
Match the style of the attached painting exactly: a soft hand-painted animated-film background, visible brush strokes, warm morning light, and the SAME clear, fresh colours as the attached painting (not faded, not washed out, not foggy).

A panoramic landscape strip for a small card in a children's learning app, seen from the side, close up. Everything sits in one horizontal band across the middle of the image; above it only a little plain sky, below it only plain sand, so the image can be cropped to a thin strip about three times wider than tall.

On the left third: a sandy desert island with two palm trees, a cactus and a few rounded rocks, clearly drawn and in full colour, its shore meeting bright turquoise shallow water. From there to the right: gentle rolling dunes in clear bands of warm golden sand and soft cream, each band a slightly different shade, getting simpler and calmer toward the right edge, but still in colour, never fading to white.

No text, no letters, no numbers, no boats, no lighthouse, no sun, no people, no characters, no animals, no frame, no border, no vignette, no fog, no haze.
```

## Round 3 · only the island, sea around it (the user, 2026-11-29)
Edit the round 2 pictures: keep the small island exactly, and turn every other piece of land (the meadows, the dunes, the
grass and sand in front) into open sea. One chat per nature; attach that nature's round 2 picture (and D for the sea's look).
**Attach:** `attach/r2-forest.jpeg` (or `attach/r2-desert.jpeg`) + `attach/style-home-d.jpeg`.
**Aspect:** keep the attached picture's (3:1). **Save as:** `output/<nature>-gemini-r3-<n>.png`.

### Prompt · forest (round 3)
```
Edit the first attached picture. Keep the small green island with its palm trees, bushes and sandy shore exactly as it is: same place, same size, same painting style.

Replace ALL the other land with open sea: the green meadow hills on the right and the grass along the bottom become calm sea, so the island stands alone in the water. Paint the sea like the sea in the second attached picture: soft hand-painted turquoise and blue water, gentle waves, a few soft highlights, lighter turquoise shallows around the island, deeper blue toward the bottom. Keep the same sky and clouds, with a straight, clear horizon behind the island.

Keep the picture's wide shape. No other islands, no boats, no lighthouse, no sun, no people, no animals, no text, no frame.
```

### Prompt · desert (round 3)
```
Edit the first attached picture. Keep the small sandy island with its palm trees, cactus and rocks exactly as it is: same place, same size, same painting style.

Replace ALL the other land with open sea: the sand dunes on the right and the sand along the bottom become calm sea, so the island stands alone in the water. Paint the sea like the sea in the second attached picture: soft hand-painted turquoise and blue water, gentle waves, a few soft highlights, lighter turquoise shallows around the island, deeper blue toward the bottom. Keep the same sky and clouds, with a straight, clear horizon behind the island.

Keep the picture's wide shape. No other islands, no boats, no lighthouse, no sun, no people, no animals, no text, no frame.
```

## Notes
- Why the island is on the left: in Arabic the card's text starts on the right and the progress bar ends at the flag on the left, so the island sits where the route ends (the destination). The app mirrors it for English.
- Readability: the name (15) and the tasks line (12) are dark ink over the painting and must stay readable (4.5:1). That's done in code (a soft light wash behind the text), not by asking for a pale painting (round 1's lesson).
- What I check: clear full colours like D, the island readable at card size and on the left third, the right side calmer but still in colour, everything in a middle band (little sky, little ground), the style matching D, no stray objects.
- Save every version in `output/` as it comes; I crop the picked ones and put them on the board beside idea 1.
- Round 2 (Gemini, `output/Gemini_forest.jpeg`, `output/Gemini_desert.jpeg`, 3584x1184, 3:1): works. Full colours, clear islands, already the card's shape. Card copies at 1200 wide in `card/`, uploaded to the canvas and shown as idea 1b on the board.
- Round 3 note: with sea in place of the bands, forest and desert differ only by the island; the text sits on the sky as before, and the ring and stars pill sit on white discs, so the sea under them is fine.
- Round 3 (Gemini, `output/Gemini_forest_2.jpeg`, `output/Gemini_desert_2.jpeg`, 3584x1184): works. The islands are kept, all other land is sea. Card copies `card/card-*-r3.jpg`, on the board's idea 1b.
