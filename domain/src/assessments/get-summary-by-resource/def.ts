import { KnowledgeItemM } from '../../entities/KnowledgeItem.js';
import { KnowledgeItemAssessmentE } from '../../entities/KnowledgeItemAssessment.js';
import { KnowledgeTopicM } from '../../entities/KnowledgeTopic.js';

export const serviceName = 'getResourceAssessmentSummary';
/**
 * Lists all journeys for a specific customer
 */
export type Def = {
    Params: {
        userUid: string;
        resourceUid: string;
        include?: ('topics')[]
    };
    Data: {
        knowledgeItems: (KnowledgeItemM & {
            level?: KnowledgeItemAssessmentE['data']["level"];
        })[];
        // concepts: (ConceptM & {
        //     level?: ConceptAssessmentE['data']["level"];
        // })[];
        topics?: KnowledgeTopicM[]
    }
    ErrorCodes: never;
    WarningCodes: never;
};
