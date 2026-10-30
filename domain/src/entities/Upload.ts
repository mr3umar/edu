import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';

export type UploadE = {
    pk: ItemPK;
    data: {
        fileName?: string;
        size?: number;
        type: 'pdf' | 'conv-image' | 'assistant-audio';
    };
    meta: MetaData
    links: {
        book?: ItemPK;
        conversation?: ItemPK;
    };
};


export enum UploadLinkKeys {
    book = 'book',
    conversation = 'conversation',
}

export type UploadM = UploadE['data'] & UploadE['meta'] & {
    uid: string;
    bookUid?: string;
    conversationUid?: string;
    url: string;
};

export const mapUpload = (item: UploadE, host: string) => {
    
    const map: UploadM = {
        ...item.data,
        uid: item.pk.id,
        bookUid: item.links?.book ? UID_SCHEMA.books.toUid(item.links?.book) : undefined,
        conversationUid: item.links?.conversation ? UID_SCHEMA.conversations.toUid(item.links?.conversation) : undefined,
        url: `${host}/upload/${item.data.type}/${item.pk.id}`,
    };

    return map;
};
