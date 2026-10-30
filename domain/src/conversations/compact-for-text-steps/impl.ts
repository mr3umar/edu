import { GetItems, GetLinkedItems, Lock } from '@dija/taj-data-services';
import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { DATA_SCHEMA, UID_SCHEMA } from '../../config.js';
import { Def, serviceName } from './def.js';
import { BookE, BookM, mapBook } from '../../entities/index.js';
import { Context } from '../../context.js';
import { mapMessage, MessageE } from '../../entities/Message.js';
import { GetPageAnalysis, GetPageKnowledge } from '../../pages/index.js';
import { GetBook } from '../../books/index.js';
import { isServiceError } from '../../types.js';
import { AnalyzePage } from '../../pages/index.js';
import { ListCoversationTaskGroups } from '../../task-groups/index.js';
import { TaskM, TextStepsInput, TextStepsOutput, UploadedImageInput } from '../../entities/Task.js';
import { GetUpload } from '../../uploads/index.js';
import { GetResourceAssessmentSummary } from '../../assessments/index.js';
import { GetUser } from '../../users/index.js';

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
        getPageAnalysis: Service<GetPageAnalysis>;
        getPageKnowledge: Service<GetPageKnowledge>;
        getResourceAssessmentSummary: Service<GetResourceAssessmentSummary>;
        analyzePage: Service<AnalyzePage>;
        listCoversationTaskGroups: Service<ListCoversationTaskGroups>;
        getUpload: Service<GetUpload>;
        getUser: Service<GetUser>;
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

        let loadedPages: string[] = []

        const books: BookM[] = []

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
                        }
                        catch (err: any) {
                            console.warn(`cannot load book ${input.bookUid}. Error: ${err.message}`)
                        }
                    }
                    const book = input.bookUid ? books.find(b => b.uid == input.bookUid) : undefined

                    if (input.pageIndex) {
                        if (!input.bookUid) {
                            console.warn(`Missing bookUid in conversation item while pageIndex was defined.`)
                        }
                        else {
                            const pageUid = `${input.bookUid}/${input.pageIndex}`
                            if (!loadedPages.includes(pageUid)) {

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
                                loadedPages.push(pageUid)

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

                                        const analysis = task?.output!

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




                                try {
                                    const data = await depends.getPageKnowledge({
                                        uid: pageUid
                                    }, scope)
                                    .then(async res => {
                                        const assessments = (await depends.getResourceAssessmentSummary({
                                            userUid: userId,
                                            resourceUid: input.bookUid!,
                                        }, scope)).data

                                        return {
                                            knowledgeItems: res.data.knowledgeItems.map(c => ({
                                                id: c.uid.split("/")[1],
                                                name: c.name,
                                                description: c.description,
                                                subjectKey: c.subjectKey,
                                                currentUnderstandingLevel: assessments.knowledgeItems.find(a => a.uid == c.uid)?.level ?? 'not-begin',
                                            })),
                                            // concepts: res.data.concepts.map(c => ({
                                            //     id: c.uid.split("/")[1],
                                            //     title: c.title,
                                            //     summary: c.summary,
                                            //     dependsOn: c.dependsOn.map(uid => uid.split("/")[1]),
                                            //     relatedTerms: c.relatedTerms.map(uid => uid.split("/")[1]),
                                            //     subjectKey: c.subjectKey,
                                            //     currentUnderstandingLevel: assessments.concepts.find(a => a.uid == c.uid)?.level ?? 'not-begin',
                                            // }))
                                        }
                                    })
                                    .catch(err => {
                                        if (isServiceError<GetPageKnowledge>(err) && err.result.error?.code == "NotFound") {
                                            return undefined
                                        }
                                        throw err
                                    })

                                    if(data) {

                                        messages.push({
                                            uid: t.uid,
                                            addedAt: t.createdAt!,
                                            type: "page-knowledge",
                                            bookUid: input.bookUid,
                                            pageIndex: input.pageIndex,
                                            content: `Current Page knowledge and user understanding level: ${JSON.stringify(data)}`
                                        })
                                    }
                                }
                                catch (err: any) {
                                    console.warn(`cannot load page knowledge ${pageUid}. Error: ${err.message}`)
                                }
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

                    if(output && t.status != "canceled") {
                        
                        messages.push({
                            uid: `${t.uid}-assistant`,
                            addedAt: t.updatedAt ?? t.createdAt!,
                            type: "assistant",
                            bookUid: input.bookUid,
                            pageIndex: input.pageIndex,
                            content: JSON.stringify({...output, steps: output.steps.map(s => {

                                return {
                                    stepId: s.stepId,
                                    lines: s.lines.map(l => l.textToSay),
                                    ...(s.stepId == lastTextStepsT.input?.stepUid ? {
                                        boardContent: s.boardContent
                                    } : {})
                                }
                            })}),
                            stepsCount: output.steps.length,
                        })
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


        return {
            messages,
        };
    });
