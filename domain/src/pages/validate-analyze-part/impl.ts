import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import { Context } from '../../context.js';
import { PageId } from '../../entities/Page.js';
import { Def, serviceName } from './def.js';
import { CreatePageAnalysis } from '../../page-analysis/create/index.js';
import { GetBook } from '../../books/index.js';
import { CreateTaskGroup } from '../../task-groups/index.js';
import { AnalyzePageInput, ValidatePagePartAnalysisInput } from '../../entities/Task.js';
import { CreateTask, StartTask } from '../../tasks/index.js';
import { UpdatePage } from '../update/index.js';
import { UID_SCHEMA } from '../../config.js';

export const createService = (
    context: {
        // analyzePage: Context.analyzePage
    },
    depends: {
        tajData: {
            getLinkedItems: Service<GetLinkedItems>;
            getLinks: Service<GetLinks>;
            createItem: Service<CreateItem>;
            link: Service<Link>;
        };
        createPageAnalysis: Service<CreatePageAnalysis>;
        getBook: Service<GetBook>;
        createTaskGroup: Service<CreateTaskGroup>;
        createTask: Service<CreateTask>;
        updatePage: Service<UpdatePage>;
        startTask: Service<StartTask>;
    },
) =>
    createBaseService<Def>(serviceName, ["pageUid", "partId"], async (params, scope, errorout, warn) => {

        const {bookUid, pageIndex} = PageId.parse(params.pageUid)

        const book = (await depends.getBook({uid: bookUid}, scope)).data.item

        const page = book.pages[pageIndex]

        if(!page) {
            throw errorout({
                code: "NotFound"
            })
        }

        if(!page.analysisTaskUid) {
            throw errorout({
                code: 'NO_ANALYSIS_YET'
            })
        }
        const taskPk = UID_SCHEMA.tasks.parse(page.analysisTaskUid!)

        const input: ValidatePagePartAnalysisInput = {
                pageUid: params.pageUid,
                partId: params.partId,
        }
        const taskRes = (await depends.createTask({
                taskGroupUid: taskPk.parent?.id!,
                type: 'validate-page-part-analysis',
                when: "immediate",
                input,
        }, scope)).data
        
        await depends.startTask({
            taskUid: taskRes.uid
        }, scope)

        return {
            taskUid: taskRes.uid
        }
    });
