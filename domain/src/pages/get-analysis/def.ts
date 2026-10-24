import { PageAnalysisM } from "../../entities/index.js";
import { AnalyzePageInput, AnalyzePageOutput, TaskM } from "../../entities/Task.js";

export const serviceName = 'getPageAnalysis';
/**
 * Returns a specific book
 */
export type Def = {
    Params: {
        uid: string;
        include?: ("versions" | "rendered" | "crop")[]
    };
    Data: {
        task: TaskM<AnalyzePageInput, AnalyzePageOutput>,
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};
