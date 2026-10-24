import { AnalyzePageKnowledgeOutput } from "../../entities/Task.js";

export const serviceName = 'openaiAnalyzeKnowledge';
export type Def = {
    Params: {
        taskUid: string;
        pageContent: string;
        // instructions?: string, 
        // mode?: 'normal' | 'options'
    };
    Data: AnalyzePageKnowledgeOutput & {
        
    };
    ErrorCodes: never;
};
