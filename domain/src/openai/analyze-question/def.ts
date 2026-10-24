import { AnalyzePageKnowledgeOutput, TextStepsOutput } from "../../entities/Task.js";

export const serviceName = 'openaiAnalyzeQuestion';
export type Def = {
    Params: {
        taskUid: string;
        // instructions?: string, 
        // mode?: 'normal' | 'options'
    };
    Data: AnalyzePageKnowledgeOutput & {
        partId?: string;
        skill?: string;
    };
    ErrorCodes: never;
};
