import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import { LocaleCode, ToWords } from 'to-words';
import { Context } from '../../context.js';
import { PreTTSInput, PreTTSOutput, TaskM, TextStepInput, TextStepOutput, TextStepsInput, TextStepsOutput } from '../../entities/Task.js';
import { findTaskPath } from '../../functions/find-task-path.js';
import { removeTashkeel, simplifyTashkeel3, toLocale } from '../../functions/others.js';
import { CreateTask } from '../create/index.js';
import { GetTask } from '../get/index.js';
import { StartTask } from '../start/index.js';
import { Def, serviceName } from './def.js';
import { applyTashkeelPatches, findTashkeelPatches } from '../../functions/validate-tashkeel.js';
import { nArabicWords } from 'narabicwords';

let lastTashkeelError = -1

export const createService = (
        context: {
                getClientLanguage: Context.getClientLanguage
                fetch: Context.Fetch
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
        },
) =>
        createBaseService<Def>(serviceName, ["taskUid"], async (params, scope, errorout, warn) => {

                
                const {task, taskGroup} = (await depends.getTask({ uid: params.taskUid, include: ["taskGroup"] }, scope)).data
                const input = task.input as PreTTSInput
        
                const paths = findTaskPath(task, taskGroup?.tasks!).flat()

                // const textStepsTask = paths.find(t => t.type == "text-steps")
                // const textStepsInput = textStepsTask?.input as TextStepsInput
                // const textStepsOutput = textStepsTask?.output as TextStepsOutput

                const textStepsTask = paths.find(t => t.type == "text-steps") as TaskM<TextStepsInput, TextStepsOutput>
                const textStepTask = paths.find(t => t.type == "step-processing")
                const textStepInput = textStepTask?.input as TextStepInput
                const textStepOutput = textStepTask?.output as TextStepOutput

                // const ttsPrepareTask = paths.find(t => t.type == "tts-prepare")
                // const ttsPrepareInput = ttsPrepareTask?.input as TTSPrepareInput
                // const ttsPrepareOutput = ttsPrepareTask?.output as TTSPrepareOutput
                
        
                const line = textStepInput.lines.find(l => l.lineId == input.lineId)
                // const processedLine = textStepOutput.processedLines.find(l => l.lineId == input.lineId)
                                
                let localeCode = toLocale(line!.lang) as LocaleCode

                const currentUserLanguage = await context.getClientLanguage(scope)
                if (!localeCode && currentUserLanguage) {
                        localeCode = toLocale(currentUserLanguage) as LocaleCode
                }

                // let text = ttsPrepareOutput?.text ?? processedLine!.textToSay;
                let text = input.text

                let cc = text

                text = text.replace(/<[^>]*>/g, ''); // should be after prepareForTTS task to make task reads MathML

                cc = removeTashkeel(cc)

                let correctionPatches: any = undefined
                if(textStepsTask.input?.lang == "ar" && lastTashkeelError < Date.now() - 1000 * 60 * 5) {

                        try {
                                correctionPatches = await findTashkeelPatches(text, async (text) => {
                                        const response = await context.fetch<any>({
                                                url: "http://localhost:8000",
                                                path: "/diacritize",
                                                method: "POST",
                                                headers: { "Content-Type": "application/json" },
                                                body: JSON.stringify({
                                                        text,
                                                        models: ["catt", "tashkeel3", "mishkal"],
                                                }),
                                                timeout: 1000 * 1
                                        });
                                        
                                        const json = JSON.parse(response.data)
                                        return json
                                        
                                })
                                console.log("validateDiacritization", correctionPatches)
                                text = applyTashkeelPatches(text, correctionPatches, 3)
                        }
                        catch(err: any) {
                                lastTashkeelError = Date.now()
                                console.error(`Cannot validate tashkeel. Error: ${err.message}. stack: ${err.stack}`)
                        }

                }
                if (localeCode) {
                        const toWords = new ToWords({
                                localeCode
                        });
                        const toWordsSA = new ToWords({
                                localeCode: 'ar-SA'
                        });

                        text = text.replace(/[٠-٩]+(?:[.,٫،][٠-٩]+)?/g, (match) => {

                                // Convert Arabic-Indic digits to Western digits
                                let number = match
                                        .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
                                        .replace(/[.,٫،]/g, '.');


                                // const res = toWordsSA.convert(Number(number));

                                const options = {
                                        AG: 'on',
                                        Comma: 'on',
                                        SplitHund: 'on',
                                        Miah: 'on',
                                } as const;
                                
                                const res = nArabicWords(Number(number), options);
      

                                console.log(`[toWords] [ar-SA] ${number} -> ${res} `);

                                return res + ' . '; // space to fix 10x to ten x, dot to make tts pause between numbers
                        });
                        text = text.replace(/[0-9٠-٩]+(?:[.,٫][0-9٠-٩]+)?/g, (match) => {

                                // Convert Arabic-Indic digits to Western digits
                                let number = match
                                        .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
                                        .replace('٫', '.');
                                
                                const res = toWords.convert(Number(number));

                                console.log(`[toWords] [${localeCode}] ${number} -> ${res} `);

                                return res + ' . '; // space to fix 10x to ten x, dot to make tts pause between numbers
                        });

                        // text = simplifyTashkeel2(text, true)
                        

                        // text = await tashkeelWithIchkil(text) // Ichkil is not accurate

                        // fs.appendFileSync(`./initOpenAILiveText-3.txt`, raw + (input.stepIndex === 0 ? '\n---------\n' : '\n'), 'utf-8')
                }

                text = replaceStandaloneArabicLetters(text)
                if(textStepsTask.input?.lang == "ar") {
                        text = simplifyTashkeel3(text, true) // after toWords to simplify after as well.
                        text = normalizeMathSymbols(text)
                }

                const output: PreTTSOutput = {
                        text,
                        cc,       
                        correctionPatches,                 
                }
                return {
                        output
                };
        });


        const arabicLetterNames: Record<string, string> = {
                ا: "ألف",
                أ: "ألف",
                ء: "همزة",
                ب: "باء",
                ت: "تاء",
                ث: "ثاء",
                ج: "جيم",
                ح: "حاء",
                خ: "خاء",
                د: "دال",
                ذ: "ذال",
                ر: "راء",
                ز: "زاء",
                س: "سين",
                ش: "شين",
                ص: "صاد",
                ض: "ضاد",
                ط: "طاء",
                ظ: "ظاء",
                ع: "عين",
                غ: "غين",
                ف: "فاء",
                ق: "قاف",
                ك: "كاف",
                ل: "لام",
                م: "ميم",
                ن: "نون",
                ه: "هاء",
                // و: "واو", // used normal as stonelone letter
                ي: "ياء",
                '÷': "مقسوم على",
                '±': "موجب سالب",
              };
              
              export function replaceStandaloneArabicLetters(text: string): string {
                return text.replace(
                  /(^|[^\p{L}\p{M}])([\u0621-\u064A])(?=$|[^\p{L}\p{M}])/gu,
                  (match, prefix: string, letter: string) =>
                    prefix + (arabicLetterNames[letter] ?? letter),
                );
              }

              const mathSymbolReplacements: [string, string][] = [
                ['÷', "مقسوم على"],
                ['×', "ضرب"],
                // ['/', "على"],
                ['⁄', "على"], // math symbol
                ['±', "موجب سالب"],
                ['∞', "ما لا نهاية"],
                ['π', "باي"],
                ['°', "درجة"],
                ['²', 'تربيع'],
                ['³', 'تكعيب'],
              ]
              export function normalizeMathSymbols(text: string): string {
                return mathSymbolReplacements.reduce(
                  (result, [symbol, replacement]) =>
                    result.replaceAll(symbol, replacement),
                  text
                );
              }


              const arabicDigitNames: Record<string, string> = {
                "٠": "صفر",
                "١": "واحد",
                "٢": "اثنان",
                "٣": "ثلاثة",
                "٤": "أربعة",
                "٥": "خمسة",
                "٦": "ستة",
                "٧": "سبعة",
                "٨": "ثمانية",
                "٩": "تسعة",
              };

        //       export function decimalToArabicSpeech(text: string): string {
        //         return text.replace(
        //           /([٠-٩]+)[.,،٫]([٠-٩]+)/g,
        //           (_, integer: string, fraction: string) =>
        //             `${integer} فاصلة ${[...fraction]
        //               .map((digit) => arabicDigitNames[digit])
        //               .join(" ")}`
        //         );
        //       }

        // updated to keep the decimal as digits not words       when they are less than 3 digits.
              export function decimalToArabicSpeech(text: string): string {
                return text.replace(
                  /([٠-٩]+)[.,،٫]([٠-٩]+)/g,
                  (_, integer: string, fraction: string) =>
                    `${integer} فاصلة ${
                      fraction.length > 2
                        ? [...fraction].map((digit) => arabicDigitNames[digit]).join(" ")
                        : fraction
                    }`
                );
              }