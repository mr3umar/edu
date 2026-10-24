import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';
import { KnowledgeItemAssessmentE, KnowledgeItemAssessmentM, mapKnowledgeItemAssessment } from './KnowledgeItemAssessment.js';

export type KnowledgeAssessmentE = {
    pk: ItemPK;
    data: {

    };
    meta: MetaData
    links: {
    };
    childs: {
        // terms: TermAssessmentE[];
        // concepts: ConceptAssessmentE[];
        items: KnowledgeItemAssessmentE[];
    }
};

export enum KnowledgeAssessmentLinkKeys {
}

export enum KnowledgeAssessmentChildsKeys {
    terms = 'terms',
    concepts = 'concepts',
    items = 'items',
}


export type KnowledgeAssessmentM = KnowledgeAssessmentE['data'] & KnowledgeAssessmentE['meta'] & {
    uid: string;
    // terms: TermAssessmentM[];
    // concepts: ConceptAssessmentM[];
    items: KnowledgeItemAssessmentM[];
};

export const mapKnowledgeAssessment = (item: KnowledgeAssessmentE) => {

    // const terms = (item.childs?.terms ?? []).map(mapTermAssessment)
    // const concepts = (item.childs?.concepts ?? []).map(mapConceptAssessment)
    const items = (item.childs?.items ?? []).map(mapKnowledgeItemAssessment)
    
    const map: KnowledgeAssessmentM = {
        ...item.data,
        ...item.meta,
        uid: UID_SCHEMA.knowledgeAssessments.toUid(item.pk),
        // terms,
        // concepts,
        items,
    };

    return map;
};
