// import { ItemPK, MetaData } from '@dija/taj-data-services';
// import { UID_SCHEMA } from '../config.js';

// export type ConceptE = {
//     pk: ItemPK;
//     data: {
//         subjectKey: string;
//         title: string;
//         summary: string;
//         dependsOn: string[]
//         relatedTerms: string[]
//         pageIndexes?: number[]
//     };
//     meta: MetaData
//     links: {
//     };
//     childs: {
//     }
// };

// export enum ConceptLinkKeys {

// }

// export enum ConceptChildsKeys {
// }

// export type ConceptM = ConceptE['data'] & ConceptE['meta'] & {
//     uid: string;
//     // pageUids: [];
// };

// export const mapConcept = (item: ConceptE) => {
//     const map: ConceptM = {
//         ...item.data,
//         uid: UID_SCHEMA.concepts.toUid(item.pk),
//     };

//     return map;
// };
