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

        if(params.include?.includes("book") && item.bookUid) {
            data.book = (await depends.getBook({uid: item.bookUid}, scope)).data.item
        }

        if(params.include?.includes("progress")) {
            const knowledge = (await depends.getKnowledge({uid: item.bookUid!}, scope)).data.item
            const assessments = (await depends.listUserKnowledgeAssessments({userUid: item.userUid}, scope)).data.items

            data.targetProgress = calculateTargetProgress(knowledge, assessments, item)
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

    const today = toLocalDate(new Date(), target.timeZone);
    const weekAgo = shiftDate(today, -6);
    
    const learnedItems = new Set(
        relatedLearnedUnique
            .filter(ia => {
                const date = toLocalDate(ia.createdAt!, target.timeZone);
                return date >= weekAgo && date <= today;
            })
            .map(ia => ia.knowledgeItemUid)
    );
  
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