import { DeleteItem } from '@dija/taj-data-services';
import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { DATA_SCHEMA, UID_SCHEMA } from '../../config.js';
import { Def, serviceName } from './def.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            deleteItem: Service<DeleteItem>;
        };
    },
) =>
    createBaseService<Def>(serviceName, ['uid'], async (params, scope, errorout, warn) => {

        const [bookUid, sectionId] = params.uid.split("/")

        await depends.tajData.deleteItem(
            {
                pk: {
                    cid: DATA_SCHEMA.collections.sections,
                    id: String(sectionId),
                    parent: UID_SCHEMA.books.parse(bookUid),
                },
            },
            scope,
        );

        return {
            succeed: true,
        };
    });
