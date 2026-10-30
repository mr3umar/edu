import { MessageM } from '../../entities/Message.js';

export const serviceName = 'compactForTextSteps';
/**
 * Lists all journeys for a specific customer
 */
export type Def = {
    Params: {
        conversationUid: string;
        userUid?: string;
    };
    Data: {
        messages: {
            uid: string;
            addedAt: string;
            bookUid?: string;
            pageIndex?: number;
            type: "page-image" | "page-analysis" | "user-text" | "instructions" | "assistant" | 'user-audio' | 'user-upload-image' | 'page-knowledge' | 'user-info'
            content?: string;
            imageUid?: string;
            imageBase64?: string;
            stepsCount?: number;
        }[];
    };
    ErrorCodes: never;
    WarningCodes: never;
};
