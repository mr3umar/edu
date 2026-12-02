import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';

export type UsageEntryE = {
    pk: ItemPK;
    data: {
        profileUid: string;
        model: string; 
        task: 'stt' | 'tts' | 'tts-prepare' | 'teaching' | 'book-structure' | 'board-content-validate' | 'board-html-prettier' | 'board-long-div' | 'board-long-multiply' | 'analyze-page' | 'validate-page-analysis' | 'analyze-knowldge' | 'match-knowldge' | 'simple-answer' | 'validate-part-analysis' | "analyze-book-text" | "generate-embeddings";
        type: 'tokens' | 'per-audio' | 'per-charachter', 
        cost: number;
        tokens?: {input: number, cachedInput: number, output: number}, 
        charactersCount?: number, 
        audioMin?: number, 
        info?: string
    };
    meta: MetaData
    links: {
    };
    childs: {
    };
};

export enum UsageEntryLinkKeys {
}

export enum UsageEntryChildsKeys {
}


export type UsageEntryM = UsageEntryE['data'] & UsageEntryE['meta'] & {
    uid: string;
    userUid: string;
};

export const mapUsageEntry = (item: UsageEntryE) => {

    const uid = UID_SCHEMA.usageEntries.toUid(item.pk)
    const map: UsageEntryM = {
        ...item.data,
        ...item.meta,
        uid,
        userUid: item.pk.pid!
    };

    return map;
};
