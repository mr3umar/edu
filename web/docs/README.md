# Docs

One file per functionality. The repo is a monorepo (`apps/web`, `packages/core`, see [code-sharing.md](code-sharing.md)); a bare path in these docs (`components/Panel.tsx`, `lib/…`, `api/…`) is under `apps/web/src`, or under `packages/core/src` (same layout) for the files listed there. Inside: a **General** section (concepts, code locations, non-obvious decisions), then one `## User Story: ...` section per user story.

| Doc | Functionality |
|---|---|
| [overlays.md](overlays.md) | Overlays by name key: menus, popovers, sheets (`menu`, `action-menu`, `sheet`, `small-sheet`…) |
| [profiles.md](profiles.md) | Multi-profiles: switch, add, edit, API header |
| [reader.md](reader.md) | Book reader: header, page sizing, image loading, placeholders |
| [tutor-panel.md](tutor-panel.md) | Companion panel: the deck, layout, search, notes, board slot, chat |
| [web-renderer.md](web-renderer.md) | The web's code on the server (services/web-renderer): the chat boards' pictures |
| [knowledge.md](knowledge.md) | The reader's knowledge: the open section's items by topic, in a docked sheet |
| [learning.md](learning.md) | My learning: home section and /learning page (progress, journey, items) |
| [practice.md](practice.md) | Practice: flashcards and quizzes |
| [book-details.md](book-details.md) | Book page and the book's items (both apps) |
| [plan-trail.md](plan-trail.md) | Plan page: the milestone path (standard), the islands (Sailor 2), the sea trail (Sailor) (both apps) |
| [plan-wizard.md](plan-wizard.md) | New-plan and practice wizards |
| [plan-trail-questions.md](plan-trail-questions.md) | Plan trail: open points, to discuss later |
| [gems.md](gems.md) | The gem icon: fill and difficulty colours; the reward idea beyond it |
| [board-content.md](board-content.md) | The AI's board HTML: the board kit's classes and the guideline for its prompt |
| [slides.md](slides.md) | Slides on trial: the slides lab, the agent's slide format and animations |
| [mathml.md](mathml.md) | MathML on boards: RTL direction, mixed numbers, arrows |
| [mobile.md](mobile.md) | Mobile app (Expo): stack, setup, theme, language, storage, sign-in and auth guard, UI components, running it |
| [code-sharing.md](code-sharing.md) | Monorepo: apps, shared packages, what's shared, adapters, what's left |
| [design-system.md](design-system.md) | Design system (H): look, tokens, type, layout, companion, overlays, motion, celebrations, subscription |
| [theme.md](theme.md) | Light/dark theme: tokens, panel overrides, picker |
| [kids-theme.md](kids-theme.md) | Kids theme «البحّار» / Sailor: the look per profile, its tokens, scene, week stars, plan bands, companion and deck |
| [art-consistency.md](art-consistency.md) | Art consistency for any look: one base, two registers, a kit composed in code, references, checks, cost |
| [knowledge-map.md](knowledge-map.md) | Knowledge map in H: one mind map, its levels, layout, camera and motion (both apps) |
| [sailor-3d-island.md](sailor-3d-island.md) | Sailor knowledge map in 3D (design stage): large cove, mid crescent, large teardrop and mid long islands, land shaped from the coastline, cliff, mountain and river, plants, topics and gems, life, pitfalls |
| [api.md](api.md) | API conventions: payloads, `id` (local, within its parent) vs `uid` (global) |
| [dev-setup.md](dev-setup.md) | Build, lint, environment gotchas |
| [device-checks.md](device-checks.md) | Mobile features to check on a device, each flagged once tested |
| [waiting.md](waiting.md) | What's held up by the backend or a decision |
| [risks.md](risks.md) | Risk register: what could go wrong, mitigations, what to watch |
