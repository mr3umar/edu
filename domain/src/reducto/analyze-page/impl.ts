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
import { Def, serviceName } from './def.js';
import Reducto from 'reductoai';
import { reductoToParts } from '../reducto-parts.js';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);


export const createService = (
    context: {
        getUserId: Context.GetUserId
        getOpenaiSession: Context.getOpenaiSession
        getPageImageFileStream: Context.getPageImageFileStream
    },
    depends: {
        createUsage: Service<CreateUsage>;
        getTask: Service<GetTask>;
    },
) =>
    createBaseService<Def>(serviceName, ['taskUid'], async (params, scope, errorout, warn) => {

        const task = (await depends.getTask({ uid: params.taskUid }, scope)).data.task

        const input = task.input as AnalyzePageInput

      
        const model = `r-1`;

        const [bookUid, pageId] = input.pageUid.split("/")

        const file = await context.getPageImageFileStream(scope, bookUid, Number(pageId))

        const client = new Reducto();
        const uploadResponse = await client.upload({
            file,
        });
        
        // Run the parse operation
        const result = await client.parse.run({
            input: uploadResponse,
            formatting: {
              
            },
            spreadsheet: {
              split_large_tables: {
                enabled: false
              },
              clustering: "disabled"
            },
            settings: {
              timeout: 900,
              model,
            }
        });

        console.log(JSON.stringify(result))

        //   const usage = result.response.usageMetadata;
        
        //   console.log("Gemini usage:", usage);
        
        //   const inputTokens = usage?.promptTokenCount ?? 0;
        //   const outputTokens = usage?.candidatesTokenCount ?? 0;
        //   const thoughtsTokens = (usage as any)?.thoughtsTokenCount ?? 0
        //   const cachedTokens = usage?.cachedContentTokenCount ?? 0;
        
        //   const tokensCount = {
        //     input: Math.max(0, inputTokens - cachedTokens),
        //     cachedInput: cachedTokens,
        //     output: outputTokens + thoughtsTokens, // gemini does not include thoughts tokens in output
        //   }
        //   const cost = calculateCost(model, tokensCount)

        
          
        //   await depends.createUsage({
        //     task: 'analyze-page',
        //     model,
        //     type: 'tokens',
        //     cost: cost.total,
        //     tokens: tokensCount,
        //     info: `Input tokens: ${tokensCount.input} costs: ${cost.input}, Cached Input tokens: ${tokensCount.cachedInput} costs: ${cost.cachedInput}, output: ${tokensCount.output} + thoughts tokens (${thoughtsTokens}) costs: ${cost.output} model: ${model}. Details: ${JSON.stringify(usage)}`
        // }, scope)
        
          // const rawData = JSON.parse(result.response.text());

          // console.log(rawData)
        
          // // Convert to absolute pixels for your final application use
          const parts = reductoToParts((result as any).result.chunks[0], input.imageWidth, input.imageHeight)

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