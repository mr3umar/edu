import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';
import { KnowledgeItemE, KnowledgeItemM, mapKnowledgeItem } from './KnowledgeItem.js';
import { KnowledgeTopicE, KnowledgeTopicM, mapKnowledgeTopic } from './KnowledgeTopic.js';

export type KnowledgeE = {
    pk: ItemPK;
    data: {
            resourceType: 'book' | 'image'

    };
    meta: MetaData
    links: {};
    childs: {
        // terms: TermE[];
        // concepts: ConceptE[];
        
        topics: KnowledgeTopicE[];
        items: KnowledgeItemE[];
    }
};

export enum KnowledgeLinkKeys {
}

export enum KnowledgeChildsKeys {
    // terms = 'terms',
    // concepts = 'concepts',
    topics = 'topics',
    items = 'items',
}


export type KnowledgeM = KnowledgeE['data'] & KnowledgeE['meta'] & {
    uid: string;
    // terms: TermM[];
    // concepts: ConceptM[];
    topics: KnowledgeTopicM[];
    items: KnowledgeItemM[];
};

export const mapKnowledge = (item: KnowledgeE) => {

    // const terms = (item.childs?.terms ?? []).map(mapTerm)
    // const concepts = (item.childs?.concepts ?? []).map(mapConcept)
    const items = (item.childs?.items ?? []).map(mapKnowledgeItem)
    const topics = (item.childs?.topics ?? []).map(mapKnowledgeTopic)

    const map: KnowledgeM = {
        ...item.data,
        ...item.meta,
        uid: UID_SCHEMA.knowledges.toUid(item.pk),
        // terms,
        // concepts, 
        topics,
        items,
    };

    return map;
};
