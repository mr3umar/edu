import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';
import { DateTime, TimeZone } from '../types.js';

export type TargetDurationUnit = 'day' | 'week' | 'month';
export type TargetStatus = 'ahead' | 'onTrack' | 'behind' | 'overdue' | 'done';

export type TargetE = {
    pk: ItemPK;
    data: {
        title?: string;
        scope: TargetScope;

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
        knowledgeItemUids: string[];
    };
    meta: MetaData
    links: {
    };
    childs: {
    };
};


export enum TargetLinkKeys {
}

export enum TargetChildsKeys {
}


export type TargetM = TargetE['data'] & TargetE['meta'] & {
    uid: string;
    userUid: string;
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
        daysElapsed: calDaysElapsed(new Date(item.data.startAt)),
        daysLeft: calDaysLeft(new Date(item.data.dueAt)),
    };

    return map;
};

export type TargetProgress = {

    targetUid: string;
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


// --- The scope -----------------------------------------------------------------------

// A book's part in the plan: some top-level sections, or a page range, or
// (neither) the whole book.
export type TargetBookScope = {
    bookUid: string;
    /** Top-level sections (their `index`). Not with a page range. */
    sectionIndexes?: number[];
    /** 0-based page positions, inclusive (today's target fromPageIndex/toPageIndex). */
    fromPageIndex?: number;
    toPageIndex?: number;
};

export type TargetScope = {
    /** The subject the plan is for: only its items count (a book can hold several). */
    subjectKey: string;
    /** One or more books. With several, each is whole (no sections or pages). */
    books: TargetBookScope[];
    /**
     * Only these topics' items; omitted: every item in the books' parts,
     * items without a topic included.
     */
    topicUids?: string[];
};