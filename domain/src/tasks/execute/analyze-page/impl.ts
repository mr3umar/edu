import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import { TASK_ACTORS } from '../../../config.js';
import { Context } from '../../../context.js';
import { PageId } from '../../../entities/Page.js';
import { AnalyzePageInput, AnalyzePageOutput } from '../../../entities/Task.js';
import { denormalize2 } from '../../../functions/denormalize.js';
import { transformToGlobalWordLayout } from '../../../functions/transform-to-global-words.js';
import { GeminiAnalyzePage } from '../../../gemini/analyze-page/index.js';
import { GeminiValidatePageAnalysis } from '../../../gemini/validate-analysis/index.js';
import { GeminiValidatePagePart } from '../../../gemini/validate-part/index.js';
import { OpenaiValidatePageAnalysis } from '../../../openai/validate-analysis/index.js';
import { ReductoAnalyzePage } from '../../../reducto/index.js';
import { CreateTask } from '../../create/index.js';
import { GetTask } from '../../get/index.js';
import { PreTTS } from '../../pre-tts/index.js';
import { StartTask } from '../../start/index.js';
import { UpdateTask } from '../../update/index.js';
import { Def, serviceName } from './def.js';

export const wordRegexWithPrefixAndXmlTag =
    /(^|\s)?(?:\[(word|label)\s*|<(word|label)\s*)([^\]>]*)(?:\]|>)([\s\S]*?)(?:\[\/(?:word|label)\]|<\/(?:word|label)>|\[\/(?:word|label)>|<\/(?:word|label)\])/g;

export const adjacentWordLabelRegex =
    /(\[\/(?:word|label)\]|\<\/(?:word|label)\>|\[\/(?:word|label)\>|\<\/(?:word|label)\])(?=(?:\[ *(?:word|label)\b|<(?:word|label)\b))/g;

export const createService = (
        context: {
                getClientLanguage: Context.getClientLanguage
                sendToClient: Context.sendToClient
                        getPageImageBase64: Context.getPageImageBase64
        },
        depends: {
                tajData: {
                        getLinks: Service<GetLinks>;
                        getLinkedItems: Service<GetLinkedItems>;
                        createItem: Service<CreateItem>;
                        link: Service<Link>;
                };
                getTask: Service<GetTask>;
                createTask: Service<CreateTask>;
                startTask: Service<StartTask>;
                geminiAnalyzePage: Service<GeminiAnalyzePage>;
                geminiValidatePageAnalysis: Service<GeminiValidatePageAnalysis>;
                geminiValidatePagePart: Service<GeminiValidatePagePart>;
                openaiValidatePageAnalysis: Service<OpenaiValidatePageAnalysis>;
                preTTS: Service<PreTTS>;
                updateTask: Service<UpdateTask>;
                reductoAnalyzePage: Service<ReductoAnalyzePage>;
        },
) =>
        createBaseService<Def>(serviceName, ["taskUid"], async (params, scope, errorout, warn) => {
                
                const task = (await depends.getTask({ uid: params.taskUid }, scope)).data.task
        
                const input = task.input as AnalyzePageInput
                const {bookUid, pageIndex} = PageId.parse(input.pageUid)

                let parts: AnalyzePageOutput["parts"]
                let words: AnalyzePageOutput["words"]

                if(TASK_ACTORS["analyze-page"] == 'gemini') {

                    parts = (
                            await depends.geminiAnalyzePage({
                            taskUid: params.taskUid,
                            }, scope)).data.parts
                    
                    for(const part of parts) {
                            part.content = part.content.replace(
                                    wordRegexWithPrefixAndXmlTag,
                                    (match, prefix, bbcodeTag, xmlTag, attrs, wordText) => {
                                            const tag = bbcodeTag || xmlTag;
                                            return `${prefix ?? ''}[${tag} ${attrs}]${wordText}[/${tag}]`.replace('[/ ', '[/');
                                    }
                            );
                            part.content = part.content.replace(adjacentWordLabelRegex, '$1 ');

                            if(!part.versions) {
                                    part.versions = []
                            }
                    }
                    // const correctedParts = (
                    //         await depends.geminiValidatePageAnalysis({
                    //                 taskUid: params.taskUid,
                    //                 parts: parts as any,
                    //         }, scope)).data.correctedParts
    
                    // const correctedParts2 = (
                    //         await depends.geminiValidatePageAnalysis({
                    //                 taskUid: params.taskUid,
                    //                 parts: parts as any,
                    //                 prevValidations: [correctedParts]
                    //         }, scope)).data.correctedParts
    
                    //         // console.log("correctedParts 2: ", correctedParts)
    
    
                    //         for(const correctPart of correctedParts) {
                    //                 const part = parts.find(p => p.id == correctPart.id)
                    //                 if(part) {
                    //                         part.versions?.push({
                    //                                 key: 'val-1',
                    //                                 content: correctPart.content
                    //                         })
                    //                 }
                    //                 else {
                    //                         console.warn(`corrected part ${correctPart.id} not exist in orginal analysis.`)
                    //                 }
                    //         }        
    
                    //         for(const correctPart of correctedParts2) {
                    //                 const part = parts.find(p => p.id == correctPart.id)
                    //                 if(part) {
                    //                         part.versions?.push({
                    //                                 key: 'val-2',
                    //                                 content: correctPart.content
                    //                         })
                    //                 }
                    //                 else {
                    //                         console.warn(`corrected part ${correctPart.id} not exist in orginal analysis.`)
                    //                 }
                    //         }
    
                            // parts.forEach(part => {
                            //         if(part.versions!.length > 0) {
                            //                 part.versions?.push({
                            //                         key: "init",
                            //                         content: part.content
                            //                 })
                            //                 part.content = part.versions![part.versions!.length-1].content
                            //         }
                            // })
    
    
                    const wordsRes = await transformToGlobalWordLayout(parts as any)
                    
                    parts = wordsRes.parts
    
                    words = wordsRes.words
                            .map((word: any) => {
                                    const d = denormalize2(
                                            word.x,
                                            word.y,
                                            input.imageWidth, input.imageHeight
                                    )
                                    return {
                                            ...word,
                                            x: d.x,
                                            y: d.y, 
                                    }
                            });
                }
                else if(TASK_ACTORS["analyze-page"] == 'reducto') {

                    parts = (
                        await depends.reductoAnalyzePage({
                        taskUid: params.taskUid,
                        }, scope)).data.parts
                
                    for(const part of parts) {

                        if(!part.versions) {
                            part.versions = []
                        }
                    }

                    words = []
                }
                else {
                    throw new Error(`Invalid task actor analyze-page: ${TASK_ACTORS["analyze-page"]}`)
                }


                const output: AnalyzePageOutput = {
                        parts, 
                        words
                }
                
                
                // const taskRes = (await depends.createTask({
                //         taskGroupUid: task.taskGroupUid,
                //         predecessorUids: [task.uid],
                //         type: 'analyze-page-knowledge',
                //         when: 'next',
                //         input: {},
                //     }, scope)).data
                //     await depends.startTask({
                //             taskUid: taskRes.uid
                //     }, scope)

                await depends.updateTask({
                        uid: params.taskUid,
                        status: "completed",
                        output,
                }, scope)


                context.sendToClient(scope, {
                        event: "ai-task",
                        task: 'page-analysis',
                        pageIndex: pageIndex,
                        status: 'completed',
                        taskUid: params.taskUid,
                    })

                return {
                };
        });


export const parts = [
        {
            "id": 1,
            "dir": "rtl",
            "type": "title",
            "content": "[word x=\"775\" y=\"102\"]تأكد[/word]",
            "parentId": null,
            "versions": [],
            "coordinates": {
                "x": 659,
                "y": 105,
                "width": 63,
                "height": 33
            },
            "transformedText": {
                "full": "[word id=\"1\" x=\"775\" y=\"102\" width=\"10\" height=\"10\"]تأكد[/word]",
                "short": "[word id=\"1\"]تأكد[/word]"
            }
        },
        {
            "id": 2,
            "dir": "rtl",
            "type": "concept",
            "content": "[word x=\"766\" y=\"148\"]الأمثلة[/word] [word x=\"784\" y=\"149\"]٣-١[/word]",
            "parentId": null,
            "versions": [],
            "coordinates": {
                "x": 651,
                "y": 160,
                "width": 69,
                "height": 20
            },
            "transformedText": {
                "full": "[word id=\"2\" x=\"766\" y=\"148\" width=\"10\" height=\"10\"]الأمثلة[/word] [word id=\"3\" x=\"784\" y=\"149\" width=\"10\" height=\"10\"]٣-١[/word]",
                "short": "[word id=\"2\"]الأمثلة[/word] [word id=\"3\"]٣-١[/word]"
            }
        },
        {
            "id": 3,
            "dir": "rtl",
            "type": "question_group",
            "content": "[word x=\"693\" y=\"148\"]احسب[/word] [word x=\"656\" y=\"148\"]ناتج[/word] [word x=\"615\" y=\"149\"]الجمع[/word] [word x=\"595\" y=\"148\"]أو[/word] [word x=\"563\" y=\"148\"]الطرح[/word] [word x=\"543\" y=\"149\"]في[/word] [word x=\"508\" y=\"147\"]أبسط[/word] [word x=\"456\" y=\"150\"]صورة:[/word]",
            "parentId": null,
            "versions": [],
            "coordinates": {
                "x": 388,
                "y": 158,
                "width": 238,
                "height": 27
            },
            "transformedText": {
                "full": "[word id=\"4\" x=\"693\" y=\"148\" width=\"10\" height=\"10\"]احسب[/word] [word id=\"5\" x=\"656\" y=\"148\" width=\"10\" height=\"10\"]ناتج[/word] [word id=\"6\" x=\"615\" y=\"149\" width=\"10\" height=\"10\"]الجمع[/word] [word id=\"7\" x=\"595\" y=\"148\" width=\"10\" height=\"10\"]أو[/word] [word id=\"8\" x=\"563\" y=\"148\" width=\"10\" height=\"10\"]الطرح[/word] [word id=\"9\" x=\"543\" y=\"149\" width=\"10\" height=\"10\"]في[/word] [word id=\"10\" x=\"508\" y=\"147\" width=\"10\" height=\"10\"]أبسط[/word] [word id=\"11\" x=\"456\" y=\"150\" width=\"10\" height=\"10\"]صورة:[/word]",
                "short": "[word id=\"4\"]احسب[/word] [word id=\"5\"]ناتج[/word] [word id=\"6\"]الجمع[/word] [word id=\"7\"]أو[/word] [word id=\"8\"]الطرح[/word] [word id=\"9\"]في[/word] [word id=\"10\"]أبسط[/word] [word id=\"11\"]صورة:[/word]"
            }
        },
        {
            "id": 4,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"709\" y=\"173\"]١[/label] <math dir=\"rtl\"><mfrac><mn>٢</mn><mn>٥</mn></mfrac><mo>+</mo><mo>(</mo><mfrac><mrow><mn>٤</mn><mo>-</mo></mrow><mn>٥</mn></mfrac><mo>)</mo></math>",
            "parentId": 3,
            "versions": [
                {
                    "key": "val-1",
                    "content": "[label x=\"709\" y=\"173\"]١[/label] <math dir=\"rtl\"><mfrac><mn>٢</mn><mn>٥</mn></mfrac><mo>+</mo><mo>(</mo><mfrac><mrow><mn>٤</mn><mo>-</mo></mrow><mn>٥</mn></mfrac><mo>)</mo></math>"
                },
                {
                    "key": "val-2",
                    "content": "[label x=\"709\" y=\"173\"]١[/label] <math dir=\"rtl\"><mfrac><mn>٢</mn><mn>٥</mn></mfrac><mo>+</mo><mo>(</mo><mo>-</mo><mfrac><mn>٤</mn><mn>٥</mn></mfrac><mo>)</mo></math>"
                },
                {
                    "key": "init",
                    "content": "[label x=\"709\" y=\"173\"]١[/label] <math dir=\"rtl\"><mfrac><mn>٢</mn><mn>٥</mn></mfrac><mo>+</mo><mo>(</mo><mfrac><mrow><mn>٤</mn><mo>-</mo></mrow><mn>٥</mn></mfrac><mo>)</mo></math>"
                }
            ],
            "coordinates": {
                "x": 535,
                "y": 184,
                "width": 93,
                "height": 33
            }
        },
        {
            "id": 5,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"513\" y=\"173\"]٢[/label] <math dir=\"rtl\"><mfrac><mrow><mn>٣</mn><mo>-</mo></mrow><mn>٤</mn></mfrac><mo>+</mo><mfrac><mn>١</mn><mn>٤</mn></mfrac></math>",
            "parentId": 3,
            "versions": [
                {
                    "key": "val-1",
                    "content": "[label x=\"513\" y=\"173\"]٢[/label] <math dir=\"rtl\"><mfrac><mrow><mn>٣</mn><mo>-</mo></mrow><mn>٤</mn></mfrac><mo>+</mo><mfrac><mn>١</mn><mn>٤</mn></mfrac></math>"
                },
                {
                    "key": "val-2",
                    "content": "[label x=\"513\" y=\"173\"]٢[/label] <math dir=\"rtl\"><mo>-</mo><mfrac><mn>٣</mn><mn>٤</mn></mfrac><mo>+</mo><mfrac><mn>١</mn><mn>٤</mn></mfrac></math>"
                },
                {
                    "key": "init",
                    "content": "[label x=\"513\" y=\"173\"]٢[/label] <math dir=\"rtl\"><mfrac><mrow><mn>٣</mn><mo>-</mo></mrow><mn>٤</mn></mfrac><mo>+</mo><mfrac><mn>١</mn><mn>٤</mn></mfrac></math>"
                }
            ],
            "coordinates": {
                "x": 377,
                "y": 184,
                "width": 82,
                "height": 33
            }
        },
        {
            "id": 6,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"317\" y=\"173\"]٣[/label] <math dir=\"rtl\"><mfrac><mrow><mn>٤</mn><mo>-</mo></mrow><mn>٩</mn></mfrac><mo>+</mo><mo>(</mo><mfrac><mrow><mn>٧</mn><mo>-</mo></mrow><mn>٩</mn></mfrac><mo>)</mo></math>",
            "parentId": 3,
            "versions": [
                {
                    "key": "val-1",
                    "content": "[label x=\"317\" y=\"173\"]٣[/label] <math dir=\"rtl\"><mfrac><mrow><mn>٤</mn><mo>-</mo></mrow><mn>٩</mn></mfrac><mo>+</mo><mo>(</mo><mfrac><mrow><mn>٧</mn><mo>-</mo></mrow><mn>٩</mn></mfrac><mo>)</mo></math>"
                },
                {
                    "key": "val-2",
                    "content": "[label x=\"317\" y=\"173\"]٣[/label] <math dir=\"rtl\"><mo>-</mo><mfrac><mn>٤</mn><mn>٩</mn></mfrac><mo>+</mo><mo>(</mo><mo>-</mo><mfrac><mn>٧</mn><mn>٩</mn></mfrac><mo>)</mo></math>"
                },
                {
                    "key": "init",
                    "content": "[label x=\"317\" y=\"173\"]٣[/label] <math dir=\"rtl\"><mfrac><mrow><mn>٤</mn><mo>-</mo></mrow><mn>٩</mn></mfrac><mo>+</mo><mo>(</mo><mfrac><mrow><mn>٧</mn><mo>-</mo></mrow><mn>٩</mn></mfrac><mo>)</mo></math>"
                }
            ],
            "coordinates": {
                "x": 196,
                "y": 183,
                "width": 96,
                "height": 34
            }
        },
        {
            "id": 7,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"709\" y=\"212\"]٤[/label] <math dir=\"rtl\"><mfrac><mrow><mn>٧</mn><mo>-</mo></mrow><mn>١٠</mn></mfrac><mo>-</mo><mfrac><mn>٩</mn><mn>١٠</mn></mfrac></math>",
            "parentId": 3,
            "versions": [
                {
                    "key": "val-1",
                    "content": "[label x=\"709\" y=\"212\"]٤[/label] <math dir=\"rtl\"><mfrac><mrow><mn>٧</mn><mo>-</mo></mrow><mn>١٠</mn></mfrac><mo>-</mo><mfrac><mn>٩</mn><mn>١٠</mn></mfrac></math>"
                },
                {
                    "key": "val-2",
                    "content": "[label x=\"709\" y=\"212\"]٤[/label] <math dir=\"rtl\"><mo>-</mo><mfrac><mn>٧</mn><mn>١٠</mn></mfrac><mo>-</mo><mfrac><mn>٩</mn><mn>١٠</mn></mfrac></math>"
                },
                {
                    "key": "init",
                    "content": "[label x=\"709\" y=\"212\"]٤[/label] <math dir=\"rtl\"><mfrac><mrow><mn>٧</mn><mo>-</mo></mrow><mn>١٠</mn></mfrac><mo>-</mo><mfrac><mn>٩</mn><mn>١٠</mn></mfrac></math>"
                }
            ],
            "coordinates": {
                "x": 541,
                "y": 227,
                "width": 86,
                "height": 34
            }
        },
        {
            "id": 8,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"513\" y=\"212\"]٥[/label] <math dir=\"rtl\"><mfrac><mrow><mn>٣</mn><mo>-</mo></mrow><mn>٨</mn></mfrac><mo>-</mo><mfrac><mn>٧</mn><mn>٨</mn></mfrac></math>",
            "parentId": 3,
            "versions": [
                {
                    "key": "val-1",
                    "content": "[label x=\"513\" y=\"212\"]٥[/label] <math dir=\"rtl\"><mfrac><mrow><mn>٣</mn><mo>-</mo></mrow><mn>٨</mn></mfrac><mo>-</mo><mfrac><mn>٧</mn><mn>٨</mn></mfrac></math>"
                },
                {
                    "key": "val-2",
                    "content": "[label x=\"513\" y=\"212\"]٥[/label] <math dir=\"rtl\"><mo>-</mo><mfrac><mn>٣</mn><mn>٨</mn></mfrac><mo>-</mo><mfrac><mn>٧</mn><mn>٨</mn></mfrac></math>"
                },
                {
                    "key": "init",
                    "content": "[label x=\"513\" y=\"212\"]٥[/label] <math dir=\"rtl\"><mfrac><mrow><mn>٣</mn><mo>-</mo></mrow><mn>٨</mn></mfrac><mo>-</mo><mfrac><mn>٧</mn><mn>٨</mn></mfrac></math>"
                }
            ],
            "coordinates": {
                "x": 389,
                "y": 227,
                "width": 70,
                "height": 33
            }
        },
        {
            "id": 9,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"317\" y=\"212\"]٦[/label] <math dir=\"rtl\"><mfrac><mn>٥</mn><mn>٦</mn></mfrac><mo>-</mo><mo>(</mo><mfrac><mrow><mn>٢</mn><mo>-</mo></mrow><mn>٦</mn></mfrac><mo>)</mo></math>",
            "parentId": 3,
            "versions": [
                {
                    "key": "val-1",
                    "content": "[label x=\"317\" y=\"212\"]٦[/label] <math dir=\"rtl\"><mo>-</mo><mfrac><mn>٥</mn><mn>٦</mn></mfrac><mo>-</mo><mo>(</mo><mfrac><mrow><mn>٢</mn><mo>-</mo></mrow><mn>٦</mn></mfrac><mo>)</mo></math>"
                },
                {
                    "key": "val-2",
                    "content": "[label x=\"317\" y=\"212\"]٦[/label] <math dir=\"rtl\"><mo>-</mo><mfrac><mn>٥</mn><mn>٦</mn></mfrac><mo>-</mo><mo>(</mo><mo>-</mo><mfrac><mn>٢</mn><mn>٦</mn></mfrac><mo>)</mo></math>"
                },
                {
                    "key": "init",
                    "content": "[label x=\"317\" y=\"212\"]٦[/label] <math dir=\"rtl\"><mfrac><mn>٥</mn><mn>٦</mn></mfrac><mo>-</mo><mo>(</mo><mfrac><mrow><mn>٢</mn><mo>-</mo></mrow><mn>٦</mn></mfrac><mo>)</mo></math>"
                }
            ],
            "coordinates": {
                "x": 190,
                "y": 227,
                "width": 100,
                "height": 34
            }
        },
        {
            "id": 10,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"709\" y=\"250\"]٧[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٥</mn><mo>⁤</mo><mfrac><mn>٤</mn><mn>٩</mn></mfrac></mrow><mo>-</mo><mrow dir=\"ltr\"><mn>٢</mn><mo>⁤</mo><mfrac><mn>٢</mn><mn>٩</mn></mfrac></mrow></math>",
            "parentId": 3,
            "versions": [
                {
                    "key": "val-1",
                    "content": "[label x=\"709\" y=\"250\"]٧[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٥</mn><mo>⁤</mo><mfrac><mn>٤</mn><mn>٩</mn></mfrac></mrow><mo>-</mo><mrow dir=\"ltr\"><mn>٢</mn><mo>⁤</mo><mfrac><mn>٢</mn><mn>٩</mn></mfrac></mrow></math>"
                },
                {
                    "key": "init",
                    "content": "[label x=\"709\" y=\"250\"]٧[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٥</mn><mo>⁤</mo><mfrac><mn>٤</mn><mn>٩</mn></mfrac></mrow><mo>-</mo><mrow dir=\"ltr\"><mn>٢</mn><mo>⁤</mo><mfrac><mn>٢</mn><mn>٩</mn></mfrac></mrow></math>"
                }
            ],
            "coordinates": {
                "x": 534,
                "y": 270,
                "width": 93,
                "height": 33
            }
        },
        {
            "id": 11,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"514\" y=\"250\"]٨[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>١</mn><mo>⁤</mo><mfrac><mrow><mn>٣</mn><mo>-</mo></mrow><mn>٧</mn></mfrac></mrow><mo>+</mo><mo>(</mo><mrow dir=\"ltr\"><mn>٢</mn><mo>⁤</mo><mfrac><mrow><mn>٢</mn><mo>-</mo></mrow><mn>٧</mn></mfrac></mrow><mo>)</mo></math>",
            "parentId": 3,
            "versions": [
                {
                    "key": "val-1",
                    "content": "[label x=\"514\" y=\"250\"]٨[/label] <math dir=\"rtl\"><mo>-</mo><mrow dir=\"ltr\"><mn>١</mn><mo>⁤</mo><mfrac><mn>٣</mn><mn>٧</mn></mfrac></mrow><mo>+</mo><mo>(</mo><mo>-</mo><mrow dir=\"ltr\"><mn>٢</mn><mo>⁤</mo><mfrac><mn>٢</mn><mn>٧</mn></mfrac></mrow><mo>)</mo></math>"
                },
                {
                    "key": "init",
                    "content": "[label x=\"514\" y=\"250\"]٨[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>١</mn><mo>⁤</mo><mfrac><mrow><mn>٣</mn><mo>-</mo></mrow><mn>٧</mn></mfrac></mrow><mo>+</mo><mo>(</mo><mrow dir=\"ltr\"><mn>٢</mn><mo>⁤</mo><mfrac><mrow><mn>٢</mn><mo>-</mo></mrow><mn>٧</mn></mfrac></mrow><mo>)</mo></math>"
                }
            ],
            "coordinates": {
                "x": 331,
                "y": 270,
                "width": 127,
                "height": 32
            }
        },
        {
            "id": 12,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"317\" y=\"251\"]٩[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>١٠</mn><mo>⁤</mo><mfrac><mn>٥</mn><mn>١٦</mn></mfrac></mrow><mo>-</mo><mn>٣</mn></math>",
            "parentId": 3,
            "versions": [
                {
                    "key": "val-1",
                    "content": "[label x=\"317\" y=\"251\"]٩[/label] <math dir=\"rtl\"><mo>-</mo><mrow dir=\"ltr\"><mn>١٠</mn><mo>⁤</mo><mfrac><mn>٥</mn><mn>١٦</mn></mfrac></mrow><mo>-</mo><mn>٣</mn></math>"
                },
                {
                    "key": "init",
                    "content": "[label x=\"317\" y=\"251\"]٩[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>١٠</mn><mo>⁤</mo><mfrac><mn>٥</mn><mn>١٦</mn></mfrac></mrow><mo>-</mo><mn>٣</mn></math>"
                }
            ],
            "coordinates": {
                "x": 201,
                "y": 270,
                "width": 89,
                "height": 34
            }
        },
        {
            "id": 13,
            "dir": "rtl",
            "type": "concept",
            "content": "[word x=\"814\" y=\"300\"]المثال[/word] [word x=\"789\" y=\"301\"]٤[/word]",
            "parentId": null,
            "versions": [],
            "coordinates": {
                "x": 671,
                "y": 328,
                "width": 48,
                "height": 19
            },
            "transformedText": {
                "full": "[word id=\"12\" x=\"814\" y=\"300\" width=\"10\" height=\"10\"]المثال[/word] [word id=\"13\" x=\"789\" y=\"301\" width=\"10\" height=\"10\"]٤[/word]",
                "short": "[word id=\"12\"]المثال[/word] [word id=\"13\"]٤[/word]"
            }
        },
        {
            "id": 14,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"709\" y=\"298\"]١٠[/label] [word x=\"643\" y=\"298\" style=\"bold\"]واجب[/word] [word x=\"592\" y=\"299\" style=\"bold\"]منزلي:[/word] [word x=\"546\" y=\"300\"]احتاجت[/word] [word x=\"507\" y=\"301\"]سعاد[/word] [word x=\"481\" y=\"300\"]إلى[/word] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٢</mn><mo>⁤</mo><mfrac><mn>١</mn><mn>٤</mn></mfrac></mrow></math> [word x=\"403\" y=\"300\"]ساعة[/word] [word x=\"371\" y=\"300\"]لكتابة[/word] [word x=\"337\" y=\"300\"]بحث[/word] [word x=\"317\" y=\"302\"]في[/word] [word x=\"285\" y=\"300\"]مادة[/word] [word x=\"240\" y=\"300\"]التاريخ.[/word] [word x=\"656\" y=\"324\"]واحتاجت[/word] [word x=\"611\" y=\"324\"]أختها[/word] [word x=\"573\" y=\"325\"]مريم[/word] [word x=\"548\" y=\"324\"]إلى[/word] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٤</mn><mo>⁤</mo><mfrac><mn>٣</mn><mn>٤</mn></mfrac></mrow></math> [word x=\"468\" y=\"324\"]الساعة[/word] [word x=\"435\" y=\"324\"]لكتابة[/word] [word x=\"395\" y=\"324\"]بحثها.[/word] [word x=\"369\" y=\"324\"]ما[/word] [word x=\"336\" y=\"325\"]الزمن[/word] [word x=\"302\" y=\"324\"]الذي[/word] [word x=\"249\" y=\"325\"]استغرقته[/word] [word x=\"217\" y=\"327\"]مريم[/word] [word x=\"179\" y=\"325\"]أكثر[/word] [word x=\"676\" y=\"348\"]من[/word] [word x=\"637\" y=\"349\"]سعاد؟[/word]",
            "parentId": null,
            "versions": [],
            "coordinates": {
                "x": 131,
                "y": 324,
                "width": 496,
                "height": 80
            },
            "transformedText": {
                "full": "[label x=\"709\" y=\"298\"]١٠[/label] [word id=\"14\" x=\"643\" y=\"298\" width=\"10\" height=\"10\"]واجب[/word] [word id=\"15\" x=\"592\" y=\"299\" width=\"10\" height=\"10\"]منزلي:[/word] [word id=\"16\" x=\"546\" y=\"300\" width=\"10\" height=\"10\"]احتاجت[/word] [word id=\"17\" x=\"507\" y=\"301\" width=\"10\" height=\"10\"]سعاد[/word] [word id=\"18\" x=\"481\" y=\"300\" width=\"10\" height=\"10\"]إلى[/word] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٢</mn><mo>⁤</mo><mfrac><mn>١</mn><mn>٤</mn></mfrac></mrow></math> [word id=\"19\" x=\"403\" y=\"300\" width=\"10\" height=\"10\"]ساعة[/word] [word id=\"20\" x=\"371\" y=\"300\" width=\"10\" height=\"10\"]لكتابة[/word] [word id=\"21\" x=\"337\" y=\"300\" width=\"10\" height=\"10\"]بحث[/word] [word id=\"22\" x=\"317\" y=\"302\" width=\"10\" height=\"10\"]في[/word] [word id=\"23\" x=\"285\" y=\"300\" width=\"10\" height=\"10\"]مادة[/word] [word id=\"24\" x=\"240\" y=\"300\" width=\"10\" height=\"10\"]التاريخ.[/word] [word id=\"25\" x=\"656\" y=\"324\" width=\"10\" height=\"10\"]واحتاجت[/word] [word id=\"26\" x=\"611\" y=\"324\" width=\"10\" height=\"10\"]أختها[/word] [word id=\"27\" x=\"573\" y=\"325\" width=\"10\" height=\"10\"]مريم[/word] [word id=\"28\" x=\"548\" y=\"324\" width=\"10\" height=\"10\"]إلى[/word] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٤</mn><mo>⁤</mo><mfrac><mn>٣</mn><mn>٤</mn></mfrac></mrow></math> [word id=\"29\" x=\"468\" y=\"324\" width=\"10\" height=\"10\"]الساعة[/word] [word id=\"30\" x=\"435\" y=\"324\" width=\"10\" height=\"10\"]لكتابة[/word] [word id=\"31\" x=\"395\" y=\"324\" width=\"10\" height=\"10\"]بحثها.[/word] [word id=\"32\" x=\"369\" y=\"324\" width=\"10\" height=\"10\"]ما[/word] [word id=\"33\" x=\"336\" y=\"325\" width=\"10\" height=\"10\"]الزمن[/word] [word id=\"34\" x=\"302\" y=\"324\" width=\"10\" height=\"10\"]الذي[/word] [word id=\"35\" x=\"249\" y=\"325\" width=\"10\" height=\"10\"]استغرقته[/word] [word id=\"36\" x=\"217\" y=\"327\" width=\"10\" height=\"10\"]مريم[/word] [word id=\"37\" x=\"179\" y=\"325\" width=\"10\" height=\"10\"]أكثر[/word] [word id=\"38\" x=\"676\" y=\"348\" width=\"10\" height=\"10\"]من[/word] [word id=\"39\" x=\"637\" y=\"349\" width=\"10\" height=\"10\"]سعاد؟[/word]",
                "short": "[label x=\"709\" y=\"298\"]١٠[/label] [word id=\"14\"]واجب[/word] [word id=\"15\"]منزلي:[/word] [word id=\"16\"]احتاجت[/word] [word id=\"17\"]سعاد[/word] [word id=\"18\"]إلى[/word] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٢</mn><mo>⁤</mo><mfrac><mn>١</mn><mn>٤</mn></mfrac></mrow></math> [word id=\"19\"]ساعة[/word] [word id=\"20\"]لكتابة[/word] [word id=\"21\"]بحث[/word] [word id=\"22\"]في[/word] [word id=\"23\"]مادة[/word] [word id=\"24\"]التاريخ.[/word] [word id=\"25\"]واحتاجت[/word] [word id=\"26\"]أختها[/word] [word id=\"27\"]مريم[/word] [word id=\"28\"]إلى[/word] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٤</mn><mo>⁤</mo><mfrac><mn>٣</mn><mn>٤</mn></mfrac></mrow></math> [word id=\"29\"]الساعة[/word] [word id=\"30\"]لكتابة[/word] [word id=\"31\"]بحثها.[/word] [word id=\"32\"]ما[/word] [word id=\"33\"]الزمن[/word] [word id=\"34\"]الذي[/word] [word id=\"35\"]استغرقته[/word] [word id=\"36\"]مريم[/word] [word id=\"37\"]أكثر[/word] [word id=\"38\"]من[/word] [word id=\"39\"]سعاد؟[/word]"
            }
        },
        {
            "id": 15,
            "dir": "rtl",
            "type": "title",
            "content": "[word x=\"799\" y=\"392\"]تدرب[/word] [word x=\"742\" y=\"393\"]وحل[/word] [word x=\"651\" y=\"392\"]المسائل[/word]",
            "parentId": null,
            "versions": [],
            "coordinates": {
                "x": 552,
                "y": 422,
                "width": 173,
                "height": 31
            },
            "transformedText": {
                "full": "[word id=\"40\" x=\"799\" y=\"392\" width=\"10\" height=\"10\"]تدرب[/word] [word id=\"41\" x=\"742\" y=\"393\" width=\"10\" height=\"10\"]وحل[/word] [word id=\"42\" x=\"651\" y=\"392\" width=\"10\" height=\"10\"]المسائل[/word]",
                "short": "[word id=\"40\"]تدرب[/word] [word id=\"41\"]وحل[/word] [word id=\"42\"]المسائل[/word]"
            }
        },
        {
            "id": 16,
            "dir": "rtl",
            "type": "diagram",
            "content": "جدول إرشادات للأسئلة: عمود الأسئلة يوضح النطاقات وعمود انظر الأمثلة يوضح رقم المثال المناظر",
            "parentId": null,
            "versions": [],
            "coordinates": {
                "x": 654,
                "y": 473,
                "width": 132,
                "height": 111
            }
        },
        {
            "id": 17,
            "dir": "rtl",
            "type": "question_group",
            "content": "[word x=\"710\" y=\"433\"]احسب[/word] [word x=\"673\" y=\"433\"]ناتج[/word] [word x=\"631\" y=\"434\"]الجمع[/word] [word x=\"612\" y=\"433\"]أو[/word] [word x=\"579\" y=\"433\"]الطرح[/word] [word x=\"560\" y=\"434\"]في[/word] [word x=\"524\" y=\"432\"]أبسط[/word] [word x=\"473\" y=\"434\"]صورة:[/word]",
            "parentId": null,
            "versions": [],
            "coordinates": {
                "x": 402,
                "y": 470,
                "width": 238,
                "height": 27
            },
            "transformedText": {
                "full": "[word id=\"43\" x=\"710\" y=\"433\" width=\"10\" height=\"10\"]احسب[/word] [word id=\"44\" x=\"673\" y=\"433\" width=\"10\" height=\"10\"]ناتج[/word] [word id=\"45\" x=\"631\" y=\"434\" width=\"10\" height=\"10\"]الجمع[/word] [word id=\"46\" x=\"612\" y=\"433\" width=\"10\" height=\"10\"]أو[/word] [word id=\"47\" x=\"579\" y=\"433\" width=\"10\" height=\"10\"]الطرح[/word] [word id=\"48\" x=\"560\" y=\"434\" width=\"10\" height=\"10\"]في[/word] [word id=\"49\" x=\"524\" y=\"432\" width=\"10\" height=\"10\"]أبسط[/word] [word id=\"50\" x=\"473\" y=\"434\" width=\"10\" height=\"10\"]صورة:[/word]",
                "short": "[word id=\"43\"]احسب[/word] [word id=\"44\"]ناتج[/word] [word id=\"45\"]الجمع[/word] [word id=\"46\"]أو[/word] [word id=\"47\"]الطرح[/word] [word id=\"48\"]في[/word] [word id=\"49\"]أبسط[/word] [word id=\"50\"]صورة:[/word]"
            }
        },
        {
            "id": 18,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"728\" y=\"463\"]١١[/label] <math dir=\"rtl\"><mfrac><mrow><mn>١</mn><mo>-</mo></mrow><mn>٩</mn></mfrac><mo>+</mo><mfrac><mn>٤</mn><mn>٩</mn></mfrac></math>",
            "parentId": 17,
            "versions": [
                {
                    "key": "val-1",
                    "content": "[label x=\"728\" y=\"463\"]١١[/label] <math dir=\"rtl\"><mo>-</mo><mfrac><mn>١</mn><mn>٩</mn></mfrac><mo>+</mo><mfrac><mn>٤</mn><mn>٩</mn></mfrac></math>"
                },
                {
                    "key": "init",
                    "content": "[label x=\"728\" y=\"463\"]١١[/label] <math dir=\"rtl\"><mfrac><mrow><mn>١</mn><mo>-</mo></mrow><mn>٩</mn></mfrac><mo>+</mo><mfrac><mn>٤</mn><mn>٩</mn></mfrac></math>"
                }
            ],
            "coordinates": {
                "x": 562,
                "y": 502,
                "width": 82,
                "height": 34
            }
        },
        {
            "id": 19,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"568\" y=\"463\"]١٢[/label] <math dir=\"rtl\"><mfrac><mrow><mn>٣</mn><mo>-</mo></mrow><mn>٧</mn></mfrac><mo>+</mo><mo>(</mo><mfrac><mrow><mn>٢</mn><mo>-</mo></mrow><mn>٧</mn></mfrac><mo>)</mo></math>",
            "parentId": 17,
            "versions": [
                {
                    "key": "val-1",
                    "content": "[label x=\"568\" y=\"463\"]١٢[/label] <math dir=\"rtl\"><mo>-</mo><mfrac><mn>٣</mn><mn>٧</mn></mfrac><mo>+</mo><mo>(</mo><mo>-</mo><mfrac><mn>٢</mn><mn>٧</mn></mfrac><mo>)</mo></math>"
                },
                {
                    "key": "init",
                    "content": "[label x=\"568\" y=\"463\"]١٢[/label] <math dir=\"rtl\"><mfrac><mrow><mn>٣</mn><mo>-</mo></mrow><mn>٧</mn></mfrac><mo>+</mo><mo>(</mo><mfrac><mrow><mn>٢</mn><mo>-</mo></mrow><mn>٧</mn></mfrac><mo>)</mo></math>"
                }
            ],
            "coordinates": {
                "x": 407,
                "y": 502,
                "width": 100,
                "height": 34
            }
        },
        {
            "id": 20,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"410\" y=\"463\"]١٣[/label] <math dir=\"rtl\"><mfrac><mrow><mn>٥</mn><mo>-</mo></mrow><mn>١٢</mn></mfrac><mo>+</mo><mfrac><mn>٧</mn><mn>١٢</mn></mfrac></math>",
            "parentId": 17,
            "versions": [
                {
                    "key": "val-1",
                    "content": "[label x=\"410\" y=\"463\"]١٣[/label] <math dir=\"rtl\"><mo>-</mo><mfrac><mn>٥</mn><mn>١٢</mn></mfrac><mo>+</mo><mfrac><mn>٧</mn><mn>١٢</mn></mfrac></math>"
                },
                {
                    "key": "init",
                    "content": "[label x=\"410\" y=\"463\"]١٣[/label] <math dir=\"rtl\"><mfrac><mrow><mn>٥</mn><mo>-</mo></mrow><mn>١٢</mn></mfrac><mo>+</mo><mfrac><mn>٧</mn><mn>١٢</mn></mfrac></math>"
                }
            ],
            "coordinates": {
                "x": 282,
                "y": 502,
                "width": 90,
                "height": 34
            }
        },
        {
            "id": 21,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"246\" y=\"463\"]١٤[/label] <math dir=\"rtl\"><mfrac><mn>٨</mn><mn>٩</mn></mfrac><mo>+</mo><mo>(</mo><mfrac><mrow><mn>٥</mn><mo>-</mo></mrow><mn>٩</mn></mfrac><mo>)</mo></math>",
            "parentId": 17,
            "versions": [
                {
                    "key": "val-1",
                    "content": "[label x=\"246\" y=\"463\"]١٤[/label] <math dir=\"rtl\"><mfrac><mn>٨</mn><mn>٩</mn></mfrac><mo>+</mo><mo>(</mo><mo>-</mo><mfrac><mn>٥</mn><mn>٩</mn></mfrac><mo>)</mo></math>"
                },
                {
                    "key": "init",
                    "content": "[label x=\"246\" y=\"463\"]١٤[/label] <math dir=\"rtl\"><mfrac><mn>٨</mn><mn>٩</mn></mfrac><mo>+</mo><mo>(</mo><mfrac><mrow><mn>٥</mn><mo>-</mo></mrow><mn>٩</mn></mfrac><mo>)</mo></math>"
                }
            ],
            "coordinates": {
                "x": 143,
                "y": 502,
                "width": 89,
                "height": 34
            }
        },
        {
            "id": 22,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"728\" y=\"507\"]١٥[/label] <math dir=\"rtl\"><mfrac><mrow><mn>٤</mn><mo>-</mo></mrow><mn>٥</mn></mfrac><mo>-</mo><mfrac><mn>٣</mn><mn>٥</mn></mfrac></math>",
            "parentId": 17,
            "versions": [
                {
                    "key": "val-1",
                    "content": "[label x=\"728\" y=\"507\"]١٥[/label] <math dir=\"rtl\"><mo>-</mo><mfrac><mn>٤</mn><mn>٥</mn></mfrac><mo>-</mo><mfrac><mn>٣</mn><mn>٥</mn></mfrac></math>"
                },
                {
                    "key": "init",
                    "content": "[label x=\"728\" y=\"507\"]١٥[/label] <math dir=\"rtl\"><mfrac><mrow><mn>٤</mn><mo>-</mo></mrow><mn>٥</mn></mfrac><mo>-</mo><mfrac><mn>٣</mn><mn>٥</mn></mfrac></math>"
                }
            ],
            "coordinates": {
                "x": 562,
                "y": 550,
                "width": 82,
                "height": 34
            }
        },
        {
            "id": 23,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"568\" y=\"507\"]١٦[/label] <math dir=\"rtl\"><mfrac><mn>١٥</mn><mn>١٦</mn></mfrac><mo>-</mo><mfrac><mn>٩</mn><mn>١٦</mn></mfrac></math>",
            "parentId": 17,
            "versions": [],
            "coordinates": {
                "x": 414,
                "y": 550,
                "width": 94,
                "height": 34
            }
        },
        {
            "id": 24,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"410\" y=\"507\"]١٧[/label] <math dir=\"rtl\"><mfrac><mn>١</mn><mn>١٢</mn></mfrac><mo>-</mo><mfrac><mn>٧</mn><mn>١٢</mn></mfrac></math>",
            "parentId": 17,
            "versions": [],
            "coordinates": {
                "x": 283,
                "y": 550,
                "width": 89,
                "height": 34
            }
        },
        {
            "id": 25,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"246\" y=\"507\"]١٨[/label] <math dir=\"rtl\"><mfrac><mn>٢</mn><mn>٩</mn></mfrac><mo>-</mo><mfrac><mn>٨</mn><mn>٩</mn></mfrac></math>",
            "parentId": 17,
            "versions": [],
            "coordinates": {
                "x": 165,
                "y": 550,
                "width": 67,
                "height": 34
            }
        },
        {
            "id": 26,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"728\" y=\"551\"]١٩[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٣</mn><mo>⁤</mo><mfrac><mn>٥</mn><mn>٨</mn></mfrac></mrow><mo>+</mo><mrow dir=\"ltr\"><mn>٧</mn><mo>⁤</mo><mfrac><mn>٥</mn><mn>٨</mn></mfrac></mrow></math>",
            "parentId": 17,
            "versions": [],
            "coordinates": {
                "x": 550,
                "y": 598,
                "width": 94,
                "height": 34
            }
        },
        {
            "id": 27,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"568\" y=\"551\"]٢٠[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٩</mn><mo>⁤</mo><mfrac><mn>٥</mn><mn>٩</mn></mfrac></mrow><mo>+</mo><mrow dir=\"ltr\"><mn>٤</mn><mo>⁤</mo><mfrac><mn>٧</mn><mn>٩</mn></mfrac></mrow></math>",
            "parentId": 17,
            "versions": [],
            "coordinates": {
                "x": 414,
                "y": 598,
                "width": 94,
                "height": 34
            }
        },
        {
            "id": 28,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"410\" y=\"551\"]٢١[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٨</mn><mo>⁤</mo><mfrac><mn>١</mn><mn>١٠</mn></mfrac></mrow><mo>+</mo><mo>(</mo><mrow dir=\"ltr\"><mn>٢</mn><mo>⁤</mo><mfrac><mrow><mn>٩</mn><mo>-</mo></mrow><mn>١٠</mn></mfrac></mrow><mo>)</mo></math>",
            "parentId": 17,
            "versions": [
                {
                    "key": "val-1",
                    "content": "[label x=\"410\" y=\"551\"]٢١[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٨</mn><mo>⁤</mo><mfrac><mn>١</mn><mn>١٠</mn></mfrac></mrow><mo>+</mo><mo>(</mo><mo>-</mo><mrow dir=\"ltr\"><mn>٢</mn><mo>⁤</mo><mfrac><mn>٩</mn><mn>١٠</mn></mfrac></mrow><mo>)</mo></math>"
                },
                {
                    "key": "init",
                    "content": "[label x=\"410\" y=\"551\"]٢١[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٨</mn><mo>⁤</mo><mfrac><mn>١</mn><mn>١٠</mn></mfrac></mrow><mo>+</mo><mo>(</mo><mrow dir=\"ltr\"><mn>٢</mn><mo>⁤</mo><mfrac><mrow><mn>٩</mn><mo>-</mo></mrow><mn>١٠</mn></mfrac></mrow><mo>)</mo></math>"
                }
            ],
            "coordinates": {
                "x": 236,
                "y": 598,
                "width": 136,
                "height": 34
            }
        },
        {
            "id": 29,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"246\" y=\"551\"]٢٢[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٨</mn><mo>⁤</mo><mfrac><mn>٥</mn><mn>١٢</mn></mfrac></mrow><mo>+</mo><mo>(</mo><mrow dir=\"ltr\"><mn>٥</mn><mo>⁤</mo><mfrac><mrow><mn>١١</mn><mo>-</mo></mrow><mn>١٢</mn></mfrac></mrow><mo>)</mo></math>",
            "parentId": 17,
            "versions": [
                {
                    "key": "val-1",
                    "content": "[label x=\"246\" y=\"551\"]٢٢[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٨</mn><mo>⁤</mo><mfrac><mn>٥</mn><mn>١٢</mn></mfrac></mrow><mo>+</mo><mo>(</mo><mo>-</mo><mrow dir=\"ltr\"><mn>٥</mn><mo>⁤</mo><mfrac><mn>١١</mn><mn>١٢</mn></mfrac></mrow><mo>)</mo></math>"
                },
                {
                    "key": "init",
                    "content": "[label x=\"246\" y=\"551\"]٢٢[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٨</mn><mo>⁤</mo><mfrac><mn>٥</mn><mn>١٢</mn></mfrac></mrow><mo>+</mo><mo>(</mo><mrow dir=\"ltr\"><mn>٥</mn><mo>⁤</mo><mfrac><mrow><mn>١١</mn><mo>-</mo></mrow><mn>١٢</mn></mfrac></mrow><mo>)</mo></math>"
                }
            ],
            "coordinates": {
                "x": 94,
                "y": 598,
                "width": 139,
                "height": 34
            }
        },
        {
            "id": 30,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"728\" y=\"595\"]٢٣[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>١</mn><mo>⁤</mo><mfrac><mn>٥</mn><mn>٦</mn></mfrac></mrow><mo>-</mo><mrow dir=\"ltr\"><mn>٣</mn><mo>⁤</mo><mfrac><mn>٥</mn><mn>٦</mn></mfrac></mrow></math>",
            "parentId": 17,
            "versions": [],
            "coordinates": {
                "x": 540,
                "y": 647,
                "width": 104,
                "height": 34
            }
        },
        {
            "id": 31,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"568\" y=\"595\"]٢٤[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٣</mn><mo>⁤</mo><mfrac><mn>٣</mn><mn>٤</mn></mfrac></mrow><mo>-</mo><mrow dir=\"ltr\"><mn>٧</mn><mo>⁤</mo><mfrac><mn>٣</mn><mn>٤</mn></mfrac></mrow></math>",
            "parentId": 17,
            "versions": [
                {
                    "key": "val-1",
                    "content": "[label x=\"568\" y=\"595\"]٢٤[/label] <math dir=\"rtl\"><mo>-</mo><mrow dir=\"ltr\"><٣</mn><mo>⁤</mo><mfrac><mn>٣</mn><mn>٤</mn></mfrac></mrow><mo>-</mo><mrow dir=\"ltr\"><٧</mn><mo>⁤</mo><mfrac><mn>٣</mn><mn>٤</mn></mfrac></mrow></math>"
                },
                {
                    "key": "val-2",
                    "content": "[label x=\"568\" y=\"595\"]٢٤[/label] <math dir=\"rtl\"><mo>-</mo><mrow dir=\"ltr\"><mn>٣</mn><mo>⁤</mo><mfrac><mn>٣</mn><mn>٤</mn></mfrac></mrow><mo>-</mo><mrow dir=\"ltr\"><mn>٧</mn><mo>⁤</mo><mfrac><mn>٣</mn><mn>٤</mn></mfrac></mrow></math>"
                },
                {
                    "key": "init",
                    "content": "[label x=\"568\" y=\"595\"]٢٤[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٣</mn><mo>⁤</mo><mfrac><mn>٣</mn><mn>٤</mn></mfrac></mrow><mo>-</mo><mrow dir=\"ltr\"><mn>٧</mn><mo>⁤</mo><mfrac><mn>٣</mn><mn>٤</mn></mfrac></mrow></math>"
                }
            ],
            "coordinates": {
                "x": 403,
                "y": 647,
                "width": 105,
                "height": 34
            }
        },
        {
            "id": 32,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"410\" y=\"595\"]٢٥[/label] <math dir=\"rtl\"><mn>٧</mn><mo>-</mo><mrow dir=\"ltr\"><mn>٥</mn><mo>⁤</mo><mfrac><mn>٢</mn><mn>٥</mn></mfrac></mrow></math>",
            "parentId": 17,
            "versions": [],
            "coordinates": {
                "x": 295,
                "y": 647,
                "width": 77,
                "height": 34
            }
        },
        {
            "id": 33,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"246\" y=\"595\"]٢٦[/label] <math dir=\"rtl\"><mn>٩</mn><mo>-</mo><mrow dir=\"ltr\"><mn>٦</mn><mo>⁤</mo><mfrac><mn>٣</mn><mn>٧</mn></mfrac></mrow></math>",
            "parentId": 17,
            "versions": [],
            "coordinates": {
                "x": 156,
                "y": 647,
                "width": 77,
                "height": 34
            }
        },
        {
            "id": 34,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"728\" y=\"652\"]٢٧[/label] [word x=\"662\" y=\"653\" style=\"bold\"]صيانة[/word] [word x=\"605\" y=\"654\" style=\"bold\"]منزلية:[/word] [word x=\"556\" y=\"654\"]اشترى[/word] [word x=\"521\" y=\"654\"]رياض[/word] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>١٣</mn><mo>⁤</mo><mfrac><mn>١</mn><mn>٣</mn></mfrac></mrow></math> [word x=\"413\" y=\"654\"]مترًا[/word] [word x=\"389\" y=\"655\"]من[/word] [word x=\"352\" y=\"654\"]الخشب[/word] [word x=\"322\" y=\"655\"]لعمل[/word] [word x=\"276\" y=\"655\"]إطارات[/word] [word x=\"233\" y=\"654\"]للنوافذ.[/word] [word x=\"206\" y=\"655\"]إذا[/word] [word x=\"678\" y=\"676\"]استعمل[/word] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٧</mn><mo>⁤</mo><mfrac><mn>٢</mn><mn>٣</mn></mfrac></mrow></math> [word x=\"607\" y=\"676\"]أمتار[/word] [word x=\"584\" y=\"676\"]من[/word] [word x=\"556\" y=\"676\"]هذا[/word] [word x=\"520\" y=\"676\"]الخشب[/word] [word x=\"474\" y=\"676\"]للنوافذ[/word] [word x=\"418\" y=\"677\"]الأمامية،[/word] [word x=\"388\" y=\"676\"]فكم[/word] [word x=\"361\" y=\"677\"]بقي[/word] [word x=\"327\" y=\"676\"]للنوافذ[/word] [word x=\"269\" y=\"677\"]الخلفية؟[/word]",
            "parentId": null,
            "versions": [],
            "coordinates": {
                "x": 154,
                "y": 707,
                "width": 490,
                "height": 58
            },
            "transformedText": {
                "full": "[label x=\"728\" y=\"652\"]٢٧[/label] [word id=\"51\" x=\"662\" y=\"653\" width=\"10\" height=\"10\"]صيانة[/word] [word id=\"52\" x=\"605\" y=\"654\" width=\"10\" height=\"10\"]منزلية:[/word] [word id=\"53\" x=\"556\" y=\"654\" width=\"10\" height=\"10\"]اشترى[/word] [word id=\"54\" x=\"521\" y=\"654\" width=\"10\" height=\"10\"]رياض[/word] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>١٣</mn><mo>⁤</mo><mfrac><mn>١</mn><mn>٣</mn></mfrac></mrow></math> [word id=\"55\" x=\"413\" y=\"654\" width=\"10\" height=\"10\"]مترًا[/word] [word id=\"56\" x=\"389\" y=\"655\" width=\"10\" height=\"10\"]من[/word] [word id=\"57\" x=\"352\" y=\"654\" width=\"10\" height=\"10\"]الخشب[/word] [word id=\"58\" x=\"322\" y=\"655\" width=\"10\" height=\"10\"]لعمل[/word] [word id=\"59\" x=\"276\" y=\"655\" width=\"10\" height=\"10\"]إطارات[/word] [word id=\"60\" x=\"233\" y=\"654\" width=\"10\" height=\"10\"]للنوافذ.[/word] [word id=\"61\" x=\"206\" y=\"655\" width=\"10\" height=\"10\"]إذا[/word] [word id=\"62\" x=\"678\" y=\"676\" width=\"10\" height=\"10\"]استعمل[/word] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٧</mn><mo>⁤</mo><mfrac><mn>٢</mn><mn>٣</mn></mfrac></mrow></math> [word id=\"63\" x=\"607\" y=\"676\" width=\"10\" height=\"10\"]أمتار[/word] [word id=\"64\" x=\"584\" y=\"676\" width=\"10\" height=\"10\"]من[/word] [word id=\"65\" x=\"556\" y=\"676\" width=\"10\" height=\"10\"]هذا[/word] [word id=\"66\" x=\"520\" y=\"676\" width=\"10\" height=\"10\"]الخشب[/word] [word id=\"67\" x=\"474\" y=\"676\" width=\"10\" height=\"10\"]للنوافذ[/word] [word id=\"68\" x=\"418\" y=\"677\" width=\"10\" height=\"10\"]الأمامية،[/word] [word id=\"69\" x=\"388\" y=\"676\" width=\"10\" height=\"10\"]فكم[/word] [word id=\"70\" x=\"361\" y=\"677\" width=\"10\" height=\"10\"]بقي[/word] [word id=\"71\" x=\"327\" y=\"676\" width=\"10\" height=\"10\"]للنوافذ[/word] [word id=\"72\" x=\"269\" y=\"677\" width=\"10\" height=\"10\"]الخلفية؟[/word]",
                "short": "[label x=\"728\" y=\"652\"]٢٧[/label] [word id=\"51\"]صيانة[/word] [word id=\"52\"]منزلية:[/word] [word id=\"53\"]اشترى[/word] [word id=\"54\"]رياض[/word] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>١٣</mn><mo>⁤</mo><mfrac><mn>١</mn><mn>٣</mn></mfrac></mrow></math> [word id=\"55\"]مترًا[/word] [word id=\"56\"]من[/word] [word id=\"57\"]الخشب[/word] [word id=\"58\"]لعمل[/word] [word id=\"59\"]إطارات[/word] [word id=\"60\"]للنوافذ.[/word] [word id=\"61\"]إذا[/word] [word id=\"62\"]استعمل[/word] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٧</mn><mo>⁤</mo><mfrac><mn>٢</mn><mn>٣</mn></mfrac></mrow></math> [word id=\"63\"]أمتار[/word] [word id=\"64\"]من[/word] [word id=\"65\"]هذا[/word] [word id=\"66\"]الخشب[/word] [word id=\"67\"]للنوافذ[/word] [word id=\"68\"]الأمامية،[/word] [word id=\"69\"]فكم[/word] [word id=\"70\"]بقي[/word] [word id=\"71\"]للنوافذ[/word] [word id=\"72\"]الخلفية؟[/word]"
            }
        },
        {
            "id": 35,
            "dir": "rtl",
            "type": "question_group",
            "content": "[word x=\"724\" y=\"715\"]اكتب[/word] [word x=\"694\" y=\"715\"]كل[/word] [word x=\"656\" y=\"716\"]عبارة[/word] [word x=\"630\" y=\"716\"]مما[/word] [word x=\"599\" y=\"716\"]يأتي[/word] [word x=\"580\" y=\"716\"]في[/word] [word x=\"545\" y=\"715\"]أبسط[/word] [word x=\"494\" y=\"716\"]صورة:[/word]",
            "parentId": null,
            "versions": [],
            "coordinates": {
                "x": 420,
                "y": 781,
                "width": 221,
                "height": 22
            },
            "transformedText": {
                "full": "[word id=\"73\" x=\"724\" y=\"715\" width=\"10\" height=\"10\"]اكتب[/word] [word id=\"74\" x=\"694\" y=\"715\" width=\"10\" height=\"10\"]كل[/word] [word id=\"75\" x=\"656\" y=\"716\" width=\"10\" height=\"10\"]عبارة[/word] [word id=\"76\" x=\"630\" y=\"716\" width=\"10\" height=\"10\"]مما[/word] [word id=\"77\" x=\"599\" y=\"716\" width=\"10\" height=\"10\"]يأتي[/word] [word id=\"78\" x=\"580\" y=\"716\" width=\"10\" height=\"10\"]في[/word] [word id=\"79\" x=\"545\" y=\"715\" width=\"10\" height=\"10\"]أبسط[/word] [word id=\"80\" x=\"494\" y=\"716\" width=\"10\" height=\"10\"]صورة:[/word]",
                "short": "[word id=\"73\"]اكتب[/word] [word id=\"74\"]كل[/word] [word id=\"75\"]عبارة[/word] [word id=\"76\"]مما[/word] [word id=\"77\"]يأتي[/word] [word id=\"78\"]في[/word] [word id=\"79\"]أبسط[/word] [word id=\"80\"]صورة:[/word]"
            }
        },
        {
            "id": 36,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"728\" y=\"752\"]٢٨[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٧</mn><mo>⁤</mo><mfrac><mn>٤</mn><mn>٥</mn></mfrac></mrow><mo>+</mo><mrow dir=\"ltr\"><mn>٣</mn><mo>⁤</mo><mfrac><mn>١</mn><mn>٥</mn></mfrac></mrow><mo>-</mo><mo>(</mo><mrow dir=\"ltr\"><mn>٢</mn><mo>⁤</mo><mfrac><mn>٣</mn><mn>٥</mn></mfrac></mrow><mo>)</mo></math>",
            "parentId": 35,
            "versions": [
                {
                    "key": "val-1",
                    "content": "[label x=\"728\" y=\"752\"]٢٨[/label] <math dir=\"rtl\"><mo>-</mo><mrow dir=\"ltr\"><mn>٧</mn><mo>⁤</mo><mfrac><mn>٤</mn><mn>٥</mn></mfrac></mrow><mo>+</mo><mrow dir=\"ltr\"><mn>٣</mn><mo>⁤</mo><mfrac><mn>١</mn><mn>٥</mn></mfrac></mrow><mo>-</mo><mo>(</mo><mrow dir=\"ltr\"><mn>٢</mn><mo>⁤</mo><mfrac><mn>٣</mn><mn>٥</mn></mfrac></mrow><mo>)</mo></math>"
                },
                {
                    "key": "init",
                    "content": "[label x=\"728\" y=\"752\"]٢٨[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٧</mn><mo>⁤</mo><mfrac><mn>٤</mn><mn>٥</mn></mfrac></mrow><mo>+</mo><mrow dir=\"ltr\"><mn>٣</mn><mo>⁤</mo><mfrac><mn>١</mn><mn>٥</mn></mfrac></mrow><mo>-</mo><mo>(</mo><mrow dir=\"ltr\"><mn>٢</mn><mo>⁤</mo><mfrac><mn>٣</mn><mn>٥</mn></mfrac></mrow><mo>)</mo></math>"
                }
            ],
            "coordinates": {
                "x": 486,
                "y": 818,
                "width": 157,
                "height": 36
            }
        },
        {
            "id": 37,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"410\" y=\"752\"]٢٩[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٨</mn><mo>⁤</mo><mfrac><mn>١</mn><mn>٨</mn></mfrac></mrow><mo>-</mo><mo>(</mo><mrow dir=\"ltr\"><mn>٣</mn><mo>⁤</mo><mfrac><mn>٥</mn><mn>٨</mn></mfrac></mrow><mo>)</mo><mo>+</mo><mrow dir=\"ltr\"><mn>٦</mn><mo>⁤</mo><mfrac><mn>٣</mn><mn>٨</mn></mfrac></mrow></math>",
            "parentId": 35,
            "versions": [
                {
                    "key": "val-1",
                    "content": "[label x=\"410\" y=\"752\"]٢٩[/label] <math dir=\"rtl\"><mo>-</mo><mrow dir=\"ltr\"><mn>٨</mn><mo>⁤</mo><mfrac><mn>١</mn><mn>٨</mn></mfrac></mrow><mo>-</mo><mo>(</mo><mo>-</mo><mrow dir=\"ltr\"><mn>٣</mn><mo>⁤</mo><mfrac><mn>٥</mn><mn>٨</mn></mfrac></mrow><mo>)</mo><mo>+</mo><mrow dir=\"ltr\"><mn>٦</mn><mo>⁤</mo><mfrac><mn>٣</mn><mn>٨</mn></mfrac></mrow></math>"
                },
                {
                    "key": "init",
                    "content": "[label x=\"410\" y=\"752\"]٢٩[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٨</mn><mo>⁤</mo><mfrac><mn>١</mn><mn>٨</mn></mfrac></mrow><mo>-</mo><mo>(</mo><mrow dir=\"ltr\"><mn>٣</mn><mo>⁤</mo><mfrac><mn>٥</mn><mn>٨</mn></mfrac></mrow><mo>)</mo><mo>+</mo><mrow dir=\"ltr\"><mn>٦</mn><mo>⁤</mo><mfrac><mn>٣</mn><mn>٨</mn></mfrac></mrow></math>"
                }
            ],
            "coordinates": {
                "x": 212,
                "y": 818,
                "width": 161,
                "height": 36
            }
        },
        {
            "id": 38,
            "dir": "rtl",
            "type": "question_group",
            "content": "[word x=\"700\" y=\"791\" style=\"bold\"]قياس:[/word] [word x=\"656\" y=\"792\"]احسب[/word] [word x=\"614\" y=\"791\"]محيط[/word] [word x=\"585\" y=\"791\"]كل[/word] [word x=\"539\" y=\"791\"]مستطيل[/word] [word x=\"513\" y=\"792\"]مما[/word] [word x=\"460\" y=\"792\"]يأتي:[/word]",
            "parentId": null,
            "versions": [],
            "coordinates": {
                "x": 391,
                "y": 865,
                "width": 248,
                "height": 24
            },
            "transformedText": {
                "full": "[word id=\"81\" x=\"700\" y=\"791\" width=\"10\" height=\"10\"]قياس:[/word] [word id=\"82\" x=\"656\" y=\"792\" width=\"10\" height=\"10\"]احسب[/word] [word id=\"83\" x=\"614\" y=\"791\" width=\"10\" height=\"10\"]محيط[/word] [word id=\"84\" x=\"585\" y=\"791\" width=\"10\" height=\"10\"]كل[/word] [word id=\"85\" x=\"539\" y=\"791\" width=\"10\" height=\"10\"]مستطيل[/word] [word id=\"86\" x=\"513\" y=\"792\" width=\"10\" height=\"10\"]مما[/word] [word id=\"87\" x=\"460\" y=\"792\" width=\"10\" height=\"10\"]يأتي:[/word]",
                "short": "[word id=\"81\"]قياس:[/word] [word id=\"82\"]احسب[/word] [word id=\"83\"]محيط[/word] [word id=\"84\"]كل[/word] [word id=\"85\"]مستطيل[/word] [word id=\"86\"]مما[/word] [word id=\"87\"]يأتي:[/word]"
            }
        },
        {
            "id": 39,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"728\" y=\"834\"]٣٠[/label] [word x=\"656\" y=\"854\"]١٢سم[/word] <math dir=\"rtl\"><mfrac><mn>١</mn><mn>٤</mn></mfrac></math> [word x=\"580\" y=\"883\"]٢٥سم[/word] <math dir=\"rtl\"><mfrac><mn>٣</mn><mn>٤</mn></mfrac></math>",
            "parentId": 38,
            "versions": [
                {
                    "key": "val-1",
                    "content": "[label x=\"728\" y=\"834\"]٣٠[/label] <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>١٢</mn><mo>⁤</mo><mfrac><mn>١</mn><mn>٤</mn></mfrac></mrow></math> [word x=\"656\" y=\"854\"]سم[/word] ، <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>٢٥</mn><mo>⁤</mo><mfrac><mn>٣</mn><mn>٤</mn></mfrac></mrow></math> [word x=\"580\" y=\"883\"]سم[/word]"
                },
                {
                    "key": "init",
                    "content": "[label x=\"728\" y=\"834\"]٣٠[/label] [word x=\"656\" y=\"854\"]١٢سم[/word] <math dir=\"rtl\"><mfrac><mn>١</mn><mn>٤</mn></mfrac></math> [word x=\"580\" y=\"883\"]٢٥سم[/word] <math dir=\"rtl\"><mfrac><mn>٣</mn><mn>٤</mn></mfrac></math>"
                }
            ],
            "coordinates": {
                "x": 477,
                "y": 910,
                "width": 167,
                "height": 73
            },
            "transformedText": {
                "full": "[label x=\"728\" y=\"834\"]٣٠[/label] [word id=\"88\" x=\"656\" y=\"854\" width=\"10\" height=\"10\"]١٢سم[/word] <math dir=\"rtl\"><mfrac><mn>١</mn><mn>٤</mn></mfrac></math> [word id=\"89\" x=\"580\" y=\"883\" width=\"10\" height=\"10\"]٢٥سم[/word] <math dir=\"rtl\"><mfrac><mn>٣</mn><mn>٤</mn></mfrac></math>",
                "short": "[label x=\"728\" y=\"834\"]٣٠[/label] [word id=\"88\"]١٢سم[/word] <math dir=\"rtl\"><mfrac><mn>١</mn><mn>٤</mn></mfrac></math> [word id=\"89\"]٢٥سم[/word] <math dir=\"rtl\"><mfrac><mn>٣</mn><mn>٤</mn></mfrac></math>"
            }
        },
        {
            "id": 40,
            "dir": "rtl",
            "type": "question",
            "content": "[label x=\"410\" y=\"834\"]٣١[/label] [word x=\"361\" y=\"856\"]م[/word] <math dir=\"rtl\"><mfrac><mn>٥</mn><mn>٨</mn></mfrac></math> [word x=\"278\" y=\"893\"]١٠م[/word] <math dir=\"rtl\"><mfrac><mn>٧</mn><mn>٨</mn></mfrac></math>",
            "parentId": 38,
            "versions": [
                {
                    "key": "val-1",
                    "content": "[label x=\"410\" y=\"834\"]٣١[/label] <math dir=\"rtl\"><mfrac><mn>٥</mn><mn>٨</mn></mfrac></math> [word x=\"361\" y=\"856\"]م[/word] ، <math dir=\"rtl\"><mrow dir=\"ltr\"><mn>١٠</mn><mo>⁤</mo><mfrac><mn>٧</mn><mn>٨</mn></mfrac></mrow></math> [word x=\"278\" y=\"893\"]م[/word]"
                },
                {
                    "key": "init",
                    "content": "[label x=\"410\" y=\"834\"]٣١[/label] [word x=\"361\" y=\"856\"]م[/word] <math dir=\"rtl\"><mfrac><mn>٥</mn><mn>٨</mn></mfrac></math> [word x=\"278\" y=\"893\"]١٠م[/word] <math dir=\"rtl\"><mfrac><mn>٧</mn><mn>٨</mn></mfrac></math>"
                }
            ],
            "coordinates": {
                "x": 211,
                "y": 910,
                "width": 162,
                "height": 89
            },
            "transformedText": {
                "full": "[label x=\"410\" y=\"834\"]٣١[/label] [word id=\"90\" x=\"361\" y=\"856\" width=\"10\" height=\"10\"]م[/word] <math dir=\"rtl\"><mfrac><mn>٥</mn><mn>٨</mn></mfrac></math> [word id=\"91\" x=\"278\" y=\"893\" width=\"10\" height=\"10\"]١٠م[/word] <math dir=\"rtl\"><mfrac><mn>٧</mn><mn>٨</mn></mfrac></math>",
                "short": "[label x=\"410\" y=\"834\"]٣١[/label] [word id=\"90\"]م[/word] <math dir=\"rtl\"><mfrac><mn>٥</mn><mn>٨</mn></mfrac></math> [word id=\"91\"]١٠م[/word] <math dir=\"rtl\"><mfrac><mn>٧</mn><mn>٨</mn></mfrac></math>"
            }
        },
        {
            "id": 41,
            "dir": "rtl",
            "type": "concept",
            "content": "[word x=\"784\" y=\"935\"]الفصل[/word] [word x=\"786\" y=\"936\"]١:[/word] [word x=\"727\" y=\"935\"]الجبر:[/word] [word x=\"680\" y=\"935\"]الأعداد[/word] [word x=\"673\" y=\"936\"]النسبية[/word]",
            "parentId": null,
            "versions": [],
            "coordinates": {
                "x": 572,
                "y": 1024,
                "width": 175,
                "height": 15
            },
            "transformedText": {
                "full": "[word id=\"92\" x=\"784\" y=\"935\" width=\"10\" height=\"10\"]الفصل[/word] [word id=\"93\" x=\"786\" y=\"936\" width=\"10\" height=\"10\"]١:[/word] [word id=\"94\" x=\"727\" y=\"935\" width=\"10\" height=\"10\"]الجبر:[/word] [word id=\"95\" x=\"680\" y=\"935\" width=\"10\" height=\"10\"]الأعداد[/word] [word id=\"96\" x=\"673\" y=\"936\" width=\"10\" height=\"10\"]النسبية[/word]",
                "short": "[word id=\"92\"]الفصل[/word] [word id=\"93\"]١:[/word] [word id=\"94\"]الجبر:[/word] [word id=\"95\"]الأعداد[/word] [word id=\"96\"]النسبية[/word]"
            }
        },
        {
            "id": 42,
            "dir": "rtl",
            "type": "concept",
            "content": "[word x=\"906\" y=\"935\"]۳۸[/word]",
            "parentId": null,
            "versions": [],
            "coordinates": {
                "x": 770,
                "y": 1024,
                "width": 15,
                "height": 13
            },
            "transformedText": {
                "full": "[word id=\"97\" x=\"906\" y=\"935\" width=\"10\" height=\"10\"]۳۸[/word]",
                "short": "[word id=\"97\"]۳۸[/word]"
            }
        }
    ] as unknown as AnalyzePageOutput["parts"]