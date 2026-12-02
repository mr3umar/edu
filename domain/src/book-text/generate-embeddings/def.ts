
export const serviceName = 'generateBookEmbeddings';
/**
 * Returns a specific book
 */
export type Def = {
    Params: {
        uid: string;
        userUid?: string;
    };
    Data: {
        success: boolean
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};
