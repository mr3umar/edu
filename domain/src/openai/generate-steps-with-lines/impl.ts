import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import OpenAI from 'openai';
import { zodResponseFormat } from "openai/helpers/zod.js";
import { MAX_INPUT_TOKENS } from '../../config.js';
import { Context } from '../../context.js';
import { TextStepOutputChunk, TextStepsInput } from '../../entities/Task.js';
import { JsonLineSplitter } from '../../functions/json-splitter.js';
import { calculateEstimatedToken } from '../../functions/others.js';
import { calculateCost } from '../../functions/pricing.js';
import { CompactForTextSteps } from '../../conversations/compact-for-text-steps/index.js';
import { BOARD_INSTRUCTIONS, PROMPT_LONG_DIV, PROMPT_USER_INFO, TEACH_PLAN_KNOWLEDGE, TEACH_PLAN_SOURCE_OF_TRUTH, TEACHING_PLAN, TEACHING_STRATEGIES } from '../../prompts/teaching-plan-4 - lines.js';
import { AgentLines } from '../../server/types.js';
import { GetTask } from '../../tasks/get/index.js';
import { OnTextStepChunk } from '../../tasks/index.js';
import { CallTool } from '../../tools/call/index.js';
import { CreateUsage } from '../../usage-entries/create/index.js';
import { DocumentOptionsSchema, DocumentTeachingWithLinesSchema } from '../schemas.js';
import { Def, serviceName } from './def.js';

import { toFile } from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { OpenaiUploadFile } from '../upload-file/index.js';
import { SLIDES_PROMPT } from '../../prompts/slides.js';
import { OPENAI_CONVS } from '../simple-answer/impl.js';


interface PendingToolCall {
    id: string;
    name: string;
    argsBuffer: string;
}


// TODO: should be on redis:
// const OPENAI_CONVS: {[key: string]: {
//     last: string;
//     lastResponseId: string;
// }} = {}

export const createService = (
    context: {
        getUserId: Context.GetUserId
        getOpenaiSession: Context.getOpenaiSession
        getTaskAbortContoller: Context.getTaskAbortContoller
        fetch: Context.Fetch
    },
    depends: {
        // callTool: Service<CallTool>;
        onTextStepChunk: Service<OnTextStepChunk>;
        createUsage: Service<CreateUsage>;
        getTask: Service<GetTask>;
        compactForTextSteps: Service<CompactForTextSteps>;
        callTool: Service<CallTool>;
        openaiUploadFile: Service<OpenaiUploadFile>;
    },
) => createBaseService<Def>(serviceName, ['taskUid'], async (params, scope, errorout, warn) => {



    const { task, taskGroup } = (await depends.getTask({ uid: params.taskUid, include: ["taskGroup"] }, scope)).data

    const input = task.input as TextStepsInput

    let messages = (await depends.compactForTextSteps({ conversationUid: taskGroup?.conversationUid! }, scope)).data.messages

    if(OPENAI_CONVS[taskGroup!.conversationUid!]) {

        messages = messages.filter(m => 
            m.addedAt > OPENAI_CONVS[taskGroup!.conversationUid!].last &&
            (
                m.type != "assistant" //|| m.stepsCount! > 1
            )
        )

        console.log(`[generate steps] Messages after shortlisted: `, messages, OPENAI_CONVS[taskGroup!.conversationUid!])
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

        let role: 'system' | 'user' | 'assistant'| 'developer' = "user"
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
    // const generateTitle = userMsgs.length == 1 || userMsgs.length == 5
    const generateTitle = false // now it managed by simple answer service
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

    const lastUserMsgLang = params.lang ?? messages.findLast(m => m.userTextLang)?.userTextLang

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


    if (params.continuationPlan) {
        // inputItems.push({
        //     role: 'assistant',
        //     content: params.continuationPlan.textToSay
        // })
        inputItems.push({
            role: 'developer',
            content: `You said "${params.continuationPlan.textToSay}", that was your last message and it is already been delivered to the user. Do not repeat, paraphrase, summarize, or acknowledge it again. Continue and start directly with the next details or actions, as if continuing your own previous response.`
        })
        console.log(`You said "${params.continuationPlan.textToSay}", that was your last message and it is already been delivered to the user. Do not repeat, paraphrase, summarize, or acknowledge it again. Continue and start directly with the next details or actions, as if continuing your own previous response.`)
    }

    const dir = lastUserMsgLang == 'ar' ? 'rtl' : undefined
    if(params.continuationPlan?.visualType == "math.longDivision") {
        inputItems.push({
            role: 'developer',
            content: PROMPT_LONG_DIV
        })
    }
    else {

        instructions += '\n\n' + SLIDES_PROMPT(dir)

        // const content = BOARD_INSTRUCTIONS(dir)
        // inputItems.push({
        //     role: 'developer',
        //     content
        // })
    }

    if(params.continuationPlan?.strategy) {

        inputItems.push({
            role: 'developer',
            content: TEACHING_STRATEGIES[params.continuationPlan?.strategy]
        })

        console.log(`strategy prompt:`, TEACHING_STRATEGIES[params.continuationPlan?.strategy])
    }


    // const pageViewed = messages.find(m => m.type == "page-image") !== undefined
    // 🔧 Executes a fully-assembled tool call via depends.callTool and
    // returns the string result that gets fed back as a `function_call_output`.
    async function executeToolCall(call: PendingToolCall): Promise<string> {
        let args: any;
        try {
            args = call.argsBuffer ? JSON.parse(call.argsBuffer) : {};
        } catch (err) {
            console.error(`❌ Failed to parse arguments for tool "${call.name}":`, call.argsBuffer, err);
            return JSON.stringify({ ok: false, error: 'invalid_arguments_json' });
        }

        try {
            console.log(`🤖 Delegating tool call: ${call.name}(${JSON.stringify(args)})`);
            const result = await depends.callTool({ name: call.name, args }, scope);
            return typeof result === 'string' ? result : JSON.stringify(result ?? { ok: true });
        } catch (err) {
            console.error(`❌ delegate.callTool failed for "${call.name}":`, err);
            return JSON.stringify({ ok: false, error: 'tool_execution_failed' });
        }
    }


    const activeAbortController = await context.getTaskAbortContoller(scope, task.uid)

    const splitter = new JsonLineSplitter<AgentLines>(async (index, step) => {
        index += params.stepIndexFrom ?? 0

        if (activeAbortController?.signal.aborted) {
            return;
        }

        const aiLineIds = step.lines.map(l => l.lineId)
        step.lines.forEach((l, li) => {
            l.lineId = `${taskGroup!.uid}-s-${index}-l-${li}`
            l.className = `line-${l.lineId}`
            if(l.partId) {
                l.partId = String(l.partId)
            }
        })
        if(step.boardContent) {
            step.boardContent = {
                type: params.continuationPlan?.visualType ?? 'general',
                content: step.boardContent
            }
        }
        if (step.boardContent?.content?.richHtmlWithSVGAndMathML) {
            step.boardContent!.content!.html =
                normalizeBoardLineIds(step.boardContent!.content!.richHtmlWithSVGAndMathML, step.lines, aiLineIds)
            delete step.boardContent?.content?.richHtmlWithSVGAndMathML
        }
        const chunk: TextStepOutputChunk = {
            stepIndex: index,
            stepId: `${taskGroup!.uid}-s-${index}`,
            lines: step.lines.map(l => ({
                ...l,
                ...(l.effects ? {
                    effects: l.effects
                } : {})
            })),
            boardContent: step.boardContent,
        }
        await depends.onTextStepChunk({
            conversationUid: taskGroup?.conversationUid!,
            taskUid: params.taskUid,
            type: "step",
            chunk,
        }, scope);

    }, "steps");

    try {
        const model = "gpt-5.6-luna"
        const priority = false

        const responseStream = await openai.responses.create({
            model,
            instructions,
            input: inputItems,
            stream: true,
            text: {
                format: input.mode === 'options'
                    ? zodTextFormat(DocumentOptionsSchema, 'options_payload')
                    : zodTextFormat(DocumentTeachingWithLinesSchema(generateTitle, includesAssessment, dir, params.continuationPlan?.visualType ?? 'general', lastUserMsgLang), 'teaching_payload'),
            },
            service_tier: priority ? 'priority' : 'default',
            previous_response_id: OPENAI_CONVS[taskGroup!.conversationUid!]?.lastResponseId,
        }, {
            signal: activeAbortController.signal,
            timeout: 1000 * 10,
        });

        let fullAssistantResponse = "";

        // 🔧 Function calls keyed by output_index. `call_id` and `name` arrive
        // on response.output_item.added; arguments stream in as deltas.
        const pendingToolCalls = new Map<number, PendingToolCall>();

        let usage: OpenAI.Responses.ResponseUsage | undefined;

        for await (const event of responseStream) {
            if (activeAbortController.signal.aborted) {
                break;
            }

            switch (event.type) {
                case "response.created":
                    break;
                case "response.output_text.delta": {
                    fullAssistantResponse += event.delta;
                    splitter.push(event.delta);
                    break;
                }

                case "response.output_item.added": {
                    if (event.item.type === "function_call") {
                        pendingToolCalls.set(event.output_index, {
                            id: event.item.call_id,
                            name: event.item.name,
                            argsBuffer: event.item.arguments ?? '',
                        });
                    }
                    break;
                }

                case "response.function_call_arguments.delta": {
                    const pending = pendingToolCalls.get(event.output_index);
                    if (pending) pending.argsBuffer += event.delta;
                    break;
                }

                case "response.function_call_arguments.done": {
                    // Authoritative full arguments string.
                    const pending = pendingToolCalls.get(event.output_index);
                    if (pending) pending.argsBuffer = event.arguments;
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
            splitter.end()
        }

        await recordUsage(model, usage, true, 'teaching', depends.createUsage, scope)

        // If the model requested tool calls, execute them and continue.
        if (pendingToolCalls.size > 0) {
            const orderedCalls = Array.from(pendingToolCalls.entries())
                .sort(([a], [b]) => a - b)
                .map(([, call]) => call);

            if (fullAssistantResponse) {
                inputItems.push({ role: "assistant", content: fullAssistantResponse });
            }

            // Echo the function_call items so each function_call_output has a
            // matching call in the input.
            for (const call of orderedCalls) {
                inputItems.push({
                    type: "function_call",
                    call_id: call.id,
                    name: call.name,
                    arguments: call.argsBuffer,
                });
            }

            for (const call of orderedCalls) {
                console.log(`[text-openai-lines] 🤖 Executing tool call: ${call.name}(${call.argsBuffer})`);
                const resultContent = await executeToolCall(call);
                inputItems.push({
                    type: "function_call_output",
                    call_id: call.id,
                    output: resultContent,
                });
            }

            await continueAfterToolCalls();
        } else if (fullAssistantResponse) {
            inputItems.push({ role: "assistant", content: fullAssistantResponse });
        }

        // 🔁 Re-requests a completion with the tool calls + outputs appended
        // so the model can continue the turn after seeing tool output.
        async function continueAfterToolCalls() {
            const toolModel = 'gpt-4o-2024-08-06'
            const followUpStream = await openai.responses.create({
                model: toolModel,
                instructions,
                input: inputItems,
                stream: true,
            }, {
                signal: activeAbortController?.signal,
            });

            let followUpText = "";
            let toolUsage: OpenAI.Responses.ResponseUsage | undefined;

            for await (const event of followUpStream) {
                if (event.type === "response.output_text.delta") {
                    followUpText += event.delta;
                    console.warn(`Not implemented..`)
                } else if (event.type === "response.completed" || event.type === "response.incomplete") {
                    toolUsage = event.response.usage;
                } else if (event.type === "response.failed") {
                    throw new Error(`OPENAI_RESPONSE_FAILED: ${JSON.stringify(event.response.error)}`);
                }
            }

            const tokensCount = toTokensCount(toolUsage)
            const cost = calculateCost(toolModel, tokensCount, priority)
            console.log(`[tool cost] Input tokens: ${tokensCount.input} costs: ${cost.input}, Cached Input tokens: ${tokensCount.cachedInput} costs: ${cost.cachedInput}, output: ${tokensCount.output} includes reasoning tokens (${toolUsage?.output_tokens_details?.reasoning_tokens ?? 0}) costs: ${cost.output}. model: ${toolModel}. Details: ${JSON.stringify(toolUsage)}`)

            if (followUpText) {
                inputItems.push({ role: "assistant", content: followUpText });
            }
        }

    } catch (err: any) {
        if (err.name === 'AbortError' || err instanceof OpenAI.APIUserAbortError) {
            console.log('Stream aborted safely by a new user input message.');
        } else {
            console.error('❌ Error during stream generation:', err.message);
        }
    }

    const output = await splitter.getJson() as Def["Data"]["output"];

    return {
        output: {
            ...output,
            steps: output.steps.map((step, si) => {
                si += params.stepIndexFrom ?? 0

                step.stepId = `${taskGroup!.uid}-s-${si}`

                const aiLineIds = step.lines.map(l => l.lineId)
                step.lines.forEach((l, li) => {
                    l.lineId = `${taskGroup!.uid}-s-${si}-l-${li}`
                    l.className = `line-${l.lineId}`
                    if(l.partId) {
                        l.partId = String(l.partId)
                    }
                })
                if(step.boardContent) {
                    step.boardContent = {
                        type: params.continuationPlan?.visualType ?? 'general',
                        content: step.boardContent
                    }
                }
                if (step.boardContent?.content?.richHtmlWithSVGAndMathML) {
                    step.boardContent!.content!.html =
                        normalizeBoardLineIds(step.boardContent!.content!.richHtmlWithSVGAndMathML, step.lines, aiLineIds)
                    delete step.boardContent?.content?.richHtmlWithSVGAndMathML
                }
                return {
                    ...step,
                    lines: step.lines.map(l => ({
                        ...l,
                        ...(l.effects ? {
                            effects: l.effects
                        } : {})
                    })),
                }
            }),
            runOptions: {
                generateTitle,
                includesAssessment,
            }
        }
    };


});


export const normalizeBoardLineIds = (
    html: string,
    lines: TextStepOutputChunk["lines"],
    aiLineIds: string[],
): string => {
    const lineIdMap = new Map(
        aiLineIds.map((aiLineId, i) => [
            `line-${aiLineId}`,
            lines[i].className,
        ])
    );

    return html.replace(
        /class=(["'])(.*?)\1/g,
        (match, quote: string, classes: string) => {
            const updatedClasses = classes
                .split(/\s+/)
                .map(cls => {
                    if (!cls.startsWith("line-")) return cls;

                    const newClassName = lineIdMap.get(cls);
                    return newClassName ? newClassName : cls;
                })
                .join(" ");

            return `class=${quote}${updatedClasses}${quote}`;
        }
    );
};


type ResponseInputItem = OpenAI.Responses.ResponseInputItem;
type ResponseInputContent = OpenAI.Responses.ResponseInputContent;

// ─────────────────────────────────────────────────────────────────────────────
// Service
// ─────────────────────────────────────────────────────────────────────────────



// export async function uploadImageToOpenAI(openai: OpenAI, cacheKey: string, url: string): Promise<string> {

//     const cached = uploadedImageCache.get(cacheKey);
//     if (cached) return cached;

//     console.log(`Uploading image to openai ${cacheKey}`)

//     const { bytes, mime } = await loadImageBytes(url);
//     const file = await openai.files.create({
//         file: await toFile(bytes, `${cacheKey}.${extensionFor(mime)}`, { type: mime }),
//         purpose: "vision",
//         expires_after: { anchor: "created_at", seconds: IMAGE_FILE_TTL_SECONDS },
//     });

//     uploadedImageCache.set(cacheKey, file.id);
//     return file.id;
// }



export async function loadImageBytes(url: string): Promise<{ bytes: Buffer; mime: string }> {
    // data:image/png;base64,....
    const dataUrlMatch = /^data:([^;,]+)?(;base64)?,([\s\S]*)$/.exec(url);
    if (dataUrlMatch) {
        const mime = dataUrlMatch[1] || "image/png";
        const isBase64 = !!dataUrlMatch[2];
        const payload = dataUrlMatch[3];
        const bytes = isBase64
            ? Buffer.from(payload, "base64")
            : Buffer.from(decodeURIComponent(payload), "utf-8");
        return { bytes, mime };
    }

    const res = await fetch(url);
    if (!res.ok) {
        throw new Error(`IMAGE_FETCH_FAILED. status: ${res.status}. url: ${url}`);
    }
    const mime = res.headers.get("content-type")?.split(";")[0] || "image/png";
    return { bytes: Buffer.from(await res.arrayBuffer()), mime };
}



export function extensionFor(mime: string): string {
    switch (mime) {
        case "image/jpeg": return "jpg";
        case "image/webp": return "webp";
        case "image/gif": return "gif";
        default: return "png";
    }
}



    // ── usage helpers ────────────────────────────────────────────────────────

    function toTokensCount(u: OpenAI.Responses.ResponseUsage | undefined) {
        const cachedInput = u?.input_tokens_details?.cached_tokens ?? 0;
        const totalInput = u?.input_tokens ?? 0;
    
        return {
            input: totalInput - cachedInput, // uncached input only
            cachedInput,
            output: u?.output_tokens ?? 0,
        };
    }

    export async function recordUsage(model: string, u: OpenAI.Responses.ResponseUsage | undefined, priority: boolean, taskName: string, createUsage: Service<CreateUsage>, scope: any) {
        const tokensCount = toTokensCount(u)
        const reasoningTokens = u?.output_tokens_details?.reasoning_tokens ?? 0
        const cost = calculateCost(model, tokensCount, priority)

        await createUsage({
            task: "teaching",
            model,
            type: 'tokens',
            cost: cost.total,
            tokens: tokensCount,
            info: `Input tokens: ${tokensCount.input} costs: ${cost.input}, Cached Input tokens: ${tokensCount.cachedInput} costs: ${cost.cachedInput}, output: ${tokensCount.output} includes reasoning tokens (${reasoningTokens}) costs: ${cost.output}. model: ${model}. Details: ${JSON.stringify(u)}`
        }, scope)
    }

    export const isImageMessage = (type: string) => type === "page-image" || type === "user-upload-image"
