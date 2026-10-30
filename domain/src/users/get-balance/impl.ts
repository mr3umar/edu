import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { GetItem } from 'taj-data-services';
import { Def, serviceName } from './def.js';
import { GetUserSubscription } from '../../subscriptions/index.js';
import { ListUsageDailySummaries } from '../../usage-daily-summaries/index.js';
import { PLANS } from '../../plans.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            getItem: Service<GetItem>;
        };
        getUserSubscription: Service<GetUserSubscription>;
        listUsageDailySummaries: Service<ListUsageDailySummaries>;
    },
) =>
    createBaseService<Def>(serviceName, ["userUid"], async (params, scope, errorout, warn) => {


        const subscription = (await depends.getUserSubscription({
            userUid: params.userUid,
        }, scope)).data.subscription

        const planUid = subscription?.periods[subscription?.periods.length - 1].planUid ?? "free";

        const plan = PLANS[planUid as keyof typeof PLANS]

        const usages = (await depends.listUsageDailySummaries({userUid: params.userUid}, scope)).data.items

        const lastWeekUsage = usages.filter(u => {
            return new Date(u.keyTime).getTime() > Date.now() - 1000 * 60* 60* 24 * 7
        }).reduce((prev, next) => {
            let total = 0
            console.log(next.uid)
            for(const k in next) {
                if(k.includes("-all-")) {
                    total += (next as any)[k] as number
                }
            }
            return prev + total
        }, 0)



        return {
            weeklyUsagePercent: lastWeekUsage / plan.weeklyLimit
        };
    });
