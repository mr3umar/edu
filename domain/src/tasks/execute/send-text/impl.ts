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
import { CreateAssessment, GeminiSendText, GetConversation, GetPageAnalysis, UpdateConversation } from '../../../index.js';
import { ExecuteValidatePartAnalysis } from '../validate-page-part-analysis/index.js';
// import { CreateConceptAssessment, CreateTermAssessment } from '../../../assessments/index.js';

export const createService = (
        context: {
                getClientLanguage: Context.getClientLanguage
                getUserId: Context.GetUserId
                cacheRepo: Context.CacheRepo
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

                console.log(`continuationPlan: `, simpleAnswer.continuationPlan)
                    
                const stepInput: TextStepInput = {
                        stepIndex: 0, 
                        stepId: `${taskGroup!.uid}-s-0`, 
                        lines: [{
                                lineId: `${taskGroup!.uid}-s-0-l-0`,
                                lang: simpleAnswer.lang as 'en' | 'ar',
                                textToSay: simpleAnswer.textToSay,
                                partId: simpleAnswer.partId,
                        }],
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

                const output: TextStepsOutput = {
                        steps: [stepInput],
                        options: simpleAnswer.options,
                        assessments: simpleAnswer.assessments,
                        // conceptsAssessments: simpleAnswer.conceptsAssessments,
                }

                // const {output} = (await depends.openaiSendText({
                //         taskUid: params.taskUid,
                //     }, scope)).data
                let linesAnswerOutput: TextStepsOutput | undefined;
                if(simpleAnswer.continuationPlan) {

                        if(simpleAnswer.continuationPlan.partId && input.pageIndex) {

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
                                let part = analysis?.parts?.find((p: any) => p.id == simpleAnswer.continuationPlan!.partId)
                                if (!part) {
                                        console.warn(`part ID ${simpleAnswer.continuationPlan.partId} not exist`)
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

                        const linesAnswer = (await depends.openaiGenerateStepsWithLines({
                                taskUid: params.taskUid,
                                stepIndexFrom: 1,
                                lang: simpleAnswer.lang as 'ar' | 'en',
                                continuationPlan: {
                                        textToSay: simpleAnswer.textToSay,
                                        strategy: simpleAnswer?.continuationPlan.strategy,
                                        visualType: simpleAnswer?.continuationPlan?.visiual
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


                if(linesAnswerOutput?.title) {
                        output.title = linesAnswerOutput.title
                        await depends.updateConversation({uid: taskGroup?.conversationUid!, title: output.title}, scope)
                }
                
                if(linesAnswerOutput?.assessments) {
                        output.assessments = [...(output.assessments ?? []), ...linesAnswerOutput.assessments]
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
