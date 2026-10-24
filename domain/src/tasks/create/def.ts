import { TaskE } from "../../entities/Task.js";

export const serviceName = 'createTask';
export type Def = {
    Params: {
        taskGroupUid: string;
        type: TaskE["data"]["type"];
        predecessorUids?: string[];
        when: TaskE["data"]["when"]
        input: TaskE["data"]["input"]
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};
