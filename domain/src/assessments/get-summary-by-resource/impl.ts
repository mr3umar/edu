import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { GetItems, GetLinkedItems } from '@dija/taj-data-services';
import { Context } from '../../context.js';
import { GetKnowledge } from '../../knowledge/index.js';
import { ListUserKnowledgeAssessments } from '../list-by-user/index.js';
import { Def, serviceName } from './def.js';
import { notEmpty } from '../../functions/not-empty.js';

export const createService = (
    context: {
        getUserId: Context.GetUserId
    },
    depends: {
        tajData: {
            getItems: Service<GetItems>;
            getLinkedItems: Service<GetLinkedItems>;
        };
        listUserKnowledgeAssessments: Service<ListUserKnowledgeAssessments>;
        getKnowledge: Service<GetKnowledge>;
    },
) =>
    createBaseService<Def>(serviceName, ["userUid", "resourceUid"], async (params, scope, errorout, warn) => {

        const assessments = (await depends.listUserKnowledgeAssessments({ userUid: params.userUid }, scope)).data.items

        //  const knowldgeUids = removeDuplicates([
        //     assessments.map(assess => assess.terms.map(t => t.knowledgeUid)),
        //     assessments.map(assess => assess.concepts.map(t => t.knowledgeUid)),
        //  ].flat().flat())

        const knowldgeUids = [params.resourceUid]


        const knowldges = (await Promise.all(
            knowldgeUids.map(async knowldgeUid => {
                try {
                    return (await (depends.getKnowledge({ uid: knowldgeUid }, scope))).data.item
                }
                catch(err){
                    console.warn(`Cannot load knowledge of resource ${params.resourceUid}`)
                }
            })
        )).filter(notEmpty)

        // const terms = knowldges.map(k => k.terms).flat()
        // const concepts = knowldges.map(k => k.concepts).flat()
        const knowledgeItems = knowldges.map(k => k.items).flat()
        const topics = knowldges.map(k => k.topics).flat()
        

        const data: Def["Data"] = {
            knowledgeItems: knowledgeItems.map(t => {
                const assess = assessments.map(a => a.items).flat()
                const as = assess.findLast(ta => ta.knowledgeItemUid == t.uid)
                let level = as?.level
                if(level == "low" && assess.find(a => a.level == "high" || a.level == "medium")) {
                    level = "medium"
                }
                return {
                    ...t,
                    level,
                }
            }),
            // concepts: concepts.map(t => {
            //     const concAssess = assessments.map(a => a.concepts).flat()
            //     const assess = concAssess.findLast(ta => ta.conceptUid == t.uid)
            //     let level = assess?.level
            //     if(level == "low" && concAssess.find(a => a.level == "high" || a.level == "medium")) {
            //         level = "medium"
            //     }
            //     return {
            //         ...t,
            //         level,
            //     }
            // })
        }

        if(params.include?.includes("topics")) {
            data.topics = topics.filter(t => knowledgeItems.find(it => it.topicUid == t.uid))
        }
        if(params.include?.includes("topicSummaries")) {
            data.topicSummaries = [] // TODO
        }

        return data
    });
