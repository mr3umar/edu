import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';
import { calculateLevelToScore, KnowledgeItemAssessmentE, KnowledgeItemAssessmentM, mapKnowledgeItemAssessment } from './KnowledgeItemAssessment.js';
import { groupBy } from '../functions/group-by.js';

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
    aggItems: KnowledgeItemAssessmentM[];
};

export const mapKnowledgeAssessment = (item: KnowledgeAssessmentE) => {

    // const terms = (item.childs?.terms ?? []).map(mapTermAssessment)
    // const concepts = (item.childs?.concepts ?? []).map(mapConceptAssessment)
    const items = (item.childs?.items ?? []).map(mapKnowledgeItemAssessment)
    


    const byKnowledgeItemUid = groupBy(items, it => it.knowledgeItemUid)
    const aggItems = Object.keys(byKnowledgeItemUid).map(knowledgeItemUid => {
        
        const as = items.findLast(ta => ta.knowledgeItemUid == knowledgeItemUid)!
        let level = as.level
        if(level == "low" && items.find(a => a.level == "high" || a.level == "medium")) {
            level = "medium"
        }
        return {
            ...as,
            level,
            score: calculateLevelToScore(level),
        }
    })

    const map: KnowledgeAssessmentM = {
        ...item.data,
        ...item.meta,
        uid: UID_SCHEMA.knowledgeAssessments.toUid(item.pk),
        // terms,
        // concepts,
        items,
        aggItems,
    };

    return map;
};
