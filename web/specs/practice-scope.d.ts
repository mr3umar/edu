// SHIPPED 2026-11-07 in domain.d.ts (PracticeScope.books[], no resourceUid /
// fromPageIndex / toPageIndex; listPractices' filter takes bookUid; errors
// NotFound, NoItems, InvalidScope, LOCKED). The web's practice wizard uses it.
// Nothing open against this proposal.
//
// Proposal: practice over the same scope as a plan, for the practice wizard
// (docs/plan-wizard.md, to be written; the web builds it once this ships).
// The wizard: first the type (quiz or flashcards), then the scope as a new
// plan's (subject → books, one or more → one book's sections or pages →
// topics), then the session's options (which items, how many). Opened from
// a book (at its sections), a topic (at the options, that topic picked), a
// subject (at its books), a plan (its scope is the plan's: `targetUid`), or
// home / all practice (from the subject).
//
// Today's PracticeScope holds one subject, or one book (`resourceUid`, whole
// or one page range), with topics optionally: it can't hold several chosen
// books or sections with gaps between them. Here the book part moves into
// `books[]` as in TargetScope (shipped 2026-11-07, domain.d.ts), and
// `resourceUid`, `fromPageIndex`, `toPageIndex` go. Same payload pattern as
// every API: { "params": { ... } }.

// As shipped for plans (domain.d.ts).
type TargetBookScope = {
    bookUid: string;
    /** Top-level sections (their `index`). Not with a page range. */
    sectionIndexes?: number[];
    /** 0-based page positions, inclusive. */
    fromPageIndex?: number;
    toPageIndex?: number;
};

// --- PracticeScope (changed) --------------------------------------------------------
// One of: a plan's items, given items, or a scope as a plan's (its fields
// all optional here: nothing at all is everything the learner has, as today).
type PracticeScope = {
    /** A plan's items (its scope's). Alone. */
    targetUid?: string;
    /** Exactly these items (the item sheet's "Test me": one). Alone. */
    knowledgeItemUids?: string[];
    /** Only this subject's items (a book can hold several). */
    subjectKey?: string;
    /** One or more books; with several, each is whole. Omitted: every book (in the subject, when given). */
    books?: TargetBookScope[];
    /** Only these topics' items; omitted: every item in the rest of the scope. */
    topicUids?: string[];
    // Removed: resourceUid, fromPageIndex, toPageIndex (now books[0]).
};

// --- createQuizPractice / createFlashcardsPractice (changed) --------------------------
// Params unchanged but for `scope` (the PracticeScope above). Errors as
// today (NotFound, NoItems, InvalidScope, LOCKED); InvalidScope also for:
// sections and pages both on a book, sections or pages with several books,
// targetUid or knowledgeItemUids with other fields.

// --- PracticeE / PracticeM (changed) ---------------------------------------------------
// `scope` is the PracticeScope above, as sent (the lists name a session by
// it: its plan, its books' titles, its subject).

// --- listPractices (changed) -------------------------------------------------------------
// Its filter's `resourceUid` becomes `bookUid`: sessions with that book
// anywhere in their scope (a book's page lists its practice). `subjectKey`
// and `targetUid` as today.
type ListPracticesFilter = {
    kind?: 'quiz' | 'flashcards';
    status?: string[];
    subjectKey?: string;
    bookUid?: string;
    targetUid?: string;
    topicUids?: string[];
};

export type { TargetBookScope, PracticeScope, ListPracticesFilter };
