import { CreateItem, DeleteItem, GetItem, Link, UpdateItem } from '@dija/taj-data-services';
import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { DATA_SCHEMA, UID_SCHEMA } from '../../config.js';
import { Def, serviceName } from './def.js';
import { BookChildsKeys, BookE } from '../../entities/Book.js';
import { PageE, PageId, PageLinkKeys } from '../../entities/Page.js';
import { TargetE } from '../../entities/Target.js';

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
        const props: Partial<TargetE['data']> = {};


        if (params.fromPageIndex !== undefined) {
            props.fromPageIndex = params.fromPageIndex;
        }
        if (params.toPageIndex !== undefined) {
            props.toPageIndex = params.toPageIndex;
        }
        if (params.duration !== undefined) {
            props.duration = params.duration;
        }
        if (params.startAt !== undefined) {
            props.startAt = params.startAt;
        }
        if (params.dueAt !== undefined) {
            props.dueAt = params.dueAt;
        }
        if (params.timeZone !== undefined) {
            props.timeZone = params.timeZone;
        }
        if(Object.keys(props).length === 0){ 
            throw errorout({
                code: 'NoChanges'
            })
        }

        const pk = UID_SCHEMA.targets.parse(params.uid)

        await depends.tajData.updateItem(
            {
                pk,
                props,
            },
            scope,
        );

        return {
            success: true
        }
    });
