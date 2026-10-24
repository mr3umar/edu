// import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
// import { GetItem } from '@dija/taj-data-services';
// import { GetBook } from '../../books/index.js';
// import { PageId } from '../../entities/Page.js';
// import { AnalyzePageKnowledgeInput, AnalyzePageKnowledgeOutput, TaskM } from '../../entities/Task.js';
// import { GetTask } from '../../tasks/index.js';
// import { Def, serviceName } from './def.js';

// export const createService = (
//     context: {},
//     depends: {
//         tajData: {
//             getItem: Service<GetItem>;
//         };
//         getBook: Service<GetBook>;
//         getTask: Service<GetTask>;
//     },
// ) =>
//     createBaseService<Def>(serviceName, ['uid'], async (params, scope, errorout, warn) => {

//         const {bookUid, pageIndex} = PageId.parse(params.uid)
        
//         const book = (await depends.getBook({uid: bookUid}, scope)).data.item

//         const page = book.pages.find(p => p.uid == params.uid)

//         if(!page) {
//             throw errorout({
//                 code: 'NotFound',
//                 description: `Page with uid ${params.uid} not exists.`
//             })
//         }

//         if(!page.analysisTaskUid) {
//             throw errorout({
//                 code: 'NotFound'
//             })
//         }

//         const {task, taskGroup} = (await depends.getTask({uid: page.analysisTaskUid, include: ["taskGroup"]}, scope)).data
        
//         const knowledgeTask = taskGroup?.tasks.find(t => t.type == "analyze-page-knowledge") as TaskM<AnalyzePageKnowledgeInput, AnalyzePageKnowledgeOutput>

//         if(!knowledgeTask) {
//             throw errorout({
//                 code: 'NotFound'
//             })
//         }

//         return {
//             task: knowledgeTask,
//         }
//     });
