import { PracticeM } from "../../entities/Practice.js";

export const serviceName = 'finishFlashcardsPractice';

/**
 * Ends a session (its last card or question also ends it) and sums it up.
 * What's left is left unanswered.
 */
export type Def = {
    Params: {
            uid: string;
    };
    Data: {
            item: PracticeM<any>;
    };
    ErrorCodes: never;
};
