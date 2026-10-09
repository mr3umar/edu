import { GetItems, GetLinkedItems, Lock } from '@dija/taj-data-services';
import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { DATA_SCHEMA, UID_SCHEMA } from '../../config.js';
import { Def, serviceName } from './def.js';
import { BookE, BookM, mapBook } from '../../entities/index.js';
import { Context } from '../../context.js';
import { mapMessage, MessageE } from '../../entities/Message.js';
import { GetPageAnalysis } from '../../page-analysis/index.js';
import { GetBook } from '../../books/index.js';
import { isServiceError } from '../../types.js';
import { AnalyzePage } from '../../pages/index.js';
import { ListCoversationTaskGroups } from '../../task-groups/index.js';
import { TextStepInput, TextStepsInput, TextStepsOutput, TTSOutput, UploadedImageInput } from '../../entities/Task.js';
import { GetUpload } from '../../uploads/index.js';
import { findTaskPath, findTaskPathBiDir } from '../../functions/find-task-path.js';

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
        getPageAnalysis: Service<GetPageAnalysis>;
        analyzePage: Service<AnalyzePage>;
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
                        const output = t.output as TextStepsOutput

                        if (input.userText && t.status != "canceled") {
                            messages.push({
                                uid: `${t.uid}-user`,
                                type: "user-text",
                                userText: input.userText,
                            })
                        }

                        if(output && t.status != "canceled" && output.steps) {
                            messages.push({
                                uid: `${t.uid}-assistant`,
                                type: "assistant",
                                assistant: {
                                    steps: await Promise.all(
                                        output.steps.map(async step => {

                                            const stepProcessingTask = tg.tasks.find(t => t.type == "step-processing" && (t.input as TextStepInput).stepId == step.stepId)
                                            
                                            if(!stepProcessingTask) {
                                                console.warn(`Cannot find step-processing task of step ${step.stepId}`)
                                                return step;
                                            }
    
                                            const paths = findTaskPathBiDir(stepProcessingTask, tg.tasks)
                                            const ttsTask = paths.flat().find(t => t.type == "tts")
                                            
                                            if(!ttsTask) {
                                                console.warn(`Cannot find tts task of step ${step.stepId}`)
                                                return step;
                                            }
    
                                            const ttsOutput = ttsTask.output as TTSOutput
    
                                            if(!ttsOutput) {                                                
                                                console.warn(`missing output in tts task of step ${step.stepId}`)
                                                return step;;
                                            }
                                            if(!ttsOutput.uploadUid) {                                                
                                                console.warn(`missing uploadUid in tts task of step ${step.stepId}`)
                                                return step;;
                                            }
                                            const upload = (await depends.getUpload({uid: ttsOutput.uploadUid}, scope)).data.item
                                            
                                            return {...step, audioUrl: upload.url};
                                        })
                                    ),
                                    options: output.options
                                },
                            })
                        }
                    }

                    if(t.type == "uploaded-image") {
                        const input = t.input as UploadedImageInput
                        const upload = await (await depends.getUpload({ uid: input.uploadUid }, scope)).data.item
                        messages.push({
                            uid: `${t.uid}-assistant`,
                            type: "user-uploaded-image",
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
