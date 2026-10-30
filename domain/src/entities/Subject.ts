import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';

export type SubjectE = {
    pk: ItemPK;
    data: {
        uid: string;
        key: string;
        name?: {
            [key: string]: string
        }
        color: string;
        tints: {
            "light": {
              "tint": string,
              "ink": string
            },
            "dark": {
              "tint": string
              "ink": string
            }
          };
        icon?: string;
        order: number;
    };
    meta: MetaData
    links: {
    };
    childs: {
    }
};

export enum SubjectLinkKeys {
}

export enum SubjectChildsKeys {
}


export type SubjectM = SubjectE['data'] & SubjectE['meta'] & {
    uid: string;
};

export const mapSubject = (item: SubjectE) => {


    const map: SubjectM = {
        ...item.data,
        ...item.meta,
        uid: item.data.key,
    };

    return map;
};
