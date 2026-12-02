import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { CreateItem, DeleteItem, GetItem, Link, UpdateItem } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../../config.js';
import { KnowledgeItemE } from '../../entities/KnowledgeItem.js';
import { Def, serviceName } from './def.js';
import { KnowledgeTopicE } from '../../entities/KnowledgeTopic.js';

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
        const props: Partial<KnowledgeTopicE['data']> = {};
        if (params.name !== undefined) {
            props.name = params.name;
        }
        if (params.summary !== undefined) {
            props.summary = params.summary;
        }
        // if (params.pageReferences !== undefined) {
        //     props.pageReferences = params.pageReferences;
        // }
        if(Object.keys(props).length === 0){ 
            throw errorout({
                code: 'NoChanges'
            })
        }

        await depends.tajData.updateItem(
            {
                pk: UID_SCHEMA.knowledgeTopics.parse(params.uid),
                props,
            },
            scope,
        );

        return {
            success: true
        }
    });
