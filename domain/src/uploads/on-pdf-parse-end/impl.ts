import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import { AnalyzeBook, GenerateBookStructures, GetBook, UpdateBook } from '../../books/index.js';
import { Context } from '../../context.js';
import { AnalyzeBookTextStep1Input } from '../../entities/Task.js';
import { CreatePageText } from '../../page-text/index.js';
import { CreatePage, UpdatePage } from '../../pages/index.js';
import { CreateTaskGroup } from '../../task-groups/index.js';
import { CreateTask, StartTask } from '../../tasks/index.js';
import { GetUpload } from '../index.js';
import { Def, serviceName } from './def.js';

export const createService = (
    context: {
        pdfToImages: Context.PdfToImages;
        extractText: Context.extractText;
    },
    depends: {
        createPage: Service<CreatePage>
        getUpload: Service<GetUpload>
        getBook: Service<GetBook>
        updateBook: Service<UpdateBook>
        createPageText: Service<CreatePageText>
        generateBookStructures: Service<GenerateBookStructures>
        updatePage: Service<UpdatePage>;
        analyzeBook: Service<AnalyzeBook>;
        createTask: Service<CreateTask>;
        startTask: Service<StartTask>;
        createTaskGroup: Service<CreateTaskGroup>;
        tajData: {
            getLinks: Service<GetLinks>;
            getLinkedItems: Service<GetLinkedItems>;
            createItem: Service<CreateItem>;
            link: Service<Link>;
        };
    },
) =>
    createBaseService<Def>(serviceName, ["uploadUid"], async (params, scope, errorout, warn) => {

        const upload = (await depends.getUpload({
            uid: params.uploadUid
        }, scope)).data.item
        
        // await depends.analyzeBook({uid: upload.bookUid!}, scope)

        const taskGroupUid = (await depends.createTaskGroup({}, scope)).data.uid

        const input: AnalyzeBookTextStep1Input = {
                bookUid: upload.bookUid!
        }
        const taskRes = (await depends.createTask({
                taskGroupUid,
                type: 'analyze-book-text',
                when: "immediate",
                input,
        }, scope)).data

        await depends.startTask({
                taskUid: taskRes.uid
        }, scope)

        return {
            success: true
        };
    });
