// import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
// import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
// import { DATA_SCHEMA, UID_SCHEMA } from '../../config.js';
// import { BookChildsKeys, BookE } from '../../entities/Book.js';
// import { Def, serviceName } from './def.js';
// import { PageE } from '../../entities/Page.js';
// import { ConceptE } from '../../entities/Concept.js';
// import { ConceptAssessmentE } from '../../entities/ConceptAssessment.js';
// import { GetKnowledge } from '../../knowledge/index.js';

// export const createService = (
//     context: {},
//     depends: {
//         tajData: {
//             getLinks: Service<GetLinks>;
//             getLinkedItems: Service<GetLinkedItems>;
//             createItem: Service<CreateItem>;
//             link: Service<Link>;
//         };
//         getKnowledge: Service<GetKnowledge>;
//     },
// ) =>
//     createBaseService<Def>(serviceName, ["conceptUid", "level", "justification", "userUid"], async (params, scope, errorout, warn) => {
        
//         const [knowldgeUid, conceptId] = params.conceptUid.split("/")
//         const knowledge = (await depends.getKnowledge({
//             uid: knowldgeUid
//         }, {
//             ...scope,
//             cache: {
//                     key: `knowldge-${knowldgeUid}`,
//                     ttl: 1000 * 60 * 1,
//             },
//         })).data.item

//         const concept = knowledge.concepts.find(c => c.uid == params.conceptUid)

//         if(!concept){
//             throw errorout({
//                 code: 'NotFound'
//             })
//         }
            

//             const data: ConceptAssessmentE['data'] = {
//                 conceptUid: params.conceptUid,
//                 level: params.level,
//                 justification: params.justification,
//             };

//             const parentPk  = UID_SCHEMA.knowledgeAssessments.generate().pk
//             parentPk.pid    = params.userUid
//             parentPk.id     = concept.subjectKey

//             const {pk, uid} = UID_SCHEMA.conceptAssessments.generate(parentPk)

//             console.log(`creating a new term assessment uid: ${uid}`)
            
//             await depends.tajData.createItem(
//                 {
//                     pk,
//                     data,
//                 },
//                 scope,
//             );
        
//         return {
//             uid,
//         };
//     });
