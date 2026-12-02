import { BookE } from "../../entities/Book.js";

export const serviceName = 'updateBook';
export type Def = {
    Params: {
        uid: string;
        title?: BookE["data"]["title"]
        subtitle?: BookE["data"]["subtitle"]
        language?: BookE["data"]["language"]
        pagesCount?: BookE["data"]["pagesCount"]
        pdfContentType?: BookE["data"]["pdfContentType"];
        pageDir?: BookE["data"]["pageDir"];
        pageDirSource?: BookE["data"]["pageDirSource"];
        textDir?: BookE["data"]["textDir"];
        fingerprint?: BookE["data"]["fingerprint"];
    };
    Data: {
        success: boolean
    };
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};
