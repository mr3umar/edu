import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { GetItem } from 'taj-data-services';
import { ListBooks } from '../../books/index.js';
import { UID_SCHEMA } from '../../config.js';
import { mapPractice, PracticeE } from '../../entities/Practice.js';
import { GetKnowledge } from '../../knowledge/index.js';
import { Def, serviceName } from './def.js';
import { notEmpty } from '../../functions/not-empty.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            getItem: Service<GetItem>;
        };
        listBooks: Service<ListBooks>;
        getKnowledge: Service<GetKnowledge>;
    },
) =>
    createBaseService<Def>(serviceName, ["uid"], async (params, scope, errorout, warn) => {

        const getRes = await depends.tajData.getItem(
            {
                pk: UID_SCHEMA.practices.parse(params.uid),
            },
            scope,
        );

        const item = getRes.data!.item as unknown as PracticeE;
                
        const data: Def["Data"] = {
            item: mapPractice(item),
        };

        if(params.include?.includes("knowledge")) {
            const knowldgeUids = [...new Set(item.data.knowledgeItemUids.map(itemUid => {
                const pk = UID_SCHEMA.knowledgeItems.parse(itemUid)
                return pk!.parent!.id
            }))]

            const knowldges = (await Promise.all(
                knowldgeUids.map(async uid => {
                    try {
                        return (await depends.getKnowledge({uid}, scope)).data.item
                    }
                    catch(err: any) {
                        console.error(`Cannot get knowledge uid ${uid}. Error: ${err.message}`)
                    }
                })
            )).filter(notEmpty)

            data.knowledgeItems = knowldges.map(k => k.items).flat().filter(it => item.data.knowledgeItemUids.includes(it.uid))
            data.knowledgeTopics = knowldges.map(k => k.topics).flat().filter(t => {
                return data.knowledgeItems!.some(it => it.topicUid == t.uid)
            })
        }

        return data
    });
