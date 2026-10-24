import { AnalyzePageOutput } from "../../entities/Task.js";

export const serviceName = 'geminiAnalyzePage';
export type Def = {
    Params: {
        taskUid: string;
        // instructions?: string, 
        // mode?: 'normal' | 'options'
    };
    Data: {
        parts: AnalyzePageOutput["parts"]
    };
    ErrorCodes: never;
};
