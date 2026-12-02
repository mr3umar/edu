import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { zodResponseFormat } from 'openai/helpers/zod.js';
import { Context } from '../../context.js';
import { calculateCost } from '../../functions/pricing.js';
import { GetTask } from '../../tasks/get/index.js';
import { CreateUsage } from '../../usage-entries/create/index.js';
import { Def, serviceName } from './def.js';
import { Schema } from './schema.js';



  const SYSTEM_INSTRUCTION = (count: number) => `

Generate requested number of flashcards (${count}) based on the user input.

* One side of a card. What goes on each side by item type (the server's):
- term: its name ↔ its description.
- concept: its name ↔ its description.
- formula: its name (and what it's for) ↔ the expression, with what each symbol means.
- rule: its name ↔ the statement, with the example.
- skill: its name ↔ the steps.

* A card may also be reversed (description → name) for variety.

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

        // 3. Request a Structured Output Completion from GPT-4o
        const response = await openai.chat.completions.create({
            //       model: 'gpt-4o', // Premium choice model for deep layout reasoning and structured schemas
            model,
            //       model: 'o3-mini', // Premium choice model for deep layout reasoning and structured schemas
            messages: [
                { role: 'system', content: SYSTEM_INSTRUCTION(params.count) },
                {
                    role: 'user',
                    content: params.userInput,
                }
            ],
            response_format: zodResponseFormat(Schema, 'generateFlashcards'), // Enforces structure natively
            //       temperature: 0.2 // Lower temp minimizes structural code formatting slip-ups
            // reasoning_effort: 'high'
        });


        const usage = response.usage
        const reasoningTokens = (usage?.completion_tokens_details as any)?.reasoning_tokens ?? 0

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

        // Parse string text output back into a true JavaScript data block
        const data = JSON.parse(jsonText);

        console.log(jsonText, "<<<")

        return {
            flashcards: data.flashcards,
        };
    });
