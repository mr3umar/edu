import { ListQueryParams } from '@dija/gormic-service-kit-domain';
import { KnowledgeAssessmentE, KnowledgeAssessmentM } from '../../entities/KnowledgeAssessment.js';
import { KnowledgeItemM } from '../../entities/KnowledgeItem.js';
import { KnowledgeItemAssessmentE, KnowledgeItemAssessmentM } from '../../entities/KnowledgeItemAssessment.js';
import { DateTime } from '../../types.js';
import { KnowledgeTopicM } from '../../entities/KnowledgeTopic.js';

export const serviceName = 'listUserKnowledgeItems';

export type Def = {
    Params: {
        userUid: string;
        groupBy?: 'topic';
        query?: ListQueryParams<ListKnowledgeItemsFilter, 'learnedAt' | 'title'>;
        include?: ("topics")[]
    };
    Data: {
        items: KnowledgeItemM[];
        groups?: {
            subjectKey: string;
            topicUid?: string;
            count: number;
        }[];
        next?: string;
        topics?: KnowledgeTopicM[]
        assessmentItems: KnowledgeItemAssessmentM[]
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};


type ListKnowledgeItemsFilter = {
    subjectKey?: string;
    topicUid?: string;
    type?: string;
    resourceUid?: string;
    /** Default: medium and high. */
    level?: KnowledgeItemAssessmentE["data"]["level"];
    /** learnedAt range, e.g. a week from the journey. */
    learnedFrom?: DateTime;
    learnedTo?: DateTime;
    targetUid?: string;
};
