import { KnowledgeItemM } from '../../entities/KnowledgeItem.js';
import { KnowledgeItemAssessmentE, LearningLevel } from '../../entities/KnowledgeItemAssessment.js';
import { KnowledgeTopicM } from '../../entities/KnowledgeTopic.js';

export const serviceName = 'getResourceAssessmentSummary';
/**
 * Lists all journeys for a specific customer
 */
export type Def = {
    Params: {
        userUid: string;
        resourceUid: string;
        include?: ('topics' | 'topicSummaries')[];
    };
    Data: {
        knowledgeItems: (KnowledgeItemM & {
            level?: KnowledgeItemAssessmentE['data']["level"];
        })[];
        // concepts: (ConceptM & {
        //     level?: ConceptAssessmentE['data']["level"];
        // })[];
        topics?: KnowledgeTopicM[]
        topicSummaries?: TopicSummary[];
    }
    ErrorCodes: never;
    WarningCodes: never;
};



type TopicSummary = {
    topicUid: string;
    /** Every item of the topic in this resource. */
    itemsCount: number;
    /** Items at medium or high. */
    learnedCount: number;
    /**
     * The items' levels averaged, not-started items counting as nothing
     * (low = 1, medium = 2, high = 3, none = 0), rounded to a level;
     * null when nothing has been started.
     */
    averageLevel: LearningLevel | null;
};