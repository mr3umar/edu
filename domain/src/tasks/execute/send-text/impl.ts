import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import { Context } from '../../../context.js';
import { CreateTask } from '../../create/index.js';
import { GetTask } from '../../get/index.js';
import { PreTTS } from '../../pre-tts/index.js';
import { OpenaiAnalyzeQuestion, OpenaiGenerateStepsWithLines, OpenaiSendText, OpenaiSimpleAnswer } from '../../../openai/index.js';
import { OnTextStepChunk } from '../../helpers/index.js';
import { StartTask } from '../../start/index.js';
import { UpdateTask } from '../../update/index.js';
import { Def, serviceName } from './def.js';
import { TextStepInput, TextStepsInput, TextStepsOutput, ValidatePagePartAnalysisInput } from '../../../entities/Task.js';
import { CheckCompletion } from '../../helpers/check-completion/index.js';
import { CreateAssessment, GeminiSendText, GetConversation, GetPageAnalysis, SocketShowOptionsMessage, SocketUpdateAudioStreamMessage, UpdateConversation } from '../../../index.js';
import { ExecuteValidatePartAnalysis } from '../validate-page-part-analysis/index.js';
import { OpenaiShowOptions } from '../../../openai/show-options/index.js';
// import { CreateConceptAssessment, CreateTermAssessment } from '../../../assessments/index.js';
import he from 'he';
import { removeTashkeel } from '../../../functions/others.js';

export const createService = (
        context: {
                getClientLanguage: Context.getClientLanguage
                getUserId: Context.GetUserId
                cacheRepo: Context.CacheRepo
                sendToClient: Context.sendToClient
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
                openaiSendText: Service<OpenaiSendText>;
                openaiGenerateStepsWithLines: Service<OpenaiGenerateStepsWithLines>;
                geminiSendText: Service<GeminiSendText>;
                preTTS: Service<PreTTS>;
                updateTask: Service<UpdateTask>;
                onTextStepChunk: Service<OnTextStepChunk>;
                checkCompletion: Service<CheckCompletion>;
                updateConversation: Service<UpdateConversation>;
                // createTermAssessment: Service<CreateTermAssessment>;
                createAssessment: Service<CreateAssessment>;
                openaiSimpleAnswer: Service<OpenaiSimpleAnswer>;
                getPageAnalysis: Service<GetPageAnalysis>;
                executeValidatePartAnalysis: Service<ExecuteValidatePartAnalysis>;
                openaiAnalyzeQuestion: Service<OpenaiAnalyzeQuestion>;
                openaiShowOptions: Service<OpenaiShowOptions>;
                                
                
        },
) =>
        createBaseService<Def>(serviceName, ["taskUid"], async (params, scope, errorout, warn) => {

                const userUid = await context.getUserId(scope)

                if(!userUid) {
                        throw errorout({
                                code: 'UNAUTHORIZED'
                        })
                }
                
                const {task, taskGroup} = (await depends.getTask({ uid: params.taskUid, include: ["taskGroup"] }, scope)).data
                const input = task.input as TextStepsInput
                
                const output: TextStepsOutput = {
                        steps: []
                }

                if(input.mode == "options") {

                        const {options} = (await depends.openaiShowOptions({
                                taskUid: params.taskUid,
                        }, scope)).data

                        output.options = options

                        const msg: SocketShowOptionsMessage = {
                                event: "show-options",
                                requestId: taskGroup!.clientRequestId!,
                                options: options.map((opt: string) => {
                                        opt = he.decode(opt);
                                        return removeTashkeel(opt)
                                }),
                        }
                        await context.sendToClient(scope, msg)
                }
                else {
                        
                        const simpleAnswer = (await depends.openaiSimpleAnswer({
                                taskUid: params.taskUid,
                        }, scope)).data

                        // const simpleAnswer = {
                        //         textToSay: "مرحبا" ,
                        //         lang: "ar",
                        //         partId: "",
                        //         options: [],
                        //         termsAssessments: [],
                        //         conceptsAssessments: [],
                        //         continuationPlan: {
                        //                 skill: "",
                        //                 partId: ""
                        //         }
                        // }

                        
                        // if(1==1){
                        //         throw new Error(">>>>")
                        // }
                        const stepInput: TextStepInput = {
                                stepIndex: 0, 
                                stepId: `${taskGroup!.uid}-s-0`, 
                                lines: [{
                                        lineId: `${taskGroup!.uid}-s-0-l-0`,
                                        lang: simpleAnswer.lang as 'en' | 'ar',
                                        textToSay: simpleAnswer.textToSay,
                                        partId: simpleAnswer.partId,
                                        ...(simpleAnswer.action?.type == "showExistingVisual" ? {
                                        stepIdOfDiferenVisual: simpleAnswer.action.stepId,
                                        effects: simpleAnswer.action.effects,
                                        } : {})
                                }],
                        }

                        output.steps = [stepInput]
                        output.options = simpleAnswer.action?.type == "options" ? simpleAnswer.action?.options : undefined
                        output.assessments = simpleAnswer.assessments
                        output.strategy = simpleAnswer.action?.type == "continuationPlan" ? simpleAnswer.action?.strategy : undefined
                        output.title = simpleAnswer.title
                        

                        if(stepInput.lines[0]!.partId || stepInput.lines[0].showVisualOfStepId || stepInput.lines[0].effects) {

                                const msg: SocketUpdateAudioStreamMessage = {
                                        event: "update-audio-stream",
                                        requestId: taskGroup?.clientRequestId!,
                                        stepId: stepInput.stepId,
                                        lineId: stepInput.lines[0].lineId,
                                        partId: stepInput.lines[0]!.partId,
                                        showVisualOfStepId: stepInput.lines[0]!.showVisualOfStepId,
                                        effects: stepInput.lines[0]!.effects,
                                }
                                await context.sendToClient(scope, msg);
                        }
                        // const taskRes = (await depends.createTask({
                        //         taskGroupUid: task.taskGroupUid,
                        //         predecessorUids: [task.uid],
                        //         type: 'step-processing',
                        //         when: 'immediate',
                        //         input: stepInput,
                        // }, scope)).data
                        // await depends.startTask({
                        //         taskUid: taskRes.uid
                        // }, scope)


                        // const {output} = (await depends.openaiSendText({
                        //         taskUid: params.taskUid,
                        //     }, scope)).data
                        let linesAnswerOutput: TextStepsOutput | undefined;
                        if(simpleAnswer.action?.type == "continuationPlan") {
                                const action = simpleAnswer.action
                                if(simpleAnswer.partId && input.pageIndex) {

                                        if(!input.partId) {
                                                const inputProps: Partial<TextStepsInput> = {
                                                        partId: simpleAnswer.partId
                                                }
                                                await depends.updateTask({
                                                        uid: params.taskUid,
                                                        input: inputProps
                                                }, scope)
                                        }

                                        const pageUid = `${input.bookUid}/${input.pageIndex}`
                                        let task = (await depends.getPageAnalysis({
                                                uid: pageUid
                                        }, {
                                                ...scope,
                                                cache: {
                                                        key: `page-analysis-${pageUid}`,
                                                        ttl: 1000 * 60 * 5,
                                                },
                                        }))?.data.task

                                        let analysis = task?.output
                                        let part = analysis?.parts?.find((p: any) => p.id == simpleAnswer!.partId)
                                        if (!part) {
                                                console.warn(`part ID ${simpleAnswer.partId} not exist`)
                                        }

                                        if(part?.checked === false) {

                                                const input: ValidatePagePartAnalysisInput = {
                                                        pageUid: pageUid!,
                                                        partId: part.id,
                                                }
                                                const taskRes = (await depends.createTask({
                                                        taskGroupUid: task?.taskGroupUid!,
                                                        type: 'validate-page-part-analysis',
                                                        when: "immediate",
                                                        input,
                                                }, scope)).data
                                                await depends.executeValidatePartAnalysis({ taskUid: taskRes.uid}, scope)
                                                
                                                await context.cacheRepo.delete(scope, `page-analysis-${pageUid}`)

                                        
                                        }
                                }

                                console.log(`calling openaiGenerateStepsWithLines.. `, {
                                        taskUid: params.taskUid,
                                        stepIndexFrom: 1,
                                        lang: simpleAnswer.lang as 'ar' | 'en',
                                        continuationPlan: {
                                                textToSay: simpleAnswer.textToSay,
                                                strategy: action.strategy,
                                                visualType: action?.visiual
                                        }
                                })
                                const linesAnswer = (await depends.openaiGenerateStepsWithLines({
                                        taskUid: params.taskUid,
                                        stepIndexFrom: 1,
                                        lang: simpleAnswer.lang as 'ar' | 'en',
                                        continuationPlan: {
                                                textToSay: simpleAnswer.textToSay,
                                                strategy: action.strategy,
                                                visualType: action?.visiual
                                        }
                                }, scope)).data

                                linesAnswerOutput = linesAnswer.output

                                output.steps = [...output.steps, ...linesAnswerOutput.steps]
                                if(linesAnswerOutput.options) {
                                        output.options = linesAnswerOutput.options
                                }
                        }

                        //     const {output} = (await depends.geminiSendText({
                        //             taskUid: params.taskUid,
                        //         }, scope)).data
                        
                        // const step = {
                        //         stepId: "0",
                        //         language: "ar" as 'ar' | 'en',
                        //         textToSay: "Hi hello",
                        //         stepIndex: 0,
                                
                        // }
                        // await depends.onTextStepChunk({
                        //         type: "step",
                        //         taskUid: params.taskUid,
                        //         conversationUid: taskGroup?.conversationUid!,
                        //         chunk: step
                        // }, scope)

                        // const output: TextStepsOutput = {
                        //         options: [],
                        //         steps: [step]
                        // }

                        
                        console.log(output?.assessments, ">>>>")
                        if(linesAnswerOutput?.assessments) {
                                output.assessments = [...(output.assessments ?? []), ...linesAnswerOutput.assessments]
                        }
                }
                if(output.assessments) {
                        for(const assess of output.assessments) {
                                if(assess.understandingLevel == "not-begin") {
                                        continue;
                                }
                                try {
                                        await depends.createAssessment({
                                                userUid,
                                                knowledgeItemUid: `${input.bookUid!}/${assess.knowledgeItemId}`,
                                                level: assess.understandingLevel,
                                                justification: assess.justification,
                                        }, scope)
                                }
                                catch(err: any){
                                        console.error(`Cannot create assessment. Error: ${err.message}. Stack: ${err.stack}`)
                                }
                        }
                }
                // if(linesAnswerOutput?.conceptsAssessments) {
                //         output.conceptsAssessments = [...(output.conceptsAssessments ?? []), ...linesAnswerOutput.conceptsAssessments]
                // }
                // if(output.conceptsAssessments) {
                //         for(const assess of output.conceptsAssessments) {
                //                 if(assess.understandingLevel == "not-begin") {
                //                         continue;
                //                 }
                //                 try {
                //                         await depends.createConceptAssessment({
                //                                 userUid, 
                //                                 conceptUid: `${input.bookUid!}/${assess.conceptId}`,
                //                                 level: assess.understandingLevel,
                //                                 justification: assess.justification,
                //                         }, scope)

                //                 }
                //                 catch(err: any){
                //                         console.error(`Cannot create concept assessment. Error: ${err.message}. Stack: ${err.stack}`)
                //                 }
                //         }
                // }

                if(output?.title) {
                        await depends.updateConversation({uid: taskGroup?.conversationUid!, title: output.title}, scope)
                }

                await depends.updateTask({
                        uid: params.taskUid,
                        status: "completed",
                        output,
                }, scope)


                await depends.checkCompletion({
                        taskUid: params.taskUid
                }, scope)

                return {
                };
        });
