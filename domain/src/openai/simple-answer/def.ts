import { AnalyzePageKnowledgeOutput, TextStepsOutput } from "../../entities/Task.js";

export const serviceName = 'openaiSimpleAnswer';
export type Def = {
    Params: {
        taskUid: string;
        // instructions?: string, 
        // mode?: 'normal' | 'options'
    };
    Data: {
        textToSay: string;
        lang: string;
        partId?: string;
        action?: {
            type: "showExistingVisual",
            stepId: string;
            effects: {
                elementId: string
                animation: ({
                    type: "replace";
                    newElement: string;
                } | {
                    type: "highlight";
                } | {
                    type: "move";
                    x: number;
                    y: number;
                })
            }[]
        } | {
            type: "continuationPlan",
            strategy: 'quick-discovery' | 'teach-and-test' | 'step-by-step';
            visiual?: 'general' | 'math.longDivision';
        } | {
            type: "options",
            options?: string[]; 
        }
        assessments?: TextStepsOutput["assessments"]
        title?: string
    };
    ErrorCodes: never;
};
