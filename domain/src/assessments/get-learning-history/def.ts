import { DateTime, LocalDate, TimeZone } from '../../types.js';

export const serviceName = 'getLearningHistory';
export type Def = {
    Params: {
        userUid: string;
        timeZone: TimeZone;
        granularity: 'week' | 'month';
        /** How many periods, up to now. Default 8, max 52. */
        count?: number;
        subjectKey?: string;
        resourceUid?: string;
    };
    Data: {
        /** Learned since the first item. */
        total: number;
        since?: DateTime;
        buckets: {
            start: LocalDate;
            end: LocalDate;
            learned: number;
        }[];
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};
