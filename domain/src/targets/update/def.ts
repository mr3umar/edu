import { TargetE } from "../../entities/Target.js";

export const serviceName = 'updateTarget';
export type Def = {
    Params: {
        uid: string;
        fromPageIndex?: TargetE["data"]["fromPageIndex"];
        toPageIndex?: TargetE["data"]["toPageIndex"];
        duration?: TargetE["data"]["duration"];
        startAt?: TargetE["data"]["startAt"];
        dueAt?: TargetE["data"]["dueAt"];
        timeZone?: TargetE["data"]["timeZone"];
    };
    Data: {
        success: boolean
    };
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};
