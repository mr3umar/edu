import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { GetItems, GetLinkedItems } from '@dija/taj-data-services';
import { DATA_SCHEMA } from '../../config.js';
import { Context } from '../../context.js';
import { mapTarget, TargetE } from '../../entities/Target.js';
import { Def, serviceName } from './def.js';
import { GetBook } from '../../books/index.js';
import { ListUserKnowledgeAssessments } from '../../assessments/index.js';
import { GetKnowledge } from '../../knowledge/index.js';
import { calculateTargetProgress, calculateTargetProgress2 } from '../get/impl.js';

export const createService = (
    context: {
            getUserId: Context.GetUserId
        },
    depends: {
        tajData: {
            getItems: Service<GetItems>;
            getLinkedItems: Service<GetLinkedItems>;
        };
        getBook: Service<GetBook>;
        getKnowledge: Service<GetKnowledge>;
        listUserKnowledgeAssessments: Service<ListUserKnowledgeAssessments>;
    },
) =>
    createBaseService<Def>(serviceName, ["userUid"], async (params, scope, errorout, warn) => {
        
        const getRes = await depends.tajData.getItems(
            {
                fromPK: {
                    cid: DATA_SCHEMA.collections.targets,
                    pid: params.userUid,
                },
                samePartition: true,
            },
            scope
        )

        const itemEs = getRes.data.items as unknown as TargetE[]
        const items = itemEs.map(mapTarget)

        const data: Def["Data"] = {
            items,
            next: getRes.data.next?.id,
        };
        
        // if(params.include?.includes("books")) {
        //     data.books = await Promise.all(items.filter(it => it.bookUid).map(async it => {
        //         return (await depends.getBook({uid: it.bookUid!}, scope)).data.item
        //     }))
        // }
        
        if(params.include?.includes("progress")) {
            const assessments = (await depends.listUserKnowledgeAssessments({userUid: params.userUid}, scope)).data.items.map(it => it.items).flat()
            
            data.targetProgresses = await Promise.all(items.map(async it => {
                // const knowledge = (await depends.getKnowledge({uid: it.bookUid!}, scope)).data.item
                // const knowledges = await Promise.all(
                //     (it.scope?.books ?? []).map(async book => { // optional is temp workaround.
                //         return (await depends.getKnowledge({uid: book.bookUid}, scope)).data.item
                //     })
                // )
                return calculateTargetProgress2(assessments, it)
            }))
            
        }

        return data
    });
