// import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
// import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
// import { DATA_SCHEMA, UID_SCHEMA } from '../../config.js';
// import { BookChildsKeys, BookE } from '../../entities/Book.js';
// import { Def, serviceName } from './def.js';
// import { PageE } from '../../entities/Page.js';
// import { ConceptE } from '../../entities/Concept.js';
// import { TermE } from '../../entities/Term.js';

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
//     createBaseService<Def>(serviceName, ["knowledgeUid", "subjectKey", "id", "definition"], async (params, scope, errorout, warn) => {
//         const data: TermE['data'] = {
//             subjectKey: params.subjectKey,
//             term: params.term,
//             definition: params.definition,
//             pageIndexes: params.pageIndexes,
//         };

//         const parentPk = UID_SCHEMA.knowledges.generate().pk
//         parentPk.id = params.knowledgeUid

//         const {pk} = UID_SCHEMA.terms.generate(parentPk)
//         pk.id = params.id

//         console.log(`creating a new term in ${params.subjectKey}`)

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
