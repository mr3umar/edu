import { QuizQuestionE } from "../../entities/QuizQuestion.js";

export const serviceName = 'updateQuizQuestion';
export type Def = {
    Params: {
        uid: string;
        order?: QuizQuestionE["data"]["order"]
        answer?: QuizQuestionE["data"]["answer"]
        hintUsed?: QuizQuestionE["data"]["hintUsed"]
        skipped?: QuizQuestionE["data"]["skipped"]
        answeredAt?: QuizQuestionE["data"]["answeredAt"]
        result?: QuizQuestionE["data"]["result"]
    };
    Data: {
        success: boolean
    };
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};
