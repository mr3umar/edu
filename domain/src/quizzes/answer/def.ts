import { PracticeM, QuizPractice } from "../../entities/Practice.js";
import { QuizQuestionE } from "../../entities/QuizQuestion.js";

/**
 * Answers a question: checked by the server (a short answer by the AI), the
 * result with the right answer and why. Each answer is evidence about its
 * items: the server may assess them (KnowledgeItemAssessmentE, with the quiz as
 * justification), which sends the usual assessment updates.
 */
export const serviceName = 'answerQuizQuestion';
export type Def = {
    Params: {
        uid: string;
        answer: QuizQuestionE["data"]["answer"];
        /** Whether the hint was opened. */
        hintUsed?: QuizQuestionE["data"]["hintUsed"];
    };
    Data: {
            practice: PracticeM<QuizPractice>;
    };
    /**
     * - AlreadyAnswered: one answer per question (the stored one comes back in `item`).
     * - InvalidAnswer: the answer's type isn't the question's, or names ids it doesn't have.
     */
    ErrorCodes: 'NotFound' | 'SessionFinished' | 'AlreadyAnswered' | 'InvalidAnswer';
    WarningCodes: never;
};
