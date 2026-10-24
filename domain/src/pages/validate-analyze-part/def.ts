
export const serviceName = 'validatePagePartAnalysis';
export type Def = {
    Params: {
        pageUid: string;
        partId: string;
    };
    Data: {
        taskUid: string
    };
    ErrorCodes: never;
};
