import { QuizQuestionE } from "../../entities/QuizQuestion.js";

export const serviceName = 'createQuizQuestion';

export type Def = {
    Params: {
        practiceUid: string;
        knowledgeItemUids: QuizQuestionE["data"]["knowledgeItemUids"];
        order: QuizQuestionE["data"]["order"]
        prompt: QuizQuestionE["data"]["prompt"]
        hint?: QuizQuestionE["data"]["hint"]
        content: QuizQuestionE["data"]["content"]
        solution: QuizQuestionE["data"]["solution"]
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
    WarningCodes: never;
};
