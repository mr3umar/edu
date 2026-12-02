import { BookE } from "../../entities/Book.js";

export const serviceName = 'createBook';
export type Def = {
    Params: {
        id?: string;
        title?: BookE["data"]["title"];
        pdfContentType?: BookE["data"]["pdfContentType"];
        language?: BookE["data"]["language"];
        pageDir?: BookE["data"]["pageDir"];
        pageDirSource?: BookE["data"]["pageDirSource"];
        textDir?: BookE["data"]["textDir"];
        fingerprint?: BookE["data"]["fingerprint"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};
