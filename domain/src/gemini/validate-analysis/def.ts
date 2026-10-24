import { AnalyzePageOutput, ValidatePageAnalysisOutput } from "../../entities/Task.js";

export const serviceName = 'geminiValidatePageAnalysis';
export type Def = {
    Params: {
        taskUid: string;
        parts: AnalyzePageOutput["parts"];
        prevValidations?: ValidatePageAnalysisOutput["correctedParts"][];
        // instructions?: string, 
        // mode?: 'normal' | 'options'
    };
    Data: {
        correctedParts: ValidatePageAnalysisOutput["correctedParts"]
    };
    ErrorCodes: never;
};
