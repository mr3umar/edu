import { ConversationM } from "../../entities/Conversation.js";

export const serviceName = 'getConversation';
/**
 * Returns a specific book
 */
export type Def = {
    Params: {
        uid: string;
    };
    Data: {
        item: ConversationM;
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};
