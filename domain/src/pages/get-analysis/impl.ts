import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { GetItem } from '@dija/taj-data-services';
import { DATA_SCHEMA } from '../../config.js';
import { PageId } from '../../entities/Page.js';
import { mapPageAnalysis1, PageAnalysisE1 } from '../../entities/PageAnalysis.js';
import { Def, serviceName } from './def.js';
import { GetBook } from '../../books/index.js';
import { GetTask } from '../../tasks/index.js';
import { AnalyzePageInput, AnalyzePageOutput, TaskM, ValidatePagePartAnalysisInput, ValidatePagePartAnalysisOutput } from '../../entities/Task.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            getItem: Service<GetItem>;
        };
        getBook: Service<GetBook>;
        getTask: Service<GetTask>;
    },
) =>
    createBaseService<Def>(serviceName, ['uid'], async (params, scope, errorout, warn) => {

        const {bookUid, pageIndex} = PageId.parse(params.uid)
        
        const book = (await depends.getBook({uid: bookUid}, scope)).data.item

        const page = book.pages.find(p => p.uid == params.uid)

        if(!page) {
            throw errorout({
                code: 'NotFound',
                description: `Page with uid ${params.uid} not exists.`
            })
        }

        if(!page.analysisTaskUid) {
            throw errorout({
                code: 'NotFound'
            })
        }

        const {task, taskGroup} = (await depends.getTask({uid: page.analysisTaskUid, include: ["taskGroup"]}, scope)).data
        
        const analysisTask = task as TaskM<AnalyzePageInput, AnalyzePageOutput>
        const validatePartsTasks = taskGroup?.tasks.filter(t => t.type == "validate-page-part-analysis") as TaskM<ValidatePagePartAnalysisInput, ValidatePagePartAnalysisOutput>[]

        analysisTask.output?.parts.forEach(p => {
            if(!p.versions) {
                p.versions = []
            }
            const completedValidateTask = validatePartsTasks?.findLast(t => t.input?.partId == p.id && t.status == "completed")


            if(completedValidateTask ) {
                p.checked = true
                p.crop = completedValidateTask .output?.crop
                completedValidateTask .output?.attempts.forEach((att, i) => {
                    p.versions!.push({
                        key: att.key,
                        content: att.content,
                        rendered: att.rendered,
                        updateNote: att.updateNote,
                        validCount: att.validCount,
                    })
                    if(i === completedValidateTask .output?.attempts.length! - 1) {
                        p.content = att.content
                        p.rendered = att.rendered
                    }
                })
            }

            const specialChars = [
                '\u0305', // COMBINING OVERLINE
                '\u0304', // COMBINING MACRON
              ]
            if(p.checked === undefined) {
                if(p.content.includes("<math") || specialChars.some(s => p.content.includes(s))) {
                    p.checked = false
                }
            }
        })


        if(!params.include?.includes("versions")) {
            analysisTask.output?.parts.forEach(part => delete part.versions)
        }
        if(!params.include?.includes("rendered")) {
            analysisTask.output?.parts.forEach(part => delete part.rendered)
            
        }
        return {
            task: analysisTask,
        }
    });
