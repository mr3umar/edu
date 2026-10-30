import { AnalyzePageKnowledgeOutput, TextStepsOutput } from "../../entities/Task.js";

export const serviceName = 'openaiSimpleAnswer';
export type Def = {
    Params: {
        taskUid: string;
        // instructions?: string, 
        // mode?: 'normal' | 'options'
    };
    Data: AnalyzePageKnowledgeOutput & {
        textToSay: string;
        lang: string;
        partId?: string;
        continuationPlan?: {
            strategy: 'quick-discovery' | 'teach-and-test' | 'step-by-step';
            partId?: string;
            visiual?: 'general' | 'math.longDivision';
        },
        options?: string[]; 
        assessments?: TextStepsOutput["assessments"]
        // conceptsAssessments?: TextStepsOutput["conceptsAssessments"]
    };
    ErrorCodes: never;
};
