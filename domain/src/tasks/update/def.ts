import { TaskE } from "../../entities/Task.js";

export const serviceName = 'updateTask';
export type Def = {
    Params: {
        uid: string, 
        status?: TaskE["data"]["status"], 
        input?: TaskE["data"]["input"], 
        output?: TaskE["data"]["output"], 
        error?: TaskE["data"]["error"], 
    };
    Data: {
        succeed: boolean;
    };
    ErrorCodes: never;
};
