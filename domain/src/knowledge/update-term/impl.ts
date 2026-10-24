// import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
// import { CreateItem, DeleteItem, GetItem, Link, UpdateItem } from '@dija/taj-data-services';
// import { UID_SCHEMA } from '../../config.js';
// import { TermE } from '../../entities/Term.js';
// import { Def, serviceName } from './def.js';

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
//         const props: Partial<TermE['data']> = {};
//         if (params.definition !== undefined) {
//             props.definition = params.definition;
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
//                 pk: UID_SCHEMA.terms.parse(params.uid),
//                 props,
//             },
//             scope,
//         );

//         return {
//             success: true
//         }
//     });
