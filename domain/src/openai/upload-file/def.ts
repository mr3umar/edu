
export const serviceName = 'openaiUploadFile';
export type Def = {
    Params: {
        cacheKey: string;
        base64: string;
    };
    Data: {
        fileId: string;
    };
    ErrorCodes: never;
};
