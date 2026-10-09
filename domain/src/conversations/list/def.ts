import { ListQueryParams } from '@dija/gormic-service-kit-domain';
import { BookM } from '../../entities/Book.js';
import { ConversationM } from '../../entities/Conversation.js';

export const serviceName = 'listConversations';
/**
 * Lists all journeys for a specific customer
 */
export type Def = {
    Params: {
        query?: ListQueryParams<never, never>
    };
    Data: {
        items: ConversationM[];
        next?: string
    };
    ErrorCodes: never;
    WarningCodes: never;
};
