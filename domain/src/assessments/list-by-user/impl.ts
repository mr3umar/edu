import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { GetItems, GetLinkedItems } from '@dija/taj-data-services';
import { DATA_SCHEMA } from '../../config.js';
import { Context } from '../../context.js';
import { KnowledgeAssessmentE, mapKnowledgeAssessment } from '../../entities/KnowledgeAssessment.js';
import { Def, serviceName } from './def.js';

export const createService = (
    context: {
            getUserId: Context.GetUserId
        },
    depends: {
        tajData: {
            getItems: Service<GetItems>;
            getLinkedItems: Service<GetLinkedItems>;
        };
    },
) =>
    createBaseService<Def>(serviceName, ["userUid"], async (params, scope, errorout, warn) => {
        
             
                // let id: string | undefined;
        
                const sort = params.query?.sort ?? 'DESC'
        
                // if(params.query?.offset){
                //     const pk = UID_SCHEMA.books.parse(params.query.offset)
                //     id = pk.id
                // }
                // else{

                // }
                
                const getRes = await depends.tajData.getItems(
                    {
                        fromPK: {
                            cid: DATA_SCHEMA.collections.knowledgeAssessments,
                            pid: params.userUid,
                        },
                        samePartition: true,
                    },
                    scope
                )

                const items = getRes.data.items as unknown as KnowledgeAssessmentE[]

                return {
                    items: items.map(mapKnowledgeAssessment),
                    next: getRes.data.next?.id
                };
    });
