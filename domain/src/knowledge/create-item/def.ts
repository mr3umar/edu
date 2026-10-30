import { KnowledgeItemE, KnowledgeItemType } from "../../entities/KnowledgeItem.js";

export const serviceName = 'createKnowledgeItem';
export type Def = {
    Params: {
        knowledgeUid: string;
        subjectKey: string;
        topicId: string;
        id: string;
        type: KnowledgeItemType;
        name: KnowledgeItemE["data"]["name"];
        description: KnowledgeItemE["data"]["description"];
        importance: KnowledgeItemE["data"]["importance"];
        // dependsOn: ConceptE["data"]["dependsOn"];
        // relatedTerms: ConceptE["data"]["relatedTerms"];
        pageIndexes?: KnowledgeItemE["data"]["pageIndexes"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};
