
export const serviceName = 'extractPdfBook';
/**
 * Returns a specific book
 */
export type Def = {
    Params: {
        uid: string;
    };
    Data: {
        success: boolean
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};
