import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import { Context } from '../../../context.js';
import { PageId } from '../../../entities/Page.js';
import { ValidatePagePartAnalysisInput, ValidatePagePartAnalysisOutput } from '../../../entities/Task.js';
import { cropImage } from '../../../functions/crop-image.js';
import { renderHtml } from '../../../functions/render-html.js';
import { GeminiAnalyzePage } from '../../../gemini/analyze-page/index.js';
import { GeminiValidatePageAnalysis } from '../../../gemini/validate-analysis/index.js';
import { GeminiValidatePagePart } from '../../../gemini/validate-part/index.js';
import { OpenaiValidatePageAnalysis } from '../../../openai/validate-analysis/index.js';
import { GetPageAnalysis } from '../../../pages/index.js';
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
                // openaiValidatePageAnalysis: Service<OpenaiValidatePageAnalysis>;
                preTTS: Service<PreTTS>;
                updateTask: Service<UpdateTask>;
                getPageAnalysis: Service<GetPageAnalysis>;
        },
) =>
        createBaseService<Def>(serviceName, ["taskUid"], async (params, scope, errorout, warn) => {
                
                const task = (await depends.getTask({ uid: params.taskUid }, scope)).data.task
        
                const input = task.input as ValidatePagePartAnalysisInput
                const {bookUid, pageIndex} = PageId.parse(input.pageUid)

                const analysis = (await depends.getPageAnalysis({
                    uid: input.pageUid
                }, scope)).data.task


                const part = analysis.output?.parts.find(p => p.id == input.partId)

                if(!part){
                    throw errorout({
                        code: 'PART_NO_EXIST'
                    })
                }

                const content = part.content.replace(
                        wordRegexWithPrefixAndXmlTag,
                        (match, prefix, bbcodeTag, xmlTag, attrs, wordText) => {
                                const tag = (bbcodeTag || xmlTag) as string;
                                if(tag.includes("label")) {
                                        return `<span style="background:#555;color:#fff">${wordText}</span>`
                                }

                                return `${prefix ?? ''}${wordText}`
                        }
                );

                const buffer = await renderHtml(`<style>${style}</style><div dir="${part.dir}">${content}</div>`, {
                        width: part.coordinates.width * 1.2, // buffer after padding
                        height: part.coordinates.height,
                        scale: 2,
                })
                part.rendered = buffer.toString("base64")

                const base64 = await context.getPageImageBase64(scope, bookUid, pageIndex)
                const sourceBuffer = Buffer.from(base64, "base64")

                const cropedSourceImage = await cropImage(sourceBuffer, {
                        top: part.coordinates.y,
                        left: part.coordinates.x - 20, // 20 px buffer
                        width: part.coordinates.width + 40,  // 20 px buffer each side
                        height: part.coordinates.height,
                })
                const cropedSourceBase64 = cropedSourceImage.toString("base64")
                part.crop = cropedSourceBase64
                const attempts: GeminiValidatePagePart["Params"]["attempts"] = [
                        {key: "init", content: part.content, rendered: part.rendered!, updateNote: "", validCount: 0},
                ]

                for(let i=0; i<3; i++) {

                        const {correctedContent, isValid} = (
                                await depends.geminiValidatePagePart({
                                        taskUid: params.taskUid,
                                        cropedSourceBase64,
                                        coordinates: part.coordinates,
                                        attempts,
                                }, scope)).data

                        if(isValid) {
                                if(++attempts[attempts.length - 1].validCount == 2) {
                                    break;
                                }
                                continue;
                        }

                        const stripedCorrectedContent2 = correctedContent?.content.replace(
                                wordRegexWithPrefixAndXmlTag,
                                (match, prefix, bbcodeTag, xmlTag, attrs, wordText) => {
                                        const tag = (bbcodeTag || xmlTag) as string;
                                        if(tag.includes("label")) {
                                                return `<span style="background:#555;color:#fff">${wordText}</span>`
                                        }

                                        return `${prefix ?? ''}${wordText}`
                                }
                        );
                        const correctBuffer2 = await renderHtml(`<style>${style}</style><div dir="${part.dir}">${stripedCorrectedContent2}</div>`, {
                                width: part.coordinates.width * 1.2, // buffer after padding
                                height: part.coordinates.height,
                                scale: 2,
                        })
                        const ver2 = {
                                key: `val-p-${i+1}`,
                                content: correctedContent?.content!,
                                rendered: correctBuffer2.toString("base64"),
                                updateNote: correctedContent?.reasonToRewrite!,
                                validCount: 0,
                        }

                        attempts.push({
                                ...ver2,
                        })
                }
                
                const output: ValidatePagePartAnalysisOutput = {
                    crop: cropedSourceBase64,
                    attempts,
                }
                
                await depends.updateTask({
                        uid: params.taskUid,
                        status: "completed",
                        output,
                }, scope)

                return {
                };
        });





    const style = `
    math {
    font-size: 1.2em;
    }
    
    /* Only horizontal padding is reset, so the fraction spacing below still applies */
    math mi,
    math mn,
    math mo {
    padding-inline: 0;
    margin: 0;
    }
    
    mfrac {
    padding-inline: 0.15em;
    }
    
    /* Numerator: less space above the bar */
    math mfrac > :first-child {
    padding-block: 0.1em;
    }
    
    /* Denominator: more space below the bar */
    math mfrac > :last-child {
    padding-block: 0.35em;
    }
             `    