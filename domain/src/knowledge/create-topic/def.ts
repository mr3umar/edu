import { KnowledgeTopicE } from "../../entities/KnowledgeTopic.js";

export const serviceName = 'createKnowledgeTopic';
export type Def = {
    Params: {
        knowledgeUid: string;
        subjectKey: string;
        id: string;
        name: KnowledgeTopicE["data"]["name"];
        summary: KnowledgeTopicE["data"]["summary"];
        keyTakeaways?: KnowledgeTopicE["data"]["keyTakeaways"];
        sectionIndexes: KnowledgeTopicE["data"]["sectionIndexes"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};
