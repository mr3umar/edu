import { SubscriptionE } from "../../entities/Subscription.js";
import { SubscriptionPeriodE } from "../../entities/SubscriptionPeriod.js";

export const serviceName = 'subscribe';
export type Def = {
    Params: {
        userUid: string;
        planUid: string;
        provider: SubscriptionE["data"]["provider"];
        providerSubscriptionId?: SubscriptionE["data"]["providerSubscriptionId"];
        status?: SubscriptionE["data"]["status"];
        autoRenewEnabled: SubscriptionE["data"]["autoRenewEnabled"];
        endsAt: SubscriptionPeriodE["data"]["endsAt"]
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};
