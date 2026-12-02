import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { CreateItem, DeleteItem, GetItem, Link, UpdateItem } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../../config.js';
import { KnowledgeItemE } from '../../entities/KnowledgeItem.js';
import { Def, serviceName } from './def.js';
import { PracticeE } from '../../entities/Practice.js';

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
        const props: Partial<PracticeE['data']> = {};
        if (params.status !== undefined) {
            props.status = params.status;
        }
        if (params.finishedAt !== undefined) {
            props.finishedAt = params.finishedAt;
        }
        if (params.error !== undefined) {
            props.error = params.error;
        }
        if (params.knowledgeItemsStates !== undefined) {
            props.knowledgeItemsStates = params.knowledgeItemsStates;
        }
        if(Object.keys(props).length === 0){ 
            throw errorout({
                code: 'NoChanges'
            })
        }


        await depends.tajData.updateItem(
            {
                pk: UID_SCHEMA.practices.parse(params.uid),
                props,
            },
            scope,
        );

        return {
            success: true
        }
    });
