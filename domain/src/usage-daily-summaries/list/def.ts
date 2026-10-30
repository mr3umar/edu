import { ListQueryParams } from "@dija/gormic-service-kit-domain";
import { UsageDailySummaryM } from "../../entities/UsageDailySummary.js";

export const serviceName = 'listUsageDailySummaries';
export type Def = {
    Params: {
        userUid: string;
        query?: ListQueryParams<never, never>
    };
    Data: {
        items: UsageDailySummaryM[];
        next?: string;
    };
    ErrorCodes: never;
};
