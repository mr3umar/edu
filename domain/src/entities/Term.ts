// import { ItemPK, MetaData } from '@dija/taj-data-services';
// import { UID_SCHEMA } from '../config.js';

// export type TermE = {
//     pk: ItemPK;
//     data: {
//         subjectKey: string;
//         term: string;
//         definition: string
//         pageIndexes?: number[]

//     };
//     meta: MetaData
//     links: {
//     };
//     childs: {
//     }
// };

// export enum TermLinkKeys {
// }

// export enum TermChildsKeys {
// }

// export type TermM = TermE['data'] & TermE['meta'] & {
//     uid: string;
// };

// export const mapTerm = (item: TermE) => {
//     const map: TermM = {
//         ...item.data,
//         uid: UID_SCHEMA.terms.toUid(item.pk),
//     };

//     return map;
// };
