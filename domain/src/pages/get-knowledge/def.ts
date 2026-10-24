import { KnowledgeItemM } from "../../entities/KnowledgeItem.js";

export const serviceName = 'getPageKnowledge';
/**
 * Returns a specific book
 */
export type Def = {
    Params: {
        uid: string;
    };
    Data: {
        knowledgeItems: KnowledgeItemM[];
        // concepts: ConceptM[];
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};
