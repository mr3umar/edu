import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { CreateItem, DeleteItem, GetItem, Link, UpdateItem } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../../config.js';
import { KnowledgeItemE } from '../../entities/KnowledgeItem.js';
import { Def, serviceName } from './def.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            updateItem: Service<UpdateItem>;
            link: Service<Link>;
            getItem: Service<GetItem>;
            deleteItem: Service<DeleteItem>;
            createItem: Service<CreateItem>;
        };
    },
) =>
    createBaseService<Def>(serviceName, ["uid"], async (params, scope, errorout, warn) => {
        const props: Partial<KnowledgeItemE['data']> = {};
        if (params.name !== undefined) {
            props.name = params.name;
        }
        // if (params.description !== undefined) {
        //     props.description = params.description;
        // }
        if (params.pageReferences !== undefined) {
            props.pageReferences = params.pageReferences;
        }
        if(Object.keys(props).length === 0){ 
            throw errorout({
                code: 'NoChanges'
            })
        }


        await depends.tajData.updateItem(
            {
                pk: UID_SCHEMA.knowledgeItems.parse(params.uid),
                props,
            },
            scope,
        );

        return {
            success: true
        }
    });
