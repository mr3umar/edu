import { ListQueryParams } from '@dija/gormic-service-kit-domain';
import { TargetM, TargetProgress, TargetStatus } from '../../entities/Target.js';
import { TimeZone } from '../../types.js';
import { BookM } from '../../entities/Book.js';

export const serviceName = 'listTargets';

export type Def = {
    Params: {
        userUid: string;
        timeZone?: TimeZone;
        query?: ListQueryParams<ListTargetsFilter, never>;
        
        // include?: ('books' | 'progress')[]
        include?: ('progress')[]
    };
    Data: {
        items: TargetM[];
        next?: string;
        books?: BookM[]
        targetProgresses?: TargetProgress[]
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};

type ListTargetsFilter = {
    status?: TargetStatus[];
    archived?: boolean;
    bookUid?: string;
    subjectKey?: string;
};