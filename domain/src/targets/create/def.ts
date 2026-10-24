import { SectionE } from "../../entities/Section.js";
import { TargetE } from "../../entities/Target.js";

export const serviceName = 'createTarget';
export type Def = {
    Params: {
        profileUid: string;
        type: TargetE["data"]["type"];
        bookUid?: string;
        fromPageIndex?: TargetE["data"]["fromPageIndex"];
        toPageIndex?: TargetE["data"]["toPageIndex"];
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
