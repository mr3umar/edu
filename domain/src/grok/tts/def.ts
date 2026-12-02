import { TaskE, TTSOutput } from "../../entities/Task.js";

export const serviceName = 'grokTTS';
export type Def = {
    Params: {
        taskUid: string;
        uploadUid: string;
        // instructions?: string, 
        // mode?: 'normal' | 'options'
    };
    Data: {
        chunks: Buffer[]
    };
    ErrorCodes: never;
};
