import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import he from "he";
import { Context } from '../../../context.js';
import { PreTTSInput, TextStepInput, TextStepOutput, TTSPrepareInput, ValidateBoardInput } from '../../../entities/Task.js';
import { hasLettersOrNumbers, removeTashkeel } from '../../../functions/others.js';
import { SocketNewAudioStreamMessage, SocketNewStepMessage } from '../../../types.js';
import { CreateTask } from '../../create/index.js';
import { GetTask } from '../../get/index.js';
import { StartTask } from '../../start/index.js';
import { UpdateTask } from '../../update/index.js';
import { Def, serviceName } from './def.js';
import { CheckCompletion } from '../../helpers/index.js';
import { decimalToArabicSpeech } from '../../pre-tts/impl.js';

export const wordRegexWithPrefixAndXmlTag = /(?:\[word\s*|<word\s*)([^\]>]*)(?:\]|>)([\s\S]*?)(?:\[\/word\]|<\/word>|\[\/word>|<\/word\])/g;
export const labelRegexWithPrefixAndXmlTag = /(?:\[label\s*|<label\s*)([^\]>]*)(?:\]|>)([\s\S]*?)(?:\[\/label\]|<\/label>|\[\/label>|<\/label\])/g;
export const optionRegexWithPrefixAndXmlTag = /(?:^|\s)?(?:\d+[\.\-)]?|[•*+\-])?\s*(?:\[option\s*|<option\s*)([^\]>]*)(?:\]|>)([\s\S]*?)(?:\[\/option\]|<\/option>|\[\/option>|<\/option\])/g;
export const attrRegex = /(\w+)=(?:\\)?"([^"]+)"/g;

let streamSeq = -1;

// export const generateStreamId = () => String(++streamSeq)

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
        checkCompletion: Service<CheckCompletion>;
        
    },
) =>
    createBaseService<Def>(serviceName, ["taskUid"], async (params, scope, errorout, warn) => {
        

        console.log(`executeProcessTextStep`)

        const {task, taskGroup} = (await depends.getTask({uid: params.taskUid, include: ["taskGroup"]}, scope)).data

        const input = task.input as TextStepInput
        let htmlForBoard = input.boardContent?.content?.html as string

        const processedLines: TextStepOutput["processedLines"] = []
        
        const options: string[] = []

        //TODO: enable this
        const htmlValidateEnabled = false
        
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

                htmlForBoard = removeTashkeel(htmlForBoard)
        }
        if(htmlValidateEnabled && htmlForBoard) {
                const nextInput: ValidateBoardInput = {
                        html: htmlForBoard
                }
                const taskRes = (await depends.createTask({
                        taskGroupUid: task.taskGroupUid,
                        predecessorUids: [task.uid],
                        type: 'validate-board',
                        when: 'next',
                        input: nextInput,
                }, scope)).data
                await depends.startTask({
                        taskUid: taskRes.uid
                }, scope)
        }
        if(!htmlValidateEnabled) {

                const boardType = input.boardContent?.type ?? 'general'

                const msg: SocketNewStepMessage = {
                        event: "new-step",
                        requestId: taskGroup?.clientRequestId!,
                        stepId: input.stepId,
                        stepIndex: input.stepIndex,
                        linesIds: input.lines.map(l => l.lineId),
                        boardData: {
                                type: boardType,
                                ...(
                                        boardType == "general" ? {
                                                content: {
                                                        html: htmlForBoard
                                                }
                                        } : {
                                                content: input.boardContent?.content
                                        }
                                )
                                
                        }
                }
                await context.sendToClient(scope, msg);
        }


        for(let lineI=0; lineI<input.lines.length; lineI++) {
                const line = input.lines[lineI]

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
                let textToSay = line.textToSay ? he.decode(line.textToSay) : undefined;
                
                textToSay = textToSay?.replace(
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
                textToSay = textToSay?.replace(
                        labelRegexWithPrefixAndXmlTag,
                        (_, attrs, wordText) => {
                                return wordText;
                        }
                );


                textToSay = textToSay?.replace(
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

                console.log(`wordsIds: ${wordsIds}, textToSay: ${textToSay}\n=======\n`)


                if(textToSay) {
                        
                        // const needNormalization = input.stepIndex !== 0 || lineI > 0
                        // const needNormalization = needsTextNormalization2(textToSay)
                        const needNormalization = input.stepIndex !== 0 || lineI > 0 && needsTextNormalization2(textToSay)
                        const textToSayArDecimal = decimalToArabicSpeech(textToSay); // should be here before tts-preparse convert ٠،٩٩٤٢ to فاصلة ٩٩٣٢

                        if(hasLettersOrNumbers(textToSay)) {
                                if(needNormalization) {

                                        const nextInput: TTSPrepareInput = {
                                                lineId: line.lineId,
                                                text: textToSayArDecimal,
                                        }
                                        const taskRes = (await depends.createTask({
                                                taskGroupUid: task.taskGroupUid,
                                                predecessorUids: [task.uid],
                                                type: 'tts-prepare',
                                                when: 'next',
                                                input: nextInput,
                                        }, scope)).data
                                        await depends.startTask({
                                                taskUid: taskRes.uid
                                        }, scope)
                                }
                                else {
                                        const nextInput: PreTTSInput = {
                                                lineId: line.lineId,
                                                text: textToSayArDecimal,
                                        }
                                        const taskRes = (await depends.createTask({
                                                taskGroupUid: task.taskGroupUid,
                                                predecessorUids: [task.uid],
                                                type: 'pre-tts',
                                                when: 'next',
                                                input: nextInput,
                                        }, scope)).data
                                        await depends.startTask({
                                                taskUid: taskRes.uid
                                        }, scope)
                                }
                        }
                        else { // to send non words, like >, < ..

                                const msg: SocketNewAudioStreamMessage = {
                                        event: "new-audio-stream",
                                        requestId: taskGroup?.clientRequestId!,
                                        stepId: input.stepId,
                                        lineId: line.lineId,
                                        lang: line!.lang,
                                        // text: preTTSOutput.cc,
                                        text: textToSay,
                                        wordsIds: [],
                                        lineClassName: line!.className,
                                        partId: line!.partId,
                                        showVisualOfStepId: line!.showVisualOfStepId,
                                        effects: line!.effects,
                                        textOnly: true,
                                }
                                await context.sendToClient(scope, msg);
                        }

                        processedLines.push({
                                lineId: line.lineId,
                                textToSay,
                                wordsIds
                        })
                }
        }


        // const streamId = generateStreamId()
        const output: TextStepOutput = {
                processedLines,
                options,
                boardContent: input.boardContent ? {
                        type: input.boardContent?.type,
                        content: htmlForBoard ? {
                                html: htmlForBoard
                        } : undefined
                } : undefined
        }

        await depends.updateTask({
                uid: params.taskUid,
                status: "completed",
                output,
        }, scope)

        await depends.checkCompletion({
                taskUid: params.taskUid
        }, scope)

        return {
                // output: {
                //         textToSay: raw,
                //         html: htmlForBoard && htmlForBoard?.length > 0,
                // },
        };
    });


    export function needsTextNormalization(text: string): boolean {
        return /[^\p{L}\p{M}\s,.'’!?،؛؟:…-]/u.test(text);
      }
      export function needsTextNormalization2(text: string): boolean {
        return /[=+×÷<>^_√∑∫≈≠≤≥∞∠°٪‰∶⟌̅⃗]/u.test(text);
      }