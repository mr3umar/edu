import { PageE } from "../../entities/Page.js";

export const serviceName = 'createPdfUpload';
export type Def = {
    Params: {
        fileName: string;
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};
