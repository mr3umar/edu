import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import { DATA_SCHEMA, UID_SCHEMA } from '../../config.js';
import { Context } from '../../context.js';
import { UploadE, UploadLinkKeys } from '../../entities/Upload.js';
import { Def, serviceName } from './def.js';
import { BookLinkKeys } from '../../entities/Book.js';
import { ProcessPdf } from '../process-pdf/index.js';
import { CreateBook } from '../../books/index.js';
import { CreateTask } from '../../tasks/index.js';
import { CreateTaskGroup } from '../../task-groups/index.js';
import { TextStepsInput, UploadedImageInput } from '../../entities/Task.js';
import { GetUpload } from '../get/index.js';

export const createService = (
    context: {
        appendFile: Context.AppendFile;
    },
    depends: {
        tajData: {
            getLinks: Service<GetLinks>;
            getLinkedItems: Service<GetLinkedItems>;
            createItem: Service<CreateItem>;
            link: Service<Link>;
        };
        // createBook: Service<CreateBook>
        // processPdf: Service<ProcessPdf>
        createTaskGroup: Service<CreateTaskGroup>
        createTask: Service<CreateTask>
        getUpload: Service<GetUpload>
    },
) =>
    createBaseService<Def>(serviceName, ["uploadUid", "fileName", "fileSize"], async (params, scope, errorout, warn) => {

        const upload = await (await depends.getUpload({uid: params.uploadUid}, scope)).data.item

        if(!upload.conversationUid) {
            throw errorout({
                code: "MISSING_CONVERSATION_UID"
            })
        }
        if(!params.completed) {
            await context.appendFile(scope, "conv-image", params.uploadUid, params.fileName, params.fileSize, false, params.chunkIndex!, params.chunk)
        }
        
        if(params.completed) {

            await context.appendFile(scope, "conv-image", params.uploadUid, params.fileName, params.fileSize, true)

            const taskGroupUid = (await depends.createTaskGroup({
                    conversationUid: upload.conversationUid!,
                    clientRequestId: "",
            }, scope)).data.uid


            const input: UploadedImageInput = {
                    uploadUid: params.uploadUid
            }
            const taskRes = (await depends.createTask({
                    taskGroupUid,
                    type: 'uploaded-image',
                    when: 'immediate',
                    input,
            }, scope)).data

            return {
                progressPercent: 100,
                uploadUid: params.uploadUid,
            };
        }
        
        return {
            progressPercent: 50,
        };
    });
