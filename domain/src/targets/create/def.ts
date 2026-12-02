import { TargetE, TargetScope } from "../../entities/Target.js";

export const serviceName = 'createTarget';
export type Def = {
    Params: {
        profileUid: string;
        title?: TargetE["data"]["title"];
        scope: TargetScope;
        duration: TargetE["data"]["duration"];
        startAt: TargetE["data"]["startAt"];
        dueAt: TargetE["data"]["dueAt"];
        timeZone: TargetE["data"]["timeZone"];
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};
