import { getViewContext } from '../lib/viewContext'
import { _socket } from '../socket';
import type { AiAgentStatus, BoardData, BoardLines, Message, StepId } from '../types/book';
import { markVadEvent } from '../lib/vadDiagnostics';
import { onThinkingStarted } from '../lib/aiThinking';
import { coreSettings } from '../config';
import type { DocumentLang } from '../lang';

// The companion's side of the open book and its answer, for every platform:
// the laser and spotlight, the board, the current book and page, and the
// messages that ask it something (the socket carries them, ../socket).

// const pagesCache: {[key: string]: {
//         basic: PageBasic
//         full: Page
// }} = {}

// export async function getBook(id: string): Promise<BookM> {

//         const response = await fetch(`${HOST}/book/${id}`);
                
//         // 2. Check if the HTTP status code is ok (200-299)
//         if (!response.ok) {
//                 throw new Error(`HTTP error! status: ${response.status}`);
//         }
        
//         // 3. Parse JSON data and update state
//         const result = await response.json();

//         result.pages.forEach(p => {
//                 pagesCache[p.pageNumber] = {
//                         basic: p,
//                         full: p
//                 }
//         })

//         return result

// }

// export async function getPage(id: string): Promise<Page> {

//         return pagesCache[id].full
// }

// `wordsIds`: the words (or parts) the laser points at; left out, they stay
// as they are. `spotlight`: the id of the part being discussed, lit up as a
// whole (the spotlight: the laser points at words, the spotlight at the part
// they're in), drawn under the laser's marks; null clears it, left out it stays.
export type ShowLaserData = {wordsIds?: string[]; spotlight?: string | null}
export type WriteOnTextbookData = {innerHtml: string, x: number, y: number, width?: number, height?: number, viewBox: string}

// `replay`: from a step played again from the chat (the panel checks its
// page itself); otherwise from the live answer, shown only on the page its
// question was asked on (see onAnswerPage).
export async function showLaser(pageNumber: string | undefined, data: ShowLaserData, { replay = false } = {}) {
 
        if(!pageNumber) {
                pageNumber = _currentPageForLaser
                // Kept for a page that becomes the current one meanwhile.
                if (data.wordsIds !== undefined) _laserNow.wordsIds = data.wordsIds
                if (data.spotlight !== undefined) _laserNow.spotlight = data.spotlight
                _laserNowReplay = replay
        }
        // The live answer's, on another page than its own: nothing shows
        // (its words and part aren't on this page); kept for going back.
        if (!replay && !onAnswerPage()) data = { wordsIds: [], spotlight: null }
        if(pageNumber) _onLaserZonesUpdated[pageNumber]?.(data)
        _laserListeners.forEach(listener => listener(data))
}

// What the laser and spotlight are showing now (on the current page): they
// change only as the lines do, so a page that becomes the current one
// meanwhile (the user went to the step's page as it played) would show
// nothing until the next change; it's given them as it does (see
// onLaserZonesUpdated).
const _laserNow: { wordsIds: string[]; spotlight: string | null } = { wordsIds: [], spotlight: null }
// Whether that came from a step played again (else the live answer).
let _laserNowReplay = false

// The page the live answer is about: the one open when its question was
// asked (a new question starting, see lib/aiThinking). Its laser and
// spotlight show only there: turning the page while it plays, they went to
// the new page, pointing at the wrong place; going back shows them again.
// Asked outside the reader, there's no page to keep to.
let _answerPage: { bookUid: string; pageIndex: number | undefined } | undefined
onThinkingStarted(() => {
        _answerPage = _currentBookUid ? { bookUid: _currentBookUid, pageIndex: _currentPageIndex } : undefined
})
// The live answer's page (above), for its steps as they stream in (a step
// picked from the chat offers to go to its page, as a saved one's).
export function getAnswerPage() {
        return _answerPage
}
function onAnswerPage() {
        return !_answerPage || (_answerPage.bookUid === _currentBookUid && _answerPage.pageIndex === _currentPageIndex)
}

// Anyone who wants to know when the laser points somewhere (e.g. the tutor
// panel, to move out of the way). Returns the unsubscribe.
// `replayed`: what was already showing, given to a page that has just become
// the current one (see onLaserZonesUpdated).
const _laserListeners = new Set<(data: ShowLaserData, replayed?: boolean) => void>()
export function onLaserShown(listener: (data: ShowLaserData, replayed?: boolean) => void) {
        _laserListeners.add(listener)
        return () => { _laserListeners.delete(listener) }
}
export async function goToPage(pageNumber: string) {
 
        _delegate?.goToPage(pageNumber)

}
// To the open book's page at this position (see getCurrentPageIndex).
export function goToPageIndex(pageIndex: number) {
        _delegate?.goToPageIndex(pageIndex)
}
export async function openTutorial(tutorialId: string) {
        _delegate?.openTutorial(tutorialId)
}
export async function changeTutorialStep(tutorialId: string, stepNumber: number) {
        console.log(`[delegate] changing tutorial to step ${stepNumber}`)
        _delegate?.changeTutrialStep(tutorialId, stepNumber)
}
// A text-only line, reached in the answer: its text in the companion's bubble, as options are.
export function showText(text: string, lang?: 'ar' | 'en') {
        _tutorDelegate?.showText(text, lang)
}

export async function showOptions(options: {content: string}[]) {
        console.log(`[delegate] showOptions ${JSON.stringify(options)}`)
        _tutorDelegate?.showOptions(options)
}
// The closed caption for the stream being heard (undefined clears it).
// `lang`: the language it's in (for its direction).
// With the step and the line it is (their ids the same live and saved: the chat finds the step and the line playing
// by them; the saved line's text is what's said, not always the caption's).
export function showCaption(text: string | undefined, lang?: 'ar' | 'en', stepId?: string, lineId?: string) {
        _tutorDelegate?.showCaption(text, lang, stepId, lineId)
}
export async function setAiAgentStatus(status: AiAgentStatus) {
        markVadEvent(`AI status: ${status}`)
        _tutorDelegate?.setAiAgentStatus(status)
}

let _onLaserZonesUpdated: {[key: string]: Function | undefined} = {}
let _currentPageForLaser: string | undefined = undefined
export function onLaserZonesUpdated(pageNumber: string, handler: (data: ShowLaserData) => void) {
        _onLaserZonesUpdated[pageNumber] = handler
        // The current page (just become it): what's showing now, if anything.
        if (pageNumber === _currentPageForLaser && (_laserNow.spotlight || _laserNow.wordsIds.length)
                && (_laserNowReplay || onAnswerPage())) {
                const now = { wordsIds: [..._laserNow.wordsIds], spotlight: _laserNow.spotlight }
                handler(now)
                _laserListeners.forEach(listener => listener(now, true))
        }
}

let _onTeacherWritingsUpdated: {[key: string]: {
        handler: Function | undefined, writings: WriteOnTextbookData[]
}} = {}
export function onTeacherWritingsUpdated(pageNumber: string, handler: (writings: WriteOnTextbookData[]) => void) {
        _onTeacherWritingsUpdated[pageNumber] = {handler, writings: []}
}

// The board belongs to the tutor panel, which is shown across the app, so
// there's one handler rather than one per book page.
let _onBoardContentUpdated: ((content: BoardData, stepId: StepId | undefined) => void) | undefined
export function onBoardContentUpdated(handler: ((content: BoardData, stepId: StepId | undefined) => void) | undefined) {
        _onBoardContentUpdated = handler
}

// The line of `stepId` being heard, for its board (see BoardLines).
let _onBoardLineChanged: ((stepId: StepId | undefined, lines: BoardLines) => void) | undefined
export function onBoardLineChanged(handler: ((stepId: StepId | undefined, lines: BoardLines) => void) | undefined) {
        _onBoardLineChanged = handler
}
export function showBoardLine(stepId: StepId | undefined, lines: BoardLines) {
        _onBoardLineChanged?.(stepId, lines)
}

// The board taken away: an answer asked without the board (no step on its
// question) starts on an empty board until a step of its own writes one.
let _onBoardCleared: (() => void) | undefined
export function onBoardCleared(handler: (() => void) | undefined) {
        _onBoardCleared = handler
}
export function clearBoard() {
        _onBoardCleared?.()
}

// Kept in sync by BookProvider (see api/book/provider.tsx) whenever the
// active book/page changes, so plain modules outside React — sendText,
// clarifyPart, mic3.ts's websocket messages — can read the real current
// values instead of guessing. Both are undefined outside the book reader: the
// tutor can be asked from anywhere, and the messages then just omit them.
let _currentBookUid: string | undefined
let _currentPageIndex: number | undefined
// The open page itself: its uid, and its analysis task's (none until it's
// been analysed), for the tutor panel (its knowledge tab offers to analyse
// a page that hasn't been).
export type CurrentPage = { uid: string; analysisTaskUid: string | undefined }
let _currentPage: CurrentPage | undefined
// The direction the open book reads in (bookDirection), for the panel's
// knowledge tab, laid out as the book whatever the session's language.
let _currentBookDirection: 'rtl' | 'ltr' | undefined
export function setCurrentContext(bookUid: string | undefined, pageIndex: number | undefined, page?: CurrentPage, bookDir?: 'rtl' | 'ltr') {
        _currentBookUid = bookUid
        _currentPageIndex = pageIndex
        _currentBookDirection = bookUid === undefined ? undefined : bookDir
        if (page?.uid !== _currentPage?.uid || page?.analysisTaskUid !== _currentPage?.analysisTaskUid) _currentPage = page
        // Left the reader: stop routing laser/writings to its last page.
        if (bookUid === undefined) _currentPageForLaser = undefined
        _contextListeners.forEach(listener => listener())
}
// For React outside the reader (the tutor panel, with useSyncExternalStore):
// told whenever the open book or page changes. Returns the unsubscribe.
const _contextListeners = new Set<() => void>()
export function subscribeCurrentContext(listener: () => void) {
        _contextListeners.add(listener)
        return () => { _contextListeners.delete(listener) }
}
export function getCurrentBookUid() {
        return _currentBookUid
}
export function getCurrentPageIndex() {
        return _currentPageIndex
}
export function getCurrentPage() {
        return _currentPage
}
export function getCurrentBookDirection() {
        return _currentBookDirection
}
// A page analysed from the panel: the reader takes its analysis task (so the
// page loads its analysis); nothing outside the reader.
export function pageAnalyzed(pageIndex: number, analysisTaskUid: string) {
        _delegate?.pageAnalyzed(pageIndex, analysisTaskUid)
}
// The language the user is seeing: the book's in the reader, the app's
// elsewhere. Sent with every message so the tutor answers in it.
export function getCurrentLanguage(): DocumentLang {
        return coreSettings().documentLang()
}

export async function setCurrentPageNumber(pageNumber: string) {
        _currentPageForLaser = pageNumber

        // const response = await fetch(`${HOST}/book/math-05-1/current-page/${pageNumber}`, {'method': "POST"});
                
        // const bookId = getCurrentBookId()
        // const websocket = _socket.getSocket()

        // websocket.send(JSON.stringify({
        //         event: 'json',
        //         data: JSON.stringify({
        //                 bookId,
        //                 pageNumber,
        //         })
        // }));
        
}

export async function sendText(text: string) {
        _socket.send({
                event: 'json',
                currentBookUid: _currentBookUid,
                currentPageIndex: _currentPageIndex,
                language: getCurrentLanguage(),
                ...getViewContext(),
                data: JSON.stringify({
                        text,
                })
        });

        _tutorDelegate?.addMessage({
                type: "user",
                data: {}
        })
        
}
// A tap on a button on the board ('board-element-clicked'): a new request,
// as typed text is, about the step whose board it's on (`stepId`, not the
// step playing) and the button (`boardElementId`; `text`, what it says).
export async function sendBoardElementClick({ boardElementId, stepId, text }: { boardElementId: string; stepId: StepId | undefined; text?: string }) {
        _socket.send({
                event: 'board-element-clicked',
                boardElementId,
                ...(stepId !== undefined ? { stepId: String(stepId) } : {}),
                currentBookUid: _currentBookUid,
                currentPageIndex: _currentPageIndex,
                language: getCurrentLanguage(),
                ...getViewContext(),
                data: JSON.stringify({
                        boardElementId,
                        ...(text ? { text } : {}),
                })
        });

        _tutorDelegate?.addMessage({
                type: "user",
                data: {}
        })
}

// Tells the backend the user cancelled the answer in progress.
export async function cancelAnswer() {
        _socket.send({
                event: 'cancel',
                currentBookUid: _currentBookUid,
                currentPageIndex: _currentPageIndex,
                language: getCurrentLanguage(),
                ...getViewContext(),
        });
}

// Tell the backend the user paused / resumed the answer that's playing.
export async function pauseAnswer() {
        _socket.send({
                event: 'pause',
                currentBookUid: _currentBookUid,
                currentPageIndex: _currentPageIndex,
                language: getCurrentLanguage(),
                ...getViewContext(),
        });
}

export async function resumeAnswer() {
        _socket.send({
                event: 'resume',
                currentBookUid: _currentBookUid,
                currentPageIndex: _currentPageIndex,
                language: getCurrentLanguage(),
                ...getViewContext(),
        });
}

// What the user asks about a part of the page (from its marker's menu), as
// the message's action: explain it, solve it (a question), or show options
// for its answer (a question).
export type PartAction = 'clarify-part' | 'solve' | 'show-options'

export async function clarifyPart(partId: string, action: PartAction = 'clarify-part') {
        _socket.send({
                event: 'json',
                currentBookUid: _currentBookUid,
                currentPageIndex: _currentPageIndex,
                language: getCurrentLanguage(),
                ...getViewContext(),
                data: JSON.stringify({
                        action,
                        partId,
                })
        });
        
        _tutorDelegate?.addMessage({
                type: "user",
                data: {}
        })
}

// Asks the tutor to explain a knowledge item, any type (from the reader's
// knowledge tab, or an item opened on a subject page), as the part markers
// do a part.
import type { KnowledgeExplain } from './knowledgeItem'
export type { KnowledgeExplain }

// An item: 'explain-knowledge-item' with its knowledgeItemUid; a topic:
// 'explain-knowledge-topic' with its knowledgeTopicUid.
export async function explainKnowledge(item: KnowledgeExplain) {
        const data = 'knowledgeItemUid' in item
                ? { action: 'explain-knowledge-item', knowledgeItemUid: item.knowledgeItemUid }
                : { action: 'explain-knowledge-topic', knowledgeTopicUid: item.knowledgeTopicUid }
        _socket.send({
                event: 'json',
                currentBookUid: _currentBookUid,
                currentPageIndex: _currentPageIndex,
                language: getCurrentLanguage(),
                ...getViewContext(),
                data: JSON.stringify(data)
        });

        _tutorDelegate?.addMessage({
                type: "user",
                data: {}
        })
}

// A background job the backend reports progress on ('ai-task'), e.g.
// task 'page-analysis' for the page at `pageIndex` (its index in book.pages).
// ('stopped' is set here, when the user stops a task; the backend reports
// the other three.)
export type AiTask = {
        task: string
        pageIndex?: number
        status: 'started' | 'completed' | 'failed' | 'stopped'
        // The backend's task (e.g. a page's 'analyze-page' task), when it says.
        taskUid?: string
}

// Set by the book reader while it's open; book-only actions do nothing elsewhere.
export type BooksDelegate = {
        goToPage: (pageNumber: string) => void
        // The open book's page at this position (as getCurrentPageIndex).
        goToPageIndex: (pageIndex: number) => void
        openTutorial: (tutorialId: string) => void
        changeTutrialStep: (tutorialId: string, stepNumber: number) => void
        onAiTask: (task: AiTask) => void
        // The page at this position has been analysed (see pageAnalyzed).
        pageAnalyzed: (pageIndex: number, analysisTaskUid: string) => void
}

// Goes to the open book (e.g. a page's scan) and to the tutor panel's task list.
export function handleAiTask(task: AiTask) {
        _delegate?.onAiTask(task)
        _tutorDelegate?.onAiTask(task)
}

// The user stopped a running task: tell the backend, and stop it here now
// rather than waiting to hear back.
export function stopAiTask(task: AiTask) {
        _socket.send({
                event: 'stop-task',
                task: task.task,
                pageIndex: task.pageIndex,
                currentBookUid: _currentBookUid,
                currentPageIndex: _currentPageIndex,
                language: getCurrentLanguage(),
                ...getViewContext(),
        })
        handleAiTask({ ...task, status: 'stopped' })
}
let _delegate: BooksDelegate | undefined
export async function setBooksDelegate(delegate: BooksDelegate | undefined) {
        _delegate = delegate
}

// Set by TutorProvider (see api/tutor/provider.tsx), which lives for the whole app.
export type TutorDelegate = {
        showOptions: (options: {content: string}[]) => void
        showText: (text: string, lang?: 'ar' | 'en') => void
        showCaption: (text: string | undefined, lang?: 'ar' | 'en', stepId?: string, lineId?: string) => void
        setAiAgentStatus: (status: AiAgentStatus) => void,
        addMessage: (msg: Message<any>) => void,
        onAiTask: (task: AiTask) => void,
}
let _tutorDelegate: TutorDelegate | undefined
export function setTutorDelegate(delegate: TutorDelegate | undefined) {
        _tutorDelegate = delegate
}


export async function writeOnTextbook(pageNumber: string | undefined, data: WriteOnTextbookData) {
 
        if(!pageNumber) {
                pageNumber = _currentPageForLaser
        }
        const page = pageNumber ? _onTeacherWritingsUpdated[pageNumber] : undefined
        if(page) {
                page.writings.push(data)
                page.handler?.(page.writings)
        }
}
// `stepId`: the lesson step the board belongs to, if any.
export async function writeOnBoard(data: BoardData, stepId?: StepId) {
        _onBoardContentUpdated?.(data, stepId)
}

// The lesson step a message is about, added to every socket message:
// 1. the step the user interrupted by voice: captured when their speech
//    started (playback then pauses) and kept for the whole utterance;
// 2. the step whose board shows in the step view (a step opened from the
//    chat), while it's open: what the user is looking at;
// 3. the step of the stream playing right now (not paused), so text typed
//    over it carries it too;
// 4. the step of the live board on screen.
// Undefined when none applies.
let _boardStepId: StepId | undefined
let _interruptedStepId: StepId | undefined
let _viewedStepId: StepId | undefined
let _playingStepId: (() => StepId | undefined) | undefined

// Kept in sync by TutorProvider: the step of the board on screen, while it's open.
export function setCurrentStepId(stepId: StepId | undefined) {
        _boardStepId = stepId
}
// Kept in sync by the panel: the step whose board the step view shows.
export function setViewedStepId(stepId: StepId | undefined) {
        _viewedStepId = stepId
}
// Set by mic3.ts for the length of a spoken interruption.
export function setInterruptedStepId(stepId: StepId | undefined) {
        _interruptedStepId = stepId
}
// Registered by mic3.ts: the step of the stream that's audible now, if any.
export function setPlayingStepIdSource(source: (() => StepId | undefined) | undefined) {
        _playingStepId = source
}
export function getCurrentStepId(): StepId | undefined {
        return _interruptedStepId ?? _viewedStepId ?? _playingStepId?.() ?? _boardStepId
}