# Book page, the book's items

**Status: built on the web (2026-11-06/07) and the phone (2026-11-13).** Mocks: the design canvas (claude.ai/artifact/JFLPhnzasWqgXp7DBXshwj), page "H – chosen". API proposals: `specs/book-details.d.ts`.

## General
- **Routes**: web `/books/:bookUid` (`pages/BookDetailsView.tsx`), `/books/:bookUid/items` (`BookItemsView.tsx`), parts in `components/h/book/`; phone `app/books/[uid]/index.tsx`, `items.tsx`, parts in `components/book/`.
- **Core**: `api/bookDetails.ts` (sections with topics, `sectionCounts`, item filters `ITEM_FILTER_LEVELS` and groups, `levelCounts`, `knowledgeGemFill`), `hooks/useSectionFold.ts`, `lib/bookWords.ts`; per-book plans and practice in `api/learning.ts`.
- **Sections**: topics belong to sections by `sectionIndexes`, child sections by `parentSectionIndex` (the backend's `index`). A child is an indented line in its parent's card; sub-sections fold. A section's learned of total counts its topics' items (`sectionCounts`).
- **Levels**: topic counts come from the backend (`topicSummaries`); learned = medium or high; the book has no level.
- **Topic page deprecated** (2026-11-09): kept on the web (`BookTopicView.tsx`, Design lab "Topic links"), not on the phone. Topic links open the reader (reader.md, Topic links).
- **Language and direction** (core `lib/bookDirection` `bookUi`): the book's screens (its page, its items, a topic in it, the reader but the companion) are in the book's language and laid out in its page direction, each else the app's: an English book in the Arabic app reads left to right, in English. The app's other screens keep the app's. The phone sets `direction` on the screen's own content; its native top bar and pop-up sheets keep the app's direction.
- **Remove = archive** (`archiveBook`), on the book page's ⋯ only (not the library card). **Open** goes to the last page read.
- **Not built** (no API): related resources, the same topic in other resources (waiting.md). **Mocks** chosen: library card B (Open on the cover), section titles outside the cards, items grouped by topic, filters type + level only, «الأقسام» not «الوحدات».

## User Story: Open a book's page
The library card opens the book's page; the round button on its cover opens the reader.
- **Header card**: cover, title, subtitle; at its foot one row (2026-12-01, the user; the canvas's "Book header" B with the two swapped, over Open full width, Open on the cover and other link shapes): **Open** first (the main action, its own width), then what's learned, «تعلّمت ١٣ معلومة ›» (short: core `learnedHere`), opening the items, taking the rest of the row — across the card on a phone, in the title's column wider. No Practise (the page has its own practice) or New plan (`BOOK_PRACTISE`, `BOOK_NEW_PLAN`, code kept). The learned link replaced the learned panel (2026-11-30). The items page links the book's knowledge map.
- **Practice** (2026-11-30, moved from home): home's start cards for this book («ابدأ لعبة البطاقات» / «ابدأ ورقة عمل»), then «عرض التمارين السابقة ›»; shown at once (it waited for the list, and the contents jumped down as it came). The book's plans hidden (`SHOW_PLANS`, code kept).
- **الفهرس** (renamed from «الأقسام»; English "Contents", not "Index": an English book's index is the A–Z list): one card, each section with learned of total and gem and a page pill (opens the reader there), its sub-sections folding under it (the chevron on the title's leading edge; a section that doesn't fold keeps its room, so titles line up). Names in the text font, regular weight: rows of a list, not titles (2026-11-13). **No topics** (2026-11-13, the user's call, both apps, here and in the reader's contents): topics are on the items page. The Design lab's "Topics in contents" trial is removed.
- **⋯**: Rename, Remove.
- **Kids' theme**: its own layout of the page (kids-theme.md, The book page); its contents without the route and numbered stops since 2026-11-30, the titles taking the width.

## User Story: Browse the book's items
Header card (book title, «كل المعلومات», learned panel), type and level chips (kept in the URL / the screen's params), then a card per topic: its name opens the reader at the topic; Practise and Explain the topic (beside the name; on a phone under it, as beside it the name was a narrow column: 2026-11-14); its item tiles open the item view.

## Open questions
- Do the items page's filters carry into practice? Built as no.
- Key takeaways and common mistakes on topics: not designed yet.
- Parked learning ideas: my questions, where I got stuck, a mistakes notebook, the dinner question, find it around you, the big question per topic, you a month ago.
