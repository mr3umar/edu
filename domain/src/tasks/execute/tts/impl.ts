import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import { input } from 'zod';
import { Context } from '../../../context.js';
import { PreTTSInput, PreTTSOutput, TextStepInput, TextStepOutput, TextStepsInput, TextStepsOutput, TTSInput, TTSOutput, TTSPrepareInput, TTSPrepareOutput } from '../../../entities/Task.js';
import { calculateBuffers } from '../../../functions/calculate-buffers.js';
import { findTaskPath } from '../../../functions/find-task-path.js';
import { GrokTTS } from '../../../grok/tts/index.js';
import { SocketNewAudioStreamMessage } from '../../../types.js';
import { CreateAssistantAudioFile } from '../../../uploads/create-assistant-audio/index.js';
import { CreateTask } from '../../create/index.js';
import { GetTask } from '../../get/index.js';
import { CheckCompletion } from '../../helpers/check-completion/index.js';
import { StartTask } from '../../start/index.js';
import { UpdateTask } from '../../update/index.js';
import { Def, serviceName } from './def.js';


export const createService = (
        context: {
                getClientLanguage: Context.getClientLanguage
                sendToClient: Context.sendToClient
                appendFile: Context.AppendFile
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
                grokTTS: Service<GrokTTS>;
                updateTask: Service<UpdateTask>;
                checkCompletion: Service<CheckCompletion>;
                createAssistantAudioFile: Service<CreateAssistantAudioFile>;
        },
) =>
        createBaseService<Def>(serviceName, ["taskUid"], async (params, scope, errorout, warn) => {


        console.log(`executeTTS`)

                const {task, taskGroup} = (await depends.getTask({uid: params.taskUid, include: ["taskGroup"]}, scope)).data

                const input = task.input as TTSInput
        
                const paths = findTaskPath(task, taskGroup?.tasks!).flat()

                // const textStepsTask = paths.find(t => t.type == "text-steps")
                // const textStepsInput = textStepsTask?.input as TextStepsInput
                // const textStepsOutput = textStepsTask?.output as TextStepsOutput

                const textStepTask = paths.find(t => t.type == "step-processing")
                const textStepInput = textStepTask?.input as TextStepInput
                const textStepOutput = textStepTask?.output as TextStepOutput

                // const ttsPrepareTask = paths.find(t => t.type == "tts-prepare")
                // const ttsPrepareInput = ttsPrepareTask?.input as TTSPrepareInput
                // const ttsPrepareOutput = ttsPrepareTask?.output as TTSPrepareOutput
                
        
                const line = textStepInput.lines.find(l => l.lineId == input.lineId)
                const processedLine = textStepOutput.processedLines.find(l => l.lineId == input.lineId)
                        
                // const textStepTask = paths.flat().find(t => t.type == "step-processing")
                // const textStepInput = textStepTask?.input as TextStepInput
                // const textStepOutput = textStepTask?.output as TextStepOutput

                const preTTSTask = paths.find(t => t.type == "pre-tts")
                const preTTSInput = preTTSTask?.input as PreTTSInput
                const preTTSOutput = preTTSTask?.output as PreTTSOutput

                
                const msg: SocketNewAudioStreamMessage = {
                        event: "new-audio-stream",
                        requestId: taskGroup?.clientRequestId!,
                        stepId: textStepInput.stepId,
                        lineId: preTTSInput.lineId,
                        lang: line!.lang,
                        // text: preTTSOutput.cc,
                        text: processedLine!.textToSay,
                        wordsIds: processedLine!.wordsIds,
                        lineClassName: line!.className,
                        partId: line!.partId,
                        showVisualOfStepId: line!.showVisualOfStepId,
                        effects: line!.effects,
                }
                await context.sendToClient(scope, msg);

                const uploadUid = (await depends.createAssistantAudioFile({}, scope)).data.uid

                const { chunks } = (
                        await depends.grokTTS({
                                taskUid: params.taskUid,
                                uploadUid,
                        }, scope)).data


                // replaced to save file while streaming, to fix partial file save when request aborted
                // const fileSize = calculateBuffers(chunks)
                // const uploadUid = (await depends.createAssistantAudioFile({
                //         fileSize
                // }, scope)).data.uid
                // await Promise.all(
                //         chunks.map(async (chunk, i) => {
                //                 await context.appendFile(scope, "assistant-audio", uploadUid, undefined, undefined, i == chunks.length - 1, i, chunk)
                //         })
                // )

                const output: TTSOutput = {
                        uploadUid,
                }
                await depends.updateTask({
                        uid: params.taskUid,
                        status: "completed",
                        output,
                }, scope)

                await depends.checkCompletion({
                        taskUid: params.taskUid
                }, scope)

                return {};
        });
