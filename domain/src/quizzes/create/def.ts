import { PracticeE, PracticeM, QuizPractice } from "../../entities/Practice.js";

export const serviceName = 'createQuizPractice';

/**
 * Starts a session over the scope. The cards or questions may take a moment to
 * write: then the session comes back 'preparing', with none yet, and a
 * 'practice' socket message says when it's 'ready' (GetPracticeSession then
 * has them). An unfinished session of the same kind and scope is abandoned.
 */
export type Def = {
    Params: {
        userUid: string;
        scope?: PracticeE["data"]["scope"];
        focus?: PracticeE["data"]["focus"];
        /** Cards or questions. Default 10 (flashcards 20); max 50. */
        count?: PracticeE["data"]["count"];
        /** A quiz's question types to use; default: the server picks per item. */
        questionTypes?: PracticeE["data"]["questionTypes"];
        /** The app's language. */
        language: PracticeE["data"]["language"];
        timeZone: PracticeE["data"]["timeZone"];
    };
    Data: {
        item: PracticeM<QuizPractice>;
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
