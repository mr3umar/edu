import { createBaseService, Service } from '@dija/gormic-service-kit-domain';
import { Context } from '../../context.js';
import { TextStepsInput } from '../../entities/Task.js';
import { streamAudioToOpenAI } from '../../functions/openai/stt-openai.js';
import { hasLettersOrNumbers } from '../../functions/others.js';
// import { CreateMessage } from '../../messages/index.js';
import { OpenaiSendText, OpenaiUploadFile } from '../../openai/index.js';
import { CancelCoversationTaskGroups, CreateTaskGroup, ListCoversationTaskGroups, PauseCoversationTaskGroups, ResumeCoversationTaskGroups } from '../../task-groups/index.js';
import { CreateTask } from '../../tasks/create/index.js';
import { StartTask } from '../../tasks/start/index.js';
import { Def, serviceName } from './def.js';
// import { SpeakerVerifier } from '../../functions/speaker-verify.js';
import { STT_MODE } from '../../config.js';
import { AudioStreamAccumulator } from '../../functions/audio-accumulator.js';
import { detectLanguage } from '../../functions/detect-lang.js';
import { removeSilence } from '../../functions/remove-silence.js';
import { appendPcmToWav, readWavToPcm } from '../../functions/save-audio.js';
import { SpeakerVerifier } from '../../functions/speaker-verify-2.js';
import { ExecuteValidatePartAnalysis } from '../../tasks/execute/validate-page-part-analysis/index.js';
import { delayPromise } from '../../functions/delay-promise.js';

const endedNotRecivedTimeoutByConvUid: { [key: string]: any } = {}
type STTSession = {
        stt: Awaited<ReturnType<typeof streamAudioToOpenAI>>,
        prerollParams: Def["Params"],
        verifier: SpeakerVerifier,
        accumulator: AudioStreamAccumulator,
        bufferForRef: Buffer[]
        accumulateTimeout: any
}
const sttSessionByConvUid: {
        [key: string]: STTSession
} = {}

const ACCUMULATOR_ENABLED = false

export const createService = (
        context: {
                getUserId: Context.GetUserId
                sendToClient: Context.sendToClient
                cacheRepo: Context.CacheRepo
                getPageImageBase64: Context.getPageImageBase64
                onUserConnectionUpdated: Context.getPageImageBase64
                isUserConnected: Context.isUserConnected
        },
        depends: {
                // createMessage: Service<CreateMessage>;
                createTask: Service<CreateTask>;
                startTask: Service<StartTask>;
                openaiSendText: Service<OpenaiSendText>;
                cancelCoversationTaskGroups: Service<CancelCoversationTaskGroups>;
                listCoversationTaskGroups: Service<ListCoversationTaskGroups>;
                pauseCoversationTaskGroups: Service<PauseCoversationTaskGroups>;
                resumeCoversationTaskGroups: Service<ResumeCoversationTaskGroups>;
                createTaskGroup: Service<CreateTaskGroup>;
                executeValidatePartAnalysis: Service<ExecuteValidatePartAnalysis>;
                openaiUploadFile: Service<OpenaiUploadFile>;
        },
) =>
        createBaseService<Def>(serviceName, ['conversationUid'], async (params, scope, errorout, warn) => {


                const bookUid = params.bookUid
                const pageIndex = params.pageIndex

                if (bookUid && pageIndex === undefined) {
                        throw new Error("Missing pageIndex")
                }


                const sttToLLm = async (text: string) => {

                        const session = sttSessionByConvUid[params.conversationUid]
                        const ps = session.prerollParams

                        const refDur = session.verifier.getReferenceDurationMs("personA")
                        console.log(`New STT message: ${text}, Speaker ref duration (ms): ${refDur}`)
                        if (!session.verifier.isRefReady("personA")) {
                                for (const buffer of session.bufferForRef) {
                                        console.log(`Adding speaker ref..`)
                                        await appendPcmToWav(`./tmp/ref-${ps.recordingId}.wav`, buffer)
                                        await session.verifier.addRefBuffer(
                                                'personA',
                                                buffer,
                                        );
                                }
                        }
                        session.bufferForRef = []

                        const taskGroups = (await depends.listCoversationTaskGroups({ conversationUid: ps.conversationUid, query: { sort: 'DESC' } }, scope)).data.items
                        const lastCompletedI = taskGroups.findIndex((tg, i) => tg.status == "completed")
                        const pendingGroups = taskGroups.find((tg, i) => {
                                const SECONDS = 4_000;

                                const createdTime = tg.createdAt ? new Date(tg.createdAt).getTime() : null;
                                const isItOld = createdTime !== null && Date.now() - createdTime > 30_000;// to prevent loading inturpted task group that kept running status

                                const completedTime = tg.completedAt ? new Date(tg.completedAt).getTime() : null;
                                const isCompletedRecent = completedTime !== null && Date.now() - completedTime <= SECONDS;

                                return ((tg.status == "running" && !isItOld) || isCompletedRecent) && i <= lastCompletedI
                        })
                        // const sortedPendingGroups = pendingGroups.sort((a, b) => a.createdAt! < b.createdAt! ? -1 : 1)
                        // const textStepsTasks = sortedPendingGroups.map(tg => tg.tasks).flat().filter(t => t.type == "text-steps")
                        // const prevText = textStepsTasks.map(t => (t.input as TextStepsInput).userText ?? '').join(" ")
                        const prevTaskInput = pendingGroups?.tasks.find(t => t.type == "text-steps")?.input as TextStepsInput

                        // await depends.cancelCoversationTaskGroups({ conversationUid: ps.conversationUid }, scope)

                        console.log(`carrying prev text: ${prevTaskInput?.userText}, ${lastCompletedI}`)

                        const taskGroupUid = (await depends.createTaskGroup({
                                conversationUid: ps.conversationUid,
                                clientRequestId: ps.requestId,
                        }, scope)).data.uid

                        await context.sendToClient(scope, {
                                event: "ai-agent-status",
                                status: 'thinking',
                        });

                        // textStream.write(`stt-output`, msg.data.content)

                        let instructions = undefined
                        // if (ps.language == "ar")
                        //         instructions = `عندما يكون المطلوب شرح استخدم boardContent لكتابة ورسم محتوى منسق بشكل جميل`
                        // else
                        //         instructions = `When it is requirment to explain, use boardContent to visualize with rich html/svg content`

                        // if(currentStepId) {
                        //         instructions += `\n current user stepId: ${currentStepId}`
                        // }
                        // textStream.send(instructions)

                        // await depends.createMessage({
                        //         conversationUid: params.conversationUid,
                        //         bookUid,
                        //         pageIndex,
                        //         stepUid,
                        //         userReqType: 'audio',
                        //         userText: msg.data.content,
                        //         instructions,
                        // }, scope)

                        const userText = (prevTaskInput?.userText ?? '') + ' ' + text
                        const input: TextStepsInput = {
                                lang: detectLanguage(userText) ?? ps.language,
                                bookUid: ps.bookUid,
                                pageIndex: ps.pageIndex,
                                stepUid: ps.stepId,
                                userReqType: 'audio',
                                userText,
                                instructions,
                                knowledgeItemUid: ps.knowledgeItemUid,
                                flashcardUid: ps.flashcardUid,
                                quizQuestionUid: ps.quizQuestionUid,
                        }
                        const taskRes = (await depends.createTask({
                                taskGroupUid,
                                type: 'text-steps',
                                when: "immediate",
                                input,
                        }, scope)).data
                        await depends.startTask({
                                taskUid: taskRes.uid
                        }, scope)
                }

                const tryConnecting = async (stt: STTSession["stt"], attempts: number) => {
                        do {
                                attempts--;
                                try {
                                        await stt.connect()
                                        break;
                                }
                                catch(err: any) {
                                        console.log(`Cannot connect to STT. Error: ${err.message}, stack: ${err.stack}`)
                                        await delayPromise(3000)
                                }
                        }while(attempts > 0 && await context.isUserConnected(scope))
                }

                const startSttSession = async () => {

                        const commitMode = params.recordingType == 'record' ? 'none' : 'first-chunk'
                        
                        const stt = await streamAudioToOpenAI(commitMode, {
                                onMessage: async (msg) => {

                                        const session = sttSessionByConvUid[params.conversationUid]
                                        const ps = session.prerollParams

                                        const text = msg.data.items.filter(it => it.status == "completed" && it.text).map(it => it.text ?? '').join(" ")

                                        if (!hasLettersOrNumbers(text)) {
                                                console.log(`Empty STT message: ${text}`)
                                                return
                                        }

                                        void depends.cancelCoversationTaskGroups({ conversationUid: ps.conversationUid }, scope)
                                        .catch(err => {
                                                console.error(`Cannot cancel conversation task group. error: ${err.message}. Stack: ${err.stack}`)
                                        })
                                        context.sendToClient(scope, {
                                                event: "ai-agent-status",
                                                status: 'paused',
                                        });
                                        if(!msg.data.ended || msg.data.hasUncommittedAudio || msg.data.items.find(it => it.status == "pending")) {
                                                return;
                                        }

                                        stt.clear()

                                        void sttToLLm(text)
                                        .catch(err => {
                                                console.error(`Cannot sstToLLm. Error: ${err.message}. stack: ${err.stack}`)
                                        })
                                },
                                onDelta: (delta) => {

                                },
                                onDisconnected: async () => {}
                        })

                        // const verifier = new SpeakerVerifier(
                        //         './models/speaker_encoder_fp32.onnx',
                        //         {  
                        //                 windowFrames: 0, // whole utterance; remove this line if the model rejects it
                        //         }
                        // );

                        const verifier = new SpeakerVerifier(
                                './models/wespeaker_en_voxceleb_resnet34_LM.onnx',
                        );

                        await verifier.init();

                        const buffer = readWavToPcm(`./sample.wav`)
                        await verifier.addRefBuffer(
                                'person0',
                                buffer,
                        );

                        const accumulator = new AudioStreamAccumulator(
                                24_000, // sample rate
                                2,      // 16-bit = 2 bytes
                                1,      // mono
                                2000,   // accumulate 2000ms
                        )
                        
                        accumulator.onData(async (b) => {

                                console.log(`[accumulator.onData]`)

                                const buffer = removeSilence(b, {});

                                if (!buffer) {
                                        return
                                }

                                else if (STT_MODE == 'separate') {
                                        const res = await verifier.verify(buffer)
                                        console.log(`Audio Verification: ${JSON.stringify(res)}`)
                                        await stt.write(buffer)
                                }

                                try {
                                        session.bufferForRef.push(buffer)

                                        // //You should record perhaps 20–50 samples
                                        // await verifier.addRefBuffer(
                                        //         'personA',
                                        //         buffer,
                                        // );

                                        const refDur = verifier.getReferenceDurationMs("personA")
                                        console.log(`Speaker ref duration (ms): ${refDur}`)
                                        await appendPcmToWav(`./tmp/input-${params.recordingId}.wav`, buffer)
                                        if (session.verifier.isRefReady("personA")) {
                                                const res = await verifier.verify(buffer)
                                                console.log(`Audio Verification: ${JSON.stringify(res)}`)
                                                if (res.score > 0.8) {

                                                        context.sendToClient(scope, {
                                                                event: "ai-agent-status",
                                                                status: 'paused',
                                                        });
                                                }
                                        }
                                }
                                catch (err: any) {
                                        console.error(`Cannot add SpeakerVerifier.ref. Error: ${err.message}. Stack: ${err.stack}`)
                                }
                        });
                        accumulator.onEnd(async () => {
                                console.log(`[accumulator.onEnd]`)

                                if (STT_MODE == "separate") {
                                        stt.end()
                                }

                                else if (STT_MODE == 'gemini') {

                                        let instructions = undefined
                                        // if (params.language == "ar")
                                        //         instructions = `عندما يكون المطلوب شرح استخدم boardContent لكتابة ورسم محتوى منسق بشكل جميل`
                                        // else
                                        //         instructions = `When it is requirment to explain, use boardContent to visualize with rich html/svg content`

                                        await depends.cancelCoversationTaskGroups({ conversationUid: params.conversationUid }, scope)

                                        const taskGroupUid = (await depends.createTaskGroup({
                                                conversationUid: params.conversationUid,
                                                clientRequestId: params.requestId,
                                        }, scope)).data.uid


                                        await context.sendToClient(scope, {
                                                event: "ai-agent-status",
                                                status: 'thinking',
                                        });


                                        const input: TextStepsInput = {
                                                bookUid: params.bookUid,
                                                pageIndex: params.pageIndex,
                                                stepUid: params.stepId,
                                                userReqType: 'audio',
                                                userText: "",
                                                userAudioChunks: session.bufferForRef.map(buf => buf.toString('base64')),
                                                instructions,
                                                knowledgeItemUid: params.knowledgeItemUid,
                                                flashcardUid: params.flashcardUid,
                                                quizQuestionUid: params.quizQuestionUid,
                                        }
                                        const taskRes = (await depends.createTask({
                                                taskGroupUid,
                                                type: 'text-steps',
                                                when: "immediate",
                                                input,
                                        }, scope)).data
                                        await depends.startTask({
                                                taskUid: taskRes.uid
                                        }, scope)
                                }
                        })
                        return {
                                stt,
                                verifier,
                                accumulator,
                                prerollParams: params,
                                bufferForRef: [],
                                accumulateTimeout: undefined
                        }
                }

                if (!sttSessionByConvUid[params.conversationUid]) {
                        sttSessionByConvUid[params.conversationUid] = await startSttSession()
                }

                const session = sttSessionByConvUid[params.conversationUid];

                if (params.preroll) {
                        if(!session.stt.isConnected()) {
                                void tryConnecting(session.stt, 3)
                                .catch(err => {
                                        console.error(`Error while calling tryConnecting. Error: ${err.message}, Stack: ${err.stack}`)
                                })
                        }
                        // await depends.pauseCoversationTaskGroups({ conversationUid: params.conversationUid }, scope)

                        session.prerollParams = params
                        session.bufferForRef = []
                }

                if(ACCUMULATOR_ENABLED) {
                        if(session.prerollParams.recordingType != "record")
                                session.accumulator.write(Buffer.from(params.data!, 'base64'))
                }
                else {
                        await session.stt.write(Buffer.from(params.data!, 'base64'))
                }

                console.log(`avgIsSpeech: ${params.avgIsSpeech}, loudnessDbfs: ${params.loudnessDbfs}`)
                const end = () => {
                        // if (endedNotRecivedTimeoutByConvUid[params.conversationUid]) {
                        //         clearTimeout(endedNotRecivedTimeoutByConvUid[params.conversationUid])
                        //         endedNotRecivedTimeoutByConvUid[params.conversationUid] = undefined
                        // }

                        if(ACCUMULATOR_ENABLED) {
                                void session.accumulator.end()
                                .catch(err => {
                                        console.error(`Cannot ends accumulator. error: ${err.message}. Stack: ${err.stack}`)
                                })
                        }
                        else {
                                session.stt.end()
                        }

                        console.log(`[onEnd] called, ${params.ended}`)
                }

                if(endedNotRecivedTimeoutByConvUid[params.conversationUid])
                        clearTimeout(endedNotRecivedTimeoutByConvUid[params.conversationUid])
                // this should be reviewed, accumulator should push each chunk, not wait.
                // if(ACCUMULATOR_ENABLED) {
                //         if(session.accumulateTimeout) {
                //                 clearTimeout(session.accumulateTimeout)
                //         }
                // }

                if (params.ended) {
                        // I would not run verify() independently on every tiny buffer. Accumulate around 2–3 seconds of speech, verify that window, and then use overlapping windows if you need continuous detection.
                        end()
                }
                else {
                        if(ACCUMULATOR_ENABLED) {
                                session.accumulateTimeout = setTimeout(() => {
                                        console.log(`voiced ending timeout defined (accumulateTimeout)`)
                                        end()
                                }, 800)
                        }
                        else {
                                if(session.prerollParams.recordingType != "record") {
                                        endedNotRecivedTimeoutByConvUid[params.conversationUid] = setTimeout(() => {
                                                console.log(`voiced ending timeout defined`)
                                                end()
                                        }, 2000)
                                }
                        }

                }

                return {
                        success: true
                }
        });
