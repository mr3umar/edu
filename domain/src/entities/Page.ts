import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';

export type PageE = {
    pk: ItemPK;
    data: {
        pageNumber?: string;
        width: number;
        height: number;
        fileSize: number;
        sectionId?: string;
        textExtracted?: boolean;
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
        uid: `${bookUid}/${entity.pk.id}`,
        id: entity.pk.id,
        index: Number(entity.pk.id),
        imageUrl: `${host}/book/${bookUid}/page/${entity.pk.id}`,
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