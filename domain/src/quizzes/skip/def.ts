import { PracticeM, QuizPractice } from "../../entities/Practice.js";
import { QuizQuestionM } from "../../entities/QuizQuestion.js";


export const serviceName = 'skipQuizQuestion';

/** Skips a question (or one the client can't show): it counts as not answered, score 0, no assessment. */
export type Def = {
    Params: {
        uid: string;
    };
    Data: {
        practice: PracticeM<QuizPractice>;
    };
    ErrorCodes: 'NotFound' | 'SessionFinished' | 'AlreadyAnswered';
    WarningCodes: never;
};
