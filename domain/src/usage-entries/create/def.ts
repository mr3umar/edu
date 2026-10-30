import { UsageEntryE } from "../../entities/UsageEntry.js";

export const serviceName = 'createUsage';
export type Def = {
    Params: {
        userUid?: string;
        profileUid?: string;
        model: UsageEntryE["data"]["model"], 
        task: UsageEntryE["data"]["task"], 
        type: UsageEntryE["data"]["type"], 
        cost: UsageEntryE["data"]["cost"],
        tokens?: UsageEntryE["data"]["tokens"], 
        charactersCount?: UsageEntryE["data"]["charactersCount"], 
        audioMin?: UsageEntryE["data"]["audioMin"], 
        info?: UsageEntryE["data"]["info"], 
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};
