import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import { ExtractPdfBook, GetBookText } from '../../../book-text/index.js';
import { GenerateBookStructures, GetBook, UpdateBook } from '../../../books/index.js';
import { Context } from '../../../context.js';
import { PageId } from '../../../entities/Page.js';
import { AnalyzeBookTextStep1Input, AnalyzeBookTextStep1Output, TaskM } from '../../../entities/Task.js';
import { getUploadPythonPdfPath } from '../../../functions/get-upload-path.js';
import { processInBatches } from '../../../functions/process-in-batches.js';
import { GeminiAnalyzeBookText } from '../../../gemini/index.js';
import { UpdatePage } from '../../../pages/index.js';
import { AnalyzePdf } from '../../../python/index.js';
import { CreateSection, DeleteSection } from '../../../sections/index.js';
import { CreateTask } from '../../create/index.js';
import { GetTask } from '../../get/index.js';
import { StartTask } from '../../start/index.js';
import { UpdateTask } from '../../update/index.js';
import { Def, serviceName } from './def.js';
import { CreateKnowledge, CreateKnowledgeItem, CreateKnowledgeTopic, DeleteKnowledge } from '../../../knowledge/index.js';
import { UID_SCHEMA } from '../../../config.js';
import { notEmpty } from '../../../functions/not-empty.js';
import { OpenaiAnalyzeBookTextStep1, OpenaiAnalyzeBookTextStep2 } from '../../../openai/index.js';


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
                getBook: Service<GetBook>;
                getBookText: Service<GetBookText>;
                geminiAnalyzeBookText: Service<GeminiAnalyzeBookText>;
                openaiAnalyzeBookTextStep1: Service<OpenaiAnalyzeBookTextStep1>;
                openaiAnalyzeBookTextStep2: Service<OpenaiAnalyzeBookTextStep2>;
                updatePage: Service<UpdatePage>;
                extractPdfBook: Service<ExtractPdfBook>;
                analyzePdf: Service<AnalyzePdf>;
                updateBook: Service<UpdateBook>
                createSection: Service<CreateSection>;
                deleteSection: Service<DeleteSection>;
                createKnowledgeTopic: Service<CreateKnowledgeTopic>;
                createKnowledgeItem: Service<CreateKnowledgeItem>;
                deleteKnowledge: Service<DeleteKnowledge>;
                createKnowledge: Service<CreateKnowledge>;
        },
) =>
        createBaseService<Def>(serviceName, ["taskUid"], async (params, scope, errorout, warn) => {
                
                const task = (await depends.getTask({ uid: params.taskUid, include: ["taskGroup"] }, scope)).data.task as TaskM<AnalyzeBookTextStep1Input, AnalyzeBookTextStep1Output>
                const bookUid = task.input?.bookUid!
                const filePath = getUploadPythonPdfPath(bookUid)

                const book = (await depends.getBook({uid: bookUid}, scope)).data.item

                const pdfRes = (await depends.analyzePdf({path: filePath, include_fingerprint: true}, scope)).data
        
                await depends.updateBook({
                    uid: bookUid,
                    title: pdfRes.metadata.title ?? undefined,
                    pdfContentType: pdfRes.classification,
                    pageDir: pdfRes.page_direction,
                    pageDirSource: pdfRes.page_direction_source,
                    textDir: pdfRes.direction,
                    fingerprint: pdfRes.fingerprint ?? undefined,
                }, scope)
        
                await processInBatches(pdfRes.pages, 5, async (page) => {
                    await depends.updatePage({
                        uid: `${bookUid}/${page.page_index}`,
                        pdfContentType: page.type,
                        languages: page.language
                    }, scope)
                })
                
                await depends.extractPdfBook({
                    uid: bookUid,
                }, scope)

                const bookText = (await depends.getBookText({
                    uid: task.input?.bookUid!
                }, scope)).data.item

                // const output = (await depends.geminiAnalyzeBookText({
                //     taskUid: params.taskUid,
                //     pages: bookText.pages.map(p => ({
                //         pageIndex: p.index,
                //         text: p.text,
                //     })),
                // }, scope)).data.output
                const step1Output = (await depends.openaiAnalyzeBookTextStep1({
                    taskUid: params.taskUid,
                    pages: bookText.pages.map(p => ({
                        pageIndex: p.index,
                        text: p.text,
                    })),
                }, scope)).data.output

                if(step1Output.language || step1Output.bookTitle) {
                    await depends.updateBook({
                        uid: bookUid,
                        title: step1Output.bookTitle,
                        subtitle: step1Output.bookSubtitle,
                        language: step1Output.language,
                    }, scope)
                }
        
                // console.log(sectionNumbers, ">>>> sections")
        
                Promise.all(step1Output.sections.map(async (section, index) => {
                    await depends.createSection({
                        bookUid: bookUid,
                        sectionIndex: index,
                        parentSectionIndex: section.parentSectionIndex ?? undefined,
                        title: section.title,
                    }, scope)
                }))
                Promise.all(step1Output.pages.map(async (page) => {
                    if(!book.pages.find(p => p.index == page.pageIndex)) {
                        console.warn(`Trying to assign section index for non exisiting page ${bookUid}/${page.pageIndex}`)
                        return;
                    }
                    if(page.sectionIndex !== undefined) {
                        await depends.updatePage({
                            uid: PageId.toUid(bookUid, page.pageIndex),
                            sectionIndex: page.sectionIndex,
                        }, scope)
                    }
                    else {
                        console.warn(`No section for page: ${page.pageIndex}, bookUid: ${bookUid}`)
                    }
                }))
                Promise.all((book.sections ?? []).map(async section => {
                    if(section.index > step1Output.sections.length-1) {
                        await depends.deleteSection({uid: `${bookUid}/${section.index}`}, scope)
                    }
                }))

                const step2Output = (await depends.openaiAnalyzeBookTextStep2({
                    taskUid: params.taskUid,
                    pages: bookText.pages.map(p => ({
                        pageIndex: p.index,
                        text: p.text,
                    })),
                }, scope)).data.output

                try {
                    await depends.deleteKnowledge({
                        uid: bookUid
                    }, scope)
                }
                catch(err){}

                
                await depends.createKnowledge({ resourceType: 'book', resourceUid: bookUid }, scope)

                for(const topic of step2Output.topics) {
                    const topicId = UID_SCHEMA.knowledgeTopics.generate().id

                    const sectionIndexes = [... new Set(topic.knowledgeItems.map(it => {
                        return it.pageReferences.map(r => step1Output.pages.find(p => p.pageIndex == r.pageIndex)?.sectionIndex)
                    }).flat().filter(notEmpty))]

                    await depends.createKnowledgeTopic({
                        knowledgeUid: bookUid,
                        subjectKey: topic.subjectKey,
                        id: topicId,
                        name: topic.name,
                        summary: topic.summary,
                        keyTakeaways: topic.keyTakeaways,
                        sectionIndexes,
                    }, scope)

                    for(const term of topic.knowledgeItems) {
                        const itemId = UID_SCHEMA.knowledgeItems.generate().id
                        await depends.createKnowledgeItem({
                            knowledgeUid: bookUid,
                            topicId: topicId,
                            type: term.type,
                            id: itemId,
                            name: term.name,
                            // description: term.description,
                            importance: term.importance,
                            pageReferences: term.pageReferences,
                            difficulty: term.difficulty,
                            cognitiveLevel: term.cognitiveLevel,
                            learningObjectives: term.learningObjectives,
                            misconceptions: term.misconceptions,
                            presentation: term.presentation,
                        }, scope)
                    }
                }

                
                await depends.updateTask({
                        uid: params.taskUid,
                        status: "completed",
                        output: {
                            ...step1Output,
                            ...step2Output,
                        },
                }, scope)

                return {};
        });

