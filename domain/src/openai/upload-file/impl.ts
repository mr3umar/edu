import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import { Context } from '../../context.js';
import { extensionFor, loadImageBytes } from '../generate-steps-with-lines/impl.js';
import { Def, serviceName } from './def.js';
import { toFile } from 'openai';
import { DATA_SCHEMA } from '../../config.js';
import { isServiceError } from '../../types.js';

// ─────────────────────────────────────────────────────────────────────────────
// Image upload helpers (Files API)
// ─────────────────────────────────────────────────────────────────────────────

// Cache of message uid -> OpenAI file id, so the same page/user image is not
// re-uploaded on every turn. This is per-process; persist it on the message
// row (e.g. message.openaiFileId) if you run multiple instances.
/*
OpenAI doesn’t delete these images by default. Files with purpose=batch expire after 30 days, and every other file stays until you delete it manually. Your images use purpose: "vision", so without expires_after they would stay in your project indefinitely and count toward its storage. Each project can store up to 2.5 TB of files. 
The code sets expires_after to 7 days (IMAGE_FILE_TTL_SECONDS), so OpenAI deletes each image 7 days after upload. You can set any value between 3600 seconds (1 hour) and 2592000 seconds (30 days). 
The in-memory cache could outlive the file. If a server process runs longer than 7 days, it may reuse a file_id that has already expired, and the request will fail. You can
*/

const IMAGE_FILE_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export const createService = (
    context: {

                getOpenaiSession: Context.getOpenaiSession
    },
    depends: {
        tajData: {
            getItem: Service<GetItem>;
            createItem: Service<CreateItem>;
        };
    },
) =>
    createBaseService<Def>(serviceName, ["cacheKey", "base64"], async (params, scope, errorout, warn) => {
        
        const cache = await depends.tajData.getItem({
            pk: {
                cid: DATA_SCHEMA.collections.openaiUploads,
                id: params.cacheKey
            }
        }, scope)
        .then(res => res.data.item)
        .catch(err => {
            if(isServiceError<GetItem>(err) && err.result.error?.code == "NotFound") {
                return
            }
            throw err
        })

        const expirseAt = new Date()
        expirseAt.setTime(expirseAt.getTime() + IMAGE_FILE_TTL_SECONDS)

        if(cache?.meta.createdAt && cache?.meta.createdAt < expirseAt.toISOString()) {
            return {
                fileId: cache?.data.fileId
            }
        }
    
        console.log(`Uploading image to openai ${params.cacheKey}`)
    
        const { bytes, mime } = await loadImageBytes(params.base64);
        const openai = await context.getOpenaiSession(scope)
        const file = await openai.files.create({
            file: await toFile(bytes, `${params.cacheKey}.${extensionFor(mime)}`, { type: mime }),
            purpose: "vision",
            expires_after: { anchor: "created_at", seconds: IMAGE_FILE_TTL_SECONDS },
        });
    
        await depends.tajData.createItem({
            pk: {
                cid: DATA_SCHEMA.collections.openaiUploads,
                id: params.cacheKey
            },
            data: {
                fileId: file.id
            }
        }, scope)
        
        return {
            fileId: file.id,
        };
    });
