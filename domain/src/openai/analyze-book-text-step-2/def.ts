import { AnalyzeBookTextStep2Output } from "../../entities/Task.js";

export const serviceName = 'openaiAnalyzeBookTextStep2';
export type Def = {
    Params: {
        taskUid: string;
        pages: {
            pageIndex: number,
            text: string
        }[]
    };
    Data: {
        output: AnalyzeBookTextStep2Output
    };
    ErrorCodes: never;
};
