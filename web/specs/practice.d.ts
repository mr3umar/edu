// Proposed services for practice: flashcards and quizzes over the learner's
// knowledge items. Same pattern as packages/core/src/domain.d.ts: entities as
// E (stored: pk / data / meta / links / childs) and M (flattened), one service
// Def per API with Params / Data / ErrorCodes / WarningCodes. Every request is
// POST /api/<serviceName> with body { "params": {...} }. Replaces the Practice
// section of specs/learning.d.ts (its StartPractice / PracticeMode).
//
// Names follow what domain.d.ts ships: items are KnowledgeItemM (by uid, with
// topicUid and resourceUid), levels are the assessment's, `userUid` is the
// active profile (else the account), page indexes are 0-based.
//
// Where it starts (the apps' Practice buttons): a subject, a topic, a plan
// (target), a page range in the reader, or one item ("Test me" on the item
// sheet).

import { ListQueryParams as ListQueryParams$1 } from '@dija/gormic-service-kit-domain';
import { ItemPK, MetaData } from '@dija/taj-data-services';

// --- Shared (as in domain.d.ts) --------------------------------------------------

/** The assessment's level: learned at 'medium' or 'high'. */
type LearningLevel = 'low' | 'medium' | 'high';

/** ISO 8601 date-time. */
type DateTime = string;

/** IANA time zone of the learner's device, e.g. "Asia/Riyadh". */
type TimeZone = string;

/**
 * Text shown on a card or question: HTML, which may hold MathML (as a formula
 * item's `expression`). Its language is the item's (an English book in the
 * Arabic app stays English), given by `language` on the card or question.
 */
type RichText = string;

// --- Scope and session -------------------------------------------------------------

type PracticeKind = 'flashcards' | 'quiz';

/**
 * Which items to practise. The fields narrow each other (a topic within a
 * plan…); none at all means across everything the learner has.
 */
type PracticeScope = {
    subjectKey?: string;
    topicUid?: string;
    resourceUid?: string;
    /** With resourceUid: a page range (the reader's), inclusive. */
    fromPageIndex?: number;
    toPageIndex?: number;
    targetUid?: string;
    /** Exactly these items (the item sheet's "Test me": one). */
    knowledgeItemUids?: string[];
};

/**
 * Which of the scope's items, before `count` picks from them.
 * - due: flashcards due for review (FlashcardScheduleE.dueAt ≤ now), then new ones.
 * - weak: the lowest levels first (low, then medium), then not yet assessed.
 * - learned: medium or high only.
 * - all: every item in the scope, learned or not.
 * Default: 'due' for flashcards, 'weak' for a quiz.
 */
type PracticeFocus = 'due' | 'weak' | 'learned' | 'all';

/**
 * - preparing: the cards or questions are being written (by the AI, from the
 *   items); a 'practice' socket message says when it's ready or failed.
 * - ready: nothing answered yet.
 * - inProgress: at least one card rated or question answered.
 * - finished: FinishPractice was called, or the last one was answered.
 * - abandoned: not finished within 24h of its last answer.
 * - failed: couldn't be prepared (see `failure`).
 */
type PracticeStatus = 'preparing' | 'ready' | 'inProgress' | 'finished' | 'abandoned' | 'failed';

/** A practice session: one run of flashcards or of a quiz, over the items picked. */
type PracticeSessionE = {
    pk: ItemPK;
    data: {
        kind: PracticeKind;
        scope: PracticeScope;
        focus: PracticeFocus;
        /** The app's language at start (instructions, feedback, explanations). */
        language: string;
        timeZone: TimeZone;
        status: PracticeStatus;
        /** The items picked, in order (≤ the count asked for). */
        knowledgeItemUids: string[];
        startedAt: DateTime;
        finishedAt?: DateTime;
        failure?: {
            code: 'NoItems' | 'GenerationFailed';
            description: string;
        };
    };
    meta: MetaData;
    links: {};
    childs: {
        flashcards: FlashcardE[];
        questions: QuizQuestionE[];
    };
};
type PracticeSessionM = PracticeSessionE['data'] & PracticeSessionE['meta'] & {
    uid: string;
    userUid: string;
    /** Cards or questions in the session. */
    total: number;
    /** Of those, rated or answered. */
    done: number;
    /** A quiz's: answered correctly (a partial answer counts its score, e.g. 0.5). */
    score?: number;
};

// --- Flashcards --------------------------------------------------------------------

/**
 * One side of a card. What goes on each side by item type (the server's):
 * - term: its name ↔ its description.
 * - concept: its name ↔ its description.
 * - formula: its name (and what it's for) ↔ the expression, with what each symbol means.
 * - rule: its name ↔ the statement, with the example.
 * - skill: its name ↔ the steps.
 * A card may also be reversed (description → name) for variety.
 */
type FlashcardFace = {
    text: RichText;
    /** A short line under the text, e.g. "Physics · Motion" on the front, the example on the back. */
    note?: RichText;
};

/** A card in a session, made from one item. */
type FlashcardE = {
    pk: ItemPK;
    data: {
        knowledgeItemUid: string;
        /** 0-based position in the session. */
        order: number;
        /** The item's language (BCP 47), for the card's direction. */
        language: string;
        front: FlashcardFace;
        back: FlashcardFace;
        /** Reversed: the description on the front, the name on the back. */
        reversed?: boolean;
        /** Set once rated. */
        rating?: FlashcardRating;
        ratedAt?: DateTime;
    };
    meta: MetaData;
    links: {
        knowledgeItem: ItemPK;
    };
    childs: {};
};
type FlashcardM = FlashcardE['data'] & FlashcardE['meta'] & {
    uid: string;
    sessionUid: string;
};

/**
 * How well the learner recalled the back, by their own rating after turning it.
 * - again: didn't know it (it comes back in this session, once, at the end).
 * - hard / good / easy: knew it, with that much effort.
 */
type FlashcardRating = 'again' | 'hard' | 'good' | 'easy';

/**
 * The learner's review schedule for one item (spaced repetition, e.g. SM-2 or
 * FSRS: the server's choice). One per learner and item, across sessions; made
 * at its first rating. It decides 'due' and the home page's count of cards to
 * review.
 *
 * Self-rated, so it doesn't change the item's level by itself (assessments
 * stay the AI's and the quiz's): proposed, as levels decide "learned".
 */
type FlashcardScheduleE = {
    pk: ItemPK;
    data: {
        knowledgeItemUid: string;
        dueAt: DateTime;
        /** Days until the next review, after the last rating. */
        intervalDays: number;
        /** Times rated. */
        reviews: number;
        /** Times rated 'again' after having known it. */
        lapses: number;
        lastRating: FlashcardRating;
        lastReviewedAt: DateTime;
    };
    meta: MetaData;
    links: {
        knowledgeItem: ItemPK;
    };
    childs: {};
};
type FlashcardScheduleM = FlashcardScheduleE['data'] & FlashcardScheduleE['meta'] & {
    uid: string;
    userUid: string;
};

// --- Quiz --------------------------------------------------------------------------

/**
 * The question types known today. Open-ended like the item types: a client
 * that doesn't know one skips it (SkipQuizQuestion).
 * - singleChoice: one right option.
 * - multipleChoice: every right option (the question says how many).
 * - trueFalse: a statement; options are true and false.
 * - fillBlank: a sentence with blanks, each typed (or chosen from `choices`).
 * - order: put the options in order (a skill's steps, a process).
 * - match: pair each left item with a right one (terms ↔ meanings, symbols ↔ quantities).
 * - shortAnswer: a sentence or two, graded by the AI against the item.
 */
type QuizQuestionType = 'singleChoice' | 'multipleChoice' | 'trueFalse' | 'fillBlank' | 'order' | 'match' | 'shortAnswer' | (string & {});

/** An option to choose, order or match; its id is what an answer sends. */
type QuizOption = {
    id: string;
    text: RichText;
};

/**
 * What a question shows, by type. No answer key: answers are checked by the
 * server (AnswerQuizQuestion), so the right answer only comes back once
 * answered.
 */
type QuizQuestionContent = {
    type: 'singleChoice';
    options: QuizOption[];
} | {
    type: 'multipleChoice';
    options: QuizOption[];
    /** How many are right, for "Choose 2". */
    correctCount: number;
} | {
    type: 'trueFalse';
} | {
    type: 'fillBlank';
    /** The prompt with each blank as {{blankId}}, e.g. "Speed = {{b1}} ÷ {{b2}}". */
    template: RichText;
    blanks: {
        id: string;
        /** When set, the blank is chosen from these instead of typed. */
        choices?: QuizOption[];
    }[];
} | {
    type: 'order';
    /** Shuffled. */
    options: QuizOption[];
} | {
    type: 'match';
    /** Shuffled, each side. */
    left: QuizOption[];
    right: QuizOption[];
} | {
    type: 'shortAnswer';
    /** A guide to its length, in characters. */
    maxLength?: number;
};

/** What the learner answered, by type. */
type QuizAnswer = {
    type: 'singleChoice';
    optionId: string;
} | {
    type: 'multipleChoice';
    optionIds: string[];
} | {
    type: 'trueFalse';
    value: boolean;
} | {
    type: 'fillBlank';
    /** By blank id: the text typed, or a choice's id. */
    blanks: Record<string, string>;
} | {
    type: 'order';
    /** Every option id, in the learner's order. */
    optionIds: string[];
} | {
    type: 'match';
    /** Left id → right id. */
    pairs: Record<string, string>;
} | {
    type: 'shortAnswer';
    text: string;
};

/** The right answer, by type, returned once a question is answered. */
type QuizSolution = {
    type: 'singleChoice';
    optionId: string;
} | {
    type: 'multipleChoice';
    optionIds: string[];
} | {
    type: 'trueFalse';
    value: boolean;
} | {
    type: 'fillBlank';
    /** By blank id: the accepted answer shown (others may be accepted too). */
    blanks: Record<string, string>;
} | {
    type: 'order';
    optionIds: string[];
} | {
    type: 'match';
    pairs: Record<string, string>;
} | {
    type: 'shortAnswer';
    /** A model answer. */
    text: RichText;
};

/** How an answer went. */
type QuizResult = {
    /** 1 right, 0 wrong; in between for part of it (some pairs, some blanks, a partly right short answer). */
    score: number;
    correct: boolean;
    solution: QuizSolution;
    /** Why, in the session's language: what was right, what wasn't, from the item. */
    explanation: RichText;
    /**
     * Per part, where the type has parts: option, blank or left ids → right or
     * not, so the client marks each one.
     */
    parts?: Record<string, boolean>;
};

/** A question in a session, about one or more items. */
type QuizQuestionE = {
    pk: ItemPK;
    data: {
        /** The items it checks (usually one; a match question may cover several). */
        knowledgeItemUids: string[];
        /** 0-based position in the session. */
        order: number;
        /** The question's language (BCP 47): the items'. */
        language: string;
        prompt: RichText;
        /** A nudge the learner can open before answering; using it is recorded. */
        hint?: RichText;
        content: QuizQuestionContent;
        /** Set once answered or skipped. */
        answer?: QuizAnswer;
        result?: QuizResult;
        hintUsed?: boolean;
        skipped?: boolean;
        answeredAt?: DateTime;
    };
    meta: MetaData;
    links: {};
    childs: {};
};
type QuizQuestionM = QuizQuestionE['data'] & QuizQuestionE['meta'] & {
    uid: string;
    sessionUid: string;
};

// --- Services ----------------------------------------------------------------------

/**
 * Starts a session over the scope. The cards or questions may take a moment to
 * write: then the session comes back 'preparing', with none yet, and a
 * 'practice' socket message says when it's 'ready' (GetPracticeSession then
 * has them). An unfinished session of the same kind and scope is abandoned.
 */
type StartPractice = {
    Params: {
        userUid: string;
        kind: PracticeKind;
        scope: PracticeScope;
        focus?: PracticeFocus;
        /** Cards or questions. Default 10 (flashcards 20); max 50. */
        count?: number;
        /** A quiz's question types to use; default: the server picks per item. */
        questionTypes?: QuizQuestionType[];
        /** The app's language. */
        language: string;
        timeZone: TimeZone;
    };
    Data: {
        item: PracticeSessionM;
        flashcards?: FlashcardM[];
        questions?: QuizQuestionM[];
    };
    /**
     * - NotFound: the scope's subject, topic, book, plan or items don't exist.
     * - NoItems: nothing to practise in that scope with that focus (e.g. no cards due).
     * - InvalidScope: a page range without a book, or from > to.
     * - LOCKED: not on the learner's plan, or out of energy (as page analysis).
     */
    ErrorCodes: 'NotFound' | 'NoItems' | 'InvalidScope' | 'LOCKED';
    /** FewerItems: fewer items than `count` (the session has what there is). */
    WarningCodes: 'FewerItems' | 'PagesNotAnalysed';
};

/**
 * A session with its cards or questions, to show it, resume it, or look back
 * at it. Questions not yet answered have no answer, result or solution.
 */
type GetPracticeSession = {
    Params: {
        uid: string;
        include?: ('items')[];
    };
    Data: {
        item: PracticeSessionM;
        flashcards?: FlashcardM[];
        questions?: QuizQuestionM[];
        /** With include 'items': the items practised, for names and Explain. */
        knowledgeItems?: KnowledgeItemRef[];
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

/** What the practice screens need of an item (a KnowledgeItemM's fields). */
type KnowledgeItemRef = {
    uid: string;
    name: string;
    type: string;
    subjectKey: string;
    topicUid?: string;
    resourceUid?: string;
    pageIndexes?: number[];
    level?: LearningLevel;
};

/**
 * Rates a card once turned. Updates the item's schedule. 'again' puts the
 * card once more at the end of this session.
 */
type RateFlashcard = {
    Params: {
        uid: string;
        rating: FlashcardRating;
    };
    Data: {
        item: FlashcardM;
        schedule: FlashcardScheduleM;
        session: PracticeSessionM;
        /** With 'again': the card added at the end. */
        repeat?: FlashcardM;
    };
    /** SessionFinished: the session is finished or abandoned. */
    ErrorCodes: 'NotFound' | 'SessionFinished';
    WarningCodes: never;
};

/**
 * Answers a question: checked by the server (a short answer by the AI), the
 * result with the right answer and why. Each answer is evidence about its
 * items: the server may assess them (KnowledgeItemAssessmentE, with the quiz as
 * justification), which sends the usual assessment updates.
 */
type AnswerQuizQuestion = {
    Params: {
        uid: string;
        answer: QuizAnswer;
        /** Whether the hint was opened. */
        hintUsed?: boolean;
    };
    Data: {
        item: QuizQuestionM;
        result: QuizResult;
        session: PracticeSessionM;
    };
    /**
     * - AlreadyAnswered: one answer per question (the stored one comes back in `item`).
     * - InvalidAnswer: the answer's type isn't the question's, or names ids it doesn't have.
     */
    ErrorCodes: 'NotFound' | 'SessionFinished' | 'AlreadyAnswered' | 'InvalidAnswer';
    WarningCodes: never;
};

/** Skips a question (or one the client can't show): it counts as not answered, score 0, no assessment. */
type SkipQuizQuestion = {
    Params: {
        uid: string;
    };
    Data: {
        item: QuizQuestionM;
        session: PracticeSessionM;
    };
    ErrorCodes: 'NotFound' | 'SessionFinished' | 'AlreadyAnswered';
    WarningCodes: never;
};

/**
 * Ends a session (its last card or question also ends it) and sums it up.
 * What's left is left unanswered.
 */
type FinishPractice = {
    Params: {
        uid: string;
    };
    Data: {
        item: PracticeSessionM;
        summary: PracticeSummary;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

/** A finished session in numbers, for its last screen. */
type PracticeSummary = {
    total: number;
    done: number;
    /** A quiz's. */
    score?: number;
    /** Flashcards': how many of each rating (first ratings, not repeats). */
    ratings?: Record<FlashcardRating, number>;
    /** Seconds from start to the last answer. */
    durationSeconds: number;
    /** Per item: its level before and after (a quiz may change it). */
    items: {
        knowledgeItemUid: string;
        from?: LearningLevel;
        to?: LearningLevel;
        /** A quiz's: its questions' score, 0..1. */
        score?: number;
    }[];
    /** Items that became learned (medium or high) in it. */
    newlyLearned: number;
    /** Flashcards': when the next of these cards is due. */
    nextDueAt?: DateTime;
};

/** The learner's sessions, newest first: to resume one, or to look back. */
type ListPracticeSessions = {
    Params: {
        userUid: string;
        query?: ListQueryParams$1<ListPracticeSessionsFilter, 'startedAt'>;
    };
    Data: {
        items: PracticeSessionM[];
        next?: string;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};
type ListPracticeSessionsFilter = {
    kind?: PracticeKind;
    status?: PracticeStatus[];
    subjectKey?: string;
    topicUid?: string;
    resourceUid?: string;
    targetUid?: string;
};

/**
 * What practice there is, for the home page and the Practice buttons: cards
 * due, per subject, and an unfinished session to resume. Could instead be
 * fields of GetLearningProgress.
 */
type GetPracticeOverview = {
    Params: {
        userUid: string;
        timeZone: TimeZone;
        scope?: PracticeScope;
    };
    Data: {
        /** Flashcards due now in the scope. */
        due: number;
        /** Due tomorrow (for "nothing due: 5 tomorrow"). */
        dueTomorrow: number;
        subjects: {
            subjectKey: string;
            due: number;
        }[];
        /** The latest unfinished session, to resume. */
        unfinished?: PracticeSessionM;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

// --- Socket ------------------------------------------------------------------------

/** Sent when a 'preparing' session is ready or failed. */
type SocketPracticeMessage = {
    type: 'practice';
    userUid: string;
    sessionUid: string;
    status: 'ready' | 'failed';
    failure?: PracticeSessionE['data']['failure'];
};

/**
 * Asking the companion about a practice question, as the explain action
 * (`{ action: 'explain-knowledge-item', knowledgeItemUid }`): it explains the
 * question and the learner's answer (why it was right or not), on the live
 * board. A card's "Explain" uses explain-knowledge-item as it is.
 */
type ExplainQuizQuestionAction = {
    action: 'explain-quiz-question';
    questionUid: string;
};

export type {
    LearningLevel, DateTime, TimeZone, RichText,
    PracticeKind, PracticeScope, PracticeFocus, PracticeStatus, PracticeSessionE, PracticeSessionM,
    FlashcardFace, FlashcardE, FlashcardM, FlashcardRating, FlashcardScheduleE, FlashcardScheduleM,
    QuizQuestionType, QuizOption, QuizQuestionContent, QuizAnswer, QuizSolution, QuizResult, QuizQuestionE, QuizQuestionM,
    StartPractice, GetPracticeSession, KnowledgeItemRef, RateFlashcard, AnswerQuizQuestion, SkipQuizQuestion,
    FinishPractice, PracticeSummary, ListPracticeSessions, ListPracticeSessionsFilter, GetPracticeOverview,
    SocketPracticeMessage, ExplainQuizQuestionAction,
};
