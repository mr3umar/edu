import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { GoogleGenerativeAI } from "@google/generative-ai";
import { Context } from '../../context.js';
import { AnalyzePageInput } from '../../entities/Task.js';
import { calculateCost } from '../../functions/pricing.js';
import { ANALYZE_BOOK_TEXT_PROMPT } from '../../prompts/analyze-book-text.js';
import { GetTask } from '../../tasks/get/index.js';
import { CreateUsage } from '../../usage-entries/create/index.js';
import { Def, serviceName } from './def.js';
import { AnalysisSchema } from './schema.js';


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


        const model = 'gemini-2.5-flash'
        

        const ai = genAI.getGenerativeModel({
          model,
          generationConfig: { responseMimeType: "application/json", responseSchema: AnalysisSchema },
          // systemInstruction: SYSTEM_INSTRUCTION,
        });
      
        const result = await ai.generateContent([
          ANALYZE_BOOK_TEXT_PROMPT,
          JSON.stringify(params.pages)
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
            task: 'analyze-book-text',
            model,
            type: 'tokens',
            cost: cost.total,
            tokens: tokensCount,
            info: `Input tokens: ${tokensCount.input} costs: ${cost.input}, Cached Input tokens: ${tokensCount.cachedInput} costs: ${cost.cachedInput}, output: ${tokensCount.output} + thoughts tokens (${thoughtsTokens}) costs: ${cost.output} model: ${model}. Details: ${JSON.stringify(usage)}`
        }, scope)
        
          const rawData = JSON.parse(result.response.text());


        return {
          output: rawData
        }
    });
    