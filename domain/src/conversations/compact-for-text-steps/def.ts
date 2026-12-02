import { MessageM } from '../../entities/Message.js';
import { Lang } from '../../types.js';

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
            type: "page-image" | "page-analysis" | "user-text" | "instructions" | "assistant" | 'user-audio' | 'user-upload-image' | 'page-knowledge' | 'user-info' | 'knowledge-item' | 'knowledge-topic' | 'quiz-question' | 'flashcard' | 'section'
            content?: string;
            userTextLang?: Lang;
            imageUid?: string;
            imageBase64?: string;
            stepsCount?: number;
            partId?: string;
        }[];
    };
    ErrorCodes: never;
    WarningCodes: never;
};
