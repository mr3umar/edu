import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';

export type KnowledgeTopicE = {
    pk: ItemPK;
    data: {
        subjectKey: string;
        name: string;
        summary?: string;
        keyTakeaways?: string[];
        translated?: {
            [key: string]: {
                name: string;
                description: string;
            }
        }
        order?: number;
        sectionIndexes: number[];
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
    id: string;
};

export const mapKnowledgeTopic = (item: KnowledgeTopicE) => {

    const map: KnowledgeTopicM = {
        ...item.data,
        ...item.meta,
        uid: UID_SCHEMA.knowledgeTopics.toUid(item.pk),
        id: item.pk.id,
    };

    return map;
};
