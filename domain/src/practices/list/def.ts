import { PracticeKind, PracticeM, PracticeStatus } from "../../entities/Practice.js";
import { ListQueryParams } from "../../types.js";

export const serviceName = 'listPractices';

/** The learner's sessions, newest first: to resume one, or to look back. */
export type Def = {
    Params: {
        userUid: string;
        query?: ListQueryParams<ListPracticeSessionsFilter, 'createdAt'>;
    };
    Data: {
        items: PracticeM<any>[];
        next?: string;
    };
    ErrorCodes: never;
};


type ListPracticeSessionsFilter = {
        kind?: PracticeKind;
        status?: PracticeStatus[];
        subjectKey?: string;
        topicUid?: string;
        resourceUid?: string;
        targetUid?: string;
    };
    