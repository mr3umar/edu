import { HandleMsg } from "../handle/index.js";

export const serviceName = 'handleAudio';
export type Def = {
    Params: HandleMsg["Params"];
    Data: {
        success: boolean
    };
    ErrorCodes: never;
};
