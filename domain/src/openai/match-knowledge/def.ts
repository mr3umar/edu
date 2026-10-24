import { KnowledgeM } from "../../entities/Knowledge.js";
import { AnalyzePageKnowledgeOutput, MatchKnowledgeOutput } from "../../entities/Task.js";

export const serviceName = 'openaiMatchKnowledge';
export type Def = {
    Params: {
        taskUid: string;
        existingKnowledge: KnowledgeM;
        newKnowledge: AnalyzePageKnowledgeOutput;
        // instructions?: string, 
        // mode?: 'normal' | 'options'
    };
    Data: MatchKnowledgeOutput & {
        
    };
    ErrorCodes: never;
};
