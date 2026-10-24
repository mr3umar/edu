import { BookM } from "../../entities/Book.js";
import { TargetM, TargetProgress } from "../../entities/Target.js";

export const serviceName = 'getTarget';
/**
 * Returns a specific target
 */
export type Def = {
    Params: {
        uid: string;
        include?: ('book' | 'progress')[]
    };
    Data: {
        item: TargetM;
        book?: BookM;
        targetProgress?: TargetProgress
    };
    ErrorCodes: 'NotFound';
    WarningCodes: never;
};
