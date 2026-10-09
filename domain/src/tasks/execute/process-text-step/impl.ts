import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import he from "he";
import { Context } from '../../../context.js';
import { PreTTSInput, TextStepInput, TextStepOutput, TTSPrepareInput, ValidateBoardInput } from '../../../entities/Task.js';
import { hasLettersOrNumbers } from '../../../functions/others.js';
import { SocketNewStepMessage } from '../../../types.js';
import { CreateTask } from '../../create/index.js';
import { GetTask } from '../../get/index.js';
import { StartTask } from '../../start/index.js';
import { UpdateTask } from '../../update/index.js';
import { Def, serviceName } from './def.js';

const wordRegexWithPrefixAndXmlTag = /(?:\[word\s*|<word\s*)([^\]>]*)(?:\]|>)([\s\S]*?)(?:\[\/word\]|<\/word>|\[\/word>|<\/word\])/g;
const labelRegexWithPrefixAndXmlTag = /(?:\[label\s*|<label\s*)([^\]>]*)(?:\]|>)([\s\S]*?)(?:\[\/label\]|<\/label>|\[\/label>|<\/label\])/g;
const optionRegexWithPrefixAndXmlTag = /(?:^|\s)?(?:\d+[\.\-)]?|[•*+\-])?\s*(?:\[option\s*|<option\s*)([^\]>]*)(?:\]|>)([\s\S]*?)(?:\[\/option\]|<\/option>|\[\/option>|<\/option\])/g;
const attrRegex = /(\w+)=(?:\\)?"([^"]+)"/g;

let streamSeq = -1;

export const generateStreamId = () => String(++streamSeq)

export const createService = (
    context: {
        getClientLanguage: Context.getClientLanguage
        sendToClient: Context.sendToClient
        // getTaskAbortContoller: Context.getTaskAbortContoller,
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
        updateTask: Service<UpdateTask>;
    },
) =>
    createBaseService<Def>(serviceName, ["taskUid"], async (params, scope, errorout, warn) => {
        
        const {task, taskGroup} = (await depends.getTask({uid: params.taskUid, include: ["taskGroup"]}, scope)).data

        const input = task.input as TextStepInput
        let htmlForBoard = input.boardContent?.richHtmlWithSVGAndMathML

        const processedLines: TextStepOutput["processedLines"] = []
        
        const options: string[] = []

        for(const line of input.lines) {

                const wordsIds: string[] = []
                {
                // let raw = textToSpeak.replace(
                //   tagRegex,
                //   (_, idVal, xVal, yVal, wVal, hVal, wordText) => {

                //     wordsIds.push(idVal)

                //     return wordText
                //   }
                // );
                // raw = raw.replace(
                //   tagRegex2,
                //   (_, idVal, wordText) => {

                //     wordsIds.push(idVal)

                //     return wordText
                //   }
                // );
                // if(wordsIds.length > 0) {

                //   wsClient.send(JSON.stringify({
                //           event: 'showLaser',
                //           wordsIds,
                //   }));
                // }
                }
                {
                // if (options.length > 0) {

                //   wsClient.send(JSON.stringify({
                //     event: 'showOptions',
                //     options: options.map(opt => ({ content: opt }))
                //   }));
                // }

                // textToSay = textToSay.replace(/<[^>]*>/g, '');
                }
                let textToSay = he.decode(line.textToSay);
                
                textToSay = textToSay.replace(
                        wordRegexWithPrefixAndXmlTag,
                        (_, attrs, wordText) => {
                                const attributes: Record<string, string> = {};

                                let match;
                                while ((match = attrRegex.exec(attrs)) !== null) {
                                        attributes[match[1]] = match[2];
                                }

                                if (attributes.id) {
                                        wordsIds.push(attributes.id);
                                }

                                return wordText;
                        }
                );
                textToSay = textToSay.replace(
                        labelRegexWithPrefixAndXmlTag,
                        (_, attrs, wordText) => {
                                return wordText;
                        }
                );


                textToSay = textToSay.replace(
                        optionRegexWithPrefixAndXmlTag,
                        (_, attrs, text) => {
                                // const attributes: Record<string, string> = {};

                                // let match;
                                // while ((match = attrRegex.exec(attrs)) !== null) {
                                //   attributes[match[1]] = match[2];
                                // }

                                // if (attributes.id) {

                                text = he.decode(text);
                                options.push(text);
                                // }

                                return '';
                        }
                );

                if (htmlForBoard) {

                        const optionsIsEmpty = options.length == 0
                        htmlForBoard = htmlForBoard.replace(
                                wordRegexWithPrefixAndXmlTag,
                                (_, attrs, wordText) => {

                                        return wordText;
                                }
                        );
                        htmlForBoard = htmlForBoard.replace(
                                labelRegexWithPrefixAndXmlTag,
                                (_, attrs, wordText) => {

                                        return wordText;
                                }
                        );
                        htmlForBoard = htmlForBoard.replace(
                                optionRegexWithPrefixAndXmlTag,
                                (_, attrs, text) => {
                                        // const attributes: Record<string, string> = {};

                                        // let match;
                                        // while ((match = attrRegex.exec(attrs)) !== null) {
                                        //   attributes[match[1]] = match[2];
                                        // }

                                        // if (attributes.id) {
                                        // }

                                        if (optionsIsEmpty) {
                                                text = he.decode(text);
                                                options.push(text);
                                        }

                                        return '';
                                }
                        );
                }
                console.log(`wordsIds: ${wordsIds}, textToSay: ${textToSay}\n=======\n`)




                if(textToSay) {

                                //TODO: enable this
                        const htmlValidateEnabled = false

                        if(input.stepIndex !== 0) {
                                const nextInput: TTSPrepareInput = {
                                        lineId: line.lineId,
                                }
                                const taskRes = (await depends.createTask({
                                        taskGroupUid: task.taskGroupUid,
                                        predecessorUids: [task.uid],
                                        type: 'tts-prepare',
                                        input: nextInput,
                                }, scope)).data
                                await depends.startTask({
                                        taskUid: taskRes.uid
                                }, scope)

                                if(htmlValidateEnabled && htmlForBoard) {
                                        const nextInput: ValidateBoardInput = {
                                                html: htmlForBoard
                                        }
                                        const taskRes = (await depends.createTask({
                                                taskGroupUid: task.taskGroupUid,
                                                predecessorUids: [task.uid],
                                                type: 'validate-board',
                                                input: nextInput,
                                        }, scope)).data
                                        await depends.startTask({
                                                taskUid: taskRes.uid
                                        }, scope)
                                }
                        }
                        else {
                                console.log(">>>>>>>>0")
                                const nextInput: PreTTSInput = {
                                        lineId: line.lineId
                                }
                                const taskRes = (await depends.createTask({
                                        taskGroupUid: task.taskGroupUid,
                                        predecessorUids: [task.uid],
                                        type: 'pre-tts',
                                        input: nextInput,
                                }, scope)).data
                                await depends.startTask({
                                        taskUid: taskRes.uid
                                }, scope)
                        }

                        if(!htmlValidateEnabled) {

                                const msg: SocketNewStepMessage = {
                                        event: "new-step",
                                        requestId: taskGroup?.clientRequestId!,
                                        stepId: input.stepId,
                                        boardData: {
                                                type: "general",
                                                content: {
                                                        html: input.boardContent?.richHtmlWithSVGAndMathML!
                                                }
                                        }
                                }
                                await context.sendToClient(scope, msg);
                        }
                }

                if(hasLettersOrNumbers(textToSay)) {
                        processedLines.push({
                                lineId: line.lineId,
                                textToSay,
                                wordsIds
                        })
                }
        }

        const streamId = generateStreamId()
        const output: TextStepOutput = {
                streamId,
                processedLines,
                options,
        }

        await depends.updateTask({
                uid: params.taskUid,
                status: "completed",
                output,
        }, scope)


        return {
                // output: {
                //         textToSay: raw,
                //         html: htmlForBoard && htmlForBoard?.length > 0,
                // },
        };
    });
