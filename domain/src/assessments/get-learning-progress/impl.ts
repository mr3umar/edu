import { TZDate } from "@date-fns/tz";
import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { GetItems, GetLinkedItems } from '@dija/taj-data-services';
import { addDays, parseISO } from "date-fns";
import { DEFAULT_COUNTRY_CODE } from '../../config.js';
import { Context } from '../../context.js';
import { DateUtil } from '../../functions/date.js';
import { getStartOfCurrentWeek } from '../../functions/get-first-current-week.js';
import { groupBy } from '../../functions/group-by.js';
import { GetKnowledge } from '../../knowledge/index.js';
import { LocalDate } from '../../types.js';
import { ListUserKnowledgeAssessments } from '../list-by-user/index.js';
import { Def, serviceName } from './def.js';
import { GetBook } from "../../books/index.js";
import { notEmpty } from "../../functions/not-empty.js";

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
        getBook: Service<GetBook>;
    },
) =>
    createBaseService<Def>(serviceName, ["userUid", "timeZone"], async (params, scope, errorout, warn) => {

        const assessments = (await depends.listUserKnowledgeAssessments({ userUid: params.userUid }, scope)).data.items


        const learned = assessments.map(a => a.items.filter(ia => ia.level == "medium" || ia.level == "high")).flat()
            .sort((a, b) =>
                new Date(b.createdAt!).getTime() -
                new Date(a.createdAt!).getTime()
            )

        const learnedUnique = [
            ...new Map(
              assessments
                .flatMap(a => a.items)
                .filter(ia => ia.level === "medium" || ia.level === "high")
                .map(ia => [ia.knowledgeItemUid, ia])
            ).values()
          ];
        

        const knowledgeUids = [...new Set(learnedUnique.map(l => l.knowledgeUid))]

        const knowledges = await Promise.all(
            knowledgeUids.map(async uid => {
                return (await depends.getKnowledge({uid}, scope)).data.item
            })
        )

        const bySubject = groupBy(learnedUnique, it => {
            const knowldge = knowledges.find(k => k.uid == it.knowledgeUid)
            const kItem = knowldge?.items.find(i => i.uid == it.knowledgeItemUid)
            const topic = knowldge?.topics.find(t => t.id == kItem?.topicId)
            return topic?.subjectKey!
        })
        // const byTopics = groupBy(learnedUnique, it => {
        //     const knowldge = knowledges.find(k => k.uid == it.knowledgeUid)
        //     const kItem = knowldge?.knowledgeItems.find(i => i.uid == it.knowledgeItemUid)
        //     return kItem?.topicId!
        // })
        
        const weekStartDate = getStartOfCurrentWeek(DEFAULT_COUNTRY_CODE)
        const weekStart = DateUtil.toYYYYMMDD(weekStartDate)
        const learnedThisWeekUnique = [
            ...new Map(
              assessments
                .flatMap(a => a.items)
                .filter(ia => ia.level === "medium" || ia.level === "high" && DateUtil.toYYYYMMDD(new Date(ia.createdAt!)) >= weekStart)
                .map(ia => [ia.knowledgeItemUid, ia])
            ).values()
          ];
        const prevWeekStartDate = new Date(weekStartDate);
        prevWeekStartDate.setDate(prevWeekStartDate.getDate() - 7);
        const prevWeekStart = DateUtil.toYYYYMMDD(prevWeekStartDate)
        const learnedPrevWeekUnique = [
            ...new Map(
              assessments
                .flatMap(a => a.items)
                .filter(ia => ia.level === "medium" || ia.level === "high" && 
                    DateUtil.toYYYYMMDD(new Date(ia.createdAt!)) >= prevWeekStart &&
                    DateUtil.toYYYYMMDD(new Date(ia.createdAt!)) < weekStart)
                .map(ia => [ia.knowledgeItemUid, ia])
            ).values()
          ];


        // const learned = assessments
        //     .flatMap(a => a.itemAssessments)
        //     .filter(ia => ia.level === "medium" || ia.level === "high");

        
        const learnedDates = new Set<LocalDate>(
            learned.map(ia =>
                new TZDate(ia.createdAt!, params.timeZone).toLocaleDateString("en-CA")
            )
        );
        
        const today: LocalDate = new TZDate(new Date(), params.timeZone)
            .toLocaleDateString("en-CA");
        
        const addLocalDays = (date: LocalDate, days: number): LocalDate =>
            addDays(parseISO(date), days).toISOString().slice(0, 10);
        

        let current = 0;
        let cursor = learnedDates.has(today) ? today : addLocalDays(today, -1);
        
        while (learnedDates.has(cursor)) {
            current++;
            cursor = addLocalDays(cursor, -1);
        }
        
        const sortedDates = [...learnedDates].sort();
        let best = 0;
        let count = 0;
        let previousDate: LocalDate | undefined;
        
        for (const date of sortedDates) {
            count =
                previousDate && addLocalDays(previousDate, 1) === date
                    ? count + 1
                    : 1;
        
            best = Math.max(best, count);
            previousDate = date;
        }
        
        const days = Array.from({ length: 7 }, (_, i) => {
            const date = addLocalDays(weekStart, i);
        
            return { date, active: learnedDates.has(date) };
        });
        
        const streak = { current, best, days };


        let _continue: Def["Data"]["continue"] | undefined;
        if(learned.length > 0) {
            const last = learned[learned.length - 1]
            const book = (await depends.getBook({uid: last.knowledgeUid}, scope)).data.item
            const knowldge = knowledges.find(k => k.uid == last.knowledgeUid)
            const kItem = knowldge?.items.find(i => i.uid == last.knowledgeItemUid)
            if(kItem?.pageReferences && kItem?.pageReferences?.length > 0) {

                _continue = {
                    resourceUid: last.knowledgeUid,
                    resourceTitle: book.title ?? '',
                    at: last.createdAt!,
                    pageIndex: kItem?.pageReferences.sort((a, b) => a.pageIndex < b.pageIndex? -1 : 1)[kItem?.pageReferences.length - 1].pageIndex
                }
            }
        }

        
        return {
            learned: learnedUnique.length,
            subjects: Object.keys(bySubject)
                .filter(notEmpty) // remove assessment of deleted knwoeldges
                .filter(k => k != "undefined") // remove assessment of deleted knwoeldges
                .map(k => {

                    const topicIds = new Set(bySubject[k].map(it => {
                        const knowldge = knowledges.find(k => k.uid == it.knowledgeUid)
                        const kItem = knowldge?.items.find(i => i.uid == it.knowledgeItemUid)
                        return kItem?.topicId!
                    }))

                    return {
                        learned: bySubject[k].length,
                        subjectKey: k,
                        topics: topicIds.size
                    }
            }),
            
            resources: knowledges.map(k => ({
                resourceUid: k.uid,
                learned: learnedUnique.filter(it => it.knowledgeUid == k.uid).length
            })),


            week: {
                start: weekStart,
                learned: learnedThisWeekUnique.length,
                previous: learnedPrevWeekUnique.length
            },


            streak,

            continue: _continue,
        }
    });
