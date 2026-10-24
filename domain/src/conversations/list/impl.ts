import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { GetItems, GetLinkedItems, notEmpty } from '@dija/taj-data-services';
import { DATA_SCHEMA, UID_SCHEMA } from '../../config.js';
import { Context } from '../../context.js';
import { ConversationE, mapConversation } from '../../entities/Conversation.js';
import { Def, serviceName } from './def.js';

export const createService = (
    context: {
            getUserId: Context.GetUserId
            getProfileUid: Context.getProfileUid
        },
    depends: {
        tajData: {
            getItems: Service<GetItems>;
            getLinkedItems: Service<GetLinkedItems>;
        };
    },
) =>
    createBaseService<Def>(serviceName, [], async (params, scope, errorout, warn) => {
        
             
        let userId = await context.getProfileUid(scope)
        if(!userId) {
            userId = await context.getUserId(scope)
        }
                        
                if(!userId) {
                    throw errorout({
                        code: 'MISSING_TOKEN'
                    })
                }

                const linksRes = await depends.tajData.getLinkedItems({
                    pk: UID_SCHEMA.users.parse(userId),
                    linkId: DATA_SCHEMA.links.user_conversation,
                    point: 'a',
                    sort: "DESC",
                }, scope)
        
                const items = linksRes.data.links.map(l => l.item as unknown as ConversationE).filter(notEmpty)
        
                return {
                    items: items.map(mapConversation),
                    next: linksRes.data.nextKey
                };
    });
