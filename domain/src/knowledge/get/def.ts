import { KnowledgeM } from "../../entities/Knowledge.js";

export const serviceName = 'getKnowledge';
/**
 * Returns a specific book
 */
export type Def = {
    Params: {
        uid: string;
    };
    Data: {
        item: KnowledgeM;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};
