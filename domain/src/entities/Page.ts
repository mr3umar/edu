import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';
import { PdfPageContentType } from '../types.js';
import { LanguageBreakdown } from '../python/types.js';
import { Page } from '../openai/analyze-book-text-step-1/types.js';

export type PageE = {
    pk: ItemPK;
    data: {
        pageNumber?: string;
        width: number;
        height: number;
        fileSize: number;
        sectionIndex?: number;
        textExtracted?: boolean;
        pdfContentType?: PdfPageContentType
        languages?: LanguageBreakdown[]
        pageType?: Page["pageType"];
    };
    meta: MetaData
    links: {
        analysisTask?: ItemPK
    };
};



export enum PageLinkKeys {
    analysisTask = 'analysisTask',
}

export enum PageChildsKeys {
}

export type PageM = PageE['data'] & PageE['meta'] & {
    uid: string;
    id: string;
    index: number;
    imageUrl: string;
    analysisTaskUid?: string;
};

export const mapPage = (entity: PageE, host: string) => {
    const bookUid = UID_SCHEMA.books.toUid(entity.pk.parent!)
    const map: PageM = {
        ...entity.data,
        ...entity.meta,
        uid: `${bookUid}/${entity.pk.id}`,
        id: entity.pk.id,
        index: Number(entity.pk.id),
        imageUrl: `${host}/book/${bookUid}/page/${entity.pk.id}`,
        sectionIndex: entity.data.sectionIndex ?? Number((entity.data as any).sectionId), // temp workaround
        analysisTaskUid: entity.links?.analysisTask ? UID_SCHEMA.tasks.toUid(entity.links?.analysisTask) : undefined,

    };

    return map;
};


export const PageId = {
    parse: (uid: string) => {
        const [bookUid, index] = uid.split("/")

        return {
            bookUid,
            pageIndex: Number(index)
        }
    },
    toUid: (bookUid: string, index: number) => `${bookUid}/${index}`
}