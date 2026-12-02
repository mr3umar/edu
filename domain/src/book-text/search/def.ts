
export const serviceName = 'searchContent';

export type Def = {
    Params: {
        text: string;
        resourceUid?: string;
        userUid?: string;
    };
    Data: {
        result: {
            id: string,
            resourceType: 'book',
            resourceUid: string,
            sectionIndex: number,
            pageIndex: number,
            chunkType: "explaination" | "question" | "title",
            content: string,
            score: number
        }[]
    };
    ErrorCodes: never;
    WarningCodes: never;
};
