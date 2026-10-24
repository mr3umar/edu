// import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
// import { CreateItem, DeleteItem, GetItem, Link, UpdateItem } from '@dija/taj-data-services';
// import { UID_SCHEMA } from '../../config.js';
// import { TermE } from '../../entities/Term.js';
// import { Def, serviceName } from './def.js';
// import { ConceptE } from '../../entities/Concept.js';

// export const createService = (
//     context: {},
//     depends: {
//         tajData: {
//             updateItem: Service<UpdateItem>;
//             link: Service<Link>;
//             getItem: Service<GetItem>;
//             deleteItem: Service<DeleteItem>;
//             createItem: Service<CreateItem>;
//         };
//     },
// ) =>
//     createBaseService<Def>(serviceName, ["uid"], async (params, scope, errorout, warn) => {
//         const props: Partial<ConceptE['data']> = {};
//         if (params.summary !== undefined) {
//             props.summary = params.summary;
//         }
//         if (params.relatedTerms !== undefined) {
//             props.relatedTerms = params.relatedTerms;
//         }
//         if (params.pageIndexes !== undefined) {
//             props.pageIndexes = params.pageIndexes;
//         }
//         if(Object.keys(props).length === 0){ 
//             throw errorout({
//                 code: 'NoChanges'
//             })
//         }


//         await depends.tajData.updateItem(
//             {
//                 pk: UID_SCHEMA.concepts.parse(params.uid),
//                 props,
//             },
//             scope,
//         );

//         return {
//             success: true
//         }
//     });
