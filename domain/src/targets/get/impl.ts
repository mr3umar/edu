import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { GetItem } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../../config.js';
import { mapTarget, TargetE, TargetM, TargetProgress, TargetStatus } from '../../entities/Target.js';
import { Def, serviceName } from './def.js';
import { GetBook } from '../../books/index.js';
import { KnowledgeM } from '../../entities/Knowledge.js';
import { KnowledgeAssessmentM } from '../../entities/KnowledgeAssessment.js';
import { shiftDate, toLocalDate } from '../../assessments/get-learning-history/impl.js';
import { TimeZone } from '../../types.js';
import { GetKnowledge } from '../../knowledge/index.js';
import { ListUserKnowledgeAssessments } from '../../assessments/index.js';
import { notEmpty } from '../../functions/not-empty.js';
import { calculateLevelToScore, KnowledgeItemAssessmentE, KnowledgeItemAssessmentM, scoreToLevel } from '../../entities/KnowledgeItemAssessment.js';
import { groupBy } from '../../functions/group-by.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            getItem: Service<GetItem>;
        };
        getBook: Service<GetBook>;
        getKnowledge: Service<GetKnowledge>;
        listUserKnowledgeAssessments: Service<ListUserKnowledgeAssessments>;
    },
) =>
    createBaseService<Def>(serviceName, ['uid'], async (params, scope, errorout, warn) => {
        const getRes = await depends.tajData.getItem(
            {
                pk: UID_SCHEMA.targets.parse(params.uid),
            },
            scope,
        );

        const itemE = getRes.data!.item as unknown as TargetE;
        const item = mapTarget(itemE)
            
        const data: Def["Data"] = {
            item,
        };

        // if(params.include?.includes("book") && item.bookUid) {
        //     data.book = (await depends.getBook({uid: item.bookUid}, scope)).data.item
        // }

        let assessments: KnowledgeItemAssessmentM[] | undefined = undefined

        if(params.include?.includes("progress")) {
            // const knowledges = await Promise.all(
            //     item.scope.books.map(async book => {
            //         return (await depends.getKnowledge({uid: book.bookUid}, scope)).data.item
            //     })
            // )
            
            assessments = (await depends.listUserKnowledgeAssessments({userUid: item.userUid}, scope)).data.items.map(it => it.items).flat()

            data.targetProgress = calculateTargetProgress2(assessments, item)
        }

        if(params.include?.includes("milestones")) {
            const knowledges = await Promise.all(
                item.scope.books.map(async book => {
                    return (await depends.getKnowledge({uid: book.bookUid}, scope)).data.item
                })
            )
            const knowledgeItems = item.knowledgeItemUids
            .map(uid => {
                const knowledge = knowledges.find(k => k.uid === uid.split("/")[0]);
                const item = knowledge?.items?.find(it => it.uid === uid);

                return item && knowledge
                    ? { item, knowledge }
                    : undefined;
            })
            .filter(notEmpty);

            const topicUids = [...new Set(knowledgeItems.map(it => it.item.topicUid))]
            const topics = knowledges.map(k => k.topics).flat().filter(t => topicUids.includes(t.uid))

            if(!assessments) {
                assessments = (await depends.listUserKnowledgeAssessments({userUid: item.userUid}, scope)).data.items.map(it => it.items).flat()
            }

            data.milestones = topics.map(t => {

                const topicItems = knowledgeItems.filter(it => it.item.topicUid == t.uid)
                const assessmentsByItem = groupBy(assessments!, assess => assess.knowledgeItemUid)
                const learnedItems = topicItems
                    .filter(it => assessmentsByItem[it.item.uid]?.find(assess => assess.level == "medium" || assess.level == "high"))
                    
                return {
                    id: t.id,
                    topicUid: t.uid,
                    kind: 'topic',
                    bookUid: t.uid.split("/")[0],
                    title: t.name,
                    //  fromPageIndex / toPageIndex dor section island
                    itemsCount: topicItems.length,
                    learnedCount: learnedItems.length,
                    averageLevel: scoreToLevel(
                        topicItems
                        .map(it => assessmentsByItem[it.item.uid]?.map(assess => calculateLevelToScore(assess.level))?.sort((a, b) => b - a)[0] ?? 0)
                        .reduce((prev: number, next: number) => prev + next, 0) / topicItems.length
                    ),
                    done: topicItems.length == learnedItems.length,
                }
            })
        }
        
        return data
    });


export function calculateTargetProgress(knowledge: KnowledgeM, assessments: KnowledgeAssessmentM[], target: TargetM) : TargetProgress {

    const relatedAsItems = assessments.map(a => a.items).flat().filter(it => it.knowledgeUid == knowledge.uid)
    
    const relatedLearnedUnique = [
        ...new Map(
            relatedAsItems
            .filter(ia => ia.level === "medium" || ia.level === "high")
            .map(ia => [ia.knowledgeItemUid, ia])
        ).values()
      ];

    // const today = toLocalDate(new Date(), target.timeZone);
    // const weekAgo = shiftDate(today, -6);
    
    // const learnedItems = new Set(
    //     relatedLearnedUnique
    //         .filter(ia => {
    //             const date = toLocalDate(ia.createdAt!, target.timeZone);
    //             return date >= weekAgo && date <= today;
    //         })
    //         .map(ia => ia.knowledgeItemUid)
    // );
  
    const total = knowledge.items.length
    const learned = relatedLearnedUnique.length

    const paceDays = Math.max(1, Math.min(7, target.daysElapsed));

    const cutoffDate = shiftDate(toLocalDate(new Date(), target.timeZone), -(paceDays - 1));
    const learnedInRecentDays = relatedLearnedUnique.filter(ia => {
        const date = toLocalDate(ia.createdAt!, target.timeZone);
        return date >= cutoffDate && date <= toLocalDate(new Date(), target.timeZone);
    }).length;

    const pacePerDay = learnedInRecentDays / paceDays;


    const neededPerDay =  target.daysLeft <= 0
    ? 0
    : Math.ceil(Math.max(0, total - learned) / target.daysLeft);

    const status: TargetStatus =
        learned >= total
            ? "done"
            : target.daysLeft <= 0
                ? "overdue"
                : learned / total >
                target.daysElapsed / (target.daysElapsed + target.daysLeft)
                    ? "ahead"
                    : learned / total <
                    target.daysElapsed / (target.daysElapsed + target.daysLeft)
                        ? "behind"
                        : "onTrack";
    return {
        targetUid: target.uid,
        total,
        learned,
        pacePerDay,
        neededPerDay,
        status,
    }
}

export function calculateTargetProgress2(
    assessments: KnowledgeItemAssessmentM[],
    target: TargetM
): TargetProgress {

    // const knowledgeUids = new Set(knowledges.map(k => k.uid));

    const relatedAsItems = assessments
        .filter(it => target.knowledgeItemUids.includes(it.knowledgeUid));

    const relatedLearnedUnique = [
        ...new Map(
            relatedAsItems
                .filter(ia => ia.level === "medium" || ia.level === "high")
                .map(ia => [ia.knowledgeItemUid, ia])
        ).values()
    ];

    const total = target.knowledgeItemUids.length
    const learned = relatedLearnedUnique.length;

    const paceDays = Math.max(1, Math.min(7, target.daysElapsed));

    const today = toLocalDate(new Date(), target.timeZone);
    const cutoffDate = shiftDate(today, -(paceDays - 1));

    const learnedInRecentDays = relatedLearnedUnique.filter(ia => {
        const date = toLocalDate(ia.createdAt!, target.timeZone);
        return date >= cutoffDate && date <= today;
    }).length;

    const pacePerDay = learnedInRecentDays / paceDays;

    const neededPerDay = target.daysLeft <= 0
        ? 0
        : Math.ceil(Math.max(0, total - learned) / target.daysLeft);

    const progressRatio = total > 0 ? learned / total : 1;
    const expectedRatio = target.daysElapsed /
        (target.daysElapsed + target.daysLeft);

    const status: TargetStatus =
        learned >= total
            ? "done"
            : target.daysLeft <= 0
                ? "overdue"
                : progressRatio > expectedRatio
                    ? "ahead"
                    : progressRatio < expectedRatio
                        ? "behind"
                        : "onTrack";

    return {
        targetUid: target.uid,
        total,
        learned,
        pacePerDay,
        neededPerDay,
        status,
    };
}