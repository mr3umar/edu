// import { ItemPK, MetaData } from '@dija/taj-data-services';
// import { UID_SCHEMA } from '../config.js';

// export type TermAssessmentE = {
//     pk: ItemPK;
//     data: {
//         termUid: string;
//         level: 'low' | 'medium' | 'high';
//         justification: string
//     };
//     meta: MetaData
//     links: {};
//     childs: {}
// };

// export enum TermAssessmentLinkKeys {
// }

// export enum TermAssessmentChildsKeys {
// }

// export type TermAssessmentM = TermAssessmentE['data'] & TermAssessmentE['meta'] & {
//     uid: string;
//     knowledgeUid: string;
//     // pageUids: [];
// };

// export const mapTermAssessment = (item: TermAssessmentE) => {
//     const [knowledgeUid] = item.data.termUid.split("/")

//     const map: TermAssessmentM = {
//         ...item.data,
//         uid: UID_SCHEMA.termAssessments.toUid(item.pk),
//         knowledgeUid,
//     };

//     return map;
// };
