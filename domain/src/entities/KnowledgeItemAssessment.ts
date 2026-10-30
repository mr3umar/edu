import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';

export type KnowledgeItemAssessmentE = {
    pk: ItemPK;
    data: {
        knowledgeItemUid: string;
        level: 'low' | 'medium' | 'high';
        justification: string
    };
    meta: MetaData
    links: {};
    childs: {}
};

export enum KnowledgeItemAssessmentLinkKeys {
}

export enum KnowledgeItemAssessmentChildsKeys {
}

export type KnowledgeItemAssessmentM = KnowledgeItemAssessmentE['data'] & KnowledgeItemAssessmentE['meta'] & {
    uid: string;
    knowledgeUid: string;
    score: number;
    // pageUids: [];
};

export const mapKnowledgeItemAssessment = (item: KnowledgeItemAssessmentE) => {
    const [knowledgeUid] = item.data.knowledgeItemUid.split("/")
    
    const map: KnowledgeItemAssessmentM = {
        ...item.data,
        ...item.meta,
        uid: UID_SCHEMA.assessmentItems.toUid(item.pk),
        knowledgeUid,
        score: calculateLevelToScore(item.data.level),
    };

    return map;
};

export const calculateLevelToScore = (level: KnowledgeItemAssessmentE["data"]["level"]) => {
    return level == "high" ? 3 : level == "medium" ? 2 : level == "low" ? 1 : 0
}
   