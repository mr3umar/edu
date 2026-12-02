import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { GoogleGenerativeAI } from "@google/generative-ai";
import he from 'he';
import { Context } from '../../context.js';
import { PageId } from '../../entities/Page.js';
import { AnalyzePageInput, AnalyzePageOutput } from '../../entities/Task.js';
import { denormalize } from '../../functions/denormalize.js';
import { calculateCost } from '../../functions/pricing.js';
import { GET_OCR_SYSTEM_INSTRUCTION } from '../../prompts/ocr.js';
import { GetTask } from '../../tasks/get/index.js';
import { CreateUsage } from '../../usage-entries/create/index.js';
import { documentAnalysisSchema } from '../schemas.js';
import { Def, serviceName } from './def.js';


const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);


export const createService = (
    context: {
        getUserId: Context.GetUserId
        getOpenaiSession: Context.getOpenaiSession
        getPageImageBase64: Context.getPageImageBase64
    },
    depends: {
        createUsage: Service<CreateUsage>;
        getTask: Service<GetTask>;
    },
) =>
    createBaseService<Def>(serviceName, ['taskUid'], async (params, scope, errorout, warn) => {

        const task = (await depends.getTask({ uid: params.taskUid }, scope)).data.task

        const input = task.input as AnalyzePageInput

        
          // const model = "gemini-2.5-pro";
          // Input tokens: 1044 costs: 0.0013050000000000002, output: 7893 costs: 0.07893 model: gemini-2.5-pro. Details: {"promptTokenCount":1044,"candidatesTokenCount":7893,"totalTokenCount":20604,"promptTokensDetails":[{"modality":"TEXT","tokenCount":786},{"modality":"IMAGE","tokenCount":258}],"thoughtsTokenCount":11667,"serviceTier":"standard"}  
          
        //   const model = "gemini-3.1-pro-preview";
        // Input tokens: 1888 costs: 0.003776, output: 8075 costs: 0.0969 model: gemini-3.1-pro-preview. Details: {"promptTokenCount":1888,"candidatesTokenCount":8075,"totalTokenCount":9963,"promptTokensDetails":[{"modality":"TEXT","tokenCount":786},{"modality":"IMAGE","tokenCount":1102}],"serviceTier":"standard"}
        // after removing width and height from word tag
        // Input tokens: 2084 costs: 0.004168, output: 5082 costs: 0.060984000000000003 model: gemini-3.1-pro-preview. Details: {"promptTokenCount":2084,"candidatesTokenCount":5082,"totalTokenCount":7166,"promptTokensDetails":[{"modality":"TEXT","tokenCount":982},{"modality":"IMAGE","tokenCount":1102}],"serviceTier":"standard"}
        
        //   const model = "gemini-3.5-flash-lite";
        //   [07:43:26] INFO: Input tokens: 2212 costs: 0.0006636, Cached Input tokens: 0 costs: 0, output: 9628 + thoughts tokens (0) costs: 0.02407 model: gemini-3.5-flash-lite. Details: {"promptTokenCount":2212,"candidatesTokenCount":9628,"totalTokenCount":11840,"promptTokensDetails":[{"modality":"IMAGE","tokenCount":1102},{"modality":"TEXT","tokenCount":1110}],"serviceTier":"standard"}
        
        const model = "gemini-3.8-flash"; // only with thinking low

        const parseLines = true
          const instructions = GET_OCR_SYSTEM_INSTRUCTION(false, true, true)

          const session = genAI.getGenerativeModel({
            // model: "gemini-2.5-pro",
            model,
        //     gemini-2.5-flash // not accurate in reading numbers
        // gemini-2.5-pro
            generationConfig: { 
                responseMimeType: "application/json", responseSchema: documentAnalysisSchema(parseLines) ,
                thinkingConfig: {
                  thinkingLevel: "low"
                }
            } as any,
            // systemInstruction: instructions,
          });
        
          const {bookUid, pageIndex} = PageId.parse(input.pageUid)
          const base64 = await context.getPageImageBase64(scope, bookUid, pageIndex)

          const result = await session.generateContent([
              instructions,
              { inlineData: { data: base64, mimeType: "image/png" } },
          ]);
        
        
          const usage = result.response.usageMetadata;
        
          console.log("Gemini usage:", usage);
        
          const inputTokens = usage?.promptTokenCount ?? 0;
          const outputTokens = usage?.candidatesTokenCount ?? 0;
          const thoughtsTokens = (usage as any)?.thoughtsTokenCount ?? 0
          const cachedTokens = usage?.cachedContentTokenCount ?? 0;
        
          const tokensCount = {
            input: Math.max(0, inputTokens - cachedTokens),
            cachedInput: cachedTokens,
            output: outputTokens + thoughtsTokens, // gemini does not include thoughts tokens in output
          }
          const cost = calculateCost(model, tokensCount)

        
          
          await depends.createUsage({
            task: 'analyze-page',
            model,
            type: 'tokens',
            cost: cost.total,
            tokens: tokensCount,
            info: `Input tokens: ${tokensCount.input} costs: ${cost.input}, Cached Input tokens: ${tokensCount.cachedInput} costs: ${cost.cachedInput}, output: ${tokensCount.output} + thoughts tokens (${thoughtsTokens}) costs: ${cost.output} model: ${model}. Details: ${JSON.stringify(usage)}`
        }, scope)
        
          const rawData = JSON.parse(result.response.text());

          console.log(rawData)
        
          // Convert to absolute pixels for your final application use
          const parts =  rawData.parts.map((part: any) => {
          
            if(!part.content && part.lines) {
                part.content = part.lines.map((l: any) => l.content).join(" ")
            }
            if(!part.coordinates && part.lines) {
                part.coordinates = getOuterCoordinates(part.lines)
            }
                const partData: AnalyzePageOutput["parts"]["0"] = {
                  id: part.id,
                  type: part.type,
                  blockType: part.blockType,
                  content: part.content ? he.decode(part.content) : '',
                  lines: part.lines,
                  dir: part.dir,
                  parentId: part.parent_id,
                  coordinates: denormalize(
                    part.coordinates.min_x, part.coordinates.min_y,
                    part.coordinates.max_x, part.coordinates.max_y,
                    input.imageWidth, input.imageHeight
                  ),
                  versions: [],
                }
                return partData
              });

        return {
            parts
        };
    });
    
    type Line = {
        content: string;
        coordinates: {
            min_x: number;
            min_y: number;
            max_x: number;
            max_y: number;
        };
    };
    

    function getOuterCoordinates(lines: Line[]) {
        // if (!lines?.length) return undefined;
    
        return {
            min_x: Math.min(...lines.map(line => line.coordinates.min_x)),
            min_y: Math.min(...lines.map(line => line.coordinates.min_y)),
            max_x: Math.max(...lines.map(line => line.coordinates.max_x)),
            max_y: Math.max(...lines.map(line => line.coordinates.max_y)),
        };
    }