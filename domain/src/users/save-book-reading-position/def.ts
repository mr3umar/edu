
export const serviceName = 'saveBookReadingPosition';
export type Def = {
    Params: {
        userUid: string;
        bookUid: string;
        pageIndex: number;
    };
    Data: {
        success: boolean
    };
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};
