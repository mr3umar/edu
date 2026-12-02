# Page knowledge

## General
- **What it is**: the knowledge items a book teaches, with the learner's level for each (`low` / `medium` / `high`, none until assessed). Learned = medium or high.
- **API**: `getResourceAssessmentSummary({ userUid, resourceUid, include: ['topics'] })` → items (with `level`, `topicUid`, `pageReferences`) and topics. Items match topics by `topicUid`, never `topicId` (`api.md`).
- **Code**: core `api/knowledge.ts` (load, cache per learner + book), `api/bookDetails.ts` (`useSectionKnowledge`: the open page's section, else the page's own items), `lib/knowledgeCard.ts` (sheet open), `lib/itemsView.ts` (detailed / brief, kept on the device), `lib/knowledgeWords.ts`. Web: `components/PageKnowledge.tsx` in the panel's sheet; phone: `components/companion/KnowledgeSheet.tsx`.
- **Learner**: the active profile, else the account (`userUid`): each profile sees its own levels.
- **Loading**: once per book and learner, filtered by page locally; again every 30s only while the learner talks to the companion (`lib/userActivity`), as the sheet opens, and after each answer; what's loaded stays shown (no placeholder). A failure is silent.
- **Levels** are normalized as they load (`knownLevel`: any case, `mid`/`midium` = medium); an unknown value counts as not started. **Progress**: each item 0 (not started), ⅓ (low), ⅔ (medium), 1 (high), averaged.
- **Item type** (core `api/knowledgeItem.ts`): written out by hand, as the domain's `KnowledgeItemM` resolves to `any`; keep it in step with `KnowledgeItemE`. Its subject is its topic's (`itemSubjectKey`); names show in the app's language when `translated` has it.
- **Not a panel tab** (2026-11-12): a docked sheet over the page (design-system.md, Docked sheet). Core's panel flow no longer switches to a knowledge tab.

## User Story: See what the section teaches
In the reader, the gem in the header (its fill the section's progress, the item count on its corner, a shine as it rises) opens the docked sheet: «المعلومات في هذا القسم», with the detailed / brief toggle and its × on that line, close under its grabber. The section's name under it is gone (2026-11-14, the user's call); an item open, that line is Back and its topic's name. A drag down on the list closes the sheet once the list is at its top. Items are grouped by topic, each with its summary and its pages (the open one marked, the others turn the reader). Detailed: each item as a card, reading-size text, Explain in its corner. Brief: tiles two across; a tile opens its item in the sheet, with Back. Laid out as the book reads, in the book's language. Beside the page (a tablet sideways, a wide web screen) it's the side column's upper half instead.

## User Story: Ask the companion to explain an item
Explain sends `{ action: 'explain-knowledge-item', knowledgeItemUid }` (core `explainFor`), adds the learner's turn to the chat and shows the board for the answer; a topic's Explain sends `explain-knowledge-topic`. The sheet closes for the answer. Offline, it says so and sends nothing. An item open (the sheet, the item sheet) is sent with every message as `knowledgeItemUid` (core `lib/viewContext.ts`).

## User Story: Analyse a page
A page with no analysis task (`analysisTaskUid`) offers **Analyse this page** (core `api/pageAnalysis.ts`, by page uid). The task is followed by the socket's `page-analysis` events (whoever started it), with `getTask` every 10s as a fallback until an event comes. Progress is paced as loading indicators; a failed or canceled task offers Try again; `LOCKED` says it's already being analysed. Done, the page takes its task (its analysis loads) and the knowledge loads again, then at 10s and 30s (it may come a little after). `getPageAnalysis` is never called for a page without a task.
