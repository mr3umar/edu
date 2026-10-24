// import { ItemPK, MetaData } from '@dija/taj-data-services';
// import { UID_SCHEMA } from '../config.js';

// export type ConceptAssessmentE = {
//     pk: ItemPK;
//     data: {
//         conceptUid: string;
//         level: 'low' | 'medium' | 'high';
//         justification: string
//     };
//     meta: MetaData
//     links: {
//     };
//     childs: {
//     }
// };

// export enum ConceptAssessmentLinkKeys {
// }

// export enum ConceptAssessmentChildsKeys {
// }

// export type ConceptAssessmentM = ConceptAssessmentE['data'] & ConceptAssessmentE['meta'] & {
//     uid: string;
//     score: number;
//     knowledgeUid: string;
// };

// export const mapConceptAssessment = (item: ConceptAssessmentE) => {
//     const [knowledgeUid] = item.data.conceptUid.split("/")


//     const map: ConceptAssessmentM = {
//         ...item.data,
//         uid: UID_SCHEMA.conceptAssessments.toUid(item.pk),
//         knowledgeUid,
//         score: item.data.level == "high" ? 3 : item.data.level == "medium" ? 2 : item.data.level == "low" ? 1 : 0
//     };

//     return map;
// };