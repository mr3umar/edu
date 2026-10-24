
export const serviceName = 'createKnowledge';
export type Def = {
    Params: {
        resourceUid: string;
        resourceType: 'book' | 'image'
    };
    Data: {
        uid: string;
    };
    ErrorCodes: never;
};
