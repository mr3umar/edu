import { KnowledgeItemE } from "../../entities/KnowledgeItem.js";

export const serviceName = 'updateKnowledgeTopic';
export type Def = {
    Params: {
        uid: string;
        name?: KnowledgeItemE["data"]["name"]
        description?: KnowledgeItemE["data"]["description"]
        pageIndexes?: KnowledgeItemE["data"]["pageIndexes"]
    };
    Data: {
        success: boolean
    };
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};
