import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { GetItem } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../../config.js';
import { mapBookText } from '../../entities/BookText.js';
import { KnowledgeE, mapKnowledge } from '../../entities/Knowledge.js';
import { Def, serviceName } from './def.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            getItem: Service<GetItem>;
        };
    },
) =>
    createBaseService<Def>(serviceName, ['uid'], async (params, scope, errorout, warn) => {
        const getRes = await depends.tajData.getItem(
            {
                pk: UID_SCHEMA.knowledges.parse(params.uid),
            },
            scope,
        );

        const item = getRes.data!.item as unknown as KnowledgeE;
                
        return {
            item: mapKnowledge(item),
        };
    });
