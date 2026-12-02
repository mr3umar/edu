import { CreateItem, DeleteItem, GetItem, Link, UpdateItem } from '@dija/taj-data-services';
import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { UID_SCHEMA } from '../../config.js';
import { Def, serviceName } from './def.js';
import { BookE } from '../../entities/Book.js';
import { UserE } from '../../entities/User.js';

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
    createBaseService<Def>(serviceName, ["bookUid", "userUid", "pageIndex"], async (params, scope, errorout, warn) => {
        const props: Partial<UserE['data']> = {};
        
        props.booksState = {
            [params.bookUid]: {
                lastReadPosition: {
                    pageIndex: params.pageIndex,
                    at: new Date().toISOString()
                }
            }
        }


        await depends.tajData.updateItem(
            {
                pk: UID_SCHEMA.users.parse(params.userUid),
                props,
            },
            scope,
        );

        return {
            success: true
        }
    });
