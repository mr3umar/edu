import { OcrPagesRequest, OcrPagesResponse } from "../types.js";

export const serviceName = 'ocrPages';

export type Def = {
    Params: OcrPagesRequest;
    Data: OcrPagesResponse;
    ErrorCodes: never;
    WarningCodes: never;
};
