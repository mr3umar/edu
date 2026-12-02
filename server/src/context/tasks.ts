import { Context } from "edu-ai-domain";
import { SERVICES } from "../index-new.js";
import { Deferred } from "../deferred.js";
import { TaskM } from "../../../domain/lib/entities/Task.js";
import { TaskGroupM } from "../../../domain/lib/entities/TaskGroup.js";


export const createTasksContext = () => {

        const startTask: Context.startTask = async (scope, taskUid) => {

                if (!SERVICES) {
                        console.error(`System is on init state.`)
                        throw new Error(`System is on init state.`)
                }
                const { task, taskGroup } = (await SERVICES.getTask({ uid: taskUid, include: ["taskGroup"] }, scope)).data

                const pausedDef = pausedTaskGroups[task.taskGroupUid]
                if(pausedDef) {
                        console.log(`Task ${task.uid} (${task.type}), paused`);
                        await pausedDef.promise
                        console.log(`Task ${task.uid} (${task.type}), resumed`);
                }

                if(task.status == "canceled" || task.status == "completed") {
                        console.log(`Task ${task.uid} (${task.type}), skipped, status: ${task.status}`);
                        return;
                }
                if(taskGroup?.status == "canceled" || taskGroup?.status == "completed") {
                        console.log(`Task ${task.uid} (${task.type}), skipped, task group status: ${taskGroup?.status}`);
                        return;
                }

                console.log(`Starting task ${taskUid} (${task.type})..`)

                void executeTask(scope, task, taskGroup!)
                .then(() => {
                        if(tasksDefs[task.uid]) {
                                tasksDefs[task.uid].resolve()
                        }
                })
                .catch((err: any) => {
                        console.error(`cannot start task ${task.uid}. Error: ${err.message}`)
                        if(tasksDefs[task.uid]) {
                                tasksDefs[task.uid].reject(err)
                        }
                })
                
        }

        const executeTask = async (scope: any, task: TaskM, taskGroup: TaskGroupM) => {

                if (!SERVICES) {
                        console.error(`System is on init state.`)
                        throw new Error(`System is on init state.`)
                }

                if(task.when == "next" && task.predecessorUids && task.predecessorUids.length > 0) {
                        const preds = taskGroup!.tasks.filter(t => task.predecessorUids!.includes(t.uid))
                        const pendingPreds = preds.filter(t => t.status == "pending" || t.status == "running")
                        pendingPreds.forEach(t => {
                                if(!tasksDefs[t.uid]) {
                                        tasksDefs[t.uid] = new Deferred()
                                }
                        })
                        try {
                                const waitStart = new Date()
                                await Promise.all(
                                        pendingPreds.map(t => tasksDefs[t.uid].promise)
                                )
                                const waitEnd = new Date()
                                const waitTime = waitEnd.getTime() - waitStart.getTime()
                                if(waitTime > 1000 * 0.5) {
                                        console.warn(`Task ${task.uid} (${task.type}) waited ${Math.round(waitTime/1000)}s for its predecessors`)
                                }
                        }
                        catch(err: any) {
                                console.info(`Cannot start task ${task.uid}, one or more predecessor failed. Error: ${err.message}`)
                                return
                        }
                }

                switch (task.type) {
                        case "text-steps":

                                await SERVICES!.executeSendText({
                                        taskUid: task.uid
                                }, scope)

                                break;

                        case "step-processing":

                                await SERVICES.executeProcessTextStep({ taskUid: task.uid }, scope)
                                break;

                        case "tts-prepare":

                                await SERVICES.executeTTSPrepare({ taskUid: task.uid }, scope)

                                break;


                        case "validate-board":

                                await SERVICES.executeValidateBoard({ taskUid: task.uid }, scope)
                                break;

                        case "pre-tts":

                                await SERVICES.executePreTTS({ taskUid: task.uid }, scope)
                                break;

                        case "tts":

                                await SERVICES.executeTTS({ taskUid: task.uid }, scope)

                                break;

                        case "analyze-page":
                                await SERVICES.executeAnalyzePage({ taskUid: task.uid }, scope)
                                break;

                        case "validate-page-part-analysis":
                                await SERVICES.executeValidatePartAnalysis({ taskUid: task.uid }, scope)
                                break;

                        case "analyze-page-knowledge":
                                await SERVICES.executeAnalyzePageKnowledge({ taskUid: task.uid }, scope)
                                break;

                        case "generate-flashcards":
                                await SERVICES.executeGenerateFlashcards({ taskUid: task.uid }, scope)
                                break;

                        case "generate-quiz":
                                await SERVICES.executeGenerateQuiz({ taskUid: task.uid }, scope)
                                break;

                        case "analyze-book-text":
                                await SERVICES.executeAnalyzeBookText({ taskUid: task.uid }, scope)
                                break;

                        default:
                                throw new Error('UNSUPPORTED_TASK_TYPE')
                }
        }
        const cancelTask: Context.cancelTask = async (scope, taskUid) => {

                const { task } = (await SERVICES!.getTask({ uid: taskUid }, scope)).data

                const abortController = await getTaskAbortContoller(scope, taskUid)
                abortController?.abort()

                const pausedDef = pausedTaskGroups[task.taskGroupUid]
                if(pausedDef) {
                        pausedDef.reject(new Error("task is canceled"))
                }
        }


        const controllers: {[key: string]: AbortController} = {}

        const getTaskAbortContoller: Context.getTaskAbortContoller = async (scope, taskUid) => {

                if(!controllers[taskUid]) {
                        controllers[taskUid] = new AbortController()
                }
        
                return controllers[taskUid]
        }

        const pausedTaskGroups: {[key: string]: Deferred<void>} = {}
        const tasksDefs: {[key: string]: Deferred<void>} = {}
        const pauseTaskGroup: Context.pauseTaskGroup = async (scope, taskGroupUid) => {
                if(pausedTaskGroups[taskGroupUid]) {
                        return
                }
                pausedTaskGroups[taskGroupUid] = new Deferred()
        }
        const resumeTaskGroup: Context.resumeTaskGroup = async (scope, taskGroupUid) => {
                if(pausedTaskGroups[taskGroupUid]) {
                        pausedTaskGroups[taskGroupUid].resolve()
                }
        }

        return {
                startTask,
                cancelTask,
                pauseTaskGroup,
                resumeTaskGroup,
                getTaskAbortContoller,
        }
}


