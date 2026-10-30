# Docs

One file per functionality. The repo is a monorepo (`apps/web`, `packages/core`, see [code-sharing.md](code-sharing.md)); a bare path in these docs (`components/Panel.tsx`, `lib/…`, `api/…`) is under `apps/web/src`, or under `packages/core/src` (same layout) for the files listed there. Inside: a **General** section (concepts, code locations, non-obvious decisions), then one `## User Story: ...` section per user story.

| Doc | Functionality |
|---|---|
| [profiles.md](profiles.md) | Multi-profiles: switch, add, edit, API header |
| [reader.md](reader.md) | Book reader: header, page sizing, image loading, placeholders |
| [tutor-panel.md](tutor-panel.md) | AI tutor panel: layouts, board slot, history area, chat |
| [knowledge.md](knowledge.md) | Page knowledge: terms/concepts chip and card above the panel |
| [learning.md](learning.md) | My learning: home section and /learning page (progress, journey, items) |
| [practice.md](practice.md) | Practice: flashcards and quizzes (API in core; screens to come) |
| [mathml.md](mathml.md) | MathML on boards: RTL direction, mixed numbers, arrows |
| [mobile.md](mobile.md) | Mobile app (Expo): stack, setup, theme, language, storage, sign-in and auth guard, UI components, running it |
| [code-sharing.md](code-sharing.md) | Monorepo: apps, shared packages, what's shared, adapters, what's left |
| [design-system.md](design-system.md) | Design system (H): look, tokens, type, layout, companion, overlays, motion, celebrations, subscription |
| [theme.md](theme.md) | Light/dark theme: tokens, panel overrides, picker |
| [api.md](api.md) | API conventions: payloads, `id` (local, within its parent) vs `uid` (global) |
| [dev-setup.md](dev-setup.md) | Build, lint, environment gotchas |
| [device-checks.md](device-checks.md) | Mobile features to check on a device, each flagged once tested |
| [waiting.md](waiting.md) | What's held up by the backend or a decision |
| [risks.md](risks.md) | Risk register: what could go wrong, mitigations, what to watch |
