import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { GetItems, GetLinkedItems } from '@dija/taj-data-services';
import { DATA_SCHEMA } from '../../config.js';
import { Context } from '../../context.js';
import { KnowledgeAssessmentE, mapKnowledgeAssessment } from '../../entities/KnowledgeAssessment.js';
import { Def, serviceName } from './def.js';
import { ListUserKnowledgeAssessments } from '../../assessments/index.js';
import { GetKnowledge } from '../get/index.js';
import { notEmpty } from '../../functions/not-empty.js';
import { isServiceError } from '../../types.js';
import { ListBooks } from '../../books/index.js';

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
                        listBooks: Service<ListBooks>;
    },
) =>
    createBaseService<Def>(serviceName, ["userUid"], async (params, scope, errorout, warn) => {
        
        const query = params.query;
        const filter = query?.filter;
        const offset = query?.offset ?? 0;

        const level = filter?.level;
        const sortBy = query?.sortBy ?? "learnedAt";


        const assessments = (await depends.listUserKnowledgeAssessments({ userUid: params.userUid }, scope)).data.items

        const learnedUnique = [
            ...new Map(
              assessments
                .flatMap(a => a.items)
                .filter(ia => ia.level === "medium" || ia.level === "high")
                .map(ia => [ia.knowledgeItemUid, ia])
            ).values()
          ];
        

        const books = (await depends.listBooks({
            userUid: params.userUid
        }, scope)).data.items;
        
        const knowledgeUids = books.map(b => b.uid)

        const knowledges = (await Promise.all(
            knowledgeUids.map(async uid => {
                try {
                    return (await depends.getKnowledge({uid}, scope)).data.item
                }
                catch(err: any) {
                    if(isServiceError<GetKnowledge>(err) && err.result.error?.code == "NotFound") {
                        return
                    }
                    throw err
                }
            })
        )).filter(notEmpty)
        
        
        const topics = knowledges.map(k => k.topics).flat()


        const learned = assessments
            .flatMap(a => a.items)
            .filter(ia => {
                
                const knowldge = knowledges.find(k => k.uid == ia.knowledgeUid)
                const item = knowldge?.items.find(i => i.uid == ia.knowledgeItemUid)
                const topic = knowldge?.topics.find(i => i.id == item?.topicId)

                if (!item) return false;
                if (filter?.subjectKey && (!topic || topic.subjectKey !== filter.subjectKey)) return false;
                if (filter?.topicUid && item.topicId !== filter.topicUid) return false;
                if (filter?.type && item.type !== filter.type) return false;
                if (filter?.resourceUid && ia.knowledgeUid !== filter.resourceUid) return false;
                if (level ? ia.level !== level : !["medium", "high"].includes(ia.level)) return false;
                if (filter?.learnedFrom && ia.createdAt! < filter.learnedFrom) return false;
                if (filter?.learnedTo && ia.createdAt! > filter.learnedTo) return false;

                return true;
            });

        // Keep the latest qualifying assessment per knowledge item.
        const latestByItem = new Map<string, typeof learned[number]>();

        for (const ia of learned) {
            const existing = latestByItem.get(ia.knowledgeItemUid);

            if (!existing || ia.createdAt! > existing.createdAt!) {
                latestByItem.set(ia.knowledgeItemUid, ia);
            }
        }

        const itemsWithDates = [...latestByItem.values()].map(ia => {
            const knowldge = knowledges.find(k => k.uid == ia.knowledgeUid)
            const item = knowldge?.items.find(i => i.uid == ia.knowledgeItemUid)

            if(!item) {
                return
            }
            return {
                item,
                learnedAt: ia.createdAt!,
            }
        }).filter(notEmpty);

        itemsWithDates.sort((a, b) =>
            sortBy === "title"
                ? a.item.name.localeCompare(b.item?.name)
                : b.learnedAt.localeCompare(a.learnedAt)
        );

        const items = knowledges.map(k => {
            return k.items.map(it => {
                const topic = k?.topics.find(i => i.id == it?.topicId)
                return {
                    ...it,
                    subjectKey: topic?.subjectKey
                }
            }).filter(it => {
                return !params.query?.filter?.subjectKey || it.subjectKey == params.query?.filter?.subjectKey &&
                !params.query?.filter?.topicUid || it.topicUid == params.query?.filter?.topicUid
            })
        }).flat()

        const groups = params.groupBy === "topic"
            ? Object.values(
                items.reduce<Record<string, {
                    subjectKey: string;
                    topicUid?: string;
                    count: number;
                }>>((acc, item) => {
                    const key = `${item.subjectKey}:${item.topicId ?? ""}`;

                    if (!acc[key]) {
                        acc[key] = {
                            subjectKey: item.subjectKey!,
                            topicUid: item.topicUid,
                            count: 0,
                        };
                    }

                    acc[key].count++;
                    return acc;
                }, {})
            )
            : undefined;

        
        return {
            items,
            assessmentItems: [...latestByItem.values()],
            ...(groups ? { groups } : {}),
            topics: params.include?.includes("topics") ? 
                topics.filter(t => groups?.find(it => it.topicUid == t.uid) || items.find(it => it.topicUid == t.uid)) :
                undefined
        };
    });
