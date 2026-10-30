import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';
import { usageKeyToTime } from '../functions/time-to-key.js';

export type UsageDailySummaryE = {
    pk: ItemPK;
    data: {
    };
    meta: MetaData
    links: {
    };
    childs: {
    };
};

export enum UsageDailySummaryLinkKeys {
}

export enum UsageDailySummaryChildsKeys {
}


export type UsageDailySummaryM = UsageDailySummaryE['data'] & UsageDailySummaryE['meta'] & {
    uid: string;
    userUid: string;
    keyTime: string
};

export const mapUsageDailySummary = (item: UsageDailySummaryE) => {

    const uid = UID_SCHEMA.usageDailySummaries.toUid(item.pk)
    const map: UsageDailySummaryM = {
        ...item.data,
        ...item.meta,
        uid,
        userUid: item.pk.pid!,
        keyTime: usageKeyToTime(item.pk.id).toISOString(),
    };

    return map;
};
