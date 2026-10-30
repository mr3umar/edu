import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';

export type KnowledgeItemE = {
    pk: ItemPK;
    data: {
        subjectKey: string;
        topicId?: string;
        type: KnowledgeItemType;
        name: string;
        description: string;
        importance: 'core' | 'important' | 'supporting' | 'incidental';
        translated?: {
            [key: string]: {
                name: string;
                description: string;
            }
        }
        // dependsOn: string[]
        pageIndexes?: number[]
    } & KnowledgeItemData;
    meta: MetaData
    links: {
    };
    childs: {
    }
};

export enum KnowledgeItemLinkKeys {

}

export enum KnowledgeItemChildsKeys {
}

export type KnowledgeItemM = KnowledgeItemE['data'] & KnowledgeItemE['meta'] & {
    uid: string;
    topicUid: string;
    resourceUid: string;
};

export const mapKnowledgeItem = (item: KnowledgeItemE) => {
    const map: KnowledgeItemM = {
        ...item.data,
        ...item.meta,
        uid: UID_SCHEMA.knowledgeItems.toUid(item.pk),
        topicUid: `${item.pk.parent?.id}/${item.data.topicId!}`,
        resourceUid: `${item.pk.parent?.id}`,
    };

    return map;
};


export type KnowledgeItemType = 'term' | 'concept' | 'formula' | 'rule' | 'skill';

/**
 * Type-specific content of an item. Only `data` differs by type; everything the
 * lists and filters use is on the item itself.
 */
type KnowledgeItemData = {
    type: 'term';
} | {
    type: 'concept';
    // dependsOn?: string[];
    // relatedItems?: string[];
} | {
    type: 'formula';
    /** MathML, or plain text when it has no maths markup. */
    expression?: string;
} | {
    type: 'rule';
    statement?: string;
    example?: string;
} | {
    type: 'skill';
    steps?: string[];
};