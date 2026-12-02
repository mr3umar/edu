import { KnowledgeTopicE } from "../../entities/KnowledgeTopic.js";

export const serviceName = 'updateKnowledgeTopic';
export type Def = {
    Params: {
        uid: string;
        name?: KnowledgeTopicE["data"]["name"]
        summary?: KnowledgeTopicE["data"]["summary"]
        // pageReferences?: KnowledgeTopicE["data"]["pageReferences"]
    };
    Data: {
        success: boolean
    };
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};
