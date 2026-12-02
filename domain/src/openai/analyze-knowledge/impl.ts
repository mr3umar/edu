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
  
  export const ANALYZE_KNOWLEDGE_PROMPT = `
Analyze the provided textbook content and extract its taught knowledge items and subject-specific topics. Aim for comprehensive coverage of the actual instructional content, not a short summary.

## 1. Topic Identification

- Identify all distinct subject-specific topics taught in the provided content.
- A topic represents a coherent subject area containing related knowledge items.
- A section or lesson may contain multiple topics.
- Split topics when the textbook introduces distinct concepts, principles, or learning areas.
- Do not create one broad topic to group unrelated concepts.
- Do not create a separate topic for every individual knowledge item.
- Use concise, descriptive topic names based on the textbook content.

## 2. Knowledge Extraction

Extract all meaningful knowledge explicitly taught, explained, defined, demonstrated, or intentionally practiced.

Classify each item using one of these types:

- "term": Vocabulary, expressions, or subject-specific terminology.
- "concept": Ideas, principles, theories, or general understanding.
- "formula": Mathematical or scientific formulas and equations.
- "rule": Laws, grammatical patterns, procedures, or constraints.
- "skill": Abilities, methods, or techniques students are expected to develop.

Extraction requirements:

- Identify every distinct concept, definition, principle, formula, rule, method, technique, and skill taught.
- Extract knowledge from explanations, instructional paragraphs, definitions, diagrams, tables, and worked examples.
- Extract the underlying method or skill demonstrated by worked examples when it is instructional.
- Include skills targeted by exercises when their learning objective is clear.
- Do not limit extraction to explicitly highlighted definitions or headings.
- Do not combine multiple independently teachable concepts into one knowledge item.
- Split broad knowledge into smaller, meaningful, independently understandable items.
- Preserve distinctions between related concepts, methods, and formulas.
- Consolidate genuine duplicates, but do not merge distinct knowledge items merely because they are related.
- Exclude ordinary mentions, incidental information, and unsupported assumptions.

## 3. Extraction Completeness

- Analyze the entire provided content systematically, including every page.
- Do not focus only on headings, introductions, summaries, or key takeaways.
- Capture secondary concepts and supporting knowledge, not only primary learning objectives.
- Do not stop extracting after identifying a few prominent topics or items.
- Do not impose arbitrary limits on the number of topics or knowledge items.
- Prefer comprehensive coverage while avoiding duplicates and insignificant details.
- Before finishing, review each topic and its source content to identify missing knowledge items.

## 4. Topic Association

- Associate every knowledge item with its relevant topic using "topicId".
- Each topic should contain multiple related items when the content supports them.
- A topic may contain one item when it represents a genuinely distinct subject.
- Do not create artificial topics just to distribute knowledge items.
- Every referenced topicId must exist.

## 5. Names and Descriptions

- Give each topic and knowledge item a concise, meaningful name.
- Describe each knowledge item clearly and specifically based on the textbook.
- Preserve the textbook's terminology and intended meaning.
- Avoid vague descriptions that simply repeat the item name.
- Do not introduce external knowledge or unsupported explanations.

## 6. Importance

Classify each knowledge item in the context of the entire provided lesson:

- "core": Primary learning target.
- "important": Necessary to understand or apply a core topic.
- "supporting": Useful knowledge that supports understanding.
- "incidental": Passing mention with limited instructional value.

Do not classify everything as core. Importance should reflect the textbook's actual instructional emphasis.

## 7. Specialization

For English-learning content:
- Prioritize taught vocabulary, useful expressions, and grammar patterns.
- Exclude ordinary words and classroom instructions.

For mathematics and science:
- Identify individual formulas, mathematical properties, definitions, rules, solution methods, and problem-solving skills separately.
- Do not combine multiple formulas or properties into one broad item.
- Capture the conditions and distinctions associated with each formula or rule.

For other subjects:
- Preserve subject-specific terminology and distinguish individual concepts, principles, processes, and skills.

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
                { role: 'system', content: ANALYZE_KNOWLEDGE_PROMPT },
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
            topics: data.topics,
            knowledgeItems: data.knowledgeItems,
        };
    });
