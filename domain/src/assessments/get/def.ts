import { KnowledgeAssessmentM } from "../../entities/KnowledgeAssessment.js";

export const serviceName = 'getKnowledgeAssessment';
/**
 * Returns a specific book
 */
export type Def = {
    Params: {
        uid: string;
    };
    Data: {
        item: KnowledgeAssessmentM;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};
