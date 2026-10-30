import { PracticeM, QuizPractice } from "../../entities/Practice.js";

export const serviceName = 'restartQuizPractice';

export type Def = {
    Params: {
        practiceUid: string;
    };
    Data: {
        newPractice: PracticeM<QuizPractice>;
    };
    
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};
