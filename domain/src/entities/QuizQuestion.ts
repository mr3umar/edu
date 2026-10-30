import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';
import { DateTime, DistributiveOmit, RichText } from '../types.js';

export type QuizQuestionE = {
    pk: ItemPK;
    data: {
            /** The items it checks (usually one; a match question may cover several). */
            knowledgeItemUids: string[];
            /** 0-based position in the session. */
            order: number;
            prompt: RichText;
            /** A nudge the learner can open before answering; using it is recorded. */
            hint?: RichText;
            content: QuizQuestionContent;
            /** The right answer, by type, returned once a question is answered. */
            solution: DistributiveOmit<QuizSolution, 'type'>;
            /** Set once answered or skipped. */
            answer?: QuizAnswer | null;
            result?: QuizResult | null;
            hintUsed?: boolean | null;
            skipped?: boolean | null;
            answeredAt?: DateTime | null;

    };
    meta: MetaData
    links: {};
    childs: {
    }
};

export enum QuizQuestionLinkKeys {
}

export enum QuizQuestionChildsKeys {
    // terms = 'terms',
    // concepts = 'concepts',
    topics = 'topics',
    items = 'items',
}


export type QuizQuestionM = DistributiveOmit<QuizQuestionE['data'], 'solution'> & QuizQuestionE['meta'] & {
    uid: string;
    solution?: DistributiveOmit<QuizSolution, 'type'>;
};

export const mapQuizQuestion = (item: QuizQuestionE) => {

    const map: QuizQuestionM = {
        ...item.data,
        ...item.meta,
        uid: UID_SCHEMA.quizQuestions.toUid(item.pk),
        solution: item.data.answer ? item.data.solution : undefined,
    };

    return map;
};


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
export type QuizQuestionType = 'singleChoice' | 'multipleChoice' | 'trueFalse' | 'fillBlank' | 'order' | 'match' | 'shortAnswer';

/** An option to choose, order or match; its id is what an answer sends. */
export type QuizOption = {
    id: string;
    text: RichText;
};

/**
 * What a question shows, by type. No answer key: answers are checked by the
 * server (AnswerQuizQuestion), so the right answer only comes back once
 * answered.
 */
export type QuizQuestionContent = {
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
export type QuizAnswer = {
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
export type QuizSolution = {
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
    blanks: {
        id: string;
        choiceId: string
    }[];
} | {
    type: 'order';
    optionIds: string[];
} | {
    type: 'match';
    pairs: {
        leftId: string;
        rightId: string;
    }[];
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
