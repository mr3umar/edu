import { KnowledgeItemE } from "../../entities/KnowledgeItem.js";

export const serviceName = 'updateKnowledgeItem';
export type Def = {
    Params: {
        uid: string;
        name?: KnowledgeItemE["data"]["name"]
        // description?: KnowledgeItemE["data"]["description"]
        pageReferences?: KnowledgeItemE["data"]["pageReferences"]
    };
    Data: {
        success: boolean
    };
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};
