import { PageE } from "../../entities/Page.js";
import { UploadE } from "../../entities/Upload.js";

export const serviceName = 'createAssistantAudioFile';
export type Def = {
    Params: {
        fileName?: UploadE["data"]["fileName"];
        fileSize?: UploadE["data"]["size"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};
