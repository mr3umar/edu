import { PageAnalysisE1 } from "../../entities/PageAnalysis.js";

export const serviceName = 'createPageAnalysis';
export type Def = {
    Params: {
        bookUid: string;
        pageIndex: number;
        taskUid: string;
        parts: PageAnalysisE1["data"]["parts"];
        words: PageAnalysisE1["data"]["words"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};
