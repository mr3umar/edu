import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { zodResponseFormat } from 'openai/helpers/zod.js';
import { Context } from '../../context.js';
import { calculateCost } from '../../functions/pricing.js';
import { GetTask } from '../../tasks/get/index.js';
import { CreateUsage } from '../../usage/create/index.js';
import { Def, serviceName } from './def.js';
import { MatchKnowledgeSchema } from './schema.js';


  
  const SYSTEM_INSTRUCTION = `
match new knowledge with existing one.
`

    ;

export const createService = (
    context: {
        getUserId: Context.GetUserId
        getOpenaiSession: Context.getOpenaiSession
    },
    depends: {
        createUsage: Service<CreateUsage>;
        getTask: Service<GetTask>;
    },
) =>
    createBaseService<Def>(serviceName, ['taskUid'], async (params, scope, errorout, warn) => {

        // const task = (await depends.getTask({ uid: params.taskUid }, scope)).data.task

        // const input = task.input as ValidateBoardInput

        // const model = 'gpt-5.4-mini-2026-03-17'

        const openai = await context.getOpenaiSession(scope)


        // const model = 'gpt-5.5-2026-04-23'

        // const model = 'gpt-5.4-2026-03-05'

        // const model = 'gpt-5.6-sol'

        // const model = 'gpt-5.6-terra'

        const model = 'gpt-5.6-luna'

        const existingSummary = {
            topics: params.existingKnowledge.topics.map(t => ({id: t.uid.split("/")[1], name: t.name, description: t.description})),
            knowledgeItems: params.existingKnowledge.items.map(t => ({id: t.uid.split("/")[1], type: t.type, name: t.name, description: t.description})),
        }
        
        const newSummary = {
            topics: params.newKnowledge.topics.map(t => ({id: t.id, name: t.name, description: t.description})),
            knowledgeItems: params.newKnowledge.knowledgeItems.map(t => ({id: t.id, term: t.name, definition: t.description})),
        }
        
        // 3. Request a Structured Output Completion from GPT-4o
        const response = await openai.chat.completions.create({
            //       model: 'gpt-4o', // Premium choice model for deep layout reasoning and structured schemas
            model,
            //       model: 'o3-mini', // Premium choice model for deep layout reasoning and structured schemas
            messages: [
                { role: 'system', content: SYSTEM_INSTRUCTION },
                {
                    role: 'user',
                    content: `Existing knowledge: ${JSON.stringify(existingSummary)}`,
                },
                {
                    role: 'user',
                    content: `New knowledge: ${JSON.stringify(newSummary)}`,
                }
            ],
            response_format: zodResponseFormat(
                MatchKnowledgeSchema(
                    params.newKnowledge.topics, 
                    params.newKnowledge.knowledgeItems, 
                ), 
                'matchKnowledge'
            ), // Enforces structure natively
            //       temperature: 0.2 // Lower temp minimizes structural code formatting slip-ups
            // reasoning_effort: 'high'
        });


        const usage = response.usage
        const reasoningTokens = (usage?.prompt_tokens_details as any)?.reasoning_tokens ?? 0

        const tokensCount = {
            input: usage?.prompt_tokens ?? 0,
            cachedInput: usage?.prompt_tokens_details?.cached_tokens ?? 0,
            output: usage?.completion_tokens ?? 0,
        }
        const cost = calculateCost(model, tokensCount)
        

        await depends.createUsage({
            task: 'analyze-knowldge',
            model,
            type: 'tokens',
            cost: cost.total,
            tokens: tokensCount,
            info: `Input tokens: ${tokensCount.input} costs: ${cost.input}, Cached Input tokens: ${tokensCount.cachedInput} costs: ${cost.cachedInput}, output: ${tokensCount.output} includes reasoning tokens (${reasoningTokens}) costs: ${cost.output}. model: ${model}. Details: ${JSON.stringify(usage)}`
        }, scope)

        const jsonText = response.choices[0].message.content;
        if (!jsonText) {
            throw new Error('OpenAI successfully evaluated the step but returned an empty content string.');
        }

        console.log(params.existingKnowledge, ">>>>1")
        console.log(jsonText, ">>>>")
        // Parse string text output back into a true JavaScript data block
        const data = JSON.parse(jsonText);

        const topics: Def["Data"]["topics"] = []
        const knowledgeItems: Def["Data"]["knowledgeItems"] = []

        for(const id in data.topics) {
            topics.push({
                id, 
                matchId: data.topics[id].matchsToTopicId
            })
        }
        for(const id in data.knowledgeItems) {
            knowledgeItems.push({
                id, 
                matchId: data.knowledgeItems[id].matchsToKnowledgeItemId
            })
        }

        return {
            topics,
            knowledgeItems,
            // concepts,
        };
    });
