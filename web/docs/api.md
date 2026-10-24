# API conventions

## General
- **Payloads**: every request is `POST /api/<service>` with `{ "params": {...} }`; a failure is a 500 with `{ error: { code, description } }` (see `CLAUDE.md`, API Specs, and `src/api/rest`).
- **`id` and `uid` are different things, each with its role**:
  - **`uid`**: globally unique. It names one item anywhere (`PK.toUid(pk)` in `domain.d.ts`: built from the item's whole key, its parents included). Use it to fetch, update or refer to an item across the app and in messages: a book's, a page's, a knowledge item's `uid`.
  - **`id`**: a local id, unique only within its scope, usually its parent (an item's `pk.id`, beside its parent's `pk`). The same `id` can name different items under different parents. Read it only within that parent: never as a key across parents, never in place of a `uid`.
  - So a field holding an `id` points into its own parent, not across the app. For example, a knowledge item's `topicId` is the topic's `id` within the same knowledge (`KnowledgeTopicE`, a child of the knowledge, as the items are). It tells items of one book apart by topic, but it isn't a topic's `uid`, and the same `topicId` in two books is two different topics: match an item to its topic by `topicUid` (the topic's `uid`) instead. A step's id repeats from answer to answer for the same reason (see `tutor-panel.md`, "Matching live with saved").
  - When keying a cache or a React list across parents, use the `uid`, or the parent's `uid` with the `id`, never the `id` alone.
