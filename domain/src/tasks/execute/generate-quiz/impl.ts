import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { Context } from '../../../context.js';
import { GenerateFlashcardsInput, GenerateQuizOutput } from '../../../entities/Task.js';
import { OpenaiGenerateQuiz } from '../../../openai/generate-quiz/index.js';
import { GetPractice, UpdatePractice } from '../../../practices/index.js';
import { CreateQuizQuestion } from '../../../quizzes/index.js';
import { CreateTask } from '../../create/index.js';
import { GetTask } from '../../get/index.js';
import { PreTTS } from '../../pre-tts/index.js';
import { StartTask } from '../../start/index.js';
import { UpdateTask } from '../../update/index.js';
import { Def, serviceName } from './def.js';
import { QuizQuestionContent, QuizSolution } from '../../../entities/QuizQuestion.js';

export const createService = (
        context: {
                getClientLanguage: Context.getClientLanguage
                sendToClient: Context.sendToClient
                        getPageImageBase64: Context.getPageImageBase64
        },
        depends: {
                tajData: {
                };
                getTask: Service<GetTask>;
                createTask: Service<CreateTask>;
                startTask: Service<StartTask>;
                preTTS: Service<PreTTS>;
                updateTask: Service<UpdateTask>;
                openaiGenerateQuiz: Service<OpenaiGenerateQuiz>;
                getPractice: Service<GetPractice>;
                createQuizQuestion: Service<CreateQuizQuestion>;
                updatePractice: Service<UpdatePractice>;
        },
) =>
        createBaseService<Def>(serviceName, ["taskUid"], async (params, scope, errorout, warn) => {
                
                const task = (await depends.getTask({ uid: params.taskUid }, scope)).data.task
        
                const input = task.input as GenerateFlashcardsInput

                try {

                    const getPracticeRes = (await depends.getPractice({uid: input.practiceUid, include: ["knowledge"]}, scope))
                    const practice = getPracticeRes.data.item
                    const knowledgeItems = getPracticeRes.data.knowledgeItems ?? []
                    const knowledgeTopics = getPracticeRes.data.knowledgeTopics ?? []

                    let userInput = ""
                    const idMap: any = {}
                    let idSeq = 0
                    knowledgeTopics.forEach(topic => {
                        const items = knowledgeItems.filter(it => it.topicUid == topic.uid)
                        if(items.length == 0) {
                            return
                        }
                        userInput += `Knowledge Items of topic ${topic.name}: \n`
                        items.forEach(it => {
                            const newId = `item-${++idSeq}`
                            idMap[newId] = it.uid
                            userInput += JSON.stringify({
                                id: newId,
                                name: it.name,
                                presentation: it.presentation,
                                type: it.type,
                            })
                        })
                        userInput += `\n`
                    })

                    console.log(userInput)


                    const {questions} = (
                            await depends.openaiGenerateQuiz({
                            taskUid: params.taskUid,
                            count: practice.count,
                            userInput,
                            }, scope)).data
                    
                    for(let i=0; i<questions.length; i++) {
                        const question = questions[i]
                        const solution = {
                            type: question.content.type,
                            ...question.content.solution,
                        } as QuizSolution
                        
                        delete (question.content as any).solution;

                        await depends.createQuizQuestion({
                            practiceUid: input.practiceUid,
                            knowledgeItemUids: question.relatedKnowledgeItemIds.map(newId => {
                                if(!idMap[newId]) {
                                    console.warn(`relatedKnowledgeItemId ${newId} not defined`)
                                }
                                return idMap[newId]
                            }),
                            order: i,
                            prompt: question.prompt,
                            hint: question.hint,
                            content: question.content,
                            solution,
                        }, scope)
                    }

                    await depends.updatePractice({
                        uid: input.practiceUid,
                        status: 'ready'
                    }, scope)

                    const output: GenerateQuizOutput = {
                        questions
                    }

                    await depends.updateTask({
                            uid: params.taskUid,
                            status: "completed",
                            output,
                    }, scope)

                    return {
                    };
                }
                catch(err: any) {

                    await depends.updatePractice({
                        uid: input.practiceUid,
                        status: 'failed',
                        error: {
                            code: 'GenerationFailed',
                            description: err.message,
                        }
                    }, scope)

                    await depends.updateTask({
                        uid: params.taskUid,
                        status: "failed",
                        error: {
                            code: err.code,
                            description: err.message
                        }
                    }, scope)

                    throw err
                }


        });

        

