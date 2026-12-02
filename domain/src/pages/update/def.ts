import { PageE } from "../../entities/Page.js";

export const serviceName = 'updatePage';
export type Def = {
    Params: {
        uid: string;
        width?: PageE["data"]["width"];
        height?: PageE["data"]["height"];
        fileSize?: PageE["data"]["fileSize"];
        pageNumber?: PageE["data"]["pageNumber"];
        sectionIndex?: PageE["data"]["sectionIndex"];
        textExtracted?: PageE["data"]["textExtracted"];
        pdfContentType?: PageE["data"]["pdfContentType"];
        languages?: PageE["data"]["languages"];
        analysisTaskUid?: string;
    };
    Data: {
        success: boolean
    };
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};
