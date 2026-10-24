import { DateTime, LocalDate, TimeZone } from '../../types.js';

export const serviceName = 'getLearningProgress';
export type Def = {
    Params: {
        /** The active profile, else the account. */
        userUid: string;
        timeZone: TimeZone;
    };
    Data: {
        week: {
            start: LocalDate;
            learned: number;
            /** The week before, for "+8 vs last week". */
            previous: number;
        };
        streak: {
            /** Consecutive days with at least one item learned, today or yesterday included. */
            current: number;
            best: number;
            /** The current week, one per day, in order. */
            days: {
                date: LocalDate;
                active: boolean;
            }[];
        };
        learned: number;
        continue?: {
            resourceUid: string;
            resourceTitle: string;
            pageIndex: number;
            at: DateTime;
        };
        subjects: {
            subjectKey: string;
            learned: number;
            /** Topics with at least one learned item. */
            topics: number;
        }[];
        resources: {
            resourceUid: string;
            learned: number;
        }[];
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};
