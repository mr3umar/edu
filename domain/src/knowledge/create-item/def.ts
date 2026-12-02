import { KnowledgeItemE } from "../../entities/KnowledgeItem.js";
import { KnowledgeItem } from "../../openai/analyze-book-text-step-1/types.js";

export const serviceName = 'createKnowledgeItem';
export type Def = {
    Params: {
        knowledgeUid: string;
        // subjectKey: string;
        topicId: string;
        id: string;
        type: KnowledgeItem["type"];
        name: KnowledgeItemE["data"]["name"];
        // description: KnowledgeItemE["data"]["description"];
        importance: KnowledgeItemE["data"]["importance"];
        // dependsOn: ConceptE["data"]["dependsOn"];
        // relatedTerms: ConceptE["data"]["relatedTerms"];
        pageReferences?: KnowledgeItemE["data"]["pageReferences"];
        difficulty?: KnowledgeItemE["data"]["difficulty"];
        cognitiveLevel?: KnowledgeItemE["data"]["cognitiveLevel"];
        learningObjectives?: KnowledgeItemE["data"]["learningObjectives"];
        misconceptions?: KnowledgeItemE["data"]["misconceptions"];
        presentation?: KnowledgeItemE["data"]["presentation"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};
