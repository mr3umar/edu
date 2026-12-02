import { PracticeE } from "../../entities/Practice.js";

export const serviceName = 'updatePractice';
export type Def = {
    Params: {
        uid: string;
        status?: PracticeE["data"]["status"]
        finishedAt?: PracticeE["data"]["finishedAt"]
        error?: PracticeE["data"]["error"]
        knowledgeItemsStates?: PracticeE["data"]["knowledgeItemsStates"]
    };
    Data: {
        success: boolean
    };
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};
