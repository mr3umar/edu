import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { GetItems } from 'taj-data-services';
import { DATA_SCHEMA } from '../../config.js';
import { mapUser, UserE } from '../../entities/User.js';
import { Def, serviceName } from './def.js';
import { mapUsageDailySummary, UsageDailySummaryE } from '../../entities/UsageDailySummary.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            getItems: Service<GetItems>;
        };
    },
) =>
    createBaseService<Def>(serviceName, ["userUid"], async (params, scope, errorout, warn) => {

        const {items, next} = (await depends.tajData.getItems({
            fromPK: {
                cid: DATA_SCHEMA.collections.usageDailySummaries,
                pid: params.userUid,
                id: params.query?.offset
            },
            samePartition: true,
        }, scope)).data



        return {
            items: items.map(it => mapUsageDailySummary(it as unknown as UsageDailySummaryE)),
            next: next ? next.id : undefined,
        };
    });
