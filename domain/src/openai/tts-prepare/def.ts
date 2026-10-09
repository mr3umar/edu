import { TaskE, TTSPrepareOutput } from "../../entities/Task.js";

export const serviceName = 'openaiTTSPrepare';
export type Def = {
    Params: {
        taskUid: string;
        // instructions?: string, 
        // mode?: 'normal' | 'options'
    };
    Data: {
        output: TTSPrepareOutput
    };
    ErrorCodes: never;
};
