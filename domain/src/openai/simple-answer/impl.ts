import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod.js';
import { ResponseInputContent, ResponseInputItem } from 'openai/resources/responses/responses.mjs';
import { MAX_INPUT_TOKENS } from '../../config.js';
import { Context } from '../../context.js';
import { CompactForTextSteps } from '../../conversations/index.js';
import { TextStepOutputChunk, TextStepsInput } from '../../entities/Task.js';
import { calculateEstimatedToken } from '../../functions/others.js';
import { PROMPT_USER_INFO, TEACH_PLAN_KNOWLEDGE, TEACH_PLAN_SOURCE_OF_TRUTH, TEACHING_PLAN } from '../../prompts/teaching-plan-4 - lines.js';
import { GetTask } from '../../tasks/get/index.js';
import { OnTextStepChunk } from '../../tasks/index.js';
import { CreateUsage } from '../../usage-entries/create/index.js';
import { isImageMessage, recordUsage } from '../generate-steps-with-lines/impl.js';
import { OpenaiUploadFile } from '../upload-file/index.js';
import { Def, serviceName } from './def.js';
import { SimpleAnswerSchema } from './schema.js';



  const SYSTEM_INSTRUCTION = `
Set action as 'continuationPlan' to an object describing what remains to be taught when the user's request requires further explanation, visualize, details, or skills to achieve the learning objective. Otherwise, set it to 'null'.

Rules:
1. If the user asks to explain, teach, or understand a concept, or requests a solution that requires step-by-step teaching, set action as continuationPlan with the specific content the next model should teach. Do not provide the full explanation in this step. Briefly acknowledge the request. Only set continuationPlan to null if the request can be answered directly without further teaching.
2. Do not ask the user questions when action equals 'continuationPlan'. If clarification is genuinely required before proceeding, ask the question without setting action to 'continuationPlan'.
3. If the request can be fulfilled directly without further teaching, answer normally and don't set action as 'continuationPlan'.
4. Treat requests to explain again, re-explain, clarify, simplify, or explain further as requests for teaching, and set action as 'continuationPlan'.
5. If teaching strategy of last inquery not finished, and user need visual, set action as continuationPlan.
`

    ;


// TODO: should be on redis:
export const OPENAI_CONVS: {[key: string]: {
    last: string;
    lastResponseId: string;
}} = {}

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

    const userMsgs = messages.filter(m => m.type == "user-text")
    const generateTitle = userMsgs.length > 0 && userMsgs.length <= 5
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
        inputItems.push({
            role: 'developer',
            content: `Assess and evaluate user on knowledge items and add assessments record when applicable, check Adaptive Teaching and Assessment Rules.`
        })
    }

    instructions += '\n\n' + SYSTEM_INSTRUCTION


    const lastUserMsgLang = messages.findLast(m => m.userTextLang)?.userTextLang

    if(lastUserMsgLang == "ar") { 
        inputItems.push({
            role: 'developer',
            content: `- Apply Tashkeel to the textToSay field of each line object only. Use the Tashkeel defined in the textbook page, if available. Otherwise, apply appropriate Arabic diacritics.
- Preserve the intended meaning of each word according to its context.
- Use correct Arabic grammatical and lexical diacritics.
- For educational and mathematical content, use the established terminology and its correct vocalization.
- Do not guess diacritics based only on the written word; consider the surrounding sentence and subject.            
            `
        })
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

        const responseStream = await openai.responses.create({
            model,
            instructions,
            input: inputItems, //tempLastConvId ? "Hi" : inputItems,
            stream: true,
            text: {
                format: zodTextFormat(SimpleAnswerSchema(generateTitle, includesAssessment), 'simpleAnswerSchema'),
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
        
        let usage: OpenAI.Responses.ResponseUsage | undefined;

        let responseText = '';
        let firstChunkReached = false
        for await (const event of responseStream) {
            if (activeAbortController.signal.aborted) {
                break;
            }



            switch (event.type) {
                case "response.created":
                    break;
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
                                    ...(data.action?.type == "showExistingVisual" ? {
                                        stepIdOfDiferenVisual: data.action.stepId,
                                        effects: data.action.effects,
                                    } : {})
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
                    usage = event.response.usage;
                    OPENAI_CONVS[taskGroup!.conversationUid!] = {
                        lastResponseId: event.response.id,
                        last: new Date().toISOString()
                    }
                    break;
                case "response.incomplete": {
                    usage = event.response.usage;
                    console.warn(`⚠️ Response incomplete:`, event.response.incomplete_details);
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

        await recordUsage(model, usage, priority, 'teaching', depends.createUsage, scope)


        // const output = await splitter.getJson() as Def["Data"];
        const json = JSON.parse(responseText)

        console.log(responseText, "%%%%%")
        

        if(json.action?.visiual == "whiteboard") {
            json.action.visiual = "general"
        }

        return {
            ...(json as Def["Data"])
        };
    });


    type StreamText = {
        textToSay: string;
        lang: string;
        partId?: string;
        action?: Def["Data"]["action"];
      };
      
      function handleBeforeContinuationPlan(
        responseText: string,
        handler: (data: StreamText) => void
      ) {
        const marker = /"partId"\s*:/;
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