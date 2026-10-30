import { GenerateQuizOutput } from "../../entities/Task.js";

export const serviceName = 'openaiGenerateQuiz';
export type Def = {
    Params: {
        taskUid: string;
        count: number;
        userInput: string;
    };
    Data: GenerateQuizOutput & {
        
    };
    ErrorCodes: never;
};
