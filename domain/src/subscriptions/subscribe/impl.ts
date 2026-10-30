import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, ItemPK, Link, UpdateItem } from '@dija/taj-data-services';
import { DATA_SCHEMA, UID_SCHEMA } from '../../config.js';
import { Context } from '../../context.js';
import { SubscriptionE, SubscriptionLinkKeys } from '../../entities/Subscription.js';
import { SubscriptionPeriodE, SubscriptionPeriodLinkKeys } from '../../entities/SubscriptionPeriod.js';
import { GetUser } from '../../users/index.js';
import { Def, serviceName } from './def.js';

export const createService = (
    context: {
        getUserId: Context.GetUserId
        getProfileUid: Context.getProfileUid

    },
    depends: {
        tajData: {
            getLinks: Service<GetLinks>;
            getLinkedItems: Service<GetLinkedItems>;
            createItem: Service<CreateItem>;
            updateItem: Service<UpdateItem>;
            link: Service<Link>;
        };
        getUser: Service<GetUser>;
    },
) =>
    createBaseService<Def>(serviceName, ['userUid', 'planUid', 'provider', 'autoRenewEnabled', 'endsAt'], async (params, scope, errorout, warn) => {


        let subPk: ItemPK

        {

            const data: SubscriptionE['data'] = {
                provider: params.provider,
                providerSubscriptionId: params.providerSubscriptionId,
                status: params.status ?? 'active',
                autoRenewEnabled: params.autoRenewEnabled,
            };

            const {pk, uid} = UID_SCHEMA.subscriptions.generate()
            subPk = pk

            await depends.tajData.createItem(
                {
                    pk,
                    data,
                },
                scope,
            );
            
        }
        {

            const data: SubscriptionPeriodE['data'] = {
                startsAt: new Date().toISOString(),
                endsAt: params.endsAt,
                status: 'active',
            };

            const {pk, uid} = UID_SCHEMA.subscriptionPeriods.generate(subPk)

            await depends.tajData.createItem(
                {
                    pk,
                    data,
                },
                scope,
            );
            
            await depends.tajData.link({
                aPK: pk,
                bPK: {
                    cid: DATA_SCHEMA.collections.plans,
                    id: params.planUid
                },
                linkId: DATA_SCHEMA.links.subscriptionPeriod_plan,
                bKey: SubscriptionPeriodLinkKeys.plan,
            }, scope)
        }

        await depends.tajData.link({
            aPK: {
                cid: DATA_SCHEMA.collections.users,
                id: params.userUid,
            },
            bPK: subPk,
            linkId: DATA_SCHEMA.links.user_subscription,
            aKey: SubscriptionLinkKeys.user,
        }, scope)
        
        return {
            uid: UID_SCHEMA.subscriptions.toUid(subPk)
        };
    });
