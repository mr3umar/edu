
export const serviceName = 'getUserBalance';
export type Def = {
    Params: {
        userUid: string;
    };
    Data: {
        weeklyUsagePercent: number;
    };
    ErrorCodes: never;
};
