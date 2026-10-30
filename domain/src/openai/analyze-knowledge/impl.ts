import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { Context } from '../../context.js';
import { TTSPrepareInput, ValidateBoardInput } from '../../entities/Task.js';
import { calculateCost } from '../../functions/pricing.js';
import { CreateUsage } from '../../usage-entries/create/index.js';
import { GetTask } from '../../tasks/get/index.js';
import { Def, serviceName } from './def.js';
import { z } from 'zod';
import { zodResponseFormat } from 'openai/helpers/zod.js';
import { AnalyzeKnowledgeSchema } from './schema.js';



// // 🛠️ DEFINE THE EXACT STRUCTURAL SCHEMA USING ZOD FOR OPENAI COMPLIANCE
// const AnalyzeKnowledgeSchema = z.object({
//     concepts: z.array(
//         z.object({
//             key: z.string().describe(`random unique id for this concept.`),
//             summary: z.string().describe(`a summary of this concept`),
//             dependsOn: z.array(
//                 z.string().describe(``),
//             ).describe('array of concepts keys that this concept deponds on.'),
//             relatedTerms: z.array(
//                 z.string().describe(``),
//             ).describe('array of terms keys that this concept deponds on.'),
//         })
//     ).describe('array of concepts that this page represnt.'),
//     terms: z.array(
//         z.object({
//             key: z.string().describe(`random unique id for this concept.`),
//             summary: z.string().describe(`a summary of this concept`),
//         })
//     ).describe('array of main terms that this page represnt.'),
//   });
  
  const SYSTEM_INSTRUCTION = `
Analyze the current textbook page and extract its explicitly taught learning concepts and important terms.

- Identify concepts only when the page explicitly teaches a rule, principle, or idea as a learning objective. Do not infer concepts from the lesson topic, examples, exercises, dialogue, or classroom activities. If no distinct concept is explicitly taught, return an empty concepts array.
- For English-learning pages, prioritize vocabulary, useful expressions, and grammar patterns that students are expected to learn or use. Exclude ordinary words, incidental details, and classroom instructions.
- Classify each term by its primary learning purpose: 'vocabulary' for individual words or subject-specific terms, 'expression' for phrases taught for their communicative function, and 'grammar_pattern' for reusable grammatical structures.
- Keep terms atomic unless a complete phrase has a distinct meaning or communicative function. Do not combine separate vocabulary items or create duplicate terms with the same meaning in context.
- For each term, provide its name, category, and a concise, context-appropriate definition. For each concept, provide a short title, category, and concise summary describing only the explicitly taught rule, principle, or idea.
- Link concepts to relevant terms using their keys. Include prerequisites only when they are genuine dependencies between concepts represented on the current page; otherwise, return an empty array.
- Use unique keys, preserve the meaning intended by the textbook, distinguish concepts from terms, and avoid duplicating explanations across them.
- Do not invent information or make unsupported grammatical claims. Prefer omitting uncertain or incidental items over extracting content that is not a meaningful learning target.
- Do not create a concept merely to group related terms or describe their shared use. A collection of vocabulary items or expressions is not itself a concept. Extract a concept only when the textbook explicitly explains or teaches a distinct rule, principle, or idea beyond the meanings and uses of the individual terms.
- Classify each knowledge item's importance as:
core: a primary learning target or central subject of the lesson.
important: necessary for understanding a core topic or an explicitly taught supporting idea.
supporting: useful context but not a learning target.
incidental: a passing mention without meaningful instructional value.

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
                { role: 'system', content: SYSTEM_INSTRUCTION },
                {
                    role: 'user',
                    content: params.pageContent,
                }
            ],
            response_format: zodResponseFormat(AnalyzeKnowledgeSchema, 'analyzeKnowledge'), // Enforces structure natively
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

        // Parse string text output back into a true JavaScript data block
        const data = JSON.parse(jsonText);

        console.log(jsonText, "<<<")

        return {
            topics: data.topics,
            knowledgeItems: data.knowledgeItems,
        };
    });
