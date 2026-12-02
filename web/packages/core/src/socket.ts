import { getCurrentRequestId, isStaleRequest, noteRequestStep, startNewRequest } from "./lib/requestId";
import { markVadEvent } from "./lib/vadDiagnostics";
import { changeTutorialStep, getCurrentStepId, goToPage, handleAiTask, openTutorial, setAiAgentStatus, showLaser, writeOnBoard, writeOnTextbook } from "./api/books";
import type { BoardData, QuestionOption, StepId } from "./types/book";
import { parseBoardData } from "./lib/boardData";
import { parseLineVisual, type LineVisual } from "./lib/boardVisuals";
import { rememberStepBoard } from "./lib/stepBoards";
import { getActiveProfileUid, getAuthToken } from "./api/rest/token";
import { ensureFreshToken } from "./api/rest/http";
import { ensureConversation, getConversationUid } from "./api/conversation";
import { errorMessage } from "./api/rest/apiError";
import { coreSettings } from "./config";
import type { StreamInfo } from "./types/playback";
import { requestSent, stepAnnounced, streamAnnounced } from "./lib/conversationEvents";
import { markUserActivity } from "./lib/userActivity";
import type { SocketAudioChunkMessage, SocketNewAudioStreamMessage, SocketNewStepMessage, SocketShowOptionsMessage, SocketUpdateAudioStreamMessage } from "./domain";

// The companion's live connection, the same on every platform (WebSocket is
// the browser's and React Native's alike); its address comes from
// configureCore (`wsUrl`).

const RECONNECT_BASE_DELAY_MS = 1000;
const RECONNECT_MAX_DELAY_MS = 15000;

// The messages of the tutor's answer, tagged with the request they answer.
const ANSWER_EVENTS = new Set(['new-step', 'new-audio-stream', 'update-audio-stream', 'audio', 'show-options'])

export type Socket = {
        isConnected: () => boolean;
        getSocket: () => WebSocket;
        // Sends a message with the user's access token and conversationUid
        // attached. Before the conversation exists, it's created first and
        // messages wait (in order) for it. Returns false (and sends nothing)
        // while the connection isn't open.
        send: (message: Record<string, unknown>) => boolean;
        // A packet of a line's audio ('audio'), with what its stream carries
        // (undefined if it wasn't announced). `data` is missing in some
        // `completed` packets.
        onIncomingAudio: (handler: (base64: string | undefined, seq: number, streamId: string, completed: boolean, info: StreamInfo | undefined) => void) => void
        // A lesson step started ('new-step'): the stream ids of its lines, in
        // order, and its place in its answer (the request it answers).
        onStepAnnounced: (handler: (stepId: StepId, lineStreamIds: string[], stepIndex: number, requestId: string | undefined) => void) => void
        // A line of a step was announced ('new-audio-stream'), as a stream of
        // its own. Its audio follows as 'audio' packets.
        onStreamAnnounced: (handler: (streamId: string, info: StreamInfo) => void) => void
        // A line already announced changed ('update-audio-stream'): its part
        // or what it does to the board (`info`, the stream's, updated).
        onStreamUpdated: (handler: (streamId: string, info: StreamInfo) => void) => void
        // The answer's options ('show-options'), after all of its steps.
        onOptions: (handler: (streamId: string, options: QuestionOption[], requestId: string | undefined) => void) => void
        // Called when the connection drops (before reconnecting).
        onDisconnected: (handler: () => void) => void
        // Called after sending a new request to the tutor (see isNewRequest).
        onRequestSent: (handler: () => void) => void
}

// Whether a message asks the tutor something new: typed text or "clarify"
// ('json'), a tap on a board's button ('board-element-clicked'), or the end of a spoken question. Speech starting or mid-way
// doesn't count, so noise can't end a cancel before a question is complete.
const isNewRequest = (message: Record<string, unknown>) =>
        message.event === 'json'
        || message.event === 'board-element-clicked'
        || message.event === 'audio-ended'
        || (message.event === 'audio' && message.ended === true)

// The answer's options, as { content } each. They may come as plain strings
// (["opt 1", "opt 2"]) or already as { content }; anything else is skipped.
const parseOptions = (options: unknown): QuestionOption[] | undefined => {
        if (!Array.isArray(options)) return undefined
        const parsed = options.flatMap(option =>
                typeof option === 'string' ? [{ content: option }]
                : typeof option?.content === 'string' ? [{ content: option.content }]
                : [])
        return parsed.length ? parsed : undefined
}

// Whether the tutor's connection is open, for the UI (see useSocketConnected).
let _connected = false
const connectionListeners = new Set<() => void>()
const setConnected = (connected: boolean) => {
        if (_connected === connected) return
        _connected = connected
        connectionListeners.forEach(listener => listener())
}
export const isSocketConnected = () => _connected
export const subscribeConnection = (listener: () => void) => {
        connectionListeners.add(listener)
        return () => { connectionListeners.delete(listener) }
}

export let _socket: Socket
export const startSocket = () => {

        if (_socket) {
                return _socket
        }

        let isConnected = false
        let socket: WebSocket
        let reconnectAttempts = 0
        let reconnectTimeoutId: ReturnType<typeof setTimeout> | undefined
        // Counts connections, to keep stream ids from different ones apart.
        let connectionNumber = 0
        let _onDisconnected: (() => void) | undefined
        let _onStreamAnnounced: ((streamId: string, info: StreamInfo) => void) | undefined
        let _onStreamUpdated: ((streamId: string, info: StreamInfo) => void) | undefined
        // Updates of lines not announced yet ('update-audio-stream' before its
        // 'new-audio-stream': a first line's part found while it's being
        // made), by line, applied when it's announced. Only recent ones kept.
        const earlyUpdates = new Map<string, SocketUpdateAudioStreamMessage>()
        const MAX_EARLY_UPDATES = 50
        // A line's update: what it says replaces what it had (what it leaves
        // out stays).
        const applyUpdate = (message: SocketUpdateAudioStreamMessage, stream: StreamInfo) => {
                if ('partId' in message) {
                        stream.partId = message.partId != null && message.partId !== '' ? String(message.partId) : undefined
                }
                if ('showVisualOfStepId' in message || 'effects' in message) {
                        // The step's map, shared with the player and
                        // lib/stepBoards: later lines see it too. Each
                        // field on its own: one left out stays as it was.
                        const visuals = stream.stepLineVisuals
                        const before = visuals?.get(message.lineId)
                        const fresh = parseLineVisual(message, stream.caption)
                        const stepId = 'showVisualOfStepId' in message ? fresh?.stepId : before?.stepId
                        const effects = 'effects' in message ? fresh?.effects ?? [] : before?.effects ?? []
                        if (stepId || effects.length) visuals?.set(message.lineId, { stepId, effects })
                        else visuals?.delete(message.lineId)
                }
        }
        let _onStepAnnounced: ((stepId: StepId, lineStreamIds: string[], stepIndex: number, requestId: string | undefined) => void) | undefined
        let _onOptions: ((streamId: string, options: QuestionOption[], requestId: string | undefined) => void) | undefined
        let _onRequestSent: (() => void) | undefined

        let _onIncomingAudio: ((base64: string | undefined, seq: number, streamId: string, completed: boolean, info: StreamInfo | undefined) => void) | undefined

        // DIAGNOSTIC: streams already noted as skipped (see onmessage).
        const staleStreams = new Set<string>()

        _socket = {
                isConnected: () => isConnected,
                getSocket: () => socket,
                send: (message) => {
                        if (socket?.readyState !== WebSocket.OPEN) {
                                console.warn(`[socket] not connected; dropped '${message.event}' message`)
                                return false
                        }
                        // While a board with a lesson step shows, every message says which
                        // step — the one showing now, even if the message has to wait below
                        // (unless the message says its own: a tap on a board's button, the
                        // board's step).
                        const stepId = message.stepId ?? getCurrentStepId()
                        // Typed text and clarify actions ('json') and taps on a board's
                        // buttons are new requests. Spoken ones get theirs from mic3.ts
                        // when speech starts. Anything else (cancel, pause, resume...) is
                        // about the latest request.
                        const requestId = message.requestId
                                ?? (message.event === 'json' || message.event === 'board-element-clicked' ? startNewRequest() : getCurrentRequestId())
                        if (requestId !== undefined) noteRequestStep(String(requestId), stepId !== undefined)
                        const outgoing = {
                                ...message,
                                ...(stepId !== undefined ? { stepId } : {}),
                                ...(requestId !== undefined ? { requestId } : {}),
                        }

                        // Every message belongs to a conversation. Until there is one, it's
                        // created (once) and messages queue behind it, so audio chunks keep
                        // their order.
                        const conversationUid = getConversationUid()
                        if (conversationUid && !waitingForConversation.length) {
                                transmit(outgoing, conversationUid)
                        } else {
                                waitingForConversation.push(outgoing)
                                if (waitingForConversation.length === 1) void startConversation()
                        }
                        return true
                },
                onIncomingAudio: (handler => {
                        _onIncomingAudio = handler
                }),
                onStepAnnounced: (handler => {
                        _onStepAnnounced = handler
                }),
                onStreamAnnounced: (handler => {
                        _onStreamAnnounced = handler
                }),
                onStreamUpdated: (handler => {
                        _onStreamUpdated = handler
                }),
                onOptions: (handler => {
                        _onOptions = handler
                }),
                onDisconnected: (handler => {
                        _onDisconnected = handler
                }),
                onRequestSent: (handler => {
                        _onRequestSent = handler
                }),
        }

        // Messages sent before the conversation was created, in order.
        let waitingForConversation: Record<string, unknown>[] = []

        // Sending stays synchronous so audio chunks keep their order: this
        // message carries the current token, and a refresh (if it's close to
        // expiring, with a margin) runs in the background for the next ones.
        const transmit = (message: Record<string, unknown>, conversationUid: string) => {
                if (socket?.readyState !== WebSocket.OPEN) {
                        console.warn(`[socket] not connected; dropped '${message.event}' message`)
                        return
                }
                void ensureFreshToken()
                markUserActivity()
                socket.send(JSON.stringify({
                        ...message,
                        conversationUid,
                        accessToken: getAuthToken(),
                        // A socket message has no headers: the active profile
                        // (the REST calls' g-profile-uid header) rides along here.
                        profileUid: getActiveProfileUid(),
                }))
                if (isNewRequest(message)) {
                        _onRequestSent?.()
                        requestSent.emit()
                }
        }

        const startConversation = async () => {
                const lang = coreSettings().documentLang()
                try {
                        const conversationUid = await ensureConversation(lang)
                        const waiting = waitingForConversation
                        waitingForConversation = []
                        waiting.forEach(message => transmit(message, conversationUid))
                } catch (err) {
                        // Nothing can be sent without a conversation: drop what waited,
                        // and let the next message try again.
                        console.error('[socket] could not create a conversation; dropped', waitingForConversation.length, 'message(s)', err)
                        waitingForConversation = []
                        coreSettings().showMessage({
                                tone: 'danger',
                                title: lang === 'en' ? "Couldn't reach your companion" : 'تعذّر الوصول إلى رفيقك',
                                description: errorMessage(err, lang),
                        })
                }
        }

        // What each announced line's stream carries, by stream key.
        const audioStreams: {[key: string]: StreamInfo} = {}

        // Each step's board and line ids ('new-step'), for its lines. They all
        // get the same board object, so the player can tell the board is
        // unchanged between them. Only recent steps are kept: their lines
        // follow straight after. Keyed by the id as a string, in case one
        // message sends it as a number.
        // Each line's class name (for the board's parts) is added as it comes.
        // And what each line does to the board (`showVisualOfStepId`, `effects`, see lib/boardVisuals).
        const stepBoards = new Map<string, { board: BoardData | undefined, lineIds: string[], lineClassNames: Map<string, string>, lineVisuals: Map<string, LineVisual>, stepIndex?: number }>()
        const MAX_STEP_BOARDS = 50
        // Answers can reuse step ids, so a step is looked up within its request.
        const stepBoardKey = (requestId: string | undefined, stepId: StepId) => `${requestId ?? ''}|${String(stepId)}`

        // Reconnects with exponential backoff (1s, 2s, 4s, ... capped at 15s) any
        // time the connection drops — the server restarting, a network blip, or
        // the tab waking from sleep all end up here via socket.onclose.
        const scheduleReconnect = () => {
                if (reconnectTimeoutId !== undefined) return

                const delay = Math.min(RECONNECT_BASE_DELAY_MS * 2 ** reconnectAttempts, RECONNECT_MAX_DELAY_MS)
                reconnectAttempts += 1

                reconnectTimeoutId = setTimeout(() => {
                        reconnectTimeoutId = undefined
                        connect()
                }, delay)
        }

        function connect() {
                socket = new WebSocket(coreSettings().wsUrl);

                // The server may number streams per connection (or restart), so a new
                // connection can reuse ids from before. Prefixing them with the
                // connection keeps a reused id from landing on an old stream, which the
                // player would treat as finished or as duplicate packets and drop.
                const connection = ++connectionNumber
                const streamKey = (streamId: string) => `${connection}:${streamId}`
                // Answers reuse line ids ('s-0-l-0'...), so a line's stream is
                // told apart by the request it answers too.
                const lineKey = (requestId: string | undefined, lineId: string) => streamKey(`${requestId ?? ''}:${lineId}`)

                socket.onopen = () => {
                        isConnected = true
                        reconnectAttempts = 0
                        setConnected(true)
                };

                socket.onmessage = (event) => {
                        const packet = JSON.parse(event.data);

                        // The tutor's answer to an older request than the latest one sent
                        // is skipped: a newer request superseded it. The backend tags the
                        // answer's messages with the request's id; everything else
                        // (statuses, tasks...) is global and always goes through.
                        if (ANSWER_EVENTS.has(packet.event) && isStaleRequest(packet.requestId)) {
                                // DIAGNOSTIC: once per line or step, not for every audio packet.
                                const key = streamKey(packet.lineId ?? packet.stepId ?? `options:${packet.requestId}`)
                                if (!staleStreams.has(key)) {
                                        staleStreams.add(key)
                                        markVadEvent(`skipped tutor ${packet.event} of old request ${packet.requestId} (${key})`)
                                }
                                return
                        }

                        if (packet.event === 'audio') {
                                const message = packet as SocketAudioChunkMessage
                                const key = lineKey(message.requestId, message.lineId)
                                _onIncomingAudio?.(message.data, message.seq, key, message.completed === true, audioStreams[key])
                        } else if (packet.event === 'new-step') {
                                const message = packet as SocketNewStepMessage
                                const announced = { board: parseBoardData(message.boardData, (message as { transition?: unknown }).transition), lineIds: message.linesIds ?? [], lineClassNames: new Map<string, string>(), lineVisuals: new Map<string, LineVisual>(), stepIndex: typeof message.stepIndex === 'number' ? message.stepIndex : undefined }
                                stepBoards.set(stepBoardKey(message.requestId, message.stepId), announced)
                                // For a later line switching to it (any answer's, see lib/stepBoards).
                                if (announced.board) rememberStepBoard(String(message.stepId), { board: announced.board, lineIds: announced.lineIds, lineVisuals: announced.lineVisuals })
                                if (stepBoards.size > MAX_STEP_BOARDS) stepBoards.delete(stepBoards.keys().next().value!)
                                _onStepAnnounced?.(message.stepId, (message.linesIds ?? []).map(lineId => lineKey(message.requestId, lineId)), message.stepIndex, message.requestId)
                                stepAnnounced.emit()
                        } else if (packet.event === 'new-audio-stream') {
                                const message = packet as SocketNewAudioStreamMessage
                                const key = lineKey(message.requestId, message.lineId)
                                if (!stepBoards.has(stepBoardKey(message.requestId, message.stepId))) {
                                        console.warn(`[socket] line ${message.lineId} is of step ${message.stepId}, which wasn't announced ('new-step'); it has no board`)
                                }
                                const step = stepBoards.get(stepBoardKey(message.requestId, message.stepId))
                                if (step && typeof message.lineClassName === 'string' && message.lineClassName) {
                                        step.lineClassNames.set(message.lineId, message.lineClassName)
                                }
                                const visual = parseLineVisual(message)
                                if (step && visual) step.lineVisuals.set(message.lineId, visual)
                                const stream: StreamInfo = {
                                        board: step?.board,
                                        stepLineIds: step?.lineIds,
                                        stepLineClassNames: step?.lineClassNames,
                                        stepLineVisuals: step?.lineVisuals,
                                        stepIndex: step?.stepIndex,
                                        options: undefined,
                                        stepId: message.stepId,
                                        caption: typeof message.text === 'string' ? message.text : undefined,
                                        wordsIds: Array.isArray(message.wordsIds) ? message.wordsIds : undefined,
                                        // A string or a number, as ids sometimes come.
                                        partId: message.partId != null && message.partId !== '' ? String(message.partId) : undefined,
                                        lineId: message.lineId,
                                        requestId: message.requestId,
                                        lang: message.lang === 'en' || message.lang === 'ar' ? message.lang : undefined,
                                        textOnly: message.textOnly === true,
                                }
                                audioStreams[key] = stream
                                // Its update, if one came first.
                                const early = earlyUpdates.get(key)
                                if (early) {
                                        earlyUpdates.delete(key)
                                        applyUpdate(early, stream)
                                }
                                _onStreamAnnounced?.(key, stream)
                                streamAnnounced.emit({ key, info: stream })
                        } else if (packet.event === 'update-audio-stream') {
                                // A line announced before, changed (see applyUpdate).
                                const message = packet as SocketUpdateAudioStreamMessage
                                const key = lineKey(message.requestId, message.lineId)
                                const stream = audioStreams[key]
                                if (!stream) {
                                        // Not announced yet: kept for when it is (joined
                                        // with one kept before, the later fields winning).
                                        earlyUpdates.set(key, { ...earlyUpdates.get(key), ...message })
                                        if (earlyUpdates.size > MAX_EARLY_UPDATES) earlyUpdates.delete(earlyUpdates.keys().next().value!)
                                        return
                                }
                                applyUpdate(message, stream)
                                _onStreamUpdated?.(key, stream)
                        } else if (packet.event === 'show-options') {
                                const message = packet as SocketShowOptionsMessage
                                const options = parseOptions(message.options)
                                // Played after the answer's last line, as a silent stream of its own.
                                if (options) _onOptions?.(streamKey(`options:${message.requestId}`), options, message.requestId)
                        } else if (packet.event === 'writeOnBook') {
                                console.log('📥 Visual SVG Payload layer received from vector engine.');
                                let svgString = packet.data;
                                svgString = svgString.replace(`bidi-override`, 'plaintext') // to fix the ordering of arabic digits

                                // Ensure the incoming layer matches absolute width scaling boundaries safely
                                // if (svgString.includes('<svg') && !svgString.includes('width=')) {
                                //         svgString = svgString.replace('<svg', '<svg width="100%" height="100%"');
                                // }
                                // svgString = svgString
                                //         .replace(/^<svg[^>]*>/i, '')
                                //         .replace(/<\/svg>$/i, '');

                                // The outer <svg>'s attributes and what's inside it, without a
                                // DOM parser (there's none on mobile).
                                const svgEl = parseSvgLayer(svgString);
                                if (!svgEl) return;

                                const width = svgEl.getAttribute('width')
                                const height = svgEl.getAttribute('height')

                                writeOnTextbook(undefined, {
                                        innerHtml: svgEl.innerHTML,
                                        x: Number(svgEl.getAttribute('x') || '0'),
                                        y: Number(svgEl.getAttribute('y') || '0'),
                                        width: width ? Number(width) : undefined,
                                        height: height ? Number(height) : undefined,
                                        viewBox: svgEl.getAttribute('viewBox') ?? '',
                                });
                        } else if (packet.event === 'writeOnBoard') {
                                let html = packet.data;

                                writeOnBoard({ type: 'general', content: { html } });
                        } /*else if (packet.event === 'reference_tag') {
                        // 🛠️ PARSE THE JSON ARRAY FROM GEMINI'S TEXT CHUNK
                        // Example string input: '[REF_ID: ["XYZ-123", "ABC-456"]]'
                        const textChunk = packet.data;

                        console.log(textChunk)
                        const ids = JSON.parse(textChunk)
                        setActiveReferences(ids)
                        // if (textChunk.includes('[REF_ID:')) {
                        //   try {
                        //     // Extract the raw JSON array string between the brackets
                        //     const startIdx = textChunk.indexOf('[REF_ID:') + 8;
                        //     const endIdx = textChunk.lastIndexOf(']');
                        //     const jsonArrayString = textChunk.substring(startIdx, endIdx).trim();

                        //     const parsedIDs = JSON.parse(jsonArrayString);
                        //     if (Array.isArray(parsedIDs)) {
                        //       console.log('🎯 Active Reference IDs changed to:', parsedIDs);
                        //       setActiveReferences(parsedIDs);
                        //     }
                        //   } catch (e) {
                        //     // Handle cases where the text chunk is split across network packets
                        //     console.warn('Reference tag parsing skipped for incomplete chunk segment.');
                        //   }
                        // }
                        }


                        // 🛠️ CATCH THE DRAW ON BOARD EVENT ACTION
                        // else if (packet.event === 'drawOnBoard') {
                        //   console.log('📥 Received new board vector graphics chunk.');

                        //   // 1. Pop up the sliding board view automatically from the bottom
                        //   setIsBoardOpen(true);

                        //   // 2. Append the new chunk to the state list array (PRESERVES EXISTING CONTENT)
                        //   setBoardDrawingsList((prevList) => [...prevList.filter(d => d.id != packet.drawingId), {id: packet.drawingId, code: packet.data}]);
                        // }
                        else if (packet.event === 'startTutorial') {

                        // 1. Pop up the sliding board view automatically from the bottom
                        setIsBoardOpen(true);

                        // 2. Append the new chunk to the state list array (PRESERVES EXISTING CONTENT)
                        console.log(packet)
                        setBoardDrawingsList((prevList) => [...prevList.filter(d => d.id != packet.tutorialId), {id: packet.tutorialId, ...packet.data, currentIndex: 0}]);
                        }
                        else if (packet.event === 'showTutorialStep') {

                        // 1. Pop up the sliding board view automatically from the bottom
                        setIsBoardOpen(true);

                        // 2. Append the new chunk to the state list array (PRESERVES EXISTING CONTENT)
                        console.log(packet)

                        setBoardDrawingsList(prevList =>prevList.map(item =>
                        item.id === packet.tutorialId || true
                                ? { ...item, currentIndex: packet.stepNumber - 1 }
                                : item
                        ))


                        console.log(boardDrawingsList.values)
                        }

                        */
                  else if (packet.event === 'showLaser') {

                        showLaser(undefined, {wordsIds: packet.wordsIds})

                      }
                      else if (packet.event === 'goToPage') {

                        console.log(packet)
                        goToPage(packet.pageNumber)

                      }
                      else if (packet.event === 'openTutorial') {

                        openTutorial(packet.tutorialId)
                      }
                      else if (packet.event === 'changeTutorialStep') {

                        changeTutorialStep(packet.tutorialId, packet.stepNumber)
                      }
                      else if (packet.event === 'ai-agent-status') {

                        setAiAgentStatus(packet.status)
                      }
                      else if (packet.event === 'ai-task') {
                        handleAiTask({ task: packet.task, pageIndex: packet.pageIndex, status: packet.status, taskUid: typeof packet.taskUid === 'string' ? packet.taskUid : undefined })
                      }

                }

                socket.onclose = () => {
                        isConnected = false
                        setConnected(false)
                        _onDisconnected?.()
                        scheduleReconnect()
                };

                socket.onerror = () => {
                        // The browser always follows a WebSocket error with a close event,
                        // which is where reconnection is actually scheduled — this is just
                        // for visibility. A warning, not an error: an app reload drops the socket mid-connection and it
                        // reconnects by itself; logged as an error, the phone showed it as one (2026-12-01).
                        console.warn('[socket] connection error')
                };
        }

        connect()

        return _socket
}

// An SVG layer ('writeOnBook') read as the browser's parser would give its
// outer <svg>: its attributes, and the markup inside it.
function parseSvgLayer(svg: string): { getAttribute: (name: string) => string | null; innerHTML: string } | undefined {
        const open = svg.match(/<svg\b([^>]*)>/i)
        const close = svg.toLowerCase().lastIndexOf('</svg>')
        if (!open || open.index === undefined || close < 0) return undefined
        const attributes = new Map<string, string>()
        for (const [, name, double, single] of open[1].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
                attributes.set(name, double ?? single ?? '')
        }
        return {
                getAttribute: name => attributes.get(name) ?? null,
                innerHTML: svg.slice(open.index + open[0].length, close),
        }
}
