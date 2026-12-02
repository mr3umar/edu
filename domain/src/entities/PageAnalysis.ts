import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';
import { LanguageBreakdown } from '../python/types.js';
import { PdfPageContentType } from '../types.js';

export type PageAnalysisE1 = {
    pk: ItemPK;
    data: {
        parts: {
            id: string;
            type: "question" | "question_group"
            content: string;
            parentId?: string;
            coordinates: {
                x: number;
                y: number;
                width: number;
                height: number;
            },
            transformedText?: {
                short: string;
                full: string
            }
        }[];
        words: {
            id: string;
            partId: string;
            text: string;
            x?: number;
            y?: number;
            width: number;
            height: number;
        }[]
    };
    meta: MetaData
    links: {
        task: ItemPK
    };
};

export type PageAnalysisM = PageAnalysisE1['data'] & PageAnalysisE1['meta'] & {
    uid: string;
    taskUid?: string;
};

export const mapPageAnalysis1 = (item: PageAnalysisE1) => {
    const map: PageAnalysisM = {
        ...item.data,
        uid: UID_SCHEMA.pageAnalysis.toUid(item.pk),
        taskUid: item.links?.task ? item.links?.task.id : undefined,
    };

    return map;
};
