# Knowledge reward (gem icon): concept

**Status: the icon is built and used across both apps (2026-11-13): learned counts, items, the plan trail, the reader's gem. The rest (polishing, celebrations) is still an idea; don't build it without the user's go.**

## General
- **The idea**: one reward across the app for learning itself. Every knowledge item the learner has learned shows as a small gem **icon**: on the plan trail, on book and items pages, in the reader, in practice. The icon is the reward; the count is what's learned.
- **No word for it.** The app is for adults too, so the UI never says "gem" / «جوهرة». Text keeps the existing wording (`section-naming`: «معلومة» in Arabic, "learned" after a count in English); the icon sits beside the number («27 من 53» with the icon, "27 of 53 learned"). "Gem" is only the internal name for the icon.
- **One icon = one learned item**: the existing rule, an item at medium or high (`learning.md`). No new counting logic in the backend.
- **The icon follows the level** (to reward mastery, not just count):
  - low (Beginning): a rough, uncut stone, started but not counted;
  - medium (Getting there): a cut gem, counted;
  - high (Mastered): the same gem with a sparkle.
- **Never taken away**: if an item's level drops (a later assessment), its icon dulls ("review to polish it") rather than disappearing.
- **Not money**: nothing is bought with it; no link to energy, Basic/Pro or the paywall (`monetization-assumptions`). If spending ever comes, only cosmetics (a boat, island themes).
- **No comparing learners**: books differ in how many items they hold; counts are against the learner's own plans and goals.
- **Celebration**: an item turning learned is the smallest of H's three celebration sizes (`design-system.md`, Celebrations).

## General (as built)
- **Fill** (core `api/bookDetails.ts`): an item's own gem by its level, `itemGemFill` (high full, medium its coloured outline, else a faint outline); a count's by learned of total, `gemFill` (none, some, all); the reader's gem `knowledgeGemFill`.
- **Colour by difficulty** (2026-11-12): basic the live teal, intermediate amber, advanced violet; a count's gem is violet. The difficulty in words (core `lib/itemDifficulty.ts`: سهل / معتدل / صعب, Easy / Moderate / Hard) as a chip in the item's own views only. Web `components/h/GemIcon.tsx`, phone `components/learning/GemIcon.tsx`.

## User Story: Collect on the plan trail
A plan's trail (sea and islands, a stop per section, or per topic when the plan covers two sections or fewer; islands taken in any order, so the route has no "done" colour) shows each island's icon count ("5 من 9"); a finished island has its full count. Tapping an island offers: practise with the companion, read the section, practise. The trail runs from a white shore to a white shore and ends at a flag, an open chest full of the icons below it, and the collected count. Mocks: `PlanTrailSimple` and `PlanIslandSheet` on the canvas.

## User Story: See it elsewhere (ideas)
- Book page and its items pages: the learned card's count with the icon; each item tile its own icon (rough, cut, sparkling).
- Reader's knowledge tab: an icon pops in when an item becomes learned while reading.
- Practice summary: "+3" with the icon, and how many moved up a level.
- Knowledge map: each subject tile's count with the icon.
- Home: this week's count beside learning days.
- The main account's view of a profile: counts per subject.
