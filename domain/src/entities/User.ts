import { ItemPK, MetaData } from '@dija/taj-data-services';
import { DATA_SCHEMA, UID_SCHEMA } from '../config.js';
import { DateTime } from '../types.js';

export type UserE = {
    pk: ItemPK;
    data: {
        name?: string;
        gender?: 'm' | 'f';
        /**
         * format YYYY
         */
        birthdYear?: string;
        preferedLang?: 'ar' | 'en';


        usageAnchorAt?: DateTime;

        booksState?: {[bookUid: string]: {
            lastReadPosition?: {
                pageIndex: number;
                at: DateTime
            }
        }}
    };
    meta: MetaData
    links: {
        email?: ItemPK;
        additionalProfiles?: ItemPK[]
        mainUser?: ItemPK
    };
    childs: {
    };
};


export enum UserLinkKeys {
    email = 'email',
    mainUser = "mainUser" 
}

export enum UserChildsKeys {
}


export type UserM = UserE['data'] & UserE['meta'] & {
    uid: string;
    email?: string;
    mainUser?: string;
    additionalProfileUids?: string[];
    usageAnchorAt: string;
};

export const mapUser = (item: UserE) => {
    

    const map: UserM = {
        ...item.data,
        uid: UID_SCHEMA.users.toUid(item.pk),
        email: item.links?.email ? item.links?.email.id : undefined,
        mainUser: item.links?.mainUser ? item.links?.mainUser.id : undefined,
        additionalProfileUids: Object.values(item.links)
            .filter(link => (link as ItemPK).cid == DATA_SCHEMA.collections.users && (link as ItemPK).id != item.links?.mainUser?.id)
            .map(link => UID_SCHEMA.users.toUid(link as ItemPK)),
        usageAnchorAt: item.data.usageAnchorAt ?? item.meta.createdAt!
    };

    return map;
};
