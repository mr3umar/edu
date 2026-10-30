import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { CreateItem } from 'taj-data-services';
import { UID_SCHEMA } from '../../config.js';
import { PracticeE } from '../../entities/Practice.js';
import { GetKnowledge } from '../../knowledge/index.js';
import { GetPractice } from '../../practices/index.js';
import { Def, serviceName } from './def.js';
import { GetKnowledgeAssessment } from '../../assessments/index.js';
import { ListBooks } from '../../books/index.js';
import { notEmpty } from '../../functions/not-empty.js';
import { isServiceError } from '../../types.js';
import { GenerateFlashcardsInput, GenerateQuizInput } from '../../entities/Task.js';
import { CreateTaskGroup } from '../../task-groups/index.js';
import { CreateTask, StartTask } from '../../tasks/index.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            createItem: Service<CreateItem>;
        };
        getPractice: Service<GetPractice>;
        getKnowledge: Service<GetKnowledge>;
        getKnowledgeAssessment: Service<GetKnowledgeAssessment>;
        listBooks: Service<ListBooks>;
        createTaskGroup: Service<CreateTaskGroup>;
        createTask: Service<CreateTask>;
        startTask: Service<StartTask>;
    },
) =>
    createBaseService<Def>(serviceName, ["userUid", "focus", "scope", "language", "timeZone", "count"], async (params, scope, errorout, warn) => {

        let knowledgeItemUids = params.scope!.knowledgeItemUids
        if(!knowledgeItemUids) {

            let resourceUids = []
            if(params.scope?.resourceUid) {
                resourceUids.push(params.scope?.resourceUid)
            }
            else {
                resourceUids = (await depends.listBooks({userUid: params.userUid}, scope)).data.items.map(it => it.uid)
            }
            
            knowledgeItemUids = (await Promise.all(resourceUids.map(async resourceUid => {
                try {

                    const [knowledgeRes, assessmentRes] = await Promise.all([
                        depends.getKnowledge({uid: resourceUid}, scope),
                        depends.getKnowledgeAssessment({uid: resourceUid}, scope)
                        .catch(err => {
                            if(isServiceError<GetKnowledgeAssessment>(err) && err.result.error?.code == "NotFound") {
                                return
                            }
                            throw err
                        }),
                    ])

                    return knowledgeRes.data.item.items
                    .map(it => {
                        const itemAssessment = assessmentRes?.data.item.aggItems.find(ai => ai.knowledgeItemUid == it.uid)
                        return {
                            item: it,
                            assessment: itemAssessment
                        }
                    })
                    .filter(obj => {
                        if(params.focus == "all") return true;
                        if(params.focus == "learned") return obj.assessment?.level == "high" || obj.assessment?.level == "medium";
                        if(params.focus == "weak") return obj.assessment?.level == "low" || obj.assessment?.level == "medium";
                    })
                    .filter(obj => {
                        const pageIndexes = obj.item.pageIndexes;
                        if (params.scope?.fromPageIndex != null &&
                            !pageIndexes?.some(pi => pi >= params.scope!.fromPageIndex!)) {
                            return false;
                        }
                        if (params.scope?.toPageIndex != null &&
                            !pageIndexes?.some(pi => pi <= params.scope!.toPageIndex!)) {
                            return false;
                        }
                        return true;
                    })
                    .filter(obj => {
                        if (params.scope?.subjectKey != null &&
                            params.scope?.subjectKey != obj.item.subjectKey) {
                            return false;
                        }
                        return true;
                    })
                    .filter(obj => {
                        if (params.scope?.topicUid != null &&
                            params.scope?.topicUid != obj.item.topicUid) {
                            return false;
                        }
                        return true;
                    })
                }
                catch(err: any) {
                    if(isServiceError<GetKnowledge>(err) && err.result.error?.code == "NotFound") {
                        return
                    }
                    throw err
                }
            })))
            .filter(notEmpty)
            .flat()
            .sort((a, b) => (a.assessment?.score ?? 0) - (b.assessment?.score ?? 0))
            .map(it => it.item.uid)
        }

        if(knowledgeItemUids.length == 0) {
            throw errorout({
                code: 'NoItems'
            })
        }

        const data: PracticeE['data'] = {
            kind: 'quiz',
            scope: params.scope,
            focus: params.focus,
            count: params.count ?? 20,
            language: params.language,
            timeZone: params.timeZone,
            status: 'preparing', 
            knowledgeItemUids,
        };

        const {pk} = UID_SCHEMA.practices.generate()
        pk.pid = params.userUid;

        await depends.tajData.createItem(
            {
                pk,
                data,
            },
            scope,
        );

        const uid = UID_SCHEMA.practices.toUid(pk)
        const input: GenerateQuizInput = {
                practiceUid: uid,
        }
        const taskGroupUid = (await depends.createTaskGroup({
        }, scope)).data.uid
        const taskRes = (await depends.createTask({
                taskGroupUid,
                type: 'generate-quiz',
                when: "immediate",
                input,
        }, scope)).data
        await depends.startTask({
                taskUid: taskRes.uid
        }, scope)
        
        const item = (await depends.getPractice({uid}, scope)).data.item
        
        return {
            item
        };
    });
