import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import { Context } from '../../../context.js';
import { TextStepInput, TextStepOutput, TTSInput } from '../../../entities/Task.js';
import { findTaskPath } from '../../../functions/find-task-path.js';
import { CreateTask } from '../../create/index.js';
import { GetTask } from '../../get/index.js';
import { PreTTS } from '../../pre-tts/index.js';
import { StartTask } from '../../start/index.js';
import { Def, serviceName } from './def.js';
import { SocketAudioChunkMessage } from '../../../types.js';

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
        preTTS: Service<PreTTS>;
    },
) =>
    createBaseService<Def>(serviceName, ["taskUid"], async (params, scope, errorout, warn) => {
        
        const {task, taskGroup} = (await depends.getTask({uid: params.taskUid, include: ["taskGroup"]}, scope)).data

        const input = task.input as TTSInput

        // const input = task.input as StepChunkInput

        const paths = findTaskPath(task, taskGroup?.tasks!)
        const textStepTask = paths.flat().find(t => t.type == "step-processing")
        const textStepInput = textStepTask?.input as TextStepInput
        const textStepOutput = textStepTask?.output as TextStepOutput
        
        const msg: SocketAudioChunkMessage = {
            event: "audio",
            requestId: taskGroup?.clientRequestId!,
            data: params.chunk ? params.chunk.toString("base64") : undefined,
            seq: params.chunkIndex,
            stepId: textStepInput.stepId,
            lineId: input.lineId,
            completed: params.completed,
    }
        await context.sendToClient(scope, msg);

        await context.appendFile(scope, "assistant-audio", params.uploadUid, undefined, undefined, params.completed, params.chunkIndex, params.chunk)
        
        return {
                output: {
                },
        };
    });
