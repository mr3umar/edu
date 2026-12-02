import { PracticeKind, PracticeM, PracticeStatus } from "../../entities/Practice.js";
import { ListQueryParams } from "../../types.js";

export const serviceName = 'listPractices';

/** The learner's sessions, newest first: to resume one, or to look back. */
export type Def = {
    Params: {
        userUid: string;
        query?: ListQueryParams<ListPracticesFilter, 'createdAt'>;
    };
    Data: {
        items: PracticeM<any>[];
        next?: string;
    };
    ErrorCodes: never;
};



    type ListPracticesFilter = {
        kind?: PracticeKind
        status?: PracticeStatus[];
        subjectKey?: string;
        bookUid?: string;
        targetUid?: string;
        topicUids?: string[];
    };