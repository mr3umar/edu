import { GenerateFlashcardsOutput } from "../../entities/Task.js";

export const serviceName = 'openaiGenerateFlashcards';
export type Def = {
    Params: {
        taskUid: string;
        count: number;
        userInput: string;
    };
    Data: GenerateFlashcardsOutput & {
        
    };
    ErrorCodes: never;
};
