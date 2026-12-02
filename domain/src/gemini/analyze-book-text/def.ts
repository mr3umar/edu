import { AnalyzeBookTextStep1Output } from "../../entities/Task.js";

export const serviceName = 'geminiAnalyzeBookText';
export type Def = {
    Params: {
        taskUid: string;
        pages: {
            pageIndex: number,
            text: string
        }[]
    };
    Data: {
        output: AnalyzeBookTextStep1Output
    };
    ErrorCodes: never;
};
