// SHIPPED 2026-11-07 in domain.d.ts (scope on the target, no `type`, no
// target-level pages, listTargets include ['progress'] only). The app uses
// it. The open points (error codes, listTargets' leftover books, the progress
// comment) fixed on the backend 2026-11-07. Plans made before the scope may
// come back without one; the app reads their old book and page fields (no
// backend change, the user's call). listMyBooks' subjects per book: see the
// last section, if still wanted.
//
// Proposal: a plan (target) over a scope, for the new-plan wizard
// (docs/plan-wizard.md; core's hooks/usePlanWizard, lib/planScope).
// Today's target is one book and one page range (`type: 'book'`,
// `bookUid`, `fromPageIndex`, `toPageIndex` on the target). Here `type` is
// gone and everything the plan covers is in `scope`: the subject, its books,
// each book's sections or page range, the topics. The page range moves into
// the scope, per book. Until this ships the app saves only what fits today's
// params and says the rest is coming. Same payload pattern as every API:
// { "params": { ... } }.

type DateTime = string;
type TimeZone = string;
type TargetDurationUnit = 'day' | 'week' | 'month';
type TargetStatus = 'ahead' | 'onTrack' | 'behind' | 'overdue' | 'done';

// --- The scope -----------------------------------------------------------------------

// A book's part in the plan: some top-level sections, or a page range, or
// (neither) the whole book.
type TargetBookScope = {
    bookUid: string;
    /** Top-level sections (their `index`). Not with a page range. */
    sectionIndexes?: number[];
    /** 0-based page positions, inclusive (today's target fromPageIndex/toPageIndex). */
    fromPageIndex?: number;
    toPageIndex?: number;
};

type TargetScope = {
    /** The subject the plan is for: only its items count (a book can hold several). */
    subjectKey: string;
    /** One or more books. With several, each is whole (no sections or pages). */
    books: TargetBookScope[];
    /**
     * Only these topics' items; omitted: every item in the books' parts,
     * items without a topic included.
     */
    topicUids?: string[];
};

// --- The target (changed) -------------------------------------------------------------
// `type`, `fromPageIndex`, `toPageIndex` removed from data; `scope` added.
// The `book` link is replaced by the scope's books (a target can have several).
type TargetE = {
    data: {
        scope: TargetScope;
        duration: { value: number; unit: TargetDurationUnit };
        startAt: DateTime;
        /** startAt + duration, end of that day in the learner's time zone. */
        dueAt: DateTime;
        timeZone: TimeZone;
        completedAt?: DateTime;
        archived?: boolean;
    };
};

// `bookUid` removed (the books are in `scope.books`).
type TargetM = TargetE['data'] & {
    uid: string;
    userUid: string;
    daysElapsed: number;
    daysLeft: number;
};

// --- createTarget (changed) -----------------------------------------------------------
type CreateTarget = {
    Params: {
        profileUid: string;
        scope: TargetScope;
        duration: { value: number; unit: TargetDurationUnit };
        startAt: DateTime;
        dueAt: DateTime;
        timeZone: TimeZone;
    };
    Data: { uid: string };
    /** InvalidScope: a book, section or topic that isn't the learner's, sections and pages both on a book, sections or pages with several books, or nothing in it. */
    ErrorCodes: 'InvalidScope' | 'NotFound';
};

// --- updateTarget (changed) -----------------------------------------------------------
// The scope replaces fromPageIndex/toPageIndex (it's sent whole).
type UpdateTarget = {
    Params: {
        uid: string;
        scope?: TargetScope;
        duration?: { value: number; unit: TargetDurationUnit };
        dueAt?: DateTime;
        timeZone?: TimeZone;
    };
    Data: { succeed: boolean };
    ErrorCodes: 'NoChanges' | 'InvalidScope' | 'NotFound';
};

// --- listTargets / getTarget (changed) ------------------------------------------------
// Items are the TargetM above. `include: ['books']` returns every book in
// the targets' scopes. Progress is counted over the scope's items:
type TargetProgress = {
    targetUid: string;
    total: number;
    learned: number;
    pacePerDay: number;
    neededPerDay: number;
    status: TargetStatus;
};
// Filters: `bookUid` (a book's page lists its plans) matches a target with
// that book anywhere in its scope; `subjectKey` likewise.
type ListTargetsFilter = {
    status?: TargetStatus[];
    archived?: boolean;
    bookUid?: string;
    subjectKey?: string;
};
// Practice already takes `targetUid` (PracticeScope): it should practise the
// scope's items.

// --- listMyBooks (changed): each book's subjects --------------------------------------
// The wizard's first step lists the subjects the library's books are in, and
// the second step lists a subject's books. Today the app works this out by
// loading every book's topics (getResourceAssessmentSummary per book) when
// the wizard opens. Asked: on each listMyBooks item,
//     subjects?: { subjectKey: string; itemsCount: number }[];
// the subjects its topics are in, with how many items each, the most first.

export type { TargetBookScope, TargetScope, TargetE, TargetM, CreateTarget, UpdateTarget, TargetProgress, ListTargetsFilter };
