import { TaskE, TextStepsOutput } from "../../entities/Task.js";

export const serviceName = 'openaiGenerateStepsWithLines';
export type Def = {
    Params: {
        taskUid: string;
        stepIndexFrom?: number;
        lang?: 'ar' | 'en'
        continuationPlan?: {
            textToSay: string;
            strategy: 'quick-discovery' | 'teach-and-test' | 'step-by-step';
            visualType?: 'general' | 'math.longDivision';
        }
        // instructions?: string, 
        // mode?: 'normal' | 'options'
    };
    Data: {
        output: TextStepsOutput;
    };
    ErrorCodes: never;
};
