import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import { DATA_SCHEMA, UID_SCHEMA } from '../../config.js';
import { Context } from '../../context.js';
import { TaskE } from '../../entities/Task.js';
import { Def, serviceName } from './def.js';
import { UserE, UserLinkKeys } from '../../entities/User.js';

export const createService = (
    context: {
        getUserId: Context.GetUserId
    },
    depends: {
        tajData: {
            getLinks: Service<GetLinks>;
            getLinkedItems: Service<GetLinkedItems>;
            createItem: Service<CreateItem>;
            link: Service<Link>;
        };
    },
) =>
    createBaseService<Def>(serviceName, ['name', "userUid", "birthdYear", "gender"], async (params, scope, errorout, warn) => {

        const mainUserPk = UID_SCHEMA.users.parse(params.userUid)

        const data: UserE['data'] = {
            name: params.name,
            gender: params.gender,
            birthdYear: params.birthdYear,
        };

        const {pk, uid} = UID_SCHEMA.users.generate()

        await depends.tajData.createItem(
            {
                pk,
                data,
            },
            scope,
        );
        
        await depends.tajData.link({
            aPK: pk,
            bPK: mainUserPk,
            linkId: DATA_SCHEMA.links.profile_user,
            bKey: UserLinkKeys.mainUser,
            aAutoUnlink: false,
            aEmbedded: true
        }, scope)
        
        return {
            uid: UID_SCHEMA.users.toUid(pk),
        };
    });
