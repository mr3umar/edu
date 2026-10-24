import { ListQueryParams } from '@dija/gormic-service-kit-domain';
import { KnowledgeAssessmentM } from '../../entities/KnowledgeAssessment.js';

export const serviceName = 'listUserKnowledgeAssessments';
/**
 * Lists all journeys for a specific customer
 */
export type Def = {
    Params: {
        userUid: string;
        query?: ListQueryParams<never, never>
    };
    Data: {
        items: KnowledgeAssessmentM[];
        next?: string
    }
    ErrorCodes: never;
    WarningCodes: never;
};
