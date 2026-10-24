import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod.js';
import { ResponseInputContent, ResponseInputItem } from 'openai/resources/responses/responses.mjs';
import { MAX_INPUT_TOKENS } from '../../config.js';
import { Context } from '../../context.js';
import { CompactForTextSteps } from '../../conversations/index.js';
import { TextStepOutputChunk, TextStepsInput } from '../../entities/Task.js';
import { JsonLineSplitter } from '../../functions/json-splitter.js';
import { calculateEstimatedToken } from '../../functions/others.js';
import { PROMPT_USER_INFO, TEACH_PLAN_KNOWLEDGE, TEACH_PLAN_SOURCE_OF_TRUTH, TEACHING_PLAN } from '../../prompts/teaching-plan-4 - lines.js';
import { GetTask } from '../../tasks/get/index.js';
import { CreateUsage } from '../../usage/create/index.js';
import { isImageMessage, recordUsage } from '../generate-steps-with-lines/impl.js';
import { Def, serviceName } from './def.js';
import { SimpleAnswerSchema } from './schema.js';
import { OnTextStepChunk } from '../../tasks/index.js';
import { CreateItem, GetItem } from '@dija/taj-data-services';
import { OpenaiUploadFile } from '../upload-file/index.js';



  const SYSTEM_INSTRUCTION = `
Set 'continuationPlan' to an object describing what remains to be taught when further details or skills are required to complete the current learning objective. Otherwise, set it to 'null'.
Rules:
1. If fulfilling the user's request requires additional details, skills, or tools, do not perform the detailed work in this step. Briefly acknowledge the request and populate 'continuationPlan' with the specific work required for the next model to complete.
2. Do not ask the user questions when populating 'continuationPlan'. If clarification is genuinely required before proceeding, ask the question and set 'continuationPlan' to 'null'.
3. If the request can be fulfilled directly without further skills or tools, answer the user normally and set 'continuationPlan' to 'null'.
`

    ;

export const createService = (
    context: {
        getUserId: Context.GetUserId
        getOpenaiSession: Context.getOpenaiSession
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

    const messages = (await depends.compactForTextSteps({ conversationUid: taskGroup?.conversationUid! }, scope)).data.messages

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
        }

        inputItems.push({ role, content: message.content! })
    }

    const userMsgs = messages.filter(m => m.type == "user-text")
    const generateTitle = userMsgs.length == 1 || userMsgs.length == 5
    const includesAssessment = messages.find(m => m.type == "page-knowledge" && m.bookUid == input.bookUid && m.pageIndex == input.pageIndex) !== undefined

    let instructions = TEACHING_PLAN
    if(messages.find(m => m.type == "user-info")) {

        instructions += '\n\n' + PROMPT_USER_INFO()
    }
    if (input.pageIndex) {
        instructions += '\n\n' + TEACH_PLAN_SOURCE_OF_TRUTH
    }
    if (includesAssessment) {
        instructions += '\n\n' + TEACH_PLAN_KNOWLEDGE
    }

    instructions += '\n\n' + SYSTEM_INSTRUCTION

    console.log(instructions)

        // const model = 'gpt-5.4-mini-2026-03-17'


        // const model = 'gpt-5.5-2026-04-23'

        // const model = 'gpt-5.4-2026-03-05'

        // const model = 'gpt-5.6-sol'

        // const model = 'gpt-5.6-terra'

        const model = 'gpt-5.6-luna'

        const activeAbortController = await context.getTaskAbortContoller(scope, task.uid)

    
        console.log(">>>>>")
        const responseStream = await openai.responses.create({
            model,
            instructions,
            input: inputItems,
            stream: true,
            text: {
                format: zodTextFormat(SimpleAnswerSchema(generateTitle, includesAssessment), 'simpleAnswerSchema'),
            },
            service_tier: 'priority',
        }, {
            signal: activeAbortController.signal
        });


        
        // const splitter = new JsonLineSplitter<any>(async (index, step) => {});
        
        let usage: OpenAI.Responses.ResponseUsage | undefined;

        let responseText = '';
        let firstChunkReached = false
        for await (const event of responseStream) {
            if (activeAbortController.signal.aborted) {
                break;
            }

            switch (event.type) {
                case "response.output_text.delta": {
                    responseText += event.delta
                    if(!firstChunkReached) {
                        handleBeforeContinuationPlan(responseText, async (data) => {
                            firstChunkReached = true
                            
                            const chunk: TextStepOutputChunk = {
                                stepIndex: 0,
                                stepId: `${taskGroup!.uid}-s-0`,
                                lines: [{
                                    lineId: `${taskGroup!.uid}-s-0-l-0`,
                                    lang: data.lang as 'en' | 'ar',
                                    textToSay: data.textToSay,
                                    partId: data.partId,
                                }],
                            }
                            await depends.onTextStepChunk({
                                conversationUid: taskGroup?.conversationUid!,
                                taskUid: params.taskUid,
                                type: "step",
                                chunk,
                            }, scope);
                        });
                    }
                    break;
                }

                case "response.output_item.added": {
                    if (event.item.type === "function_call") {
                        // pendingToolCalls.set(event.output_index, {
                        //     id: event.item.call_id,
                        //     name: event.item.name,
                        //     argsBuffer: event.item.arguments ?? '',
                        // });
                    }
                    break;
                }

                case "response.function_call_arguments.delta": {
                    // const pending = pendingToolCalls.get(event.output_index);
                    // if (pending) pending.argsBuffer += event.delta;
                    break;
                }

                case "response.function_call_arguments.done": {
                    // Authoritative full arguments string.
                    // const pending = pendingToolCalls.get(event.output_index);
                    // if (pending) pending.argsBuffer = event.arguments;
                    break;
                }

                case "response.completed":
                case "response.incomplete": {
                    usage = event.response.usage;
                    if (event.type === "response.incomplete") {
                        console.warn(`⚠️ Response incomplete:`, event.response.incomplete_details);
                    }
                    break;
                }

                case "response.failed": {
                    usage = event.response.usage;
                    throw new Error(`OPENAI_RESPONSE_FAILED: ${JSON.stringify(event.response.error)}`);
                }

                case "error": {
                    throw new Error(`OPENAI_STREAM_ERROR: ${event.message}`);
                }
            }
        }

        if (!activeAbortController.signal.aborted) {
            // Only valid when the response completed; an aborted stream leaves incomplete JSON.
            // splitter.end()
        }

        await recordUsage(model, usage, 'teaching', depends.createUsage, scope)

        console.log(JSON.stringify(responseText), "******")

        // const output = await splitter.getJson() as Def["Data"];
        const json = JSON.parse(responseText)
        

        if(json.continuationPlan?.visiual == "whiteboard") {
            json.continuationPlan.visiual = "general"
        }

        return {
            ...(json as Def["Data"])
        };
    });


    type StreamText = {
        textToSay: string;
        lang: string;
        partId?: string;
      };
      
      function handleBeforeContinuationPlan(
        responseText: string,
        handler: (data: StreamText) => void
      ) {
        const marker = /"continuationPlan"\s*:/;
        const match = marker.exec(responseText);
      
        if (!match) return;
      
        const precedingJson = responseText.slice(0, match.index).trimEnd();
      
        // Close the object before continuationPlan.
        const json = precedingJson.replace(/,\s*$/, '') + '}';
      
        try {
          const data = JSON.parse(json) as StreamText;
          handler(data);
        } catch {
          // The preceding JSON may not be complete yet.
        }
      }