// import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
// import he from 'he';
// import { zodResponseFormat } from 'openai/helpers/zod.js';
// import { z } from 'zod';
// import { Context } from '../../context.js';
// import { PageId } from '../../entities/Page.js';
// import { AnalyzePageInput, ValidatePageAnalysisOutput } from '../../entities/Task.js';
// import { calculateCost } from '../../functions/pricing.js';
// import { GET_OCR_SYSTEM_INSTRUCTION, VALIDATE_OCR_SYSTEM_INSTRUCTION } from '../../prompts/ocr.js';
// import { GetTask } from '../../tasks/get/index.js';
// import { CreateUsage } from '../../usage-entries/create/index.js';
// import { Def, serviceName } from './def.js';
// import OpenAI from 'openai';



// // 🛠️ DEFINE THE EXACT STRUCTURAL SCHEMA USING ZOD FOR OPENAI COMPLIANCE
// const validateAnalysisSchema = z.object({
//     correctedParts: z.array(
//             z.object({
//                 id: z.string(),
//                 content: z.string(),
//             }))
//   });

// export const createService = (
//     context: {
//         getUserId: Context.GetUserId
//         getOpenaiSession: Context.getOpenaiSession
//         getPageImageBase64: Context.getPageImageBase64
//     },
//     depends: {
//         createUsage: Service<CreateUsage>;
//         getTask: Service<GetTask>;
//     },
// ) =>
//     createBaseService<Def>(serviceName, ['taskUid'], async (params, scope, errorout, warn) => {

//         const task = (await depends.getTask({ uid: params.taskUid }, scope)).data.task

//         const input = task.input as AnalyzePageInput

//         // const model = 'gpt-5.4-mini-2026-03-17'

//         const openai = await context.getOpenaiSession(scope)


//         // const model = 'gpt-5.5-2026-04-23'

//         // const model = 'gpt-5.4-2026-03-05'
//         // const model = 'gpt-5.4-mini-2026-03-17'

//         // const model = 'gpt-5.6-sol'

//         // const model = 'gpt-5.6-terra'

//         const model = 'gpt-5.6-luna'


//         const instructions = GET_OCR_SYSTEM_INSTRUCTION(true, true)


//         const {bookUid, pageIndex} = PageId.parse(input.pageUid)
//         const base64 = await context.getPageImageBase64(scope, bookUid, pageIndex)
//         const dataUrl = `data:image/png;base64,${base64}`;
        
//         const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
//             { role: 'user', content: instructions },
//             {
//                 role: "user",
//                 content: [
//                     {
//                         type: "image_url",
//                         image_url: {
//                             url: dataUrl,
//                             detail: "high",
//                         },
//                     },
//                 ]
//             },
//             { role: 'user', content: VALIDATE_OCR_SYSTEM_INSTRUCTION },
//             {
//                 role: 'user',
//                 content: JSON.stringify(
//                     params.parts.map(p => ({
//                               id: p.id,
//                               content: p.content,
//                     }))
//                 ),
//             },
//         ]
//         if(params.prevValidations) {
//             params.prevValidations.forEach(prev => {
//                 messages.push({
//                     role: 'user',
//                     content: JSON.stringify(prev),
//                 })
//                 messages.push({
//                     role: 'user',
//                     content: "Validate corrected parts, then write only new corrected parts that not yet fixed. ",
//                 })
//             })
//         }
//         const response = await openai.chat.completions.create({
//             //       model: 'gpt-4o', // Premium choice model for deep layout reasoning and structured schemas
//             model,
//             //       model: 'o3-mini', // Premium choice model for deep layout reasoning and structured schemas
//             messages,
//             response_format: zodResponseFormat(validateAnalysisSchema, 'validateAnalysis'), // Enforces structure natively
//             //       temperature: 0.2 // Lower temp minimizes structural code formatting slip-ups
//             // reasoning_effort: 'high'
//         });


//         const usage = response.usage
//         const reasoningTokens = (usage?.completion_tokens_details as any)?.reasoning_tokens ?? 0

//         const tokensCount = {
//             input: usage?.prompt_tokens ?? 0,
//             cachedInput: usage?.prompt_tokens_details?.cached_tokens ?? 0,
//             output: usage?.completion_tokens ?? 0,
//         }
//         const cost = calculateCost(model, tokensCount)
        

//         await depends.createUsage({
//             task: 'validate-page-analysis',
//             model,
//             type: 'tokens',
//             cost: cost.total,
//             tokens: tokensCount,
//             info: `Input tokens: ${tokensCount.input} costs: ${cost.input}, Cached Input tokens: ${tokensCount.cachedInput} costs: ${cost.cachedInput}, output: ${tokensCount.output} includes reasoning tokens (${reasoningTokens}) costs: ${cost.output}. model: ${model}. Details: ${JSON.stringify(usage)}`
//         }, scope)

//         const jsonText = response.choices[0].message.content;
//         if (!jsonText) {
//             throw new Error('OpenAI successfully evaluated the step but returned an empty content string.');
//         }

//         console.log(`>>>>>`, jsonText)
//         // Parse string text output back into a true JavaScript data block
//         const data = JSON.parse(jsonText);

//           // Convert to absolute pixels for your final application use
//           const correctedParts =  data.correctedParts.map((part: any) => {
          
//                 const partData: ValidatePageAnalysisOutput["correctedParts"]["0"] = {
//                   id: part.id,
//                   content: he.decode(part.content),
//                 }
//                 return partData
//               });

//         return {
//             correctedParts
//         };
//     });
