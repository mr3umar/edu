// Proposed API changes for the book details page, its items and topic pages,
// and the plan trail (docs/book-details.md, docs/plan-trail.md). Same pattern
// as packages/core/src/domain.d.ts: entities as E (stored: pk / data / meta /
// links / childs) and M (flattened), one service Def per API with Params /
// Data / ErrorCodes / WarningCodes. Every request is POST /api/<serviceName>
// with body { "params": {...} }. Page and section indexes are 0-based.
//
// Status per change:
//   DECIDED   agreed with the product owner; the app is built for it.
//   PROPOSED  to discuss with the backend; the app works without it meanwhile
//             (the fallback is noted).
//   LATER     needed by a part of the design left out of the first build.

import { ListQueryParams as ListQueryParams$1 } from '@dija/gormic-service-kit-domain';
import { ItemPK, MetaData } from '@dija/taj-data-services';

type LearningLevel = 'low' | 'medium' | 'high';
type DateTime = string;

// --- 1. DECIDED: a topic's sections ----------------------------------------------
// The book page lists each section's topics. Topics no longer carry pages, so
// the backend (which generates the book's structure) says which sections a
// topic belongs to: the indexes of the book's `sections` (getBook). A topic
// spanning two sections lists both and shows under each.

type KnowledgeTopicE = {
    pk: ItemPK;
    data: {
        subjectKey: string;
        name: string;
        summary?: string;
        keyTakeaways?: string[];
        translated?: { [lang: string]: { name: string; description: string } };
        order?: number;
        /** NEW: the sections it's in, as indexes into the book's `sections`. */
        sectionIndexes?: number[];
    };
    meta: MetaData;
    links: {};
    childs: {};
};

// --- 2. PROPOSED: a topic's average level ----------------------------------------
// The book page shows each topic's item count and average level, worked out
// by the backend (the product owner's call: one rule, the same everywhere,
// also the plan trail's "island finished"). Added to the existing summary.
// Fallback meanwhile: none; the level isn't shown until this ships.

type GetResourceAssessmentSummary = {
    Params: {
        userUid: string;
        resourceUid: string;
        /** NEW value 'topicSummaries'. */
        include?: ('topics' | 'topicSummaries')[];
    };
    Data: {
        knowledgeItems: unknown[]; // as today: KnowledgeItemM & { level? }
        topics?: unknown[];        // as today: KnowledgeTopicM
        /** NEW: one per topic of the resource. */
        topicSummaries?: TopicSummary[];
    };
    ErrorCodes: never;
    WarningCodes: never;
};

type TopicSummary = {
    topicUid: string;
    /** Every item of the topic in this resource. */
    itemsCount: number;
    /** Items at medium or high. */
    learnedCount: number;
    /**
     * The items' levels averaged, not-started items counting as nothing
     * (low = 1, medium = 2, high = 3, none = 0), rounded to a level;
     * null when nothing has been started.
     */
    averageLevel: LearningLevel | null;
};

// --- 3. PROPOSED: practising several topics ---------------------------------------
// The practice start sheet picks sections and topics. Fallback meanwhile: the
// app sends the picked topics' items as `knowledgeItemUids` (it has them from
// the summary).

type PracticeScope = {
    subjectKey?: string;
    topicUid?: string;
    /** NEW: several topics (with or without resourceUid). */
    topicUids?: string[];
    resourceUid?: string;
    fromPageIndex?: number;
    toPageIndex?: number;
    targetUid?: string;
    knowledgeItemUids?: string[];
};

// --- 4. SHIPPED (2026-11-06, another shape): where the learner left off -----------
// The backend shipped saveBookReadingPosition({ userUid, bookUid, pageIndex })
// (NoChanges for the same page) and returns the position on the user:
// UserE.data.booksState[bookUid].lastReadPosition { pageIndex, at }. The
// proposal below is kept for the record only.
// (was) PROPOSED: where the learner left off in a book
// "Open where you left off", "continue from p. 86" (the book page, the plan
// trail's "Read the section"). getLearningProgress's `continue` has only the
// latest book. Per learner (the active profile), not per book owner.
// Fallback meanwhile: Open book opens at the start, as the library does.

type SaveReadingPosition = {
    Params: {
        userUid: string;
        resourceUid: string;
        pageIndex: number;
    };
    Data: { success: boolean };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

/** NEW in getBook's Data (with a `userUid` param) and in each listMyBooks item. */
type ReadingPosition = {
    pageIndex: number;
    at: DateTime;
};

// --- 5. LATER: the same topic in other resources -----------------------------------
// The topic page's «في مصادر أخرى». Topic ids are per resource, so the backend
// matches a topic to its counterparts in the learner's other resources (same
// subject, same meaning).

type ListRelatedTopicItems = {
    Params: {
        userUid: string;
        topicUid: string;
    };
    Data: {
        resources: {
            resourceUid: string;
            resourceType: 'book' | 'image' | 'file';
            title: string;
            /** The matching topic in that resource. */
            topicUid: string;
            /** Its pages, for "p. 14–19". */
            pageIndexes: number[];
            items: unknown[]; // KnowledgeItemM & { level? }
        }[];
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

// --- 6. LATER: related resources -----------------------------------------------------
// The book page's «مصادر ذات صلة»: other books, photos or scans, files linked
// to a book. Removing a link never deletes what it points to.

type ResourceLinkE = {
    pk: ItemPK;
    data: {
        /** The book the link is on. */
        resourceUid: string;
        kind: 'book' | 'image' | 'file';
        /** kind 'book': another book of the learner's. */
        linkedResourceUid?: string;
        /** kind 'image' or 'file': an upload (one or more pages for a scan). */
        uploadUids?: string[];
        title?: string;
    };
    meta: MetaData;
    links: {};
    childs: {};
};

type ResourceLinkM = ResourceLinkE['data'] & ResourceLinkE['meta'] & {
    uid: string;
    /** A preview: the book's cover, the image, the file's first page. */
    thumbnailUrl?: string;
    /** "96 pages", "3 pages", "2.4 MB": the parts for a meta line. */
    pagesCount?: number;
    fileSize?: number;
    contentType?: string;
};

type ListResourceLinks = {
    Params: { userUid: string; resourceUid: string; query?: ListQueryParams$1<never, never> };
    Data: { items: ResourceLinkM[]; next?: string };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type CreateResourceLink = {
    Params: {
        userUid: string;
        resourceUid: string;
        kind: ResourceLinkE['data']['kind'];
        linkedResourceUid?: string;
        uploadUids?: string[];
        title?: string;
    };
    Data: { item: ResourceLinkM };
    ErrorCodes: 'NotFound' | 'AlreadyLinked';
    WarningCodes: never;
};

type DeleteResourceLink = {
    Params: { uid: string };
    Data: { success: boolean };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

// --- Not an API change: Remove book --------------------------------------------------
// The book page's ⋯ › Remove: archiveBook (restoreBook can undo it) or
// deleteMyBook (gone). To decide; the app uses deleteMyBook today.
