import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { GetItems, GetLinkedItems, Lock } from '@dija/taj-data-services';
import { GetKnowledgeAssessment, GetResourceAssessmentSummary } from '../../assessments/index.js';
import { GetBookText } from '../../book-text/index.js';
import { GetBook } from '../../books/index.js';
import { Context } from '../../context.js';
import { BookTextM } from '../../entities/BookText.js';
import { BookM, FlashcardsPractice, PracticeM, QuizPractice } from '../../entities/index.js';
import { KnowledgeM } from '../../entities/Knowledge.js';
import { KnowledgeAssessmentM } from '../../entities/KnowledgeAssessment.js';
import { KnowledgeItemM } from '../../entities/KnowledgeItem.js';
import { KnowledgeTopicM } from '../../entities/KnowledgeTopic.js';
import { AnalyzePageOutput, TaskM, TextStepsInput, TextStepsOutput, UploadedImageInput } from '../../entities/Task.js';
import { GetKnowledge } from '../../knowledge/index.js';
import { AnalyzePage, GetPageAnalysis, GetPageKnowledge } from '../../pages/index.js';
import { GetPractice } from '../../practices/index.js';
import { TEACHING_STRATEGIES } from '../../prompts/teaching-plan-4 - lines.js';
import { ListCoversationTaskGroups } from '../../task-groups/index.js';
import { isServiceError } from '../../types.js';
import { GetUpload } from '../../uploads/index.js';
import { GetUser } from '../../users/index.js';
import { Def, serviceName } from './def.js';
import { KnowledgeItemAssessmentM } from '../../entities/KnowledgeItemAssessment.js';

export const createService = (
    context: {
        getUserId: Context.GetUserId
        getProfileUid: Context.getProfileUid
        getPageImageBase64: Context.getPageImageBase64
        getUploadBase64: Context.getUploadBase64
        sendToClient: Context.sendToClient

    },
    depends: {
        tajData: {
            getItems: Service<GetItems>;
            getLinkedItems: Service<GetLinkedItems>;
            lock: Service<Lock>;
        };
        getBook: Service<GetBook>;
        getBookText: Service<GetBookText>;
        getPageAnalysis: Service<GetPageAnalysis>;
        getPageKnowledge: Service<GetPageKnowledge>;
        getResourceAssessmentSummary: Service<GetResourceAssessmentSummary>;
        getKnowledgeAssessment: Service<GetKnowledgeAssessment>;
        analyzePage: Service<AnalyzePage>;
        listCoversationTaskGroups: Service<ListCoversationTaskGroups>;
        getUpload: Service<GetUpload>;
        getUser: Service<GetUser>;
        getKnowledge: Service<GetKnowledge>;
        getPractice: Service<GetPractice>;
    },
) =>
    createBaseService<Def>(serviceName, ["conversationUid"], async (params, scope, errorout, warn) => {

        const userId = params.userUid ?? await context.getUserId(scope)
        if(!userId) {
            throw errorout({
                code: "UNAUTHORIZED"
            })
        }
        const messages: Def["Data"]["messages"] = []

        const profileUid = await context.getProfileUid(scope) ?? userId
        const profile = await (await depends.getUser({uid: profileUid}, scope)).data.user

        const thisYear = new Date().getFullYear()
        let ageCategory: string | undefined;
        if(profile.birthdYear) {
            const age = thisYear - Number(profile.birthdYear)
            if(age <= 5) {
                ageCategory = '4 - 5'
            }
            else if(age <= 8) {
                ageCategory = '6 - 8'
            }
            else if(age <= 11) {
                ageCategory = '9 - 11'
            }
            else if(age < 14) {
                ageCategory = '12 - 14'
            }
            else if(age < 17) {
                ageCategory = '15 - 17'
            }
            else {
                ageCategory = ' > 18'
            }
        }
        messages.push({
            uid: '',
            addedAt: profile.updatedAt ?? profile.createdAt!,
            type: 'user-info',
            content: `current user info: ${profile.name ?
                `name: ${profile.name}` : ''} ${profile.gender ? 
                `, gender: ${profile.gender == 'm' ? 'Male' : 'Female'}` : ''} ${ageCategory ? 
                `, age category: ${ageCategory}` : ''} `
        })

        const taskGroups = (await depends.listCoversationTaskGroups({
            conversationUid: params.conversationUid,
            query: {
                sort: "ASC"
            }
        }, scope)).data.items

        let loadedPages: {[key: string]: {
            image?: boolean;
            analysis?: AnalyzePageOutput;
            knowledge?: boolean;
        }} = {}
        let loadedSections: {[key: string]: boolean} = {}
        let loadedKnowledgeTopics: {[key: string]: boolean} = {}
        let loadedKnowledgeItems: {[key: string]: boolean} = {}
        let loadedQuizQuestions: {[key: string]: boolean} = {}
        let loadedFlashcards: {[key: string]: boolean} = {}

        const books: BookM[] = []
        const booksText: BookTextM[] = []

        const lastGroup = taskGroups[taskGroups.length - 1]
        const lastTextStepsT = lastGroup.tasks.find(t => t.type == "text-steps") as TaskM<TextStepsInput, TextStepsOutput>

        for (const tg of taskGroups) {

            for (const t of tg.tasks) {
                if (t.type == "text-steps") {
                    const input = t.input as TextStepsInput
                    const output = t.output as TextStepsOutput

                    if (input.bookUid && !books.find(b => b.uid == input.bookUid)) {
                        try {
                            const book = (await depends.getBook({
                                uid: input.bookUid
                            }, scope)).data.item;
                            books.push(book)

                            const bookText = (await depends.getBookText({
                                uid: input.bookUid
                            }, scope)).data.item;
                            booksText.push(bookText)
                        }
                        catch (err: any) {
                            console.warn(`cannot load book ${input.bookUid}. Error: ${err.message}`)
                        }
                    }
                    const book = input.bookUid ? books.find(b => b.uid == input.bookUid) : undefined
                    const bookText = input.bookUid ? booksText.find(b => b.uid == input.bookUid) : undefined

                    const page = book?.pages.find(p => p.index == input.pageIndex)

                    if (input.pageIndex) {
                        if (!input.bookUid) {
                            console.warn(`Missing bookUid in conversation item while pageIndex was defined.`)
                        }
                        else {
                            const pageUid = `${input.bookUid}/${input.pageIndex}`
                            if (!loadedPages[pageUid]?.image) {

                                const base64 = await context.getPageImageBase64(scope, input.bookUid, input.pageIndex)
                                const dataUrl = `data:image/png;base64,${base64}`;
                                messages.push({
                                    uid: t.uid,
                                    addedAt: t.createdAt!,
                                    type: "page-image",
                                    bookUid: input.bookUid,
                                    pageIndex: input.pageIndex,
                                    imageUid: pageUid,
                                    imageBase64: dataUrl
                                })
                                if(!loadedPages[pageUid]) {
                                    loadedPages[pageUid] = {}
                                }
                                loadedPages[pageUid].image = true
                            }

                            if (!loadedPages[pageUid]?.analysis) {
                                try {
                                    const task = await depends.getPageAnalysis({
                                        uid: pageUid
                                    }, scope)
                                    .then(res => res.data.task)
                                    .catch(err => {
                                        if (isServiceError<GetPageAnalysis>(err) && err.result.error?.code == "NotFound") {
                                            return undefined
                                        }
                                        throw err
                                    })

                                    if(!task || task.status == "canceled" || task.status == "failed") {

                                        void depends.analyzePage({ uid: pageUid }, scope)
                                            .then(async res => {
                                                await context.sendToClient(scope, {
                                                    event: "ai-task",
                                                    task: 'page-analysis',
                                                    pageIndex: input.pageIndex,
                                                    status: 'started',
                                                    taskUid: task?.uid,
                                                })
                                                console.log(`page-analysis ${pageUid}..`)
                                            })
                                            .catch(err => {

                                                if(isServiceError<AnalyzePage>(err) && err.result.error?.code == "LOCKED") {
                                                    return;
                                                }
                                                context.sendToClient(scope, {
                                                    event: "ai-task",
                                                    task: 'page-analysis',
                                                    pageIndex: input.pageIndex,
                                                    status: 'failed',
                                                    taskUid: task?.uid,
                                                })
                                                console.error(`Cannot analyze page ${pageUid}. Error: ${err.message}`)
                                            })
                                    }

                                    if(task?.status == "completed") {

                                        if(!loadedPages[pageUid]) {
                                            loadedPages[pageUid] = {}
                                        }
                                        const analysis = task?.output!
                                        
                                        loadedPages[pageUid].analysis = analysis


                                        delete (analysis as any).words
                                        for (const part of analysis.parts) {
                                            if (part.transformedText)
                                                part.content = part.transformedText.short
    
                                            delete part.transformedText
                                        }
                                        const pageContent = {
                                            language: book?.language,
                                            page: analysis,
                                            // relatedPages, 
                                            // section: {
                                            //     ...section, tutorials: [{id: '001', steps: tutorial1.steps}]
                                            // } 
                                        }
                                        messages.push({
                                            uid: t.uid,
                                            addedAt: t.createdAt!,
                                            type: "page-analysis",
                                            bookUid: input.bookUid,
                                            pageIndex: input.pageIndex,
                                            content: `Current Page analysis you can use it with page image for more accuracy, you can mention to user meta data in this page analysis except [word]...[/word],${JSON.stringify(pageContent)}`
                                        })
                                    }
                                }
                                catch (err: any) {
                                    console.warn(`cannot load page analysis ${pageUid}. Error: ${err.message}`)
                                }

                            }

                            if(page?.sectionIndex && !loadedSections[page?.sectionIndex]) {
                        
                                loadedSections[page?.sectionIndex] = true
                                
                                const section = book?.sections.find(s => s.index == page.sectionIndex)
                                if(section) {
                                    const pagesTexts = book?.pages.filter(p => p.sectionIndex == section.index).map(p => ({
                                        pageIndex: p.index,
                                        pageText: bookText?.pages[p.index]
                                    })) ?? []
                                    messages.push({
                                        uid: `${t.uid}-knowledgeItemUid`,
                                        addedAt: t.updatedAt! ?? t.createdAt!, // updated to force append after updating partId
                                        type: 'section', 
                                        bookUid: input.bookUid,
                                        pageIndex: input.pageIndex,
                                        content: `Current page belongs to this section: ${JSON.stringify({
                                            title: section.title,
                                            pagesTexts, 
                                        })}`,
                                    })
                                }
                                else {
                                    console.warn(`Cannot find section ${book?.uid}/${page.sectionIndex} of page ${page.index}`)
                                }
                            }

                            try {
                                const data = await depends.getKnowledge({uid: input.bookUid}, scope)
                                // const data = await depends.getPageKnowledge({
                                //     uid: pageUid
                                // }, scope)
                                .then(async res => {
                                    const knowledge = res.data.item
                                    
                                    let topics: KnowledgeTopicM[]
                                    // let itemsRelated: KnowledgeItemM[]

                                    const section = book?.sections.find(s => s.index == page?.sectionIndex)

                                    if(section) {
                                        const sectionHeirarchy: number[] = []
                                        sectionHeirarchy.push(section.index)
                                        const rootSection = book?.sections.find(s => s.index == section?.parentSectionIndex)
                                        if(rootSection) {
                                            sectionHeirarchy.push(rootSection.index)
                                            // book?.sections.filter(s => s.parentSectionIndex == rootSection.index)
                                            //     .forEach(s => sectionHeirarchy.push(s.index))
                                        }
                                        const childSections = book?.sections.filter(s => s.parentSectionIndex == section?.index)
                                        childSections?.forEach(s => sectionHeirarchy.push(s.index))
                                        topics = knowledge.topics.filter(t => 
                                            t.sectionIndexes.some(i => sectionHeirarchy.includes(i))
                                        )
                                        // itemsRelated = knowledge.items.filter(it => topics.find(t => t.id == it.topicId))
                                    }
                                    else {
                                        const pageItems = knowledge.items.filter(it => it.pageReferences?.find(pr => pr.pageIndex == input.pageIndex))
                                        topics = knowledge.topics.filter(t => pageItems.find(it => it.topicId == t.id))
                                        // itemsRelated = knowledge.items.filter(it => topics.find(t => t.id == it.topicId))
                                    }


                                    // const assessments = (await depends.getResourceAssessmentSummary({
                                    //     userUid: userId,
                                    //     resourceUid: input.bookUid!,
                                    // }, scope)).data

                                    return {knowledge, topics}
                                    // if(topics.length > 0) {

                                    //     return {
                                    //         knowledgeTopics: topics.map(c => ({
                                    //             id: c.id,
                                    //             name: c.name,
                                    //             summary: c.summary,
                                    //             items: itemsRelated.map(c => {
                                    //                 const assess = assessments.knowledgeItems.find(a => a.uid == c.uid)
                                    //                 return {
                                    //                     id: c.uid.split("/")[1],
                                    //                     type: c.type,
                                    //                     name: c.name,
                                    //                     // description: c.description,
                                    //                     currentUnderstandingLevel: assess?.level ?? 'not-begin',
                                    //                     lastUpdate: assess?.createdAt ?? c.createdAt!,
                                    //                     pageReferences: c.pageReferences?.map(pr => ({
                                    //                         pageIndex: pr.pageIndex,
                                    //                         role: pr.role,
                                    //                     }))
                                    //                 }
                                    //             })
                                    //         })), 
                                    //         // concepts: res.data.concepts.map(c => ({
                                    //         //     id: c.uid.split("/")[1],
                                    //         //     title: c.title,
                                    //         //     summary: c.summary,
                                    //         //     dependsOn: c.dependsOn.map(uid => uid.split("/")[1]),
                                    //         //     relatedTerms: c.relatedTerms.map(uid => uid.split("/")[1]),
                                    //         //     subjectKey: c.subjectKey,
                                    //         //     currentUnderstandingLevel: assessments.concepts.find(a => a.uid == c.uid)?.level ?? 'not-begin',
                                    //         // }))
                                    //     }

                                    // }
                                })
                                .catch(err => {
                                    if (isServiceError<GetPageKnowledge>(err) && err.result.error?.code == "NotFound") {
                                        return undefined
                                    }
                                    throw err
                                })

                                if(data) {

                                    const assessment = await depends.getKnowledgeAssessment({
                                        uid: input.bookUid!,
                                    }, scope)
                                    .then(res => res.data.item)
                                    .catch(err => {
                                        if(isServiceError<GetKnowledgeAssessment>(err) && err.result.error?.code == "NotFound") {
                                            return undefined
                                        }
                                        throw err
                                    })

                                    data.topics?.forEach(topic => {

                                        if(!loadedKnowledgeTopics[topic.id]) {
                                            
                                            loadedKnowledgeTopics[topic.id] = true
                                            
                                            const content = knowledgeTopicToMessageContent(topic, data.knowledge, assessment)

                                            messages.push({
                                                uid: `${t.uid}-knowledgeTopicUid`,
                                                addedAt: content.lastUpdate ?? t.createdAt,
                                                type: 'knowledge-topic', 
                                                bookUid: input.bookUid,
                                                pageIndex: input.pageIndex,
                                                content: `Knowledge topic: ${JSON.stringify((content))}`,
                                            })
                                        }
                                    })
                                            
                                    // const items = data.knowledgeTopics.map(t => t.items).flat()
                                    // const itemsDates = items.map(it => it.lastUpdate)
                                    // itemsDates.sort()
                                    
                                    // items.forEach(it => {
                                    //     delete (it as any).lastUpdate
                                    // })

                                    // messages.push({
                                    //     uid: t.uid,
                                    //     addedAt: itemsDates[itemsDates.length - 1],
                                    //     type: "page-knowledge",
                                    //     bookUid: input.bookUid,
                                    //     pageIndex: input.pageIndex,
                                    //     content: `Current Page knowledge and user understanding level: ${JSON.stringify(data)}`
                                    // })
                                }
                            }
                            catch (err: any) {
                                console.warn(`cannot load page knowledge ${pageUid}. Error: ${err.message}`)
                            }
                        
                        }
                        
                    }
                    if (input.stepUid && t.status != "canceled") {
                        messages.push({
                            uid: `${t.uid}-instructions`,
                            addedAt: t.createdAt!,
                            type: "instructions",
                            bookUid: input.bookUid,
                            pageIndex: input.pageIndex,
                            content: `current step id: ${input.stepUid}`,
                        })
                    }

                    if (input.instructions && t.status != "canceled") {
                        messages.push({
                            uid: `${t.uid}-instructions`,
                            addedAt: t.createdAt!,
                            type: "instructions",
                            bookUid: input.bookUid,
                            pageIndex: input.pageIndex,
                            content: input.instructions,
                        })
                    }

                    if (input.userText && t.status != "canceled") {
                        messages.push({
                            uid: `${t.uid}-user`,
                            addedAt: t.createdAt!,
                            type: "user-text",
                            bookUid: input.bookUid,
                            pageIndex: input.pageIndex,
                            content: input.userText,
                            userTextLang: input.lang,
                        })
                    }

                    if (input.userAudioChunks && t.status != "canceled") {
                        input.userAudioChunks.map((ch, i) => {
                            
                            // const dataUrl = `data:audio/wav;base64,${ch}`;
                            messages.push({
                                uid: `${t.uid}-user-audio-chunk-${i}`,
                                addedAt: t.createdAt!,
                                type: "user-audio",
                                bookUid: input.bookUid,
                                pageIndex: input.pageIndex,
                                content: ch,
                            })
                        })
                    }

                    if (input.partId && t.status != "canceled") {

                        const lastAddedPartMsg = messages.findLast(m => m.partId)
                        if(lastAddedPartMsg?.partId != input.partId) {
                            const pageUid = `${input.bookUid}/${input.pageIndex}`
                            const part = loadedPages[pageUid]?.analysis?.parts?.find(p => p.id == input.partId)

                            messages.push({
                                uid: `${t.uid}-partId`,
                                addedAt: t.updatedAt! ?? t.createdAt!, // updated to force append after updating partId
                                type: "instructions", // should be developer message (or instructions) not user, to keep user lang consistent.
                                bookUid: input.bookUid,
                                pageIndex: input.pageIndex,
                                content: `Analysis part ID ${input.partId}. ${part ? ` part analysis content: ${part.content}` : ''}`,
                                partId: input.partId,
                            })
                        }
                    }

                    if(output && t.status != "canceled") {
                        
                        messages.push({
                            uid: `${t.uid}-assistant`,
                            addedAt: t.updatedAt ?? t.createdAt!,
                            type: "assistant",
                            bookUid: input.bookUid,
                            pageIndex: input.pageIndex,
                            content: JSON.stringify({
                                ...output, 
                                steps: output.steps.map(s => {

                                    return {
                                        stepId: s.stepId,
                                        lines: s.lines.map(l => ({
                                            textToSay: l.textToSay,
                                            showVisualOfStepId: l.showVisualOfStepId,
                                            effects: l.effects,
                                        })),
                                        ...(s.stepId == lastTextStepsT.input?.stepUid ? {
                                            boardContent: s.boardContent
                                        } : {})
                                    }
                                }),
                                strategy: output.strategy ? TEACHING_STRATEGIES[output.strategy] : undefined,
                            }),
                            stepsCount: output.steps.length,
                        })
                    }

                    if(input.knowledgeTopicUid && t.status != "canceled") {
                        const [knowledgeUid, topicId] = input.knowledgeTopicUid.split("/")

                        if(!loadedKnowledgeTopics[topicId]) {


                            loadedKnowledgeTopics[topicId] = true
                            
                            const knowledge = (await depends.getKnowledge({uid: knowledgeUid}, scope)).data.item
                            const topic = knowledge.topics.find(it => it.uid == input.knowledgeTopicUid)
                            if(topic) {

                                const assessment = (await depends.getKnowledgeAssessment({
                                    uid: input.bookUid!,
                                }, scope)).data.item
                                
                                const content = knowledgeTopicToMessageContent(topic, knowledge, assessment)

                                messages.push({
                                    uid: `${t.uid}-knowledgeTopicUid`,
                                    addedAt: content.lastUpdate ?? t.createdAt,
                                    type: 'knowledge-topic', 
                                    bookUid: input.bookUid,
                                    pageIndex: input.pageIndex,
                                    content: `Knowledge topic: ${JSON.stringify((content))}`,
                                })
                            }
                            else {
                                console.warn(`Cannot find knowledge topic ${input.knowledgeTopicUid}`)
                            }
                        }

                        messages.push({
                            uid: `${t.uid}-knowledgeTopicUid-selected`,
                            addedAt: t.createdAt!,
                            type: 'instructions', 
                            bookUid: input.bookUid,
                            pageIndex: input.pageIndex,
                            content: `selected knowledge topic ID: ${topicId}`,
                        })
                    }
                    if(input.knowledgeItemUid && t.status != "canceled" && !loadedKnowledgeItems[input.knowledgeItemUid.split("/")[1]]) {
                        
                        const [knowledgeUid, itemId] = input.knowledgeItemUid.split("/")

                        loadedKnowledgeItems[itemId] = true
                        
                        const knwoeldge = (await depends.getKnowledge({uid: knowledgeUid}, scope)).data.item
                        const item = knwoeldge.items.find(it => it.uid == input.knowledgeItemUid)
                        if(item) {

                            const content = knowledgeItemToMessageContent(item)

                            messages.push({
                                uid: `${t.uid}-knowledgeItemUid`,
                                addedAt: t.updatedAt! ?? t.createdAt!, // updated to force append after updating partId
                                type: 'knowledge-item', 
                                bookUid: input.bookUid,
                                pageIndex: input.pageIndex,
                                content: `Knowledge item selected: ${JSON.stringify((content))}`,
                            })
                        }
                        else {
                            console.warn(`Cannot find knowledge item ${input.knowledgeItemUid}`)
                        }
                    }

                    if(input.quizQuestionUid && t.status != "canceled" && !loadedQuizQuestions[input.quizQuestionUid]) {
                        const practiceUid = input.quizQuestionUid.split("/")[0]

                        loadedQuizQuestions[input.quizQuestionUid] = true
                        
                        const practice = (await depends.getPractice({uid: practiceUid}, scope)).data.item as PracticeM<QuizPractice>
                        const item = practice.extra?.quizQuestions?.find(it => it.uid == input.quizQuestionUid)
                        if(item) {

                            messages.push({
                                uid: `${t.uid}-quizQuestionUid`,
                                addedAt: t.updatedAt! ?? t.createdAt!, // updated to force append after updating partId
                                type: 'quiz-question', 
                                bookUid: input.bookUid,
                                pageIndex: input.pageIndex,
                                content: `Current Quiz Question: ${JSON.stringify(({
                                    id: item.id,
                                    prompt: item.prompt,
                                    content: item.content,
                                    answer: item.answer,
                                    result: item.result,
                                    solution: item.solution,
                                    hint: item.hint,
                                    hintUsed: item.hintUsed,
                                }))}`,
                            })
                        }
                        else {
                            console.warn(`Cannot find quiz question ${input.quizQuestionUid}`)
                        }
                    }

                    if(input.flashcardUid && t.status != "canceled" && !loadedFlashcards[input.flashcardUid]) {
                        const practiceUid = input.flashcardUid.split("/")[0]

                        loadedFlashcards[input.flashcardUid] = true
                        
                        const practice = (await depends.getPractice({uid: practiceUid}, scope)).data.item as PracticeM<FlashcardsPractice>
                        const item = practice.extra?.flashcards?.find(it => it.uid == input.flashcardUid)
                        if(item) {

                            messages.push({
                                uid: `${t.uid}-flashcardUid`,
                                addedAt: t.updatedAt! ?? t.createdAt!, // updated to force append after updating partId
                                type: 'flashcard', 
                                bookUid: input.bookUid,
                                pageIndex: input.pageIndex,
                                content: `Current flashcard: ${JSON.stringify(({
                                    id: item.id,
                                    front: item.front,
                                    back: item.back,
                                    reversed: item.reversed,
                                    rating: item.rating,
                                }))}`,
                            })
                        }
                        else {
                            console.warn(`Cannot find flashcard ${input.flashcardUid}`)
                        }
                    }
                }
                if (t.type == "uploaded-image") {

                    try {
                        const input = t.input as UploadedImageInput
                        const upload = await (await depends.getUpload({ uid: input.uploadUid }, scope)).data.item

                        const base64 = await context.getUploadBase64(scope, upload.type, input.uploadUid)
                        const dataUrl = `data:image/png;base64,${base64}`;
                        messages.push({
                            uid: t.uid,
                            addedAt: t.updatedAt ?? t.createdAt!,
                            type: "user-upload-image",
                            imageUid: input.uploadUid,
                            imageBase64: dataUrl
                        })
                    }
                    catch(err: any) {
                        console.error(`Cannot add task to messages. Error: ${err.message}. Stack: ${err.stack}`)
                    }
                }
            }
        }

        // if(lastTextStepsT?.input?.lang == "ar") {
        //     messages.push({
        //         uid: `${lastTextStepsT.uid}-instructions`,
        //         addedAt: lastTextStepsT.createdAt!,
        //         type: "instructions",
        //         content: `Apply Tashkeel to text for each textToSay in line object only, don't apply on the board content.`,
        //     })
        // }



        return {
            messages,
        };
    });


const knowledgeTopicToMessageContent = (topic: KnowledgeTopicM, knowledge: KnowledgeM, assessment?: KnowledgeAssessmentM) => {
    const relatedItems = knowledge.items.filter(it => it.topicId == topic.id)

    let itemsDates: string[] = relatedItems.map(it => it.updatedAt ?? it.createdAt!)
    if(assessment)
        itemsDates = [...itemsDates, ...assessment.aggItems.map(at => at.updatedAt ?? at.createdAt!)]
    itemsDates.sort((a, b) => a < b ? 1 : -1)

    return {
        id: topic.id,
        name: topic.name,
        summary: topic.summary,
        subjectKey: topic.subjectKey,
        keyTakeaways: topic.keyTakeaways,
        items: relatedItems.map(it => knowledgeItemToMessageContent(it, assessment?.aggItems.find(at => at.knowledgeItemUid == it.uid))),
        lastUpdate: itemsDates[0],
    }
}
const knowledgeItemToMessageContent = (item: KnowledgeItemM, assessment?: KnowledgeItemAssessmentM) => {

    return {
        id: item.id,
        name: item.name,
        type: item.type,
        presentation: item.presentation,
        difficulty: item.difficulty,
        importance: item.importance,
        cognitiveLevel: item.cognitiveLevel,
        learningObjectives: item.learningObjectives,
        misconceptions: item.misconceptions,
        currentUnderstandingLevel: assessment?.level ?? 'not-begin',
        pageReferences: item.pageReferences?.map(pr => ({
            pageIndex: pr.pageIndex,
            role: pr.role,
        }))
    }
}