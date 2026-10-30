// Proposed services for the home page's "My Learning" (progress, targets,
// knowledge list, journey, practice). Same pattern as src/domain.d.ts:
// entities as E (stored: pk / data / meta / links / childs) and M (flattened),
// one service Def per API with Params / Data / ErrorCodes / WarningCodes.
// Every request is POST /api/<serviceName> with body { "params": {...} }.

import { ListQueryParams as ListQueryParams$1 } from '@dija/gormic-service-kit-domain';
import { ItemPK, MetaData } from '@dija/taj-data-services';

// --- Shared ----------------------------------------------------------------------

/** An item counts as learned at 'medium' or 'high'. */
type LearningLevel = 'low' | 'medium' | 'high';

/** A text in each app language. */
type LocalizedText = {
    ar: string;
    en: string;
};

/** IANA time zone of the learner's device, e.g. "Asia/Riyadh". Decides where days and weeks start. */
type TimeZone = string;

/** ISO 8601 date-time. */
type DateTime = string;

/** A calendar date in the learner's time zone, "YYYY-MM-DD". */
type LocalDate = string;

// --- Entities ----------------------------------------------------------------------

/**
 * A subject (Maths, Science, …). Replaces the bare SUBJECTS list: the app needs
 * display names, a colour and an icon for chips, cards and charts.
 */
type SubjectE = {
    pk: ItemPK;
    data: {
        key: string;
        name: LocalizedText;
        /** Hex, e.g. "#3F51D6"; contrast ≥ 4.5:1 on white. */
        color: string;
        /** An icon name from the app's set, e.g. "sigma". */
        icon?: string;
        order: number;
    };
    meta: MetaData;
    links: {};
    childs: {
        topics: TopicE[];
    };
};
type SubjectM = SubjectE['data'] & SubjectE['meta'] & {
    uid: string;
    topics: TopicM[];
};

/** A topic within a subject (Fractions, Division, …): the level between subject and items. */
type TopicE = {
    pk: ItemPK;
    data: {
        key: string;
        subjectKey: string;
        name: LocalizedText;
        order: number;
    };
    meta: MetaData;
    links: {};
    childs: {};
};
type TopicM = TopicE['data'] & TopicE['meta'] & {
    uid: string;
};

/**
 * The item types known today. Open-ended: more will come, so the client must
 * show an unknown type with the generic layout (title, type label, summary).
 */
type LearningItemType = 'term' | 'concept' | 'formula' | 'rule' | 'skill' | (string & {});

/**
 * Type-specific content of an item. Only `data` differs by type; everything the
 * lists and filters use is on the item itself.
 */
type LearningItemData = {
    type: 'term';
    definition: string;
} | {
    type: 'concept';
    summary: string;
    dependsOn?: string[];
    relatedItems?: string[];
} | {
    type: 'formula';
    /** MathML, or plain text when it has no maths markup. */
    expression: string;
    note?: string;
} | {
    type: 'rule';
    statement: string;
    example?: string;
} | {
    type: 'skill';
    steps: string[];
} | {
    type: string;
    [key: string]: unknown;
};

/** A knowledge item a resource teaches (generalizes TermE and ConceptE). */
type LearningItemE = {
    pk: ItemPK;
    data: {
        type: LearningItemType;
        /** Display name of the type, e.g. { en: "Formula", ar: "قانون" }. */
        typeLabel: LocalizedText;
        title: string;
        /** One line for lists, whatever the type (definition, expression, statement…). */
        summary: string;
        subjectKey: string;
        topicKey?: string;
        resourceUid: string;
        /** 0-based paging offset, as getCurrentPageIndex. */
        pageIndexes: number[];
        /** BCP 47 language of the item's text (an English book in the Arabic app). */
        language: string;
        content: LearningItemData;
    };
    meta: MetaData;
    links: {};
    childs: {};
};
type LearningItemM = LearningItemE['data'] & LearningItemE['meta'] & {
    uid: string;
};

/** The learner's level for one item. */
type ItemAssessmentE = {
    pk: ItemPK;
    data: {
        itemUid: string;
        level: LearningLevel;
        justification: string;
        /** When it was last assessed. */
        assessedAt: DateTime;
        /**
         * The first time it reached medium or high. Kept when it's re-assessed,
         * so an item stays in the week it was learned. Cleared if it drops to low.
         */
        learnedAt?: DateTime;
    };
    meta: MetaData;
    links: {};
    childs: {};
};
type ItemAssessmentM = ItemAssessmentE['data'] & ItemAssessmentE['meta'] & {
    uid: string;
};

/** An item with the learner's level, as the lists return it. */
type LearnerItem = LearningItemM & {
    level?: LearningLevel;
    learnedAt?: DateTime;
};

type TargetDurationUnit = 'day' | 'week' | 'month';

/**
 * - done: every item learned.
 * - overdue: past dueAt with items left.
 * - ahead: pacePerDay ≥ 1.25 × neededPerDay.
 * - onTrack: pacePerDay ≥ neededPerDay.
 * - behind: pacePerDay < neededPerDay.
 * In the first 3 days (too little pace), compare learned/total with elapsed/duration instead.
 */
type TargetStatus = 'ahead' | 'onTrack' | 'behind' | 'overdue' | 'done';

/** A learner's goal: learn the items on a page range of a book within a time frame. */
type TargetE = {
    pk: ItemPK;
    data: {
        userUid: string;
        resourceUid: string;
        fromPageIndex: number;
        toPageIndex: number;
        duration: {
            value: number;
            unit: TargetDurationUnit;
        };
        startAt: DateTime;
        /** startAt + duration, end of that day in the learner's time zone. */
        dueAt: DateTime;
        timeZone: TimeZone;
        completedAt?: DateTime;
        archived?: boolean;
    };
    meta: MetaData;
    links: {};
    childs: {};
};
type TargetM = TargetE['data'] & TargetE['meta'] & {
    uid: string;
    resourceTitle: string;
    /** Items on the page range: fixed at creation, updated if the pages are analysed again. */
    total: number;
    /** Of those, learned (medium or high). */
    learned: number;
    /** Items learned per day in this target, averaged over the last 7 days. */
    pacePerDay: number;
    /** (total − learned) ÷ days left; 0 when done. */
    neededPerDay: number;
    daysLeft: number;
    status: TargetStatus;
};

// --- Subjects ----------------------------------------------------------------------

/**
 * Lists the subjects with their topics.
 */
type ListSubjects = {
    Params: {};
    Data: {
        items: SubjectM[];
    };
    ErrorCodes: never;
    WarningCodes: never;
};

// --- Progress ----------------------------------------------------------------------

/**
 * The home page's summary for one learner: this week, streak, continue,
 * and learned counts per subject and per book (no totals: books have none).
 */
type GetLearnerProgress = {
    Params: {
        /** The active profile, else the account. */
        userUid: string;
        timeZone: TimeZone;
    };
    Data: {
        week: {
            start: LocalDate;
            learned: number;
            /** The week before, for "+8 vs last week". */
            previous: number;
        };
        streak: {
            /** Consecutive days with at least one item learned, today or yesterday included. */
            current: number;
            best: number;
            /** The current week, one per day, in order. */
            days: {
                date: LocalDate;
                active: boolean;
            }[];
        };
        learned: number;
        continue?: {
            resourceUid: string;
            resourceTitle: string;
            pageIndex: number;
            at: DateTime;
        };
        subjects: {
            subjectKey: string;
            learned: number;
            /** Topics with at least one learned item. */
            topics: number;
        }[];
        resources: {
            resourceUid: string;
            learned: number;
        }[];
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

/**
 * Items learned per week or month, newest last.
 */
type GetLearningHistory = {
    Params: {
        userUid: string;
        timeZone: TimeZone;
        granularity: 'week' | 'month';
        /** How many periods, up to now. Default 8, max 52. */
        count?: number;
        subjectKey?: string;
        resourceUid?: string;
    };
    Data: {
        /** Learned since the first item. */
        total: number;
        since?: DateTime;
        buckets: {
            start: LocalDate;
            end: LocalDate;
            learned: number;
        }[];
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

// --- Items -------------------------------------------------------------------------

type LearnerItemsFilter = {
    subjectKey?: string;
    topicKey?: string;
    type?: string;
    resourceUid?: string;
    /** Default: medium and high. */
    level?: LearningLevel[];
    /** learnedAt range, e.g. a week from the journey. */
    learnedFrom?: DateTime;
    learnedTo?: DateTime;
    targetUid?: string;
};

/**
 * Lists the learner's items, newest learned first by default. Paginated.
 * With groupBy 'topic', also counts per topic for the "Show all N" buttons.
 */
type ListLearnerItems = {
    Params: {
        userUid: string;
        filter?: LearnerItemsFilter;
        /** Search in title and summary. */
        q?: string;
        groupBy?: 'topic';
        query?: ListQueryParams$1<never, 'learnedAt' | 'title'>;
    };
    Data: {
        items: LearnerItem[];
        groups?: {
            subjectKey: string;
            topicKey?: string;
            count: number;
        }[];
        next?: string;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

/**
 * One item with the learner's level, for the item sheet.
 */
type GetLearnerItem = {
    Params: {
        userUid: string;
        itemUid: string;
    };
    Data: {
        item: LearnerItem;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

// --- Targets -----------------------------------------------------------------------

type TargetParams = {
    userUid: string;
    resourceUid: string;
    fromPageIndex: number;
    toPageIndex: number;
    duration: TargetE['data']['duration'];
    timeZone: TimeZone;
};

/**
 * What a target would be, for the New target sheet ("50 items · about 3 a day, by 12 Nov").
 */
type PreviewTarget = {
    Params: TargetParams;
    Data: {
        total: number;
        /** Already learned on those pages. */
        learned: number;
        perDay: number;
        dueAt: DateTime;
    };
    /**
     * - InvalidRange: from > to, or outside the book.
     * - NoItems: no items on those pages (not analysed yet).
     */
    ErrorCodes: 'NotFound' | 'InvalidRange' | 'NoItems';
    WarningCodes: 'PagesNotAnalysed';
};

/**
 * Sets a target. Several can run at once, also on the same book.
 */
type CreateTarget = {
    Params: TargetParams;
    Data: {
        item: TargetM;
    };
    ErrorCodes: 'NotFound' | 'InvalidRange' | 'NoItems';
    WarningCodes: 'PagesNotAnalysed';
};

/**
 * Lists the learner's targets: running ones first (by dueAt), then done.
 */
type ListTargets = {
    Params: {
        userUid: string;
        timeZone: TimeZone;
        filter?: {
            status?: TargetStatus[];
            resourceUid?: string;
            archived?: boolean;
        };
        query?: ListQueryParams$1<never, never>;
    };
    Data: {
        items: TargetM[];
        next?: string;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type GetTarget = {
    Params: {
        uid: string;
        timeZone: TimeZone;
    };
    Data: {
        item: TargetM;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

/**
 * Changes a target's pages or time frame (dueAt is recomputed from startAt), or archives it.
 */
type UpdateTarget = {
    Params: {
        uid: string;
        fromPageIndex?: number;
        toPageIndex?: number;
        duration?: TargetE['data']['duration'];
        archived?: boolean;
    };
    Data: {
        item: TargetM;
    };
    ErrorCodes: 'NotFound' | 'NoChanges' | 'InvalidRange' | 'NoItems';
    WarningCodes: never;
};

type DeleteTarget = {
    Params: {
        uid: string;
    };
    Data: {
        success: boolean;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

// --- Practice ----------------------------------------------------------------------
// Superseded by specs/practice.d.ts (flashcards and quizzes in full).

type PracticeMode = 'flashcards' | 'quiz' | 'review';

/** What to practise: at least one field; none means the learner's recent items. */
type PracticeScope = {
    subjectKey?: string;
    topicKey?: string;
    resourceUid?: string;
    targetUid?: string;
    itemUids?: string[];
};

/**
 * Starts a practice session. Its cards or questions are designed later; this only
 * opens the session the home page and item sheet actions start.
 */
type StartPractice = {
    Params: {
        userUid: string;
        mode: PracticeMode;
        scope: PracticeScope;
        /** Default 10. */
        count?: number;
        language: string;
    };
    Data: {
        sessionUid: string;
        /** Items picked, ≤ count. */
        itemsCount: number;
    };
    /** NoItems: nothing learned yet in that scope. */
    ErrorCodes: 'NotFound' | 'NoItems';
    WarningCodes: never;
};

// --- Socket ------------------------------------------------------------------------

/**
 * Sent when an item's level changes, so the home page, targets and reader
 * update without polling.
 */
type SocketAssessmentMessage = {
    type: 'assessment';
    userUid: string;
    itemUid: string;
    resourceUid: string;
    subjectKey: string;
    topicKey?: string;
    from?: LearningLevel;
    to: LearningLevel;
    learnedAt?: DateTime;
    at: DateTime;
    /** Targets whose learned count changed. */
    targetUids?: string[];
};

/**
 * Sent when a target's status changes (e.g. onTrack → behind, or done).
 */
type SocketTargetMessage = {
    type: 'target';
    userUid: string;
    targetUid: string;
    status: TargetStatus;
    learned: number;
    total: number;
};

export type { DateTime, LocalDate, LocalizedText, TimeZone, LearningLevel, SubjectE, SubjectM, TopicE, TopicM, LearningItemType, LearningItemData, LearningItemE, LearningItemM, ItemAssessmentE, ItemAssessmentM, LearnerItem, TargetDurationUnit, TargetStatus, TargetE, TargetM, ListSubjects, GetLearnerProgress, GetLearningHistory, LearnerItemsFilter, ListLearnerItems, GetLearnerItem, TargetParams, PreviewTarget, CreateTarget, ListTargets, GetTarget, UpdateTarget, DeleteTarget, PracticeMode, PracticeScope, StartPractice, SocketAssessmentMessage, SocketTargetMessage };
