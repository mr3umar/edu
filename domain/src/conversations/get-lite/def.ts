import { TextStepOutputChunk, TextStepsOutput } from '../../entities/Task.js';

export const serviceName = 'getConversationLite';
/**
 * Lists all journeys for a specific customer
 */
export type Def = {
    Params: {
        conversationUid: string;
    };
    Data: {
        messages: {
            uid: string;
            type: "user-text" | "assistant" | 'user-audio' | 'user-uploaded-image'
            userText?: string;
            taskUid: string;
            assistant?: {
                bookUid?: string;
                pageIndex?: number;
                steps: TextStepOutputChunk[];
                options?: string[]
            };
            userUpload?: {
                type: "image",
                uid: string
                url: string
            };
            linesAudio?: {
                lineId: string,
                url: string
            }[]
        }[];
    };
    ErrorCodes: never;
    WarningCodes: never;
};
