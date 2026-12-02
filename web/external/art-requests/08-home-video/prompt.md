# 08-home-video

**Tool:** any image-to-video tool (Kling, Gemini/Veo, Luma, Midjourney). In Kling, set home-day-d-16x9.jpeg as both the start and the end frame.
**Save as:** `output/home-video-d-<tool>-<n>.mp4`
**Settings:** 1080p if offered (else 720p), 10 seconds, sound OFF (not needed on phone or tablet).
**Aspect:** 16:9 (the tools offer no 3:2). Attach the 16:9 crop, so the tool doesn't choose what to cut itself.
**Attach (one image):** `attach/home-day-d-16x9.jpeg`: painting D from `09-home-image` (the user's pick, 2026-11-29), cropped to 16:9 (2528x1422). The crop takes 100px of plain sky off the top and 174px of near sea off the bottom, so the horizon stays at the middle, as the phone needs (it shows nearly as much above the horizon as below it). `attach/home-day-d.jpeg` is the full 3:2 painting, and `attach/home-day-1.png` the earlier one; don't attach either.
**Don't attach:** `attach/not-this-white-line.png` shows what went wrong last time: the start image had a white line and a pale blue panel under the painting, and Gemini kept them. Make sure the image you attach is the painting alone, nothing below it.

## Prompt
```
Bring this painting to life as a looping background: a living morning sea. The waves roll and move across the whole sea, from the horizon down to the bottom edge, with soft light dancing on them, and the sun's path on the water glittering. The boat rides gently on the moving water, rising and falling a little with the waves, its white sail filling softly and the violet pennant fluttering in the breeze, pointing right. The clouds drift slowly.

More life around the scene: the lighthouse's lamp glows warmly and pulses softly, slowly brightening and dimming. The palm trees on the island sway gently in the breeze. Two small white seagulls glide far away across the sky, beating their wings a few times then gliding, small and high, never in front of the sun or the boat. The sun's glow breathes softly. Small waves lap gently around the island's shore.

The camera stays still. The islands, the lighthouse and the sun stay in place; the boat stays where it is, only bobbing.

The sea reaches the bottom edge of the frame: no white line, band or panel below it, no beach in front.

Keep the painting style: soft hand-painted animated-film background, the same colours and warm morning light. Make the end flow back into the start so it can loop. No sound, no text, no people.
```

## Notes
- Looser than the first version (the user, 2026-11-28): the long "don't move" list stopped the waves moving, so the prompt leads with what moves and lets the boat bob with the waves.
- Extra life (the user, 2026-11-29): the lighthouse lamp, the palms, two gulls, the sun's glow, water lapping at the island. It's morning, so the lamp is a soft glow, not a sweeping night beam.
- The gulls are the hardest part to loop: they must leave the frame (or be out of it) by the end, as at the start. If they pop in or out at the join, I cut the loop where the sky is empty, or we drop them from the prompt.
- No tool promises a perfect loop. If the end still doesn't match the start, I trim and crossfade it in code, so a small mismatch is fine.
- If the sparkles still appear only part-way through, that's fine too: I cut the start.
- What I check: the waves really move; the camera stays still; the boat only bobs (doesn't sail off); the pennant moves; the lamp pulses without flashing; the gulls stay small and away from the sun and boat; the sea reaches the bottom edge; no warping (palms and lighthouse keep their shape); the loop point.
