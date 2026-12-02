
export const serviceName = 'openaiShowOptions';
export type Def = {
    Params: {
        taskUid: string;
    };
    Data: {
        options: string[]
    };
    ErrorCodes: never;
};
