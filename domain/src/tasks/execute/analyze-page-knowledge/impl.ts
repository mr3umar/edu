import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import { GetBook } from '../../../books/index.js';
import { UID_SCHEMA } from '../../../config.js';
import { Context } from '../../../context.js';
import { KnowledgeM } from '../../../entities/Knowledge.js';
import { PageId } from '../../../entities/Page.js';
import { AnalyzePageInput, AnalyzePageOutput, TaskM } from '../../../entities/Task.js';
import { OpenaiAnalyzeKnowledge, OpenaiMatchKnowledge } from '../../../openai/index.js';
import { isServiceError } from '../../../types.js';
import { CreateTask } from '../../create/index.js';
import { GetTask } from '../../get/index.js';
import { StartTask } from '../../start/index.js';
import { UpdateTask } from '../../update/index.js';
import { Def, serviceName } from './def.js';
import { UpdatePage } from '../../../pages/index.js';
import { CreateKnowledge, CreateKnowledgeItem, CreateKnowledgeTopic, GetKnowledge } from '../../../knowledge/index.js';
import { UpdateKnowledgeItem } from '../../../knowledge/update-item/index.js';
import { UpdateKnowledgeTopic } from '../../../knowledge/update-topic/index.js';


export const createService = (
        context: {
                getClientLanguage: Context.getClientLanguage
                sendToClient: Context.sendToClient
                        getPageImageBase64: Context.getPageImageBase64
        },
        depends: {
                tajData: {
                        getLinks: Service<GetLinks>;
                        getLinkedItems: Service<GetLinkedItems>;
                        createItem: Service<CreateItem>;
                        link: Service<Link>;
                };
                getTask: Service<GetTask>;
                createTask: Service<CreateTask>;
                startTask: Service<StartTask>;
                updateTask: Service<UpdateTask>;
                openaiAnalyzeKnowledge: Service<OpenaiAnalyzeKnowledge>;
                openaiMatchKnowledge: Service<OpenaiMatchKnowledge>;
                getBook: Service<GetBook>;
                getKnowledge: Service<GetKnowledge>;
                createKnowledge: Service<CreateKnowledge>;
                createKnowledgeTopic: Service<CreateKnowledgeTopic>;
                createKnowledgeItem: Service<CreateKnowledgeItem>;
                // createTerm: Service<CreateTerm>;
                // updateTerm: Service<UpdateTerm>;
                updateKnowledgeTopic: Service<UpdateKnowledgeTopic>;
                updateKnowledgeItem: Service<UpdateKnowledgeItem>;
                updatePage: Service<UpdatePage>;
        },
) =>
        createBaseService<Def>(serviceName, ["taskUid"], async (params, scope, errorout, warn) => {
                
                const {task, taskGroup} = (await depends.getTask({ uid: params.taskUid, include: ["taskGroup"] }, scope)).data
        
                const analysisPageTask = taskGroup?.tasks.find(t => t.type == "analyze-page") as TaskM<AnalyzePageInput, AnalyzePageOutput>
                const {bookUid, pageIndex} = PageId.parse(analysisPageTask.input!.pageUid)
                // const book = (await depends.getBook({uid: bookUid}, scope)).data.item
                // const page = book.pages.find(p => p.index == pageIndex)
                

                const pageContent = analysisPageTask.output!.parts.map(p => p.transformedText?.short ?? p.content).join("\n")
                const newKnowledge = (
                        await depends.openaiAnalyzeKnowledge({
                        taskUid: params.taskUid,
                        pageContent, 
                    }, scope)).data
                
                const output = {
                    knowledgeItems: newKnowledge.knowledgeItems,
                }


                let knowledge: KnowledgeM;
                try {
                    const {bookUid} = PageId.parse(analysisPageTask.input!.pageUid)
                    knowledge = (await depends.getKnowledge({ uid: bookUid }, scope)).data.item
                }
                catch(err: any) {
                    if(isServiceError<GetKnowledge>(err) && err.result.error?.code == "NotFound") {
                        const knowledgeUid = (await depends.createKnowledge({ resourceType: 'book', resourceUid: bookUid }, scope)).data.uid
                        knowledge = (await depends.getKnowledge({ uid: knowledgeUid }, scope)).data.item
                    }
                    else {
                        throw err
                    }
                }

                for(const term of newKnowledge.topics) {
                    const id = UID_SCHEMA.knowledgeTopics.generate().id
                    newKnowledge.knowledgeItems.forEach(c => {
                        c.topicId = id
                    })
                    term.id = id
                }
                for(const concept of newKnowledge.knowledgeItems) {
                    const id = UID_SCHEMA.knowledgeItems.generate().id
                    concept.id = id
                }


                const matchRes = knowledge.topics.length > 0 || knowledge.items.length > 0 ? (
                    await depends.openaiMatchKnowledge({
                    taskUid: params.taskUid,
                    existingKnowledge: knowledge, 
                    newKnowledge: newKnowledge, 
                }, scope)).data : undefined
            

                for(const topic of newKnowledge.topics) {
                    const match = matchRes?.topics.find(t => t.id == topic.id)
                    if(matchRes && !match) {
                        console.warn(`Cannot find match object for topic id ${topic.id}`)
                    }

                    if(match?.matchId) {
                        const existing = knowledge.topics.find(t => t.uid.split("/")[1] == match.matchId)
                        // term!.matchesTo = match?.matchId

                        await depends.updateKnowledgeTopic({
                            uid: existing!.uid,
                            // pageIndexes: [...new Set([...(existing?.pageIndexes ?? []), pageIndex])],
                        }, scope)

                        newKnowledge.knowledgeItems.forEach(c => {
                            c.topicId = existing!.uid.split("/")[1]
                        })
                    }
                    else {
                        await depends.createKnowledgeTopic({
                            knowledgeUid: knowledge.uid,
                            subjectKey: topic.subjectKey,
                            id: topic.id,
                            name: topic.name,
                            summary: topic.summary,
                            sectionIndexes: [],
                        }, scope)
                    }
                }
                for(const term of newKnowledge.knowledgeItems) {
                    const match = matchRes?.knowledgeItems.find(t => t.id == term.id)
                    if(matchRes && !match) {
                        console.warn(`Cannot find match object for knowledge item id ${term.id}`)
                    }

                    if(match?.matchId) {
                        const existing = knowledge.items.find(t => t.uid.split("/")[1] == match.matchId)
                        // term!.matchesTo = match?.matchId

                        await depends.updateKnowledgeItem({
                            uid: existing!.uid,
                            pageReferences: [...new Set([...(existing?.pageReferences ?? []).map(r => r.pageIndex), pageIndex])].map(i => ({pageIndex: i})),
                        }, scope)
                    }
                    else {
                        await depends.createKnowledgeItem({
                            knowledgeUid: knowledge.uid,
                            // subjectKey: term.subjectKey,
                            topicId: term.topicId,
                            type: term.type,
                            id: term.id,
                            name: term.name,
                            // description: term.description,
                            importance: term.importance,
                            pageReferences: [{pageIndex}],
                        }, scope)
                    }
                }

                // for(const concept of newKnowledge.concepts) {
                //     const match = matchRes.concepts.find(t => t.id == concept.id)
                //     if(!match) {
                //         console.warn(`Cannot find match object for concept id ${concept.id}`)
                //     }

                //     if(match?.matchId) {
                //         const existingConcept = knowledge.concepts.find(t => t.uid.split("/")[1] == match.matchId)
                //         concept!.matchesTo = match?.matchId

                //         await depends.updateConcept({
                //             uid: existingConcept!.uid,
                //             pageIndexes: [...(existingConcept?.pageIndexes ?? []), pageIndex],
                //             relatedTerms: [...(existingConcept?.relatedTerms ?? []), ...(concept.relatedTerms ?? [])],
                //         }, scope)
                //     }
                //     else {

                //         await depends.createConcept({
                //             knowledgeUid: knowledge.uid,
                //             subjectKey: concept.subjectKey,
                //             id: concept.id,
                //             title: concept.title,
                //             summary: concept.summary,
                //             dependsOn: concept.dependsOn,
                //             relatedTerms: concept.relatedTerms,
                //             pageIndexes: [pageIndex],
                //         }, scope)
                //     }
                // }

                await depends.updateTask({
                        uid: params.taskUid,
                        status: "completed",
                        output,
                }, scope)

                return {
                };
        });

