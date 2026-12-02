import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { GetItem, Query } from '@dija/taj-data-services';
import { Context } from '../../context.js';
import { GetBookText } from '../get/index.js';
import { Def, serviceName } from './def.js';
import { EMBEDDING_MODEL, EMBEDDING_DIMENSIONS } from '../../config.js';
import { toVector } from '../generate-embeddings/impl.js';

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
    },
) =>
    createBaseService<Def>(serviceName, ['text'], async (params, scope, errorout, warn) => {
        
        const userId = params.userUid ?? await context.getUserId(scope)

        // TODO: if param userUid passed, check auth.

        if(!userId) {
            throw errorout({
                code: 'MISSING_PARAM',
                description: `missing param userId`
            })
        }

        const openai = await context.getOpenaiSession(scope)

        const response = await openai.embeddings.create({
            model: EMBEDDING_MODEL,
            dimensions: EMBEDDING_DIMENSIONS,
            input: [params.text]
        });

        const embeddings = response.data
            .sort((a, b) => a.index - b.index)

    
        const result = await depends.tajData.query({
            sql: `
            SELECT
                id,
                resource_id AS "resourceId",
                section_id AS "sectionId",
                page_index AS "pageIndex",
                chunk_index AS "chunkIndex",
                chunk_type AS "chunkType",
                content,
    
            1 - (embedding <=> $2::vector) AS score,
            embedding <=> $2::vector AS distance
    
            FROM app_edu_ai.content_chunks
    
            WHERE user_id = $1
    
            ORDER BY embedding <=> $2::vector
    
            LIMIT $3
            `,
            params: [
                userId,
                toVector(embeddings[0].embedding),
                String(20)
            ]
        }, scope);
                
        return {
            result: result.data.rows.map(r => ({
                ...r,
                resourceType: 'book',
                resourceUid: r.resourceId,
                sectionIndex: Number(r.sectionId),
            }) as any)
        };
    });

