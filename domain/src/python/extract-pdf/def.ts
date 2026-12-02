import { ExtractPdfRequest, ExtractPdfResponse } from "../types.js";

export const serviceName = 'extractPdf';

export type Def = {
    Params: ExtractPdfRequest;
    Data: ExtractPdfResponse;
    ErrorCodes: never;
    WarningCodes: never;
};
