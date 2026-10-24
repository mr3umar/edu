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
import { LocalDate, TimeZone } from '../../types.js';
import { ListUserKnowledgeAssessments } from '../list-by-user/index.js';
import { Def, serviceName } from './def.js';
import { GetBook } from "../../books/index.js";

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


        const count = Math.min(52, Math.max(1, params.count ?? 8));

    const learned = assessments
        .flatMap(a => a.items)
        .filter(ia => ia.level === "medium" || ia.level === "high");

    // Keep the first learning date for each distinct knowledge item.
    const firstLearnedByItem = new Map<string, string>();

    for (const ia of learned) {
        const uid = ia.knowledgeItemUid;
        const existing = firstLearnedByItem.get(uid);

        if (!existing || ia.createdAt! < existing) {
            firstLearnedByItem.set(uid, ia.createdAt!);
        }
    }

    const firstLearnedDates = [...firstLearnedByItem.values()]
        .sort((a, b) => a.localeCompare(b));

    const total = firstLearnedByItem.size;
    const since = firstLearnedDates[0];

    const today = toLocalDate(new Date(), params.timeZone);

    const currentStart: LocalDate =
        params.granularity === "week"
            ? toLocalDate(
                  getStartOfCurrentWeek(DEFAULT_COUNTRY_CODE),
                  params.timeZone
              )
            : `${today.slice(0, 7)}-01`;

    const buckets: Def["Data"]["buckets"] = [];

    for (let i = count - 1; i >= 0; i--) {
        const start =
            params.granularity === "week"
                ? shiftDate(currentStart, -i * 7)
                : shiftMonth(currentStart, -i);

        const end =
            params.granularity === "week"
                ? shiftDate(start, 6)
                : shiftDate(shiftMonth(start, 1), -1);

        const learnedItems = new Set<string>();

        for (const [uid, createdAt] of firstLearnedByItem) {
            const date = toLocalDate(createdAt, params.timeZone);

            if (date >= start && date <= end) {
                learnedItems.add(uid);
            }
        }

        buckets.push({
            start,
            end,
            learned: learnedItems.size,
        });
    }

        return { total, since, buckets };
    });



    export function toLocalDate(date: Date | string, timeZone: TimeZone): LocalDate {
        const parts = new Intl.DateTimeFormat("en-CA", {
            timeZone,
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        }).formatToParts(new Date(date));
    
        const part = (type: string) =>
            parts.find(p => p.type === type)!.value;
    
        return `${part("year")}-${part("month")}-${part("day")}`;
    }
    
    export function shiftDate(date: LocalDate, days: number): LocalDate {
        const [year, month, day] = date.split("-").map(Number);
        const result = new Date(Date.UTC(year, month - 1, day + days));
    
        return result.toISOString().slice(0, 10);
    }
    
    export function shiftMonth(date: LocalDate, months: number): LocalDate {
        const [year, month] = date.split("-").map(Number);
        const result = new Date(Date.UTC(year, month - 1 + months, 1));
    
        return result.toISOString().slice(0, 10);
    }