import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { GetItem } from '@dija/taj-data-services';
import { GetBook } from '../../books/index.js';
import { PageId } from '../../entities/Page.js';
import { GetKnowledge } from '../../knowledge/index.js';
import { Def, serviceName } from './def.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            getItem: Service<GetItem>;
        };
        getBook: Service<GetBook>;
        getKnowledge: Service<GetKnowledge>;
    },
) =>
    createBaseService<Def>(serviceName, ['uid'], async (params, scope, errorout, warn) => {

        const {bookUid, pageIndex} = PageId.parse(params.uid)
        
        const knowldge = (await depends.getKnowledge({uid: bookUid}, scope)).data.item

        const knowledgeItems = knowldge.items.filter(t => t.pageReferences?.find(r => r.pageIndex == pageIndex))
        // const concepts = knowldge.concepts.filter(c => c.pageIndexes?.includes(pageIndex))


        return {
            knowledgeItems,
            // concepts,
        }
    });
