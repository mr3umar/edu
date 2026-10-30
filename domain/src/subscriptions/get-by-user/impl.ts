import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, ItemPK, Link } from '@dija/taj-data-services';
import { GetItem } from 'taj-data-services';
import { DATA_SCHEMA, UID_SCHEMA } from '../../config.js';
import { Def, serviceName } from './def.js';
import { mapSubscription, SubscriptionE } from '../../entities/Subscription.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            getLinks: Service<GetLinks>;
            getItem: Service<GetItem>;
            getLinkedItems: Service<GetLinkedItems>;
            createItem: Service<CreateItem>;
            link: Service<Link>;
        };
    },
) =>
    createBaseService<Def>(serviceName, ["userUid"], async (params, scope, errorout, warn) => {

        const linksRes = await depends.tajData.getLinkedItems({
            pk: {
                cid: DATA_SCHEMA.collections.users,
                id: params.userUid
            },
            linkId: DATA_SCHEMA.links.user_subscription,
            point: 'a'
        }, scope)

        if(linksRes.data.links.length === 0) {
            errorout({
                code: 'NOT_FOUND'
            })
        }

        const item = linksRes.data.links[0].item as unknown as SubscriptionE;
        

        return {
            subscription: mapSubscription(item),
        };
    });
