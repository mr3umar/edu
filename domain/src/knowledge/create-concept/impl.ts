// import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
// import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
// import { DATA_SCHEMA, UID_SCHEMA } from '../../config.js';
// import { BookChildsKeys, BookE } from '../../entities/Book.js';
// import { Def, serviceName } from './def.js';
// import { PageE } from '../../entities/Page.js';
// import { ConceptE } from '../../entities/Concept.js';

// export const createService = (
//     context: {},
//     depends: {
//         tajData: {
//             getLinks: Service<GetLinks>;
//             getLinkedItems: Service<GetLinkedItems>;
//             createItem: Service<CreateItem>;
//             link: Service<Link>;
//         };
//     },
// ) =>
//     createBaseService<Def>(serviceName, ["knowledgeUid", "subjectKey", "title", "summary", "id", "dependsOn"], async (params, scope, errorout, warn) => {
//         const data: ConceptE['data'] = {
//             subjectKey: params.subjectKey,
//             title: params.title,
//             summary: params.summary,
//             dependsOn: params.dependsOn,
//             relatedTerms: params.relatedTerms,
//             pageIndexes: params.pageIndexes,
//         };

//         const parentPk = UID_SCHEMA.knowledges.generate().pk
//         parentPk.id = params.knowledgeUid

//         const {pk} = UID_SCHEMA.concepts.generate(parentPk)
//         pk.id = params.id

//         console.log(`creating a new concept in ${params.subjectKey}`)

//         await depends.tajData.createItem(
//             {
//                 pk,
//                 data,
//             },
//             scope,
//         );
        
//         return {
//             uid: `${params.subjectKey}/${params.id}`,
//         };
//     });
