import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, ItemPK, Link, UpdateItem } from '@dija/taj-data-services';
import { DATA_SCHEMA, SYS_USER, UID_SCHEMA } from '../../config.js';
import { BookChildsKeys, BookE } from '../../entities/Book.js';
import { Def, serviceName } from './def.js';
import { PageE } from '../../entities/Page.js';
import { Context } from '../../context.js';
import { setTimeToAnchor } from '../../functions/set-time-to-anchor.js';
import { timeToUsageKey } from '../../functions/time-to-key.js';
import { UsageEntryE } from '../../entities/UsageEntry.js';
import { GetUser } from '../../users/index.js';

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
    createBaseService<Def>(serviceName, ['model', 'task', 'cost', 'type'], async (params, scope, errorout, warn) => {

        const userUid = params.userUid ?? await context.getUserId(scope)
        const profileUid = params.profileUid ?? await context.getProfileUid(scope) ?? userUid!

        if(!userUid) {
            console.log(scope)
            throw errorout({
                code: 'MISSING_PARAM',
                description: `missing param userUid`
            })
        }
        
        const user = userUid !== SYS_USER ? (await depends.getUser({
            uid: userUid
        }, {
            ...scope,
            cache: {
                    key: `user-${userUid}`,
                    ttl: 1000 * 60 * 2,
            },
        })).data.user : undefined

        const data: UsageEntryE['data'] = {
            profileUid,
            model: params.model,
            task: params.task,
            type: params.type,
            cost: params.cost,
            tokens: params.tokens,
            charactersCount: params.charactersCount,
            audioMin: params.audioMin,
            info: params.info,
        };

        const {pk, uid} = UID_SCHEMA.usageEntries.generate()
        pk.pid = userUid

        await depends.tajData.createItem(
            {
                pk,
                data,
            },
            scope,
        );

        {

            const increments = {
                [`${profileUid}-all-cost`]: params.cost,
                [`${profileUid}-${params.task}-cost`]: params.cost,
                [`${profileUid}-all-requests`]: 1,
                [`${profileUid}-${params.task}-requests`]: 1,
            };

            const keyDate = setTimeToAnchor(new Date(), user?.usageAnchorAt ? new Date(user.usageAnchorAt) : new Date())
            const {pk, uid} = UID_SCHEMA.usageDailySummaries.generate()
            pk.pid = userUid
            pk.id = timeToUsageKey(keyDate, )

            await depends.tajData.updateItem(
                {
                    pk,
                    props: {},
                    increments,
                },
                scope,
            );
            
        }

        
        console.log(`Usage: `, params.info)
        return {
            uid
        };
    });
