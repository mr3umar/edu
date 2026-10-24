import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';
import { DateTime, TimeZone } from '../types.js';

export type TargetDurationUnit = 'day' | 'week' | 'month';
export type TargetStatus = 'ahead' | 'onTrack' | 'behind' | 'overdue' | 'done';

export type TargetE = {
    pk: ItemPK;
    data: {
        /**
         * currently only book targets supported
         */
        type: 'book'
        /**
         * when type is book
         */
        fromPageIndex?: number;
        /**
         * when type is book
         */
        toPageIndex?: number;

        duration: {
            value: number;
            unit: TargetDurationUnit;
        };
        startAt: DateTime;
        /** startAt + duration, end of that day in the learner's time zone. */
        dueAt: DateTime;
        timeZone: TimeZone;
        completedAt?: DateTime;
        archived?: boolean;
    };
    meta: MetaData
    links: {
        book: ItemPK;
    };
    childs: {
    };
};


export enum TargetLinkKeys {
    book = 'book',
}

export enum TargetChildsKeys {
}


export type TargetM = TargetE['data'] & TargetE['meta'] & {
    uid: string;
    userUid: string;
    /**
     * when type is book
     */
    bookUid?: string;
    daysElapsed: number,
    daysLeft: number,
};

export const mapTarget = (item: TargetE) => {

    const uid = UID_SCHEMA.targets.toUid(item.pk)
    const map: TargetM = {
        ...item.data,
        ...item.meta,
        uid,
        userUid: item.pk.pid!,
        bookUid: item.links.book ? UID_SCHEMA.books.toUid(item.links.book) : undefined,
        daysElapsed: calDaysElapsed(new Date(item.data.startAt)),
        daysLeft: calDaysLeft(new Date(item.data.dueAt)),
    };

    return map;
};

export type TargetProgress = {

    targetUid: string;
    /** Items on the page range: fixed at creation, updated if the pages are analysed again. */
    total: number;
    /** Of those, learned (medium or high). */
    learned: number;
    /** Items learned per day in this target, averaged over the last 7 days. */
    pacePerDay: number;
    /** (total − learned) ÷ days left; 0 when done. */
    neededPerDay: number;
    status: TargetStatus;
}

function calDaysElapsed(date: Date): number {
    return Math.max(
        0,
        Math.floor(
            (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24)
        )
    );
}
function calDaysLeft(date: Date): number {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const target = new Date(date);
    target.setHours(0, 0, 0, 0);

    return Math.max(
        0,
        Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    );
}