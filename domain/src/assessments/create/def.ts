import { KnowledgeItemAssessmentE } from "../../entities/KnowledgeItemAssessment.js";

export const serviceName = 'createAssessment';
export type Def = {
    Params: {
        userUid: string;
        knowledgeItemUid: string;
        level: KnowledgeItemAssessmentE["data"]["level"];
        justification: KnowledgeItemAssessmentE["data"]["justification"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};
