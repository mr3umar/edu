import { BookE, BookM } from "../../entities/index.js";
import { AnalyzedPage, AnalyzePdfRequest, AnalyzePdfResponse } from "../types.js";

export const serviceName = 'analyzePdf';

export type Def = {
    Params: AnalyzePdfRequest;
    Data: AnalyzePdfResponse;
    ErrorCodes: never;
    WarningCodes: never;
};
