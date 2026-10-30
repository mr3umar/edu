import { ListQueryParams } from "@dija/gormic-service-kit-domain";
import { SubjectM } from "../../entities/Subject.js";

export const serviceName = 'listSubjects';
export type Def = {
    Params: {
        userUid: string;
            query?: ListQueryParams<never, never>
    };
    Data: {
        items: SubjectM[];
        next?: string;
    };
    ErrorCodes: never;
};
