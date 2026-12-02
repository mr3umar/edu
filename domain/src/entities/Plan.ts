import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';
import { KnowledgeItemE, KnowledgeItemM, mapKnowledgeItem } from './KnowledgeItem.js';
import { KnowledgeTopicE, KnowledgeTopicM, mapKnowledgeTopic } from './KnowledgeTopic.js';


export type KnowledgeE = {
    pk: ItemPK;
    data: {
        
        name: string;
        
  appleProductId?: string;
  googleProductId?: string;
  billingPeriod: "month" | "year";
  aiCreditLimit: number;

        
          /** Subscription price in the smallest currency unit, e.g. halalas or cents. */
          price: number;
          currency: string;
        
          /** Usage period duration, independent of the store's billing dates. */
          usagePeriodDays: number;
        

    };
    meta: MetaData
    links: {
        user: ItemPK
        plan: ItemPK
    };
    childs: {
        // terms: TermE[];
        // concepts: ConceptE[];
        
        // topics: KnowledgeTopicE[];
        // items: KnowledgeItemE[];
    }
};

export enum KnowledgeLinkKeys {
}

export enum KnowledgeChildsKeys {
    // terms = 'terms',
    // concepts = 'concepts',
    // topics = 'topics',
    // items = 'items',
}


export type KnowledgeM = KnowledgeE['data'] & KnowledgeE['meta'] & {
    uid: string;
    // terms: TermM[];
    // concepts: ConceptM[];
    // topics: KnowledgeTopicM[];
    // items: KnowledgeItemM[];
};

export const mapKnowledge = (item: KnowledgeE) => {

    // const terms = (item.childs?.terms ?? []).map(mapTerm)
    // const concepts = (item.childs?.concepts ?? []).map(mapConcept)
    // const topics = (item.childs?.topics ?? []).map(mapKnowledgeTopic)
    // const items = (item.childs?.items ?? []).map(mapKnowledgeItem)

    const map: KnowledgeM = {
        ...item.data,
        ...item.meta,
        uid: UID_SCHEMA.knowledges.toUid(item.pk),
        // terms,
        // concepts, 
        // topics,
        // items,
    };

    return map;
};
