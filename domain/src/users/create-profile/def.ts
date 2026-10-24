import { UserE } from "../../entities/User.js";
export const serviceName = 'createProfile';
export type Def = {
    Params: {
        userUid: string;
        name: UserE["data"]["gender"];
        birthdYear: UserE["data"]["birthdYear"];
        gender: UserE["data"]["gender"];
    };
    Data: {
        uid: string
    };
    ErrorCodes: 'NoChanges';
    WarningCodes: never;
};
