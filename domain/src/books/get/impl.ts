import { GetItem } from '@dija/taj-data-services';
import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { UID_SCHEMA } from '../../config.js';
import { Def, serviceName } from './def.js';
import { BookE, mapBook } from '../../entities/Book.js';
import { Context } from '../../context.js';

export const createService = (
    context: {
        getHost: Context.getHost
    },
    depends: {
        tajData: {
            getItem: Service<GetItem>;
        };
    },
) =>
    createBaseService<Def>(serviceName, ['uid'], async (params, scope, errorout, warn) => {
        const getRes = await depends.tajData.getItem(
            {
                pk: UID_SCHEMA.books.parse(params.uid),
            },
            scope,
        );

        const item = getRes.data!.item as unknown as BookE;
                
        const host = await context.getHost(scope)
        
        return {
            item: mapBook(item, host),
        };
    });
