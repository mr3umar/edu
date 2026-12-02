import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { GetItem, Query } from '@dija/taj-data-services';
import { Context } from '../../context.js';
import { GetBookText } from '../get/index.js';
import { Def, serviceName } from './def.js';
import { EMBEDDING_MODEL, EMBEDDING_DIMENSIONS } from '../../config.js';
import { calculateCost } from '../../functions/pricing.js';
import { CreateUsage } from '../../usage-entries/index.js';

export const createService = (
    context: {

        getOpenaiSession: Context.getOpenaiSession;
        getUserId: Context.GetUserId;
    },
    depends: {
        tajData: {
            getItem: Service<GetItem>;
            query: Service<Query>;
        };
        getBookText: Service<GetBookText>;
        createUsage: Service<CreateUsage>;
    },
) =>
    createBaseService<Def>(serviceName, ['uid'], async (params, scope, errorout, warn) => {
        
        const userId = params.userUid ?? await context.getUserId(scope)

        if(!userId) {
            throw errorout({
                code: 'MISSING_PARAM',
                description: `missing param userId`
            })
        }
        const book = (await depends.getBookText({
            uid: params.uid
        }, scope)).data.item

        const addContextContent = (text: string) => {
            return `${text}` // to add book title, section title
        }

        const openai = await context.getOpenaiSession(scope)
        
        const contextTexts = book.pages.filter(p => p.text).map(p => ({
            page: p,
            contextContent: addContextContent(p.text)
        }))

        const model = EMBEDDING_MODEL
        const response = await openai.embeddings.create({
            model: EMBEDDING_MODEL,
            dimensions: EMBEDDING_DIMENSIONS,
            input: contextTexts.map(o => o.contextContent)
        });

        const usage = response.usage

        const tokensCount = {
            input: usage?.total_tokens ?? 0,
            cachedInput: 0,
            output: 0,
        }
        const cost = calculateCost(model, tokensCount)
        

        await depends.createUsage({
            task: 'generate-embeddings',
            model,
            type: 'tokens',
            cost: cost.total,
            tokens: tokensCount,
            info: `Input tokens: ${tokensCount.input} costs: ${cost.input}, Cached Input tokens: ${tokensCount.cachedInput} costs: ${cost.cachedInput}, output: ${tokensCount.output} costs: ${cost.output}. model: ${model}. Details: ${JSON.stringify(usage)}`
        }, scope)
        
        const embeddings = response.data
            .sort((a, b) => a.index - b.index)

        for(const embedding of embeddings) {
            const id = `${params.uid}/${embedding.index}`

            await depends.tajData.query({
                sql: `
                INSERT INTO app_edu_ai.content_chunks (
                    id,
                    user_id,
                    resource_id,
                    section_id,
                    page_index,
                    chunk_index,
                    chunk_type,
                    content,
                    contextual_content,
                    embedding
                )
                VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::vector)

                ON CONFLICT (user_id,id)
                DO UPDATE SET
                    content = EXCLUDED.content,
                    contextual_content = EXCLUDED.contextual_content,
                    embedding = EXCLUDED.embedding
                `,
                params: [
                    id,
                    userId,
                    params.uid,
                    String(embedding.index),
                    String(embedding.index),
                    String(embedding.index),
                    'explaination',
                    contextTexts[embedding.index].page.text,
                    contextTexts[embedding.index].contextContent,
                    toVector(embedding.embedding)
                ]
            }, scope);
        }
        

                
        return {
            success: true,
        };
    });


export function toVector(values: number[]): string {
    return `[${values.join(",")}]`;
}