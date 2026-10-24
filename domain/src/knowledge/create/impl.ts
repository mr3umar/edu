import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../../config.js';
import { KnowledgeE } from '../../entities/Knowledge.js';
import { Def, serviceName } from './def.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            getLinks: Service<GetLinks>;
            getLinkedItems: Service<GetLinkedItems>;
            createItem: Service<CreateItem>;
            link: Service<Link>;
        };
    },
) =>
    createBaseService<Def>(serviceName, [], async (params, scope, errorout, warn) => {
        const data: KnowledgeE['data'] = {
            resourceType: params.resourceType,
        };

        const {pk} = UID_SCHEMA.knowledges.generate()
        pk.id = params.resourceUid

        await depends.tajData.createItem(
            {
                pk,
                data,
            },
            scope,
        );
        
        return {
            uid: UID_SCHEMA.knowledges.toUid(pk),
        };
    });
