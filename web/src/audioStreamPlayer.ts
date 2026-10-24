import SignalsmithStretch, { type StretchNode } from "signalsmith-stretch";
import { showBoardLine, showBoardStale, showCaption, showLaser, showOptions, writeOnBoard } from "./api/books";
import type { BoardData, MicDelegate, QuestionOption, StepId } from "./types/book";
import { markVadEvent } from "./lib/vadDiagnostics";
import { analyserDbfs, dbfsToLevel, setTutorLevelSource } from "./lib/voiceLevel";
import type { SpeechProgress } from "./lib/captionTiming";

const SAMPLE_RATE = 24000;

// How long to wait for a missing packet before skipping past the gap.
const PACKET_TIMEOUT_MS = 250;

// Each line of a step is a stream of its own. A line that keeps playback
// waiting this long (its audio hasn't come, or stopped coming) has failed,
// e.g. on the network: the rest of its step is skipped, since a step with a
// line missing makes no sense, and playback goes on with the next step.
const STEP_STALL_MS = 10_000;

// Silence left between the end of one stream and the start of the next.
const STREAM_GAP_S = 1.08;

// Lead time so a chunk is never scheduled in the past.
const SCHEDULE_PAD_S = 0.02;

// Audio a stream should have before it starts playing. The backend sends a
// stream's first chunk as soon as it can and the rest can lag behind it;
// started straight away, the first chunk could run out before the second
// arrived and cut the voice off mid-word.
const PREBUFFER_S = 0.3;
// Longest wait for that, from the stream's first audio; then it plays with
// what it has.
const PREBUFFER_MAX_WAIT_MS = 400;

// Only the most recent streams keep their audio for rewinding, so memory
// doesn't grow for the whole session (~96KB per second of audio).
const MAX_STREAMS_WITH_AUDIO = 10;

// Fade used when cutting audio off, so it doesn't click.
const CUT_FADE_S = 0.01;

const MIN_RATE = 0.5;
const MAX_RATE = 2;

type Chunk = { buffer: AudioBuffer; wordsIds: string[] | undefined; partId: string | undefined };

type Packet = { base64Data: string | undefined; completed: boolean };

type Stream = {
        id: string;
        board: BoardData | undefined;
        // The lesson step the stream (a line of it) and its board belong to.
        stepId: StepId | undefined;
        // The step within its answer (see stepKeyOf): what tells steps apart
        // here, as answers can reuse step ids.
        stepKey: string | undefined;
        // What the stream says, shown as a closed caption while it's heard,
        // and the language it's in.
        caption: string | undefined;
        lang: 'ar' | 'en' | undefined;
        // Page words the laser points at while it's heard.
        wordsIds: string[] | undefined;
        // The page's part it's about, in the spotlight while it's heard.
        partId: string | undefined;
        // The line it is, and its step's lines in order with the class names
        // known so far (for the board), by line id.
        lineId: string | undefined;
        stepLineIds: string[] | undefined;
        stepLineClassNames: Map<string, string> | undefined;
        // The answer (request) it's part of, and its place there: its step's
        // index and its own among the step's lines (undefined if not known,
        // e.g. the options, which go last).
        requestId: string | undefined;
        stepIndex: number | undefined;
        lineIndex: number | undefined;
        // When its step was announced, among all steps: keeps a step's lines
        // together even if steps share an index or come without one.
        stepSeq: number | undefined;
        options: QuestionOption[] | undefined;
        // Decoded audio, in sequence order with gaps already skipped.
        chunks: Chunk[];
        // Packets that arrived ahead of a missing one.
        pending: Map<number, Packet>;
        nextSeq: number;
        gapTimer: ReturnType<typeof setTimeout> | null;
        // When its first audio arrived (see readyToStart).
        firstAudioAt: number | null;
        completed: boolean;
        evicted: boolean;
        optionsShown: boolean;
        // Has no audio: the answer's options. It plays as a single silent
        // moment, right after the stream before it, so they show then.
        silent: boolean;
};

// What a stream carries besides its audio: a line's (from 'new-step' and
// 'new-audio-stream'), or the answer's options.
export type StreamInfo = {
        board: BoardData | undefined;
        options: QuestionOption[] | undefined;
        stepId: StepId | undefined;
        caption: string | undefined;
        wordsIds?: string[];
        partId?: string;
        lineId?: string;
        stepLineIds?: string[];
        stepLineClassNames?: Map<string, string>;
        // The step's place in its answer ('new-step'), to keep steps in order.
        stepIndex?: number;
        requestId?: string;
        lang?: 'ar' | 'en';
};

const NO_INFO: StreamInfo = { board: undefined, options: undefined, stepId: undefined, caption: undefined };

// A step, told apart from another answer's with the same id.
const stepKeyOf = (requestId: string | undefined, stepId: StepId | undefined) =>
        stepId === undefined ? undefined : `${requestId ?? ''}|${stepId}`;

type Scheduled = {
        source: AudioBufferSourceNode;
        // Silent nodes whose `ended` events mark when the chunk starts and
        // finishes being heard (source times plus the pitch corrector's delay).
        trigger: ConstantSourceNode;
        endMarker: ConstantSourceNode;
        streamIdx: number;
        chunkIdx: number;
        // Context time the chunk starts and ends at.
        startAt: number;
        endAt: number;
        // Seconds into the chunk's buffer that playback starts from.
        offset: number;
        rate: number;
        // Delay between the chunk's scheduled time and it being heard: the pitch
        // corrector's latency when routed through it, otherwise 0.
        latency: number;
        // Set when unscheduled. The trigger checks it, because an `ended` event the
        // browser queued before the cancel (e.g. held back while paused) can still
        // be delivered after it, and would show a stream we've jumped away from.
        cancelled: boolean;
};

type Position = { streamIdx: number; chunkIdx: number; offset: number };

export type PlaybackState = {
        // Something is playing or paused mid-stream.
        active: boolean;
        paused: boolean;
        rate: number;
        // rewindStream() has somewhere to go: an earlier stream than the one
        // playing (or, once idle, the one that just finished).
        hasPrevious: boolean;
        // A stream after the current one has already arrived.
        hasNext: boolean;
        // Received audio is still to be played: something is queued, or a
        // stream it's waiting on hasn't finished arriving. Cancelled or
        // interrupted answers don't count.
        pending: boolean;
        // Playback is held up on a line or step that's late (see watchForStall),
        // until it comes or is given up on.
        waiting: boolean;
};

// Plays the tutor's audio streams (the lines of each step) back to back, in
// the order they arrive, and keeps recent ones so they can be rewound. Laser, board and options are
// fired from the audio clock, so they follow pauses, rewinds and speed
// changes instead of running on their own timers.
export function createAudioStreamPlayer(getDelegate: () => MicDelegate | undefined) {
        let ctx: AudioContext | undefined;

        const streams: Stream[] = [];
        const streamIndexById = new Map<string, number>();

        // Everything handed to the audio context that hasn't finished yet, in play order.
        let scheduled: Scheduled[] = [];

        // Next chunk to hand to the audio context.
        let cursorStream = 0;
        let cursorChunk = 0;

        // Context time the last scheduled chunk ends at, plus any silence owed
        // before the next one (between streams).
        let nextStartTime = 0;
        let pendingGap = 0;

        let rate = 1;
        let paused = false;
        let playing = false;

        // Stream whose caption is on screen, so it's shown once per play-through.
        let boardStreamIdx = -1;
        // The board on screen. A step's lines share theirs, so it's written
        // once per step rather than again for each line.
        let shownBoard: BoardData | undefined;
        // The step whose board that is (its stepKey).
        let shownBoardStep: string | undefined;
        // Stream of the last chunk that became audible, for rewinding once playback has gone idle.
        let lastStartedStreamIdx = -1;

        // Speed changes resample the audio (source.playbackRate), which also
        // shifts its pitch. Away from 1x, audio is routed through this pitch
        // shifter, which shifts it back by the same amount: faster or slower
        // speech at the normal pitch. At 1x audio goes straight to the speakers.
        let stretch: StretchNode | undefined;
        // After the shifter, so audio still inside it can be muted on a jump.
        let stretchOutput: GainNode | undefined;
        let stretchLatency = 0;

        // Everything heard goes to the speakers through this, so it can be
        // muted (setMuted) while it keeps playing in time: captions, the laser
        // and the board follow as usual, and the level tap (which takes the
        // audio before it) still shows the tutor talking.
        let muted = false;
        let speakers: GainNode | undefined;
        const speakersFor = (context: AudioContext) => {
                if (!speakers) {
                        speakers = context.createGain();
                        speakers.gain.value = muted ? 0 : 1;
                        speakers.connect(context.destination);
                }
                return speakers;
        };
        const setMuted = (value: boolean) => {
                muted = value;
                if (speakers) speakers.gain.value = value ? 0 : 1;
        };

        // Trigger nodes feed this muted output. Browsers only reliably process
        // (and fire `ended` on time for) nodes connected to the graph.
        let silentSink: GainNode | undefined;
        const triggerSink = (context: AudioContext) => {
                if (!silentSink) {
                        silentSink = context.createGain();
                        silentSink.gain.value = 0;
                        silentSink.connect(context.destination);
                }
                return silentSink;
        };

        // Everything heard also feeds this analyser (muted, through the sink),
        // so the AI icon can show how loud the tutor is.
        let levelTap: AnalyserNode | undefined;
        let levelSamples: Uint8Array<ArrayBuffer> | undefined;
        const levelTapFor = (context: AudioContext) => {
                if (!levelTap) {
                        levelTap = context.createAnalyser();
                        levelTap.fftSize = 512;
                        levelSamples = new Uint8Array(levelTap.fftSize);
                        levelTap.connect(triggerSink(context));
                }
                return levelTap;
        };
        setTutorLevelSource(() => {
                if (!levelTap || !levelSamples) return 0;
                levelTap.getByteTimeDomainData(levelSamples);
                return dbfsToLevel(analyserDbfs(levelSamples));
        });

        const audioContext = () => {
                if (!ctx) {
                        ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
                        // DIAGNOSTIC: see logRecordingTimeline in mic3.ts.
                        const created = ctx;
                        created.onstatechange = () => markVadEvent(`tutor AudioContext: ${created.state}`);
                        void setUpStretch(ctx);
                }
                return ctx;
        };

        // Undoes the pitch change that resampling at `value` causes.
        const semitonesFor = (value: number) => -12 * Math.log2(value);

        const setUpStretch = async (context: AudioContext) => {
                try {
                        const node = await SignalsmithStretch(context, {
                                numberOfInputs: 1,
                                numberOfOutputs: 1,
                                outputChannelCount: [1],
                        });
                        const gain = context.createGain();
                        node.connect(gain);
                        gain.connect(speakersFor(context));
                        gain.connect(levelTapFor(context));

                        await node.schedule({ active: rate !== 1, semitones: semitonesFor(rate) });
                        stretchLatency = await node.latency();
                        stretch = node;
                        stretchOutput = gain;

                        // Anything queued while it loaded went out uncorrected; move it over.
                        const position = currentPosition();
                        if (rate !== 1 && position) playFrom(position);
                } catch (err) {
                        console.warn("Pitch correction unavailable; speed changes will shift pitch.", err);
                }
        };

        const usingStretch = () => stretch !== undefined && rate !== 1;

        const setPlaying = (value: boolean) => {
                if (playing === value) return;
                playing = value;
                getDelegate()?.onPlayingStatusChanged(value);
        };

        // A part is in the spotlight (see onChunkStarted), to clear at the end.
        let spotlightOn = false;

        const updatePlaying = () => {
                setPlaying(!paused && scheduled.length > 0);
                watchForStall();
                emitState();
        };

        let lastState = "";
        const emitState = () => {
                const state = playbackState();
                // Played to the end (the last line has finished and nothing more
                // is on its way): the spotlight goes. Not between lines (the next
                // is still pending), nor while paused.
                if (spotlightOn && !state.paused && !state.pending) {
                        spotlightOn = false;
                        showLaser(undefined, { spotlight: null });
                }
                const key = JSON.stringify(state);
                if (key === lastState) return;
                lastState = key;
                getDelegate()?.onPlaybackStateChanged?.(state);
        };

        const setPaused = (value: boolean) => {
                if (paused === value) return;
                paused = value;
                updatePlaying();
        };

        const decode = (base64Data: string): AudioBuffer | undefined => {
                // Little-endian 16-bit PCM, mono, 24kHz.
                const binaryString = atob(base64Data);
                const sampleCount = Math.floor(binaryString.length / 2);
                if (sampleCount === 0) return undefined;

                const buffer = audioContext().createBuffer(1, sampleCount, SAMPLE_RATE);
                const channelData = buffer.getChannelData(0);
                for (let i = 0; i < sampleCount; i++) {
                        let val = binaryString.charCodeAt(i * 2) | (binaryString.charCodeAt(i * 2 + 1) << 8);
                        if (val & 0x8000) val |= ~0xffff;
                        channelData[i] = val / 32768.0;
                }
                return buffer;
        };

        // ---- Arrival: reorder packets into each stream's chunk list ----

        // The stream with this id, created the first time it's announced or
        // its audio arrives, and put in its place in its answer: by its step's
        // index, then its place among the step's lines, whatever order they
        // come in. Undefined for a cancelled answer's streams, which are dropped.
        const ensureStream = (streamId: string, info: StreamInfo): Stream | undefined => {
                // A cancelled answer: the server may still be sending it.
                if (discardedStreams.has(streamId)) return undefined;

                let streamIdx = streamIndexById.get(streamId);
                if (streamIdx === undefined) {
                        // A cancelled answer, or a line of a step that was given up on.
                        const stepKey = stepKeyOf(info.requestId, info.stepId);
                        if (discarding || (stepKey !== undefined && skippedSteps.has(stepKey))) {
                                discardedStreams.add(streamId);
                                return undefined;
                        }
                        const step = stepKey !== undefined ? steps.get(stepKey) : undefined;
                        const lineIndex = step?.lineIds.indexOf(streamId) ?? -1;
                        const stream: Stream = {
                                id: streamId,
                                board: info.board,
                                stepId: info.stepId,
                                stepKey,
                                caption: info.caption,
                                lang: info.lang,
                                wordsIds: info.wordsIds,
                                partId: info.partId,
                                lineId: info.lineId,
                                stepLineIds: info.stepLineIds,
                                stepLineClassNames: info.stepLineClassNames,
                                options: info.options,
                                chunks: [],
                                pending: new Map(),
                                nextSeq: 0,
                                gapTimer: null,
                                firstAudioAt: null,
                                completed: false,
                                evicted: false,
                                optionsShown: false,
                                silent: false,
                                requestId: step?.requestId ?? info.requestId,
                                stepIndex: step?.index,
                                lineIndex: lineIndex >= 0 ? lineIndex : undefined,
                                stepSeq: step?.seq,
                        };
                        streamIdx = insertStream(stream);
                        // A new stream: the backend is sending again.
                        noMoreStreams = false;
                        evictOldAudio();
                }

                const stream = streams[streamIdx];
                // The stream's metadata can land after its first packet.
                stream.board ??= info.board;
                stream.stepId ??= info.stepId;
                stream.stepKey ??= stepKeyOf(info.requestId, info.stepId);
                stream.caption ??= info.caption;
                stream.lang ??= info.lang;
                stream.wordsIds ??= info.wordsIds;
                if (stream.partId === undefined && info.partId !== undefined) {
                        stream.partId = info.partId;
                        // Audio that came before the line's announcement gets it too.
                        for (const chunk of stream.chunks) chunk.partId ??= info.partId;
                }
                stream.lineId ??= info.lineId;
                stream.stepLineIds ??= info.stepLineIds;
                stream.stepLineClassNames ??= info.stepLineClassNames;
                stream.options ??= info.options;
                return stream;
        };

        // A line was announced ('new-audio-stream'); its audio follows.
        const announce = (streamId: string, info: StreamInfo) => {
                ensureStream(streamId, info);
                pump();
        };

        // ---- Order: each answer plays step by step, line by line ----

        // Where a stream goes in its answer: after its answer's streams that
        // come before it, among those not played yet (from the cursor on; the
        // one playing stays first). Anything else (another answer's, or one
        // whose place isn't known) goes at the end, in arrival order.
        // By step index, then (for steps that share one, or have none) the
        // order the steps were announced in, then the line's place in its step.
        const orderOf = (stream: Stream) => [stream.stepIndex ?? Infinity, stream.stepSeq ?? Infinity, stream.lineIndex ?? Infinity];
        const later = (order: number[], other: number[]) => {
                for (let i = 0; i < order.length; i++) {
                        if (order[i] !== other[i]) return order[i] > other[i];
                }
                return false;
        };
        const comesAfter = (stream: Stream, other: Stream) => later(orderOf(stream), orderOf(other));
        const insertStream = (stream: Stream): number => {
                const floor = cursorStream + (cursorChunk > 0 ? 1 : 0);
                let at = streams.length;
                while (at > floor && streams[at - 1].requestId === stream.requestId && comesAfter(streams[at - 1], stream)) at--;
                streams.splice(at, 0, stream);
                // The streams after it moved up one.
                for (let i = at; i < streams.length; i++) streamIndexById.set(streams[i].id, i);
                if (at < streams.length - 1) {
                        for (const entry of scheduled) if (entry.streamIdx >= at) entry.streamIdx++;
                        if (boardStreamIdx >= at) boardStreamIdx++;
                        if (lastStartedStreamIdx >= at) lastStartedStreamIdx++;
                }
                return at;
        };

        // The steps announced ('new-step'): their answer, index in it, and
        // their lines' stream ids in order.
        // `index` is undefined when it isn't a usable number: the step is then
        // placed by `seq`, the order steps were announced in.
        type StepInfo = { requestId: string | undefined; index: number | undefined; seq: number; lineIds: string[] };
        let nextStepSeq = 0;
        // By step key (see stepKeyOf).
        const steps = new Map<string, StepInfo>();
        // Each answer's step indices that have been announced, or given up on
        // without ever coming.
        const answerSteps = new Map<string | undefined, Set<number>>();
        const answerStepsOf = (requestId: string | undefined) => {
                let known = answerSteps.get(requestId);
                if (!known) answerSteps.set(requestId, known = new Set());
                return known;
        };
        // The answer whose step came last: the one being played or waited on.
        let latestRequest: string | undefined;
        // Answers stopped part-way (see stop()): nothing of them is waited for.
        const closedRequests = new Set<string | undefined>();
        // Steps given up on. Their lines still to play are dropped, and so are
        // any that come later; lines already heard stay, for rewinding.
        const skippedSteps = new Set<string>();

        const announceStep = (stepId: StepId, lineStreamIds: string[], index: number, requestId: string | undefined) => {
                if (discarding) return;
                const usable = Number.isInteger(index) && index >= 0 ? index : undefined;
                steps.set(stepKeyOf(requestId, stepId)!, { requestId, index: usable, seq: nextStepSeq++, lineIds: lineStreamIds });
                if (usable !== undefined) answerStepsOf(requestId).add(usable);
                latestRequest = requestId;
                noMoreStreams = false;
                pump();
        };

        // Whether everything before the stream in its answer has come (or
        // been given up on): every earlier step, and the step's earlier lines.
        // Until then it waits, rather than playing ahead.
        const inTurn = (stream: Stream): boolean => {
                if (closedRequests.has(stream.requestId)) return true;
                // A line of a step that wasn't announced: no place to wait for.
                if (stream.stepSeq === undefined && !stream.silent) return true;
                const known = answerStepsOf(stream.requestId);
                // The options come after all of the answer's steps.
                const upTo = stream.stepIndex ?? Math.max(-1, ...known) + 1;
                for (let k = 0; k < upTo; k++) if (!known.has(k)) return false;
                const own = stream.silent ? [Infinity, Infinity] : [stream.stepIndex ?? Infinity, stream.stepSeq ?? Infinity];
                for (const [stepKey, step] of steps) {
                        if (step.requestId !== stream.requestId || skippedSteps.has(stepKey)) continue;
                        if (stepKey !== stream.stepKey && !later(own, [step.index ?? Infinity, step.seq])) continue;
                        const before = stepKey === stream.stepKey ? step.lineIds.slice(0, stream.lineIndex) : step.lineIds;
                        if (before.some(id => !streamIndexById.has(id))) return false;
                }
                return true;
        };

        // What's missing first in an answer: a step that hasn't been
        // announced though later ones have, or an announced step's line that
        // hasn't come. Undefined if nothing is (the next step may just not be
        // ready yet: the backend thinking, not a failure).
        type Blocker = { key: string; skip: () => void };
        const firstMissing = (requestId: string | undefined): Blocker | undefined => {
                if (closedRequests.has(requestId)) return undefined;
                const known = answerStepsOf(requestId);
                const last = Math.max(-1, ...known);
                for (let k = 0; k <= last; k++) {
                        if (!known.has(k)) {
                                return { key: `${requestId}:${k}`, skip: () => {
                                        console.warn(`🚨 Step ${k} of request ${requestId} never came. Skipping it.`);
                                        known.add(k);
                                        pump();
                                } };
                        }
                        for (const [stepKey, step] of steps) {
                                if (step.requestId !== requestId || step.index !== k || skippedSteps.has(stepKey)) continue;
                                if (step.lineIds.some(id => !streamIndexById.has(id))) return stepBlocker(stepKey);
                        }
                }
                // Steps without a usable index, in the order they came.
                for (const [stepKey, step] of steps) {
                        if (step.requestId !== requestId || step.index !== undefined || skippedSteps.has(stepKey)) continue;
                        if (step.lineIds.some(id => !streamIndexById.has(id))) return stepBlocker(stepKey);
                }
                return undefined;
        };
        const stepBlocker = (stepKey: string): Blocker => ({
                key: `step:${stepKey}`,
                skip: () => skipStep(stepKey, `kept playback waiting ${STEP_STALL_MS / 1000}s`),
        });

        const skipStep = (stepKey: string, reason: string) => {
                if (skippedSteps.has(stepKey)) return;
                console.warn(`🚨 Step [${stepKey}] ${reason}. Skipping the rest of it.`);
                markVadEvent(`tutor audio: skipped the rest of step ${stepKey} (${reason})`);
                skippedSteps.add(stepKey);
                for (let i = cursorStream; i < streams.length; i++) {
                        const stream = streams[i];
                        if (stream.stepKey !== stepKey || stream.evicted) continue;
                        stream.evicted = true;
                        stream.completed = true;
                        stream.chunks = [];
                        stream.pending.clear();
                        clearTimers(stream);
                }
                pump();
        };

        // What playback is held up on, if anything: nothing is playing (the
        // last audio has finished, and it isn't paused), and what plays next
        // is a line whose audio is still on its way, or it waits for a line
        // or step before it that hasn't come.
        const stalledOn = (): Blocker | undefined => {
                if (paused || scheduled.length > 0) return undefined;
                const next = streams[cursorStream];
                if (next && inTurn(next)) {
                        if (next.completed || next.evicted || next.stepKey === undefined) return undefined;
                        return stepBlocker(next.stepKey);
                }
                return firstMissing(next ? next.requestId : latestRequest);
        };

        // Gives what playback is held up on STEP_STALL_MS (from when the last
        // audio finished) to come, then gives up on it: the rest of its step
        // is skipped. Anything that plays in time ends the wait.
        let stallTimer: ReturnType<typeof setTimeout> | undefined;
        let stallKey: string | undefined;
        const watchForStall = () => {
                const blocker = stalledOn();
                if (blocker?.key === stallKey) return;
                clearTimeout(stallTimer);
                stallKey = blocker?.key;
                if (!blocker) return;
                stallTimer = setTimeout(() => {
                        stallKey = undefined;
                        blocker.skip();
                }, STEP_STALL_MS);
        };

        // A single silent sample, standing in for a stream that has no audio.
        let silentBuffer: AudioBuffer | undefined;
        const silence = () => (silentBuffer ??= new AudioBuffer({ length: 1, sampleRate: SAMPLE_RATE }));

        // The answer's options ('show-options'): a stream with no audio, so
        // they show once everything before them has played.
        const announceOptions = (streamId: string, options: QuestionOption[], requestId?: string) => {
                const stream = ensureStream(streamId, { ...NO_INFO, options, requestId });
                if (stream) markSilent(stream);
                pump();
        };

        // The stream has no audio: it plays as a silent moment instead, so its
        // options show when playback reaches it.
        const markSilent = (stream: Stream) => {
                if (stream.completed || stream.evicted) return;
                stream.silent = true;
                stream.chunks = [{ buffer: silence(), wordsIds: undefined, partId: undefined }];
                stream.completed = true;
                clearTimers(stream);
        };

        // A packet of a line's audio ('audio'). `seq` counts the line's packets.
        const receive = (
                base64Data: string | undefined,
                seq: number,
                streamId: string,
                completed: boolean,
                info: StreamInfo | undefined,
        ) => {
                const stream = ensureStream(streamId, info ?? NO_INFO);
                if (!stream || stream.completed || stream.evicted) return;

                // A completion marker without a seq goes after everything seen so far.
                const at = seq ?? Math.max(stream.nextSeq - 1, ...stream.pending.keys()) + 1;
                // Already played or skipped past: a late duplicate.
                if (at < stream.nextSeq) return;

                stream.pending.set(at, { base64Data, completed: !!completed });
                drain(stream);
                pump();
        };

        // Set by answerComplete() until a new stream arrives: the backend has
        // said no more streams are coming.
        let noMoreStreams = false;

        // The backend won't send more streams for the current answer (its
        // "ready"). The last line may still be arriving; it plays out as usual,
        // and if it never completes, its step is skipped after STEP_STALL_MS.
        const answerComplete = () => {
                noMoreStreams = true;
                pump();
        };

        // The connection these streams arrived on is gone, so none of them will
        // get more packets: steps still waiting on a line are skipped now,
        // rather than after STEP_STALL_MS.
        const connectionLost = () => {
                for (const stream of streams) {
                        if (stream.completed || stream.evicted || stream.stepKey === undefined) continue;
                        skipStep(stream.stepKey, "was cut off by a lost connection");
                }
                // Nor will what's still missing.
                for (let blocker = firstMissing(latestRequest), guard = 0; blocker && guard < 1000; blocker = firstMissing(latestRequest), guard++) {
                        blocker.skip();
                }
                pump();
        };

        const clearTimers = (stream: Stream) => {
                if (stream.gapTimer) clearTimeout(stream.gapTimer);
                stream.gapTimer = null;
        };

        const drain = (stream: Stream) => {
                const before = stream.nextSeq;

                let packet: Packet | undefined;
                while ((packet = stream.pending.get(stream.nextSeq))) {
                        stream.pending.delete(stream.nextSeq);
                        stream.nextSeq++;

                        const buffer = packet.base64Data ? decode(packet.base64Data) : undefined;
                        if (buffer) {
                                stream.chunks.push({ buffer, wordsIds: stream.wordsIds, partId: stream.partId });
                                stream.firstAudioAt ??= performance.now();
                        }

                        if (packet.completed) {
                                stream.completed = true;
                                stream.pending.clear();
                                clearTimers(stream);
                                break;
                        }
                }

                // The gap we were waiting on is filled (or the stream is done).
                if (stream.gapTimer && (stream.nextSeq !== before || stream.pending.size === 0)) {
                        clearTimeout(stream.gapTimer);
                        stream.gapTimer = null;
                }

                // Packets are waiting behind a missing one: give it a moment, then
                // skip the whole gap at once.
                if (stream.pending.size > 0 && !stream.gapTimer) {
                        stream.gapTimer = setTimeout(() => {
                                stream.gapTimer = null;
                                if (stream.pending.size === 0) return;
                                const nextAvailable = Math.min(...stream.pending.keys());
                                console.warn(`🚨 Stream [${stream.id}] packet stall! Skipping seq ${stream.nextSeq}–${nextAvailable - 1}`);
                                stream.nextSeq = nextAvailable;
                                drain(stream);
                                pump();
                        }, PACKET_TIMEOUT_MS);
                }
        };

        const evictOldAudio = () => {
                const keepFrom = streams.length - MAX_STREAMS_WITH_AUDIO;
                for (let i = 0; i < keepFrom; i++) {
                        const stream = streams[i];
                        if (stream.evicted) continue;
                        stream.evicted = true;
                        stream.chunks = [];
                        stream.pending.clear();
                        clearTimers(stream);
                }
        };

        // ---- Playback: schedule chunks on the audio clock ----

        // Hands every chunk that's ready to the audio context, moving on to the
        // next stream once the current one is complete. While paused the
        // context clock is stopped, so this still queues audio up in order.
        const pump = () => {
                const context = audioContext();
                if (!paused && context.state === "suspended") void context.resume();

                while (cursorStream < streams.length) {
                        const stream = streams[cursorStream];

                        if (!stream.evicted && cursorChunk < stream.chunks.length) {
                                // A stream's start waits for its turn (see inTurn), and
                                // for a little audio to build up.
                                if (cursorChunk === 0 && (!inTurn(stream) || !readyToStart(stream))) break;
                                schedule(cursorStream, cursorChunk, 0);
                                cursorChunk++;
                                continue;
                        }
                        // Waiting for more of this stream to arrive.
                        if (!stream.evicted && !stream.completed) break;

                        cursorStream++;
                        cursorChunk = 0;
                        pendingGap = STREAM_GAP_S;
                }

                updatePlaying();
        };

        // Whether a stream can start playing: it has PREBUFFER_S of audio, or it's
        // complete, or it has waited PREBUFFER_MAX_WAIT_MS since its first audio.
        // Not needed when it's lined up behind audio still playing (with the gap
        // between streams), which gives its audio the same time to build up.
        // Otherwise pump() is called again when the wait runs out.
        let prebufferTimer: ReturnType<typeof setTimeout> | undefined;
        const readyToStart = (stream: Stream): boolean => {
                if (stream.completed || stream.silent) return true;

                const lead = nextStartTime + pendingGap - audioContext().currentTime;
                if (lead >= PREBUFFER_S) return true;

                const buffered = stream.chunks.reduce((total, chunk) => total + chunk.buffer.duration, 0);
                if (buffered >= PREBUFFER_S) return true;

                const waited = performance.now() - (stream.firstAudioAt ?? performance.now());
                if (waited >= PREBUFFER_MAX_WAIT_MS) return true;

                clearTimeout(prebufferTimer);
                prebufferTimer = setTimeout(pump, PREBUFFER_MAX_WAIT_MS - waited);
                return false;
        };

        const schedule = (streamIdx: number, chunkIdx: number, offset: number) => {
                const context = audioContext();
                const stream = streams[streamIdx];
                const chunk = stream.chunks[chunkIdx];

                // After an idle spell the gap has already passed in real time.
                // A silent stream comes straight after the one before it; the
                // gap is kept for the next one that's heard.
                const gap = stream.silent ? 0 : pendingGap;
                const startAt = Math.max(nextStartTime + gap, context.currentTime + SCHEDULE_PAD_S);
                const endAt = startAt + (chunk.buffer.duration - offset) / rate;
                if (!stream.silent) pendingGap = 0;
                nextStartTime = endAt;

                const latency = usingStretch() ? stretchLatency : 0;

                const source = context.createBufferSource();
                source.buffer = chunk.buffer;
                source.playbackRate.value = rate;
                source.connect(usingStretch() ? stretch! : speakersFor(context));
                if (!usingStretch()) source.connect(levelTapFor(context));

                // A silent node that ends the moment the chunk becomes audible,
                // used as a sample-accurate "chunk started" callback.
                const trigger = context.createConstantSource();
                trigger.connect(triggerSink(context));

                // Keeps the chunk in `scheduled` until it has been heard, not just
                // until its source finishes. Through the pitch corrector those
                // differ by its delay, and a short chunk would otherwise leave
                // `scheduled` with its trigger still pending, out of reach of
                // unscheduleAll(): it would then fire after a jump and show the
                // stream we jumped away from.
                const endMarker = context.createConstantSource();
                endMarker.connect(triggerSink(context));

                const entry: Scheduled = { source, trigger, endMarker, streamIdx, chunkIdx, startAt, endAt, offset, rate, latency, cancelled: false };

                trigger.onended = () => {
                        if (!entry.cancelled) onChunkStarted(streamIdx, chunk);
                };
                endMarker.onended = () => {
                        if (entry.cancelled) return;
                        scheduled = scheduled.filter(item => item !== entry);
                        updatePlaying();
                };

                source.start(startAt, offset);
                // Heard only after the pitch corrector's delay, so the laser and board wait for it too.
                trigger.start(startAt + latency);
                trigger.stop(startAt + latency + 0.001);
                endMarker.start(endAt + latency);
                endMarker.stop(endAt + latency + 0.001);

                scheduled.push(entry);
        };

        // Called whenever playback reaches a stream: when its audio starts, or
        // when it's jumped to while paused. Shows its board, and its options
        // (again each time it's come back to, as its board).
        // The last stream before `streamIdx` with a board.
        const boardBefore = (streamIdx: number): Stream | undefined => {
                for (let i = streamIdx - 1; i >= 0; i--) {
                        if (streams[i].board !== undefined) return streams[i];
                }
                return undefined;
        };

        const enterStream = (streamIdx: number) => {
                const stream = streams[streamIdx];
                if (!stream) return;

                if (boardStreamIdx !== streamIdx) {
                        boardStreamIdx = streamIdx;
                        // Its board, or for a step with none, the last one before it
                        // (as playing through leaves up): gone back to (Previous)
                        // from a later step, the board up was that step's. Not for
                        // the options' silent stream (they take the board's
                        // place; the board under them stays as it is).
                        const owner = stream.board !== undefined ? stream : stream.silent ? undefined : boardBefore(streamIdx);
                        if (owner?.board !== undefined && owner.board !== shownBoard) {
                                shownBoard = owner.board;
                                writeOnBoard(owner.board, owner.stepId);
                        }
                        if (owner?.board !== undefined) shownBoardStep = owner.stepKey;
                        // A step with no board shows an earlier step's: said so,
                        // for the panel to dim it. (By its step, not shownBoard,
                        // which a jump clears while the board stays up.)
                        if (!stream.silent) showBoardStale(stream.board === undefined && shownBoardStep !== undefined
                                && stream.stepKey !== undefined && stream.stepKey !== shownBoardStep);
                        // The board reveals the parts of this line.
                        if (stream.lineId !== undefined && stream.stepLineIds) {
                                showBoardLine(stream.stepId, {
                                        classNames: stream.stepLineIds.map(id => stream.stepLineClassNames?.get(id)),
                                        activeIndex: stream.stepLineIds.indexOf(stream.lineId),
                                });
                        }
                        // Its caption replaces the last one (cleared if it has none).
                        // The options' silent stream leaves the caption of what was
                        // heard before it.
                        if (!stream.silent || stream.caption !== undefined) showCaption(stream.caption, stream.lang);
                        // Options already shown, come back to (Previous to an
                        // earlier step, whose board replaced them, then Next or
                        // playing on): shown again, as boards are.
                        if (stream.options?.length && stream.optionsShown) showOptions(stream.options);
                }

                if (stream.options?.length && !stream.optionsShown) {
                        stream.optionsShown = true;
                        showOptions(stream.options);
                }
        };

        const onChunkStarted = (streamIdx: number, chunk: Chunk) => {
                lastStartedStreamIdx = streamIdx;

                enterStream(streamIdx);

                // The words as they come (kept between chunks without any); the
                // part follows the line (cleared on a line about none).
                showLaser(undefined, { wordsIds: chunk.wordsIds?.length ? chunk.wordsIds : undefined, spotlight: chunk.partId ?? null });
                spotlightOn = chunk.partId !== undefined;

                // Also moves hasPrevious/hasNext along as playback crosses streams.
                emitState();
        };

        // Stops everything handed to the audio context without firing any of
        // its callbacks.
        const unscheduleAll = () => {
                for (const entry of scheduled) {
                        entry.cancelled = true;
                        entry.trigger.onended = null;
                        entry.endMarker.onended = null;
                        try { entry.source.stop(); } catch { /* already ended */ }
                        try { entry.trigger.stop(); } catch { /* already ended */ }
                        try { entry.endMarker.stop(); } catch { /* already ended */ }
                }
                scheduled = [];
                nextStartTime = 0;
                pendingGap = 0;
                muteStretchTail();
        };

        // The pitch corrector has no reset, so audio already inside it would
        // still play out after a stop. Mute its output until that has passed.
        // Anything scheduled from now on starts at least SCHEDULE_PAD_S later, so
        // it comes out after the gain is back up.
        const muteStretchTail = () => {
                if (!ctx || !stretchOutput) return;
                const now = ctx.currentTime;
                const gain = stretchOutput.gain;
                gain.cancelScheduledValues(now);
                gain.setValueAtTime(gain.value, now);
                gain.linearRampToValueAtTime(0, now + CUT_FADE_S);
                gain.setValueAtTime(1, now + CUT_FADE_S + stretchLatency);
        };

        const clearLaser = () => {
                spotlightOn = false;
                showLaser(undefined, { wordsIds: [], spotlight: null });
        };

        // Where the listener is right now: the chunk that's audible, or the one
        // about to start if we're in a gap.
        const currentPosition = (): Position | undefined => {
                if (!ctx) return undefined;
                const now = ctx.currentTime;
                // What's heard now was scheduled `latency` ago.
                const entry = scheduled.find(item => now - item.latency < item.endAt);
                if (!entry) return undefined;
                const played = Math.max(0, now - entry.latency - entry.startAt) * entry.rate;
                return { streamIdx: entry.streamIdx, chunkIdx: entry.chunkIdx, offset: entry.offset + played };
        };

        // How far into the stream being heard the audio is (seconds of its own
        // audio, so speed changes don't matter), for highlighting the caption.
        // Undefined when nothing is being heard.
        const getSpeechProgress = (): SpeechProgress | undefined => {
                const position = currentPosition();
                if (!position) return undefined;
                const stream = streams[position.streamIdx];
                if (!stream || stream.evicted) return undefined;
                const before = stream.chunks.slice(0, position.chunkIdx).reduce((sum, chunk) => sum + chunk.buffer.duration, 0);
                const total = stream.chunks.reduce((sum, chunk) => sum + chunk.buffer.duration, 0);
                return { caption: stream.caption, elapsed: before + position.offset, total, complete: stream.completed };
        };

        // The lesson step of the stream being heard now; undefined while paused
        // or when nothing plays.
        const getPlayingStepId = (): StepId | undefined => {
                if (paused) return undefined;
                const position = currentPosition();
                return position ? streams[position.streamIdx]?.stepId : undefined;
        };

        // ---- Navigation: Previous and Next go by step ----

        // The first line of the step the stream at `streamIdx` is a line of.
        const stepStartIdx = (streamIdx: number): number => {
                const stepKey = streams[streamIdx]?.stepKey;
                if (stepKey === undefined) return streamIdx;
                let i = streamIdx;
                while (i > 0 && streams[i - 1].stepKey === stepKey) i--;
                return i;
        };

        const hasAudio = (streamIdx: number) =>
                !streams[streamIdx].evicted && !streams[streamIdx].silent && streams[streamIdx].chunks.length > 0;

        // The nearest earlier step that still has its audio, if any: its
        // first line that does.
        const previousStepIdx = (streamIdx: number): number | undefined => {
                for (let i = stepStartIdx(streamIdx) - 1; i >= 0; i--) {
                        if (!hasAudio(i)) continue;
                        for (let j = stepStartIdx(i); j <= i; j++) {
                                if (hasAudio(j)) return j;
                        }
                }
                return undefined;
        };

        // The first stream after `streamIdx` that isn't a line of its step: the
        // next step's first line, or the answer's options. Undefined if it
        // hasn't arrived yet.
        const nextStepIdx = (streamIdx: number): number | undefined => {
                const stepKey = streams[streamIdx]?.stepKey;
                for (let i = streamIdx + 1; i < streams.length; i++) {
                        if (stepKey === undefined || streams[i].stepKey !== stepKey) return i;
                }
                return undefined;
        };

        // The stream Previous is relative to: the one being heard, or once
        // idle, the one that last played.
        const currentStreamIdx = (): number | undefined => {
                const position = currentPosition();
                if (position) return position.streamIdx;
                return lastStartedStreamIdx >= 0 ? lastStartedStreamIdx : undefined;
        };

        const playbackState = (): PlaybackState => {
                const position = currentPosition();
                const active = scheduled.length > 0 || paused;

                const current = currentStreamIdx();
                const hasPrevious = current !== undefined && previousStepIdx(current) !== undefined;
                // Next works as soon as something is playing, if there's a later
                // step or one may still come (the answer isn't complete yet):
                // skipping to a step that hasn't arrived waits for it (see
                // playNextStream), rather than leaving Next disabled until it does.
                const hasNext = position !== undefined && (nextStepIdx(position.streamIdx) !== undefined || !noMoreStreams);

                // pump() only stops short of the end at a stream still arriving,
                // so the cursor being before the end means audio is on its way.
                // Once the backend has said the answer is complete ("ready"), that
                // stream is only waiting for its completion marker (or the stall
                // timeout), so it's not shown as still thinking once what has
                // arrived has played; any late audio still plays when it comes.
                const pending = scheduled.length > 0 || (cursorStream < streams.length && !noMoreStreams);

                return { active, paused, rate, hasPrevious, hasNext, pending, waiting: stallKey !== undefined };
        };

        const playFrom = ({ streamIdx, chunkIdx, offset }: Position) => {
                unscheduleAll();

                const chunk = streams[streamIdx]?.chunks[chunkIdx];
                if (chunk && offset > 0 && offset < chunk.buffer.duration) {
                        schedule(streamIdx, chunkIdx, offset);
                        chunkIdx++;
                } else if (offset > 0) {
                        chunkIdx++;
                }

                cursorStream = streamIdx;
                cursorChunk = chunkIdx;
                pump();
        };

        // Jumps to the start of a stream. By default it waits there paused, so
        // the user lands on it and presses play when ready; with `keepPlaying`
        // (and playback not already paused) it carries straight on.
        const jumpToStream = async (streamIdx: number, { keepPlaying = false } = {}) => {
                const playOn = keepPlaying && !paused;

                // Silence the old stream first. When pausing, wait for the clock to
                // stop so none of the new stream leaks out before the pause takes hold.
                unscheduleAll();
                clearLaser();
                if (!playOn) await pause();

                boardStreamIdx = -1;
                shownBoard = undefined;
                playFrom({ streamIdx, chunkIdx: 0, offset: 0 });
                // Paused, its audio events can't fire on the frozen clock, so show
                // its board, options and the laser's first words now to make the
                // jump visible. Playing on, they come with its chunks as usual.
                if (!playOn) {
                        enterStream(streamIdx);
                        const pointing = streams[streamIdx]?.chunks.find(chunk => chunk.wordsIds?.length);
                        showLaser(undefined, { wordsIds: pointing?.wordsIds, spotlight: streams[streamIdx]?.partId ?? null });
                        spotlightOn = streams[streamIdx]?.partId !== undefined;
                }
        };

        // ---- Controls ----

        // Pauses right where it is; audio, laser and board all hold.
        const pause = async () => {
                setPaused(true);
                await ctx?.suspend();
        };

        const resume = async () => {
                setPaused(false);
                await ctx?.resume();
        };

        // Skips the rest of the current step. While playing, the next one
        // plays on straight away; while paused, it waits paused at its start.
        // If it hasn't arrived yet, it's queued for when it does. Either way,
        // the current step's lines still to come are dropped: arriving later,
        // they'd go back in before the next step and play there, and the next
        // step would wait for them (see inTurn). Those already heard stay.
        const playNextStream = () => {
                const position = currentPosition();
                if (!position) return;
                const next = nextStepIdx(position.streamIdx);
                const stepKey = streams[position.streamIdx]?.stepKey;
                if (stepKey !== undefined) skippedSteps.add(stepKey);
                return jumpToStream(next ?? streams.length, { keepPlaying: true });
        };

        // Goes to the start of the previous step, straight away rather than
        // first restarting the current one, and plays on from there (paused,
        // it waits there paused; the panel resumes it, see Panel).
        const rewindStream = () => {
                const current = currentStreamIdx();
                const target = current !== undefined ? previousStepIdx(current) : undefined;
                if (target === undefined) return;
                return jumpToStream(target, { keepPlaying: true });
        };

        // Keeps the voice's pitch, via the pitch corrector. Until that has loaded
        // (or if the browser can't run it), pitch follows the rate instead.
        const setPlaybackRate = (value: number) => {
                const next = Math.min(MAX_RATE, Math.max(MIN_RATE, value));
                if (next === rate) return;

                const position = currentPosition();
                rate = next;
                void stretch?.schedule({ active: rate !== 1, semitones: semitonesFor(rate) });
                // Re-schedule what's queued so the new rate applies from right here.
                if (position) playFrom(position);
                emitState();
        };

        // Set by cancel(). Streams that start arriving while it's set belong to the
        // cancelled answer, which the server may keep sending for a while, so
        // they're dropped (ids remembered, so their late packets are too) until
        // the user asks something new.
        let discarding = false;
        const discardedStreams = new Set<string>();

        // Barge-in: drop everything received so far and wait for the next stream.
        const stop = () => {
                console.log("⚡ [Barge-In] Interrupting AI speech. Clearing playback queue.");
                unscheduleAll();
                clearLaser();
                showCaption(undefined);
                cursorStream = streams.length;
                cursorChunk = 0;
                // Lines of the old answer's steps still to come won't be played,
                // and nothing of it is waited for.
                for (const stepKey of steps.keys()) skippedSteps.add(stepKey);
                for (const requestId of answerSteps.keys()) closedRequests.add(requestId);
                // A new answer is on its way; it shouldn't start out paused.
                void resume();
                updatePlaying();
        };

        // The user cancelled the answer: stop it, and drop the rest of it as it
        // keeps arriving. Unlike stop(), which makes way for a new answer.
        const cancel = () => {
                stop();
                discarding = true;
        };

        // The user asked something new, so what arrives next is its answer.
        const acceptNewAnswer = () => {
                discarding = false;
        };

        return {
                receive,
                announceStep,
                announce,
                announceOptions,
                pause,
                resume,
                playNextStream,
                rewindStream,
                setPlaybackRate,
                getPlaybackRate: () => rate,
                setMuted,
                isPaused: () => paused,
                getState: playbackState,
                stop,
                cancel,
                acceptNewAnswer,
                connectionLost,
                answerComplete,
                getPlayingStepId,
                getSpeechProgress,
        };
}
