import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { GetItems, GetLinkedItems, Lock } from '@dija/taj-data-services';
import { GetBook } from '../../books/index.js';
import { Context } from '../../context.js';
import { PreTTSInput, PreTTSOutput, TextStepInput, TextStepOutput, TextStepsInput, TextStepsOutput, TTSInput, TTSOutput, UploadedImageInput } from '../../entities/Task.js';
import { ListCoversationTaskGroups } from '../../task-groups/index.js';
import { GetUpload } from '../../uploads/index.js';
import { Def, serviceName } from './def.js';

export const createService = (
    context: {
        getUserId: Context.GetUserId
        getPageImageBase64: Context.getPageImageBase64
        sendToClient: Context.sendToClient

    },
    depends: {
        tajData: {
            getItems: Service<GetItems>;
            getLinkedItems: Service<GetLinkedItems>;
            lock: Service<Lock>;
        };
        getBook: Service<GetBook>;
        listCoversationTaskGroups: Service<ListCoversationTaskGroups>;
        getUpload: Service<GetUpload>;
    },
) =>
    createBaseService<Def>(serviceName, ["conversationUid"], async (params, scope, errorout, warn) => {

        const messages: Def["Data"]["messages"] = []

        const taskGroups = (await depends.listCoversationTaskGroups({
            conversationUid: params.conversationUid,
            query: {
                sort: "ASC"
            }
        }, scope)).data.items

        for (const tg of taskGroups) {

            for (const t of tg.tasks) {
                try {
                    if (t.type == "text-steps") {
                        const input = t.input as TextStepsInput
                        const output = t.output as TextStepsOutput | undefined

                        if (input.userText) {
                            messages.push({
                                uid: `${t.uid}-user`,
                                type: "user-text",
                                taskUid: t.uid,
                                userText: input.userText,
                            })
                        }


                        let steps = output?.steps;

                        if(!steps) { // when text-steps task canceled, steps is not saved.
                            steps = tg.tasks.filter(t => t.type == "step-processing").map(stepT => {
                                const stepInput = stepT.input as TextStepInput
                                return stepInput
                            })
                        }

                        const linesAudio = await Promise.all(
                            tg.tasks.filter(t => t.type == "tts").map(async t => {

                                const input = t.input as TTSInput
                                const output = t.output as TTSOutput

                                const upload = (await depends.getUpload({uid: output.uploadUid}, scope)).data.item
                                return {
                                    lineId: input.lineId,
                                    url: upload.url
                                }
                            })
                        )
                        // const stepProcessingTask = tg.tasks.find(t => t.type == "step-processing" && (t.input as TextStepInput).stepId == step.stepId)
                                        
                        // if(!stepProcessingTask) {
                        //     console.warn(`Cannot find step-processing task of step ${step.stepId}`)
                        // }
                        // else {

                        //     const paths = findTaskPathBiDir(stepProcessingTask, tg.tasks)
                        //     const ttsTask = paths.flat().find(t => t.type == "tts")
                            
                        //     if(!ttsTask) {
                        //         console.warn(`Cannot find tts task of step ${step.stepId}`)
                        //     }
                        //     else {

                        //         const ttsOutput = ttsTask.output as TTSOutput

                        //         if(!ttsOutput) {                                                
                        //             console.warn(`missing output in tts task of step ${step.stepId}`)
                        //             return step;;
                        //         }
                        //         if(!ttsOutput.uploadUid) {                                                
                        //             console.warn(`missing uploadUid in tts task of step ${step.stepId}`)
                        //             return step;;
                        //         }
                        //     }
                            
                        // }

                        const stepsObjs = steps.map(step => {
                            
                            const stepProcessOutput = tg.tasks.find(t => t.type == "step-processing" && (t.input as TextStepInput).stepId == step.stepId)?.output as TextStepOutput
                            const lines = step.lines.map(line => {
                                // const preTtsTask = tg.tasks.find(t => t.type == "pre-tts" && (t.input as PreTTSInput).lineId == line.lineId)?.output as PreTTSOutput
                                return {
                                    ...line,
                                    // textToSay: preTtsTask.cc,
                                    textToSay: stepProcessOutput.processedLines.find(l => l.lineId == line.lineId)?.textToSay!,
                                }
                            })
                            return {
                                ...step,
                                boardContent: stepProcessOutput.boardContent ? stepProcessOutput.boardContent : step.boardContent,
                                lines,
                            }
                        })
                        
                        messages.push({
                            uid: `${t.uid}-assistant`,
                            type: "assistant",
                            taskUid: t.uid,
                            assistant: {
                                bookUid: input.bookUid,
                                pageIndex: input.pageIndex,
                                steps: stepsObjs,
                                options: output?.options
                            },
                            linesAudio,
                        })
                    }

                    if(t.type == "uploaded-image") {
                        const input = t.input as UploadedImageInput
                        const upload = await (await depends.getUpload({ uid: input.uploadUid }, scope)).data.item
                        messages.push({
                            uid: `${t.uid}-assistant`,
                            type: "user-uploaded-image",
                            taskUid: t.uid,
                            userUpload: {
                                type: "image",
                                uid: upload.uid,
                                url: upload.url,
                            },
                        })
                    }
                }
                catch(err: any) {
                    console.error(`Cannot add task to messages. Error: ${err.message}. Stack: ${err.stack}`)
                }
            }
        }


        return {
            messages,
        };
    });
