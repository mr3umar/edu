import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';

export type KnowledgeTopicE = {
    pk: ItemPK;
    data: {
        subjectKey: string;
        name: string;
        description: string;
        translated?: {
            [key: string]: {
                name: string;
                description: string;
            }
        }
        order?: number;
        pageIndexes?: number[]
    };
    meta: MetaData
    links: {
    };
    childs: {
    }
};

export enum KnowledgeTopicLinkKeys {
}

export enum KnowledgeTopicChildsKeys {
    // terms = 'terms',
    // concepts = 'concepts',
}


export type KnowledgeTopicM = KnowledgeTopicE['data'] & KnowledgeTopicE['meta'] & {
    uid: string;
};

export const mapKnowledgeTopic = (item: KnowledgeTopicE) => {


    const map: KnowledgeTopicM = {
        ...item.data,
        ...item.meta,
        uid: UID_SCHEMA.knowledgeTopics.toUid(item.pk),
    };

    return map;
};
