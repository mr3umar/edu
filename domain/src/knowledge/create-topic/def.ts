import { KnowledgeTopicE } from "../../entities/KnowledgeTopic.js";

export const serviceName = 'createKnowledgeTopic';
export type Def = {
    Params: {
        knowledgeUid: string;
        subjectKey: string;
        id: string;
        name: KnowledgeTopicE["data"]["name"];
        description: KnowledgeTopicE["data"]["description"];
        pageIndexes?: KnowledgeTopicE["data"]["pageIndexes"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};
