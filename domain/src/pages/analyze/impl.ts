import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link, Lock } from '@dija/taj-data-services';
import { Context } from '../../context.js';
import { PageId } from '../../entities/Page.js';
import { Def, serviceName } from './def.js';
import { CreatePageAnalysis } from '../../page-analysis/create/index.js';
import { GetBook } from '../../books/index.js';
import { CreateTaskGroup } from '../../task-groups/index.js';
import { AnalyzePageInput } from '../../entities/Task.js';
import { CreateTask, StartTask } from '../../tasks/index.js';
import { UpdatePage } from '../update/index.js';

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
            lock: Service<Lock>;
        };
        createPageAnalysis: Service<CreatePageAnalysis>;
        getBook: Service<GetBook>;
        createTaskGroup: Service<CreateTaskGroup>;
        createTask: Service<CreateTask>;
        updatePage: Service<UpdatePage>;
        startTask: Service<StartTask>;
    },
) =>
    createBaseService<Def>(serviceName, ["uid"], async (params, scope, errorout, warn) => {


        const lockRes = await depends.tajData.lock({
            key: `page-analysis-${params.uid}`,
            TTL: 60 * 3,
            data: {}
        }, scope)


        if (!lockRes.data.succeed) {
            throw errorout({
                code: 'LOCKED'
            })
        }

        const {bookUid, pageIndex} = PageId.parse(params.uid)

        const book = (await depends.getBook({uid: bookUid}, scope)).data.item

        const page = book.pages[pageIndex]

        if(!page) {
            throw errorout({
                code: "NotFound"
            })
        }

        const taskGroupUid = (await depends.createTaskGroup({
        }, scope)).data.uid


        const input: AnalyzePageInput = {
                pageUid: params.uid,
                imageWidth: page.width,
                imageHeight: page.height,
        }
        const taskUid = (await depends.createTask({
                taskGroupUid,
                type: 'analyze-page',
                when: 'immediate',
                input,
        }, scope)).data.uid
        
        await depends.startTask({
            taskUid
        }, scope)
        // const analysis = await context.analyzePage(scope, bookUid, pageIndex, page.width, page.height)
        
        // const createRes = await depends.createPageAnalysis({
        //     bookUid,
        //     pageIndex,
        //     taskUid: taskRes.uid,
        //     parts: analysis.parts,
        //     words: analysis.words,
        // }, scope)

        await depends.updatePage({
            uid: params.uid,
            analysisTaskUid: taskUid,
        }, scope)

        return {
            taskUid
        }
    });
