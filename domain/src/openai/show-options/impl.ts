import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod.js';
import { ResponseInputContent, ResponseInputItem } from 'openai/resources/responses/responses.mjs';
import { MAX_INPUT_TOKENS } from '../../config.js';
import { Context } from '../../context.js';
import { CompactForTextSteps } from '../../conversations/index.js';
import { TextStepsInput } from '../../entities/Task.js';
import { calculateEstimatedToken } from '../../functions/others.js';
import { PROMPT_USER_INFO, TEACH_PLAN_SOURCE_OF_TRUTH, TEACHING_PLAN } from '../../prompts/teaching-plan-4 - lines.js';
import { GetTask } from '../../tasks/get/index.js';
import { OnTextStepChunk } from '../../tasks/index.js';
import { CreateUsage } from '../../usage-entries/create/index.js';
import { isImageMessage, recordUsage } from '../generate-steps-with-lines/impl.js';
import { DocumentOptionsSchema } from '../schemas.js';
import { OpenaiUploadFile } from '../upload-file/index.js';
import { Def, serviceName } from './def.js';
import { OPENAI_CONVS } from '../simple-answer/impl.js';

export const createService = (
    context: {
        getUserId: Context.GetUserId
        getOpenaiSession: Context.getOpenaiSession
        getOpenaiWS: Context.getOpenaiWS
        getTaskAbortContoller: Context.getTaskAbortContoller
    },
    depends: {
        createUsage: Service<CreateUsage>;
        getTask: Service<GetTask>;
        compactForTextSteps: Service<CompactForTextSteps>;
        onTextStepChunk: Service<OnTextStepChunk>;
        openaiUploadFile: Service<OpenaiUploadFile>;
    },
) =>
    createBaseService<Def>(serviceName, ['taskUid'], async (params, scope, errorout, warn) => {

    const { task, taskGroup } = (await depends.getTask({ uid: params.taskUid, include: ["taskGroup"] }, scope)).data

    const input = task.input as TextStepsInput

    let messages = (await depends.compactForTextSteps({ conversationUid: taskGroup?.conversationUid! }, scope)).data.messages

    if(OPENAI_CONVS[taskGroup!.conversationUid!]) {

        messages = messages.filter(m => 
            m.addedAt > OPENAI_CONVS[taskGroup!.conversationUid!].last &&
            (m.type != "assistant" || m.stepsCount! > 1)
        )
        console.log(`[simple-answer] Messages after shortlisted: `, messages, OPENAI_CONVS[taskGroup!.conversationUid!])
    }

    const openai = await context.getOpenaiSession(scope)

    // Validate token sizes up front (same rule as before).
    for (const message of messages) {
        if (isImageMessage(message.type) || message.type === "user-audio") continue
        const estimatedTokens = calculateEstimatedToken([{ content: message.content }])
        if (estimatedTokens > MAX_INPUT_TOKENS) {
            console.error(`MAX_INPUT_TOKEN_EXCEEDED.`, message.type, message.content)
            throw new Error(`MAX_INPUT_TOKEN_EXCEEDED. tokens: ${estimatedTokens}. key: ${message.uid}`)
        }
    }

    // Upload all images in parallel before building the input.
    const fileIdByMessageUid = new Map<string, string>()
    await Promise.all(
        messages
            .filter(m => isImageMessage(m.type))
            .map(async m => {
                const fileId = (await depends.openaiUploadFile({
                    cacheKey: m.imageUid!, 
                    base64: m.imageBase64!,
                }, scope)).data.fileId
                fileIdByMessageUid.set(m.uid, fileId)
            })
    )

    const inputItems: ResponseInputItem[] = []

    // const inlcudesPageAnalysis = messages.find(m => m.type == "page-analysis")

    for (const message of messages) {

        if(message.type == "user-audio") {
            continue;
        }
        

        if (message.type === "page-image" || message.type === "user-upload-image") {
            const caption = message.type === "page-image"
                ? "The following image is the textbook page the user is looking at."
                : "The following image was uploaded by the user."

            const content: ResponseInputContent[] = [
                { type: "input_text", text: caption },
                { type: "input_image", file_id: fileIdByMessageUid.get(message.uid)!, detail: "high" },
            ]
            inputItems.push({ role: "user", content })
            continue
        }

        let role: 'system' | 'user' | 'assistant' | 'developer' = "user"
        switch (message.type) {
            case "instructions": role = "developer"; break;
            case "page-analysis": role = "developer"; break;
            case "page-knowledge": role = "developer"; break;
            case "user-text": role = "user"; break;
            case "assistant": role = "assistant"; break;
            case "user-info": role = "developer"; break;
            case "knowledge-topic": role = "developer"; break;
            case "knowledge-item": role = "developer"; break;
            case "quiz-question": role = "developer"; break;
            case "flashcard": role = "developer"; break;
        }

        inputItems.push({ role, content: message.content! })
    }

    let instructions = TEACHING_PLAN
    if(messages.find(m => m.type == "user-info")) {

        instructions += '\n\n' + PROMPT_USER_INFO()
    }
    if (input.pageIndex) {
        instructions += '\n\n' + TEACH_PLAN_SOURCE_OF_TRUTH
    }


        // const model = 'gpt-5.4-mini-2026-03-17'


        // const model = 'gpt-5.5-2026-04-23'

        // const model = 'gpt-5.4-2026-03-05'

        // const model = 'gpt-5.6-sol'

        // const model = 'gpt-5.6-terra'

        const model = 'gpt-5.6-luna'
        const priority = true

        const activeAbortController = await context.getTaskAbortContoller(scope, task.uid)

    
        console.log(`openaiSimpleAnswer 0`)


        // const connection = await context.getOpenaiWS(scope)

        // connection.send({
        //     type: "response.create",
        //     model,
        //     instructions,
        //     input: inputItems,
        //     text: {
        //         format: zodTextFormat(SimpleAnswerSchema(generateTitle, includesAssessment), 'simpleAnswerSchema'),
        //     },
        //     service_tier: priority ? 'priority' : 'default',
        //     });

        const response = await openai.responses.create({
            model,
            instructions,
            input: inputItems, //tempLastConvId ? "Hi" : inputItems,
            text: {
                format: zodTextFormat(DocumentOptionsSchema, 'options_payload'),
            },
            service_tier: priority ? 'priority' : 'default',
            previous_response_id: OPENAI_CONVS[taskGroup!.conversationUid!]?.lastResponseId,
            reasoning: {
                // effort: 'none' // should not assign none, because it case math incorrect answer.
            }
        }, {
            signal: activeAbortController.signal,
            timeout: 1000 * 10,
        });


        console.log(`openaiSimpleAnswer 1`)

        
        // const splitter = new JsonLineSplitter<any>(async (index, step) => {});
        
        let usage = response.usage

        const jsonText = response.output_text;
        if (!jsonText) {
            throw new Error('OpenAI successfully evaluated the step but returned an empty content string.');
        }

        // Parse string text output back into a true JavaScript data block
        const json = JSON.parse(jsonText);
        OPENAI_CONVS[taskGroup!.conversationUid!] = {
            lastResponseId: response.id,
            last: new Date().toISOString()
        }


        await recordUsage(model, usage, priority, 'teaching', depends.createUsage, scope)


        return {
            ...(json as Def["Data"])
        };
    });

