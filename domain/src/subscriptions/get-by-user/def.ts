import { SubscriptionM } from "../../entities/Subscription.js";

export const serviceName = 'getUserSubscription';
export type Def = {
    Params: {
        userUid: string;
    };
    Data: {
        subscription: SubscriptionM;
    };
    ErrorCodes: 'NOT_FOUND';
};
