import { AnalyzePageOutput } from "../../entities/Task.js";

export const serviceName = 'geminiValidatePagePart';
export type Def = {
    Params: {
        taskUid: string;
        cropedSourceBase64: string;
        coordinates: AnalyzePageOutput["parts"]["0"]["coordinates"];
        attempts: {
            key: string;
            content: AnalyzePageOutput["parts"]["0"]["content"];
            rendered: NonNullable<AnalyzePageOutput["parts"]["0"]["rendered"]>;
            updateNote: string;
            validCount: number;
        }[];
        // instructions?: string, 
        // mode?: 'normal' | 'options'
    };
    Data: {
        correctedContent?: {
            content: string;
            reasonToRewrite: string;
        }
        isValid: boolean;
    };
    ErrorCodes: never;
};
