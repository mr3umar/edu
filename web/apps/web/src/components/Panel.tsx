import { createPortal } from 'react-dom';
import React, { forwardRef, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ATTACH_WORDS, COMPANION_WORDS } from '@edu-ai/core/lib/companionWords';
import type { SailorIconName } from '@edu-ai/core/lib/sailorIcons';
import { SailorIcon } from './sailor/SailorIcon';
import { useAppStyle } from '../lib/appStyle';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import './Panel.css';
import { useTutor } from '../api/tutor/hook';
import { useDocumentLang } from '../lib/useDocumentLang';
import { lineDirection, textDirection } from '@edu-ai/core/lib/textDirection';
import { htmlText, inlineHtml } from '../lib/inlineHtml';
import { useAutoHeightTransition } from '../lib/useAutoHeightTransition';
import { useKeyboardInset } from '../lib/useKeyboardInset';
import { usePanelLayout, type PanelLayout as PanelLayoutTarget } from '../lib/usePanelLayout';
import { useCompanionSide } from '../lib/useCompanionSide';
import BoardView from './board/BoardView';
import CaptionText from './CaptionText';
import MathText from './MathText';
import AiTasks from './AiTasks';
import { useApp } from '../App';
import type { BoardLines, Message, MessageOptionsData, MessageTextData } from '../types/book';
import { getCurrentBookDirection, getCurrentBookUid, getCurrentPage, getCurrentPageIndex, goToPageIndex, sendBoardElementClick, sendText, subscribeCurrentContext } from '../api/books';
import { analyzePage, usePageAnalysis } from '../api/pageAnalysis';
import { useBoardFit } from '../lib/useBoardFit';
import { useKeepScroll } from '../lib/useKeepScroll';
import { createBrowserReplayAudio, setStepAudioMuted } from '../lib/stepAudio';
import { stepBoardAt, useStepReplay } from '@edu-ai/core/hooks/useStepReplay';
import { chatReplayOf, useChatStepPlay } from '@edu-ai/core/hooks/useChatStepPlay';
import { boardIconDrawing } from '@edu-ai/core/lib/boardTabIcon';
import { useWakeLock } from '../lib/useWakeLock';
import { BookOpen, Camera, ChevronDown, CircleHelp, NotebookPen, Search, X, Layers, Lightbulb, LoaderCircle, Play, Pause, Image as ImageIcon, Mic, Plus, RotateCcw, RotateCw, Volume2, VolumeX, WifiOff } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { requireConnection, useSocketConnected } from '../lib/connection';
import { onPanelChatRequest, onPanelKnowledgeRequest } from '../lib/panelRequest';
import { companionHeldBack, useCompanionResting, useCompanionThinking } from '@edu-ai/core/lib/companionRest';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { SpeedometerIcon } from './icons/SpeedIcons';
import { ChatIcon } from './icons/ChatIcon';
import AiDotMatrix from './AiDotMatrix';
import AiCharacter from './AiCharacter';
import { requestAiBlink } from '@edu-ai/core/lib/aiBlink';
import { playbackLayout } from '../lib/playbackLayout';
import { useIdleControls } from '@edu-ai/core/lib/useIdleControls';
import { panelCollapse } from '../lib/panelCollapse';
import { panelIconAction, panelIconControl } from '@edu-ai/core/lib/panelIcon';
import { swipeCloses, swipeOffset } from '@edu-ai/core/lib/swipeToClose';
import { expandOpensArea, panelStageStep, tabOnExpand } from '@edu-ai/core/lib/panelStages';
import { characterShapePath } from '@edu-ai/core/lib/characterShape';
import { iconMorph } from '../lib/iconMorph';
import { companionDeck } from '../lib/companionDeck';
import { panelLayout } from '../lib/panelLayout';
import { setPanelPopHandler } from '../lib/panelHistory';
import { PANEL_SPACE_CHANGE_EVENT, PANEL_SPACE_SHRINK_EVENT } from '../lib/panelSpace';
import { AI_ICON_STYLE } from '@edu-ai/core/config/aiIcon';
import ConversationHistory, { type HistoryStep } from './ConversationHistory';
import ConversationList from './ConversationList';
import ConversationHeader from './ConversationHeader';
import { tabId, tabPanelId } from '../lib/conversationTabs';
import ConversationFiles from './ConversationFiles';
import { getConversationUid, subscribeConversation } from '@edu-ai/core/api/conversation';
import { sendImageToCompanion } from '@edu-ai/core/api/uploadImage';
import { loadConversationImages, type ChatImage } from '@edu-ai/core/api/conversationImages';
import ImageViewer from './ImageViewer';
import { ImageSheetBody } from './ImageSheet';
import CameraDialog from './CameraDialog';
import { setPageToolsOpen, usePageToolsOpen } from '../lib/partsOverlay';
import PageTools from './PageTools';
import { ApiError, errorMessage } from '@edu-ai/core/api/rest/apiError';
import { showMessage } from './ui/message-dialog';
import { useSectionKnowledge } from '@edu-ai/core/api/bookDetails';
import { Sheet } from './h/Sheet';
import { KnowledgeHeader, KnowledgeViewToggle, PageKnowledgeList } from './PageKnowledge';
import { useItemsView } from '@edu-ai/core/lib/itemsView';
import { aiStatusPreview } from '../lib/aiStatusPreview';
import { useContentSearch } from '@edu-ai/core/hooks/useContentSearch';
import type { SearchHit } from '@edu-ai/core/api/search';
import { SEARCH_WORDS } from '@edu-ai/core/lib/searchWords';
import { NOTES_WORDS } from '@edu-ai/core/lib/notesWords';
import { KNOWLEDGE_WORDS } from '@edu-ai/core/lib/knowledgeWords';
import { practiceHere as practiceEntryHere } from '@edu-ai/core/lib/practiceHere';
import { SearchResults } from './SearchResults';
import { useViewContext } from '@edu-ai/core/lib/viewContext';
import { setImagesSheetOpen, setKnowledgeCardOpen, useImagesSheetOpen, useKnowledgeCardOpen } from '@edu-ai/core/lib/knowledgeCard';
import { openPracticeStart } from './h/practice/practiceStart';
import { topicLabel } from '@edu-ai/core/lib/learningNames';
import { BoardTabIcon } from './icons/BoardTabIcon';
import { usePanelFlow } from '@edu-ai/core/hooks/usePanelFlow';
import { useCompanionBubble } from '@edu-ai/core/lib/useCompanionBubble';
import { optionsPlace } from '../lib/optionsPlace';
import CompanionBubble from './CompanionBubble';
import { speedAt } from '@edu-ai/core/lib/playbackSpeeds';
import { stepLiveAnswer } from '@edu-ai/core/lib/audioStreamPlayer';

// Where a search looks (core's useContentSearch): the open book, or all of them.
type SearchScope = 'book' | 'books';

// How long after the panel last resized it's taken to have settled, for the
// room the reader leaves under its pages (see Panel).
const PANEL_SPACE_SETTLE_MS = 150;
// The room shrinking: told first (PANEL_SPACE_SHRINK_EVENT), then taken
// this long after, once the reader has scrolled back out of it.
const PANEL_SPACE_SHRINK_MS = 320;
// The floating panel's gap from the screen's bottom edge (Panel.css, `bottom`).
const PANEL_BOTTOM_GAP = 8;
// The deck's 40px tiles in the companion's face's shape (core's
// characterShape, the phone's too), for their clip (Panel.css --tile-shape).
const TILE_SHAPE = `path('${characterShapePath(40)}')`;
// How many steps back each view is from the live panel, for the browser's
// back (see Panel).
// How long a tab switch holds the panel's animations and transitions off.
const TAB_SWITCH_MS = 300;
// Room past the panel's edges for its shadow (the light theme's reaches
// about 70px below it), when the panel opens from the collapsed icon.
const SHADOW_ROOM = 80;

// The deck's clips (lib/companionDeck): the panel cut to the deck's pill (its
// icons' row), and open past its edges (SHADOW_ROOM, the corners as much
// rounder, so neither it nor its shadow is cut).
// (`dy`: the pill moved by that much, the open row's drop undone; `dx`
// sideways, the compact layout's row at the trailing side, deckShift.)
function deckClip(panel: Element, row: Element, dy = 0, dx = 0): string {
  const p = panel.getBoundingClientRect()
  const d = row.getBoundingClientRect()
  return `inset(${d.top + dy - p.top}px ${p.right - d.right - dx}px ${p.bottom - d.bottom - dy}px ${d.left + dx - p.left}px round ${d.height / 2}px)`
}
// The compact layout (lib/panelLayout): the open row at the panel's trailing
// side, the collapsed deck at the screen's centre; how far the row is from
// there (0 otherwise).
function deckShift(panel: Element, row: Element): number {
  if (!panel.classList.contains('compact-layout')) return 0
  const d = row.getBoundingClientRect()
  return window.innerWidth / 2 - (d.left + d.width / 2)
}
// How much lower the open row sits than the collapsed deck (Panel.css --deck-drop).
function deckDrop(panel: Element): number {
  return parseFloat(getComputedStyle(panel).getPropertyValue('--deck-drop')) || 0
}
function openClip(panel: Element): string {
  const radii = getComputedStyle(panel).borderRadius.split(' ').map(r => `${parseFloat(r) + SHADOW_ROOM}px`).join(' ')
  return `inset(-${SHADOW_ROOM}px round ${radii})`
}
// A computed box-shadow with each colour fully see-through (same shadows
// otherwise), to fade one in from. Computed colours come as rgb()/rgba(), or
// in their own space (oklch() etc.) with an optional `/ alpha`.
const transparentShadow = (shadow: string) => shadow
  .replace(/rgba?\(([^)]+)\)/g, (_, rgb: string) => `rgba(${rgb.split(',').slice(0, 3).join(',')}, 0)`)
  .replace(/\b(oklch|oklab|lab|lch|color)\(([^)/]*?)(\s*\/\s*[^)]+)?\)/g, '$1($2 / 0)');




type Props = {
  // messages: Message<any>[];
};

const Panel = forwardRef<
  HTMLDivElement,
  Props
>(
  (
    {
      // messages
    },
    // (Not passed on: nothing uses it.)
    _ref
  ) => {


    const { isBoardOpen, setIsBoardHidden, boardContent, boardStepId, boardLines, boardWrites, captionText, captionStepId, captionLineId, captionLang, aiTasks, stopAiTask, dismissAiTask, messages, aiStatus, micStarting, startMic, stopMic, cancelRequest, pauseRequest, resumeRequest, resetTutor } = useTutor()
    const { mic, playback, micStatus } = useApp()

    // Follows the page: the book's language in the reader, the UI language elsewhere.
    const isEnglish = useDocumentLang() === "en"
    // The page's analysis tools, in a bar at the screen's side (PageTools).
    const pageToolsOpen = usePageToolsOpen()

    // Tapping the speed button steps through core's speeds (shared with the
    // mobile app), starting again after the last.
    const { speed, next: nextSpeed } = speedAt(playback.rate)
    const speedLabel = isEnglish ? `Playback speed: ${speed.en}` : `سرعة التشغيل: ${speed.ar}`

    const cycleRate = () => {
      mic?.setPlaybackRate(nextSpeed.rate)
    }

    // What's typed lives in the field itself (PanelTextField), not here: as state here, each keystroke re-rendered the
    // whole panel and its conversation, and typing lagged (the user, 2026-12-01). Search reads it from its own small
    // store (searchText), in its own component (PanelSearch), so typing a search doesn't re-render the panel either.

    // Attaching a file to the conversation, from the + in the input. Only
    // images for now; the menu has room for more kinds.
    const imageInputRef = useRef<HTMLInputElement>(null);
    // Taking a photo: phones and tablets open their own camera app from a
    // file input (`capture`); elsewhere that would only open the file picker,
    // so the camera opens in a dialog instead.
    const cameraInputRef = useRef<HTMLInputElement>(null);
    const [cameraOpen, setCameraOpen] = useState(false);
    const takePhoto = () => {
      if (window.matchMedia('(pointer: coarse)').matches) cameraInputRef.current?.click()
      else setCameraOpen(true)
    }
    // How far the upload has got (0–1), while one is going.
    const [uploadProgress, setUploadProgress] = useState<number>();
    const uploading = uploadProgress !== undefined;

    // The conversation's images, at the one being shown: in the docked sheet
    // (the knowledge's place; opening it closes that one: core's
    // lib/knowledgeCard, the user's call 2026-11-16), or with the panel a
    // column beside the page, the viewer over the page. The panel itself is
    // left as it is.
    const [viewer, setViewer] = useState<{ images: ChatImage[]; index: number }>();
    const imagesSheetOpen = useImagesSheetOpen()
    const openImages = (images: ChatImage[], index: number) => {
      setViewer({ images, index })
      setImagesSheetOpen(true)
    }
    const closeImages = () => {
      setImagesSheetOpen(false)
      setViewer(undefined)
    }
    // Nothing left to show (an upload that failed): the dock is given up.
    useEffect(() => {
      if (!viewer) setImagesSheetOpen(false)
    }, [viewer])

    // An image picked to upload shows straight away, from the device, until
    // it's uploaded (see uploadImage); its local url is freed once it's
    // no longer in the viewer.
    const localImageUrl = useRef<string | undefined>(undefined);
    useEffect(() => {
      const url = localImageUrl.current
      if (url && !viewer?.images.some(image => image.url === url)) {
        URL.revokeObjectURL(url)
        localImageUrl.current = undefined
      }
    }, [viewer])

    const uploadImage = async (file: File) => {
      const lang = isEnglish ? 'en' : 'ar'
      if (!file.type.startsWith('image/')) {
        void showMessage({
          tone: 'warning',
          title: isEnglish ? "That isn't an image" : 'هذا الملف ليس صورة',
          description: isEnglish ? 'Choose a photo or picture file.' : 'اختر ملف صورة.',
          actions: [{ id: 'close', label: isEnglish ? 'Close' : 'إغلاق', variant: 'secondary' }],
        })
        return
      }
      const localUrl = URL.createObjectURL(file)
      const local: ChatImage = { key: `local:${localUrl}`, url: localUrl }
      localImageUrl.current = localUrl
      openImages([local], 0)
      // Sent as core sends it (shared with the mobile app): a new question
      // once it's in; a failure asks whether to try again.
      const sent = await sendImageToCompanion({
        file,
        language: lang,
        onProgress: setUploadProgress,
        askRetry: async err => {
          // It wasn't sent, so it isn't in the conversation to show.
          setViewer(current => (current?.images.includes(local) ? undefined : current))
          const choice = await showMessage({
            tone: 'warning',
            title: isEnglish ? "Couldn't upload the image" : 'تعذّر رفع الصورة',
            description: errorMessage(err, lang),
            actions: [
              { id: 'close', label: isEnglish ? 'Close' : 'إغلاق', variant: 'secondary' },
              { id: 'retry', label: isEnglish ? 'Try again' : 'حاول مرة أخرى' },
            ],
          })
          if (choice === 'retry') openImages([local], 0)
          return choice === 'retry'
        },
      })
      setUploadProgress(undefined)
      if (!sent) return
      const { uploadUid, conversationUid } = sent
      // Once it's in, the conversation's other images come before it, so the
      // arrows go back through them. It keeps showing from the device (no
      // reload), and only if it's still what the viewer shows.
      void loadConversationImages(conversationUid)
        .then(images => {
          const earlier = images.filter(image => image.uploadUid !== uploadUid)
          setViewer(current => current && current.images.length === 1 && current.images[0] === local
            ? { images: [...earlier, { ...local, uploadUid }], index: earlier.length }
            : current)
        })
        .catch(() => {
          // Just this image, then.
        })
    }

    // Offline, nothing can be asked: the input is disabled and the AI icon
    // says so (tapping it explains why).
    const connected = useSocketConnected()




    // const [showMain, setShowMain] = useState(messages.length > 0);
    const lastMsg: Message<MessageOptionsData> | undefined = messages.length > 0 ? messages[messages.length - 1] : undefined

    // Closed captions: the text of the stream being heard, shown in the main
    // area (under the board) while the tutor is muted, to read instead; the
    // mute button is their only switch for now (no CC button, see the bar).
    // Declared here, set with mute (below).
    const [muted, setMuted] = useState(false);
    const ccEnabled = muted;
    const showCaption = ccEnabled && !!captionText;
    // The live answer while it plays (or is paused): the line being spoken and
    // where its board is, for the chat to show it on its step (see
    // ConversationHistory `playing`).
    const liveAnswerPlaying = useMemo(
      () => ((aiStatus === 'speaking' || aiStatus === 'paused') && captionText ? { caption: captionText, stepId: captionStepId, lineId: captionLineId, boardLines } : undefined),
      [aiStatus, captionText, captionStepId, captionLineId, boardLines],
    );

    // The tutor's voice muted (off at the start of each visit, not saved). The
    // answer still plays in time, silently, so its captions show while muted
    // (`ccEnabled`, above), and go with unmuting.
    const mutedRef = useRef(muted);
    mutedRef.current = muted;

    const showOptionsMessage = messages.length > 0 && lastMsg?.type == "options";
    const showTasks = aiTasks.length > 0;
    // Where answer options (and captions) go, on trial (lib/optionsPlace):
    // the companion's bubble over its icon, unless the board's place is picked.
    const bubbleOn = (optionsPlace.use() ?? 'bubble') === 'bubble';

    // On trial (see lib/panelCollapse): below the bar, just the AI icon.
    // Starts there; anything opening the panel (below) leaves it.
    const collapseOn = panelCollapse.use() === 'on';
    // How the icon and the bar go into each other (trial, see lib/iconMorph).
    const morphOn = iconMorph.use() === 'morph';
    // The companion's deck (Design lab, lib/companionDeck): the icons stay put
    // as the panel opens round them and closes back to them.
    // (The default; the corner a Design lab option.)
    const deckOn = companionDeck.use() !== 'off';
    // The compact layout (Design lab "Panel layout", lib/panelLayout): with
    // the deck, never the bar alone; the bar's controls in the deck's row.
    // (The default since 2026-11-20; the bar a Design lab option.)
    const compactOn = deckOn && panelLayout.use() !== 'bar';
    const [isCollapsed, setIsCollapsed] = useState(true);

    // The conversation's steps in order (from the chat), for Previous/Next.
    const [chatSteps, setChatSteps] = useState<HistoryStep[]>([]);
    const conversationUid = useSyncExternalStore(subscribeConversation, getConversationUid);
    const openBookUid = useSyncExternalStore(subscribeCurrentContext, getCurrentBookUid);
    const openPageIndex = useSyncExternalStore(subscribeCurrentContext, getCurrentPageIndex);
    // What the panel shows and how that moves (core's, shared with the
    // mobile app): its tabs, the live answer or a step of the conversation,
    // its area shown or hidden, options in the board's place.
    // Beside the page (core's rule: in the reader from 1024 wide, the phone's
    // tablet in landscape): a column, always open (core's pinnedOpen: a
    // tab's icon only switches, nothing hides it), never collapsed.
    const side = useCompanionSide()
    // The column gone: by leaving the reader, straight to the corner icon
    // (as the phone's; the bar would cover the next page); by the window
    // narrowing in the reader, the bar (the area closed, core's flow).
    const [wasSide, setWasSide] = useState(side)
    if (wasSide !== side) {
      setWasSide(side)
      if (!side && !window.location.pathname.startsWith('/book/')) setIsCollapsed(true)
    }
    const flow = usePanelFlow({
      boardContent, boardWrites, isBoardOpen,
      optionsShown: showOptionsMessage, optionsKey: messages.length,
      showMain: showTasks, captionUp: showCaption, captionsInBubble: false,   // (the bubble only for options: the user, 2026-11-20; captions in the panel)
      chatSteps, openBookUid, openPageIndex, resetTutor,
      pinnedOpen: side,
      optionsInBubble: bubbleOn,
      textShown: lastMsg?.type === 'text',
      // No conversation yet: the conversations tab opens on their list.
      hasConversation: !!conversationUid,
    })
    const {
      view, panelTab, conversationTab: tab, boardStep, isMinimized, areaOpen, panelDepth,
      optionsInSlot, optionsInBubble, captionInBubble, textInBubble, captionInMain, slotOpen, boardTabEmpty, inReader,
      historyLoadKey, filesLoadKey, listLoadKey,
      shownStep, shownBoardOwner, boardOwner, stepById, stepPage, stepOnOtherPage,
      stepIndex, previousStep, nextStep,
      setIsMinimized, setBoardStep,
      selectPanelTab, selectConversationTab: selectTab, showLive, openHistoryStep,
      showAllConversations, startNewConversation,
    } = flow
    // (For what lands later: the compact panel's collapse.)
    const areaOpenRef = useRef(areaOpen)
    areaOpenRef.current = areaOpen
    // On trial (Design lab): the knowledge in a card above the panel, toggled
    // by its button there, instead of a tab.
    // The trial on (everywhere: the companion and search side by side over
    // the panel); its knowledge parts only in the reader.
    const pairOn = true
    const knowledgeAbove = inReader
    // What the card above shows: the knowledge, or search (empty for now);
    // its button again closes it.
    // The knowledge card (toggled from the reader's bar: lib/knowledgeCard),
    // and the bar's mode: talking to the companion, or searching (its button
    // beside the companion's icon; the active one the larger).
    const cardOpen = useKnowledgeCardOpen()
    // The main area: captions there (the live board showing, or the bubble
    // not on trial) and the companion's tasks.
    const showMain = captionInMain || showTasks
    const boardSteps = chatSteps
    // Opened on the conversation from elsewhere (home's companion banner).
    const openChatView = flow.openConversationView
    useEffect(() => onPanelChatRequest(() => openChatView('chat')), [openChatView])
    // The knowledge above (the trial): not a tab then; on it, the first tab left.
    useEffect(() => {
      if (knowledgeAbove && panelTab === 'knowledge') flow.setPanelTab('chats')
    }, [knowledgeAbove, panelTab, flow.setPanelTab])
    // A topic's link opened the reader at it: the knowledge tab, open (not
    // closed if it already is).
    const knowledgeOpen = panelTab === 'knowledge' && areaOpen
    const knowledgeOpenRef = useRef(knowledgeOpen)
    knowledgeOpenRef.current = knowledgeOpen
    const selectPanelTabRef = useRef(selectPanelTab)
    selectPanelTabRef.current = selectPanelTab
    const knowledgeAboveRef = useRef(knowledgeAbove)
    knowledgeAboveRef.current = knowledgeAbove
    useEffect(() => onPanelKnowledgeRequest(() => {
      // The knowledge's docked sheet (never the panel's old tab).
      setKnowledgeCardOpen(true)
    }), [])
    const openConversation = (uid: string) => flow.openConversation(uid, conversationUid)

    // A step's recorded audio, played from the step view's play button
    // (pausing the live answer first), at the app's playback speed: core's
    // useStepReplay (shared with the mobile app) through one <audio> element.
    // Or a step played in place in the chat, from its board's play button
    // (core's useChatStepPlay), while the chat shows.
    const chatPlay = useChatStepPlay(view === 'conversation' && tab === 'chat' && areaOpen);
    const stepAudioLines = view === 'step' ? (boardStep?.audio?.length ? boardStep.audio : undefined) : chatPlay.lines;
    const replayAudio = useMemo(() => createBrowserReplayAudio(), []);
    const stepReplay = useStepReplay(replayAudio, {
      lines: stepAudioLines,
      // (A step played in the chat: no spotlight, its page may not be the one open.)
      onItsPage: view === 'step' && !stepOnOtherPage,
      rate: playback.rate,
      busy: aiStatus === 'thinking' || aiStatus === 'speaking',
      nextStepWithAudio: flow.nextStepWithAudio,
      openStep: setBoardStep,
      beforePlay: () => { if (aiStatus === 'speaking') void pauseRequest() },
      onError: reason => {
        const lang = isEnglish ? 'en' : 'ar';
        void showMessage({
          tone: 'warning',
          title: isEnglish ? "Couldn't play this step" : 'تعذّر تشغيل هذه الخطوة',
          description: reason instanceof ApiError
            ? errorMessage(reason, lang)
            : (isEnglish ? "Its audio couldn't be played. Try again in a moment." : 'تعذّر تشغيل الصوت. حاول مرة أخرى بعد قليل.'),
        });
      },
    });
    const { playing: stepPlaying, loading: stepAudioLoading, starting: stepStarting, line: stepLine, getProgress: getStepProgress } = stepReplay;
    const toggleStepAudio = stepReplay.toggle;
    // A step just picked in the chat: plays once the replay has its lines.
    useEffect(() => {
      chatPlay.start(stepReplay.toggle);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [chatPlay.step?.key]);

    // A step of an earlier answer playing from the step view: the tutor is
    // speaking, as far as the icon shows.
    useWakeLock(stepPlaying)
    // A practice being prepared: thinking, while otherwise ready (core's,
    // paced there; the phone's AiIcon the same).
    const companionThinking = useCompanionThinking()
    const iconStatus = !connected ? "offline" : stepPlaying ? "speaking" : companionThinking && aiStatus === 'ready' ? 'thinking' : aiStatus
    // Development only (Design lab, "Companion icon states"): the icon held in
    // one state, to look at each.
    const previewPick = aiStatusPreview.use()
    const previewStatus = import.meta.env.DEV && previewPick && previewPick !== 'live' ? previewPick : undefined
    // Eyes closed while the learner works a practice out alone (core's).
    const companionResting = useCompanionResting()

    // The AI icon acts only while there's an answer: cancel it while it's
    // coming, pause it while it plays, resume it while paused.
    const aiAction =
      !connected ? () => { requireConnection() }
      // Speaking a replayed step: pauses it, as it would the live answer.
      : stepPlaying ? stepReplay.pause
      : aiStatus === "thinking" ? cancelRequest
      : aiStatus === "speaking" ? pauseRequest
      : aiStatus === "paused" ? resumeRequest
      : undefined
    // (Its words name the companion: core's COMPANION_WORDS, shared with the mobile app.)
    const aiLabel = COMPANION_WORDS[isEnglish ? 'en' : 'ar'].status[iconStatus]
    const micLabel = micStatus
      ? (isEnglish ? 'Turn mic off' : 'إيقاف الميكروفون')
      : (isEnglish ? 'Turn mic on' : 'تشغيل الميكروفون')

    // Switching tabs is a cut: for a moment, nothing in the panel animates
    // or transitions (the caption unfolding under the board, the
    // conversation's header fading in, the dividers...), see Panel.css.
    useLayoutEffect(() => {
      const panel = panelRef.current
      if (!panel) return
      panel.setAttribute('data-switching', '')
      const timer = setTimeout(() => panel.removeAttribute('data-switching'), TAB_SWITCH_MS)
      return () => {
        clearTimeout(timer)
        panel.removeAttribute('data-switching')
      }
    }, [panelTab])
    // The browser's back (the gesture, Android's back button) steps back
    // through the panel's views as its own back buttons do: from the step
    // view to the conversation, from there to all conversations, and from
    // the list to the live panel; from the live panel it leaves the page as
    // usual. One history entry per level deeper (VIEW_DEPTH), pushed as a
    // view opens and taken off again when the panel's own buttons go back,
    // so the two stay in step. A real page change (a push) leaves them as
    // ordinary entries. The URL of an entry of ours is set to the current
    // one before the router sees it (a capturing listener runs first), as
    // paging through the book replaces the URL only on the top entry.
    const pushedDepth = useRef(0)
    const ignorePops = useRef(0)
    const latestHref = useRef(window.location.href)
    const location = useLocation()
    const navigationType = useNavigationType()
    useEffect(() => {
      latestHref.current = window.location.href
      if (navigationType === 'PUSH') pushedDepth.current = 0
    }, [location.key])
    const goBackInPanel = useRef<() => void>(() => {})
    // Within the tab first (a conversation back to the list), then the area
    // hides; never to another tab.
    goBackInPanel.current = flow.goBack
    useEffect(() => {
      const keepUrl = () => {
        if (window.location.href !== latestHref.current) {
          window.history.replaceState(window.history.state, '', latestHref.current)
        }
      }
      // True when the step is the panel's own: then the router doesn't see it
      // (see panelHistory), and the URL stays the current one.
      const onPop = (event: PopStateEvent) => {
        if (ignorePops.current > 0) {
          ignorePops.current -= 1
          keepUrl()
          return true
        }
        if (pushedDepth.current === 0) return false
        keepUrl()
        const arrived = (event.state as { panelDepth?: number } | null)?.panelDepth ?? 0
        // Forward into one of ours: undone, the view stays.
        if (arrived > pushedDepth.current) {
          ignorePops.current += 1
          window.history.go(pushedDepth.current - arrived)
          return true
        }
        pushedDepth.current -= 1
        goBackInPanel.current()
        return true
      }
      setPanelPopHandler(onPop)
      return () => setPanelPopHandler(undefined)
    }, [])

    // The live board is active (its step goes out with messages) while it can
    // be seen: in the open live panel, or in the step view showing it.
    const liveBoardVisible = view === 'live' && !isMinimized
    useEffect(() => {
      setIsBoardHidden(!liveBoardVisible)
    }, [liveBoardVisible])


    const toggleMute = () => {
      const next = !muted
      setMuted(next)
      mic?.setMuted?.(next)
      setStepAudioMuted(next)
      // The captions come with it: the area opens to show them, under the
      // board or in its place (never in the companion's bubble: options only).
      if (next) setIsMinimized(false)
    }
    const muteLabel = muted
      ? COMPANION_WORDS[isEnglish ? 'en' : 'ar'].unmute
      : COMPANION_WORDS[isEnglish ? 'en' : 'ar'].mute



    const containerRef = useRef<HTMLDivElement>(null);

    // The panel's parts, for the layout animation (see usePanelLayout).
    const panelRef = useRef<HTMLDivElement>(null);
    // How much of the window's bottom the panel takes (from its top down),
    // for overlays to fit above it and centre in what's left (the shared
    // sheet, h/Sheet: --panel-room on <html>). None beside the page (the side
    // column: overlays move aside instead).
    useEffect(() => {
      const panel = panelRef.current
      if (!panel) return
      const root = document.documentElement
      const measure = () => {
        const rect = panel.getBoundingClientRect()
        const room = side ? 0 : Math.max(0, window.innerHeight - rect.top)
        root.style.setProperty('--panel-room', `${Math.round(room)}px`)
        // Its width and middle too (a bottom sheet as wide as it, over it).
        // (Collapsed to its icon it's that small: its open width kept.)
        if (panel.classList.contains('collapsed')) {
          return
        }
        if (!side && rect.width > 0) {
          root.style.setProperty('--panel-width', `${Math.round(rect.width)}px`)
          root.style.setProperty('--panel-center', `${Math.round(rect.left + rect.width / 2)}px`)
        } else {
          root.style.removeProperty('--panel-width')
          root.style.removeProperty('--panel-center')
        }
      }
      measure()
      const resize = new ResizeObserver(measure)
      resize.observe(panel)
      window.addEventListener('resize', measure)
      // The panel also moves (opening, the keyboard): settle after its motion.
      const settle = window.setInterval(measure, 500)
      return () => {
        resize.disconnect()
        window.removeEventListener('resize', measure)
        window.clearInterval(settle)
        root.style.removeProperty('--panel-room')
        root.style.removeProperty('--panel-width')
        root.style.removeProperty('--panel-center')
      }
    }, [side])
    const contentAreaRef = useRef<HTMLDivElement>(null);
    const mainRef = useRef<HTMLDivElement>(null);
    const boardColumnRef = useRef<HTMLDivElement>(null);
    const controlsRef = useRef<HTMLDivElement>(null);

    // What should show; `shown` is what's rendered, which follows it through
    // the animation (what leaves fades out, the panel resizes, what arrives
    // fades in).
    const historyRef = useRef<HTMLDivElement>(null);

    // The step view is the live panel's own main area and board (same layout,
    // captions if on, options), opened in the conversation: showing a step
    // picked from the chat, or else what's live. With nothing live yet, the
    // main area says so.
    const onBoardTab = view === 'step'
    const boardStepBoard = boardStep ? boardOwner(boardStep)?.board : undefined
    useEffect(() => {
      const target = panelDepth
      const diff = target - pushedDepth.current
      if (diff > 0) {
        for (let depth = pushedDepth.current + 1; depth <= target; depth++) {
          window.history.pushState({ ...window.history.state, panelDepth: depth }, '')
        }
      } else if (diff < 0) {
        ignorePops.current += 1
        window.history.go(diff)
      }
      pushedDepth.current = target
    }, [panelDepth])
    // The next layout change taken at once, no sequence (the compact panel
    // collapsing whole, see collapseToIcon).
    const closeAtOnce = useRef(false)
    // How far a drag left the compact panel when let go to collapse (its sheet drag).
    const dragOffset = useRef(0)
    // Compact: the area closing (Back, its arrow, a swipe, by itself) keeps
    // the layout it had while the panel goes into the deck in one motion,
    // then closes at once (collapseToIcon's `whole`).
    const compactHere = compactOn && collapseOn && !side
    const holdLayout = compactHere && !isCollapsed
    const heldLayout = useRef<PanelLayoutTarget | undefined>(undefined)
    const layoutTarget: PanelLayoutTarget =
      view === 'list' || view === 'conversation' || view === 'knowledge' || view === 'search' || view === 'notes'
        ? { main: false, board: false, controls: false, history: true, open: !isMinimized }
        : onBoardTab && boardStep
          ? {
            // The main area: the step's text if captions are on, and (with
            // no board for them to sit under) Previous/Next.
            main: !boardStepBoard || (ccEnabled && !!boardStep.text),
            board: !!boardStepBoard,
            controls: !!boardStepBoard,
            history: false,
            open: !isMinimized,
          }
          : {
            main: showMain || boardTabEmpty,
            // The board's place, with its Previous/Next row always under it
            // while it shows (disabled when there's nowhere to go), so the
            // panel keeps one height from step to step.
            board: slotOpen,
            controls: slotOpen,
            history: false,
            open: areaOpen,
          }
    const layoutHeld = holdLayout && !layoutTarget.open && heldLayout.current?.open
    if (!layoutHeld) heldLayout.current = layoutTarget
    const { shown, animating } = usePanelLayout(
      layoutHeld && heldLayout.current ? heldLayout.current : layoutTarget,
      { panel: panelRef, content: contentAreaRef, main: mainRef, board: boardColumnRef, controls: controlsRef, history: historyRef },
      // A tab switch swaps at once (see usePanelLayout).
      panelTab,
      closeAtOnce,
    );

    // The history (the conversation, or the list) on screen: in its view,
    // with the area open (hidden by its tab's icon, its view stays, but
    // nothing of it shows, its header and tabs included).
    const historyOpen = shown.open && shown.history

    // Collapsed only from the bar (the area hidden, in any view: the live
    // one, or any tab hidden by its icon; the
    // view is kept for when it opens): opening the panel, by the user or by
    // itself (a board, options, captions), leaves it.
    useEffect(() => {
      if (shown.open) setIsCollapsed(false)
    }, [shown.open])
    const collapsed = collapseOn && isCollapsed && !shown.open && !side
    // Compact (not as the side column, always open): collapsed or fully open.
    const compact = compactHere
    // Its arrangement (no row over the field, the controls beside the deck,
    // the board a tab in the conversation's head, Previous / Play / Next
    // under the board): the side column's too (the user, 2026-11-20; only
    // its stages differ: always open).
    const arranged = compactOn
    // The buttons row above: always on the trial (in the reader: the step's
    // page; collapsed, the knowledge and search beside the icon); otherwise
    // only collapsed (they open the panel on that tab). The knowledge card:
    // the trial's, open from the reader's bar, always in the side column.
    const aboveOn = pairOn || collapsed
    // The knowledge: the column's upper half beside the page; over the page,
    // in the shared sheet as other popovers (opened from the reader's bar).
    const knowledgeAboveOpen = knowledgeAbove && side
    const knowledgeSheetOpen = knowledgeAbove && !side && cardOpen
    // The trial's bar searching: only the text box (and the two buttons).
    // Searching: the search tab open (its button beside the companion's
    // icon): the panel's area shows its results (as the conversations'
    // list), the bar only the field.
    // Notes open (its tab): its icon the one in use, the larger (as search's).
    const notesMode = !collapsed && panelTab === 'notes' && areaOpen
    const searchMode = !collapsed && panelTab === 'search' && areaOpen
    // Searching (its tab open, or the bar's search): the field asks what to
    // search for and takes the focus; the mic and + step aside.
    const searching = (panelTab === 'search' && areaOpen) || searchMode
    // The deck's icons as the one in use changes (lib/companionDeck): each
    // eased from the size it had to the one it takes (the companion a step
    // back while search or notes is in use, the tile in use a little larger),
    // by script: a class change alone let them jump, the row redrawn as the
    // area opened.
    const deckScales = useRef<{ ai: number; search: number; notes: number } | undefined>(undefined)
    useLayoutEffect(() => {
      const row = panelRef.current?.querySelector(':scope > .panel-icons')
      if (!deckOn || collapsed || side || !row) {
        deckScales.current = undefined
        return
      }
      // (The companion open with a 52 face, of its 58; Panel.css.)
      const next = { ai: searchMode || notesMode ? 0.69 : 0.8966, search: searchMode ? 1.2 : 1, notes: notesMode ? 1.2 : 1 }
      const prev = deckScales.current
      deckScales.current = next
      if (!prev || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const parts: [string, keyof typeof next][] = [['.ai-control', 'ai'], ['.search-control', 'search'], ['.notes-control', 'notes']]
      for (const [selector, key] of parts) {
        if (prev[key] === next[key]) continue
        row.querySelector(selector)?.animate(
          [{ transform: `scale(${prev[key]})` }, { transform: `scale(${next[key]})` }],
          { duration: 220, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
        )
      }
    }, [deckOn, collapsed, side, searchMode, notesMode])
    const textInputRef = useRef<HTMLInputElement>(null)
    const [searchScope, setSearchScope] = useState<SearchScope>('book')
    // The open book only in the reader (elsewhere: all of them).
    const scopeBook = searchScope === 'book' && openBookUid ? openBookUid : undefined
    const [searchRetry, setSearchRetry] = useState(0)
    // A passage found: its book at its page (this book: turned there; another: opened there).
    const openSearchHit = (hit: SearchHit) => {
      if (hit.resourceUid === openBookUid) goToPageIndex(hit.pageIndex)
      else navigate(`/book/${encodeURIComponent(hit.resourceUid)}?at=${hit.pageIndex}`)
    }
    // Searching: the field takes the focus once the panel has opened (its
    // layout's animation done), not straight from the tap (the user's call,
    // 2026-11-14); the area already open, at once.
    useEffect(() => {
      if (searching && !animating) textInputRef.current?.focus({ preventScroll: true })
    }, [searching, animating])
    // Opening from the icon: the panel grows out of it, rather than jumping
    // from the corner. The panel starts shifted so its own icon sits where
    // the collapsed one was, clipped to just that icon, then slides into
    // place as the clip opens to its whole shape (nothing is stretched).
    const collapsedIconRect = useRef<DOMRect | undefined>(undefined)
    // The icon tapped open (see expandFromIcon), for the bar's entrance.
    const openedByUser = useRef(false)
    // The bar shrinking into the icon (see collapseToIcon), held at its end
    // until it's collapsed.
    const collapseAnimations = useRef<Animation[]>([])
    useLayoutEffect(() => {
      const panel = panelRef.current
      const icon = panel?.querySelector('.ai-control')
      if (!panel || !icon) return
      if (collapsed) {
        // Collapsed by the morph (see collapseToIcon): it's landed, so its
        // held end state goes (the collapsed icon is in its place now).
        collapseAnimations.current.forEach(animation => animation.cancel())
        collapseAnimations.current = []
        // (Not left set if the area had already closed: no change used it.)
        closeAtOnce.current = false
        collapsedIconRect.current = icon.getBoundingClientRect()
        return
      }
      const from = collapsedIconRect.current
      collapsedIconRect.current = undefined
      const byUser = openedByUser.current
      openedByUser.current = false
      if (!from) return
      // The deck: the panel opens out of the deck, round it, nothing moving
      // (its clip grows from the deck's pill to its whole shape, as the
      // morph's does from the icon), its shadow coming in alongside.
      if (deckOn) {
        const row = panel.querySelector('.panel-icons')
        if (!row || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          if (byUser) panel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease' })
          return
        }
        // (The row starts where the collapsed deck was, its drop above.)
        // (Compact: from the screen's centre to the trailing side too.)
        const drop = deckDrop(panel)
        const shift = deckShift(panel, row)
        const opening = { duration: 320, easing: 'cubic-bezier(0.05, 0.7, 0.1, 1)' }
        panel.animate([{ clipPath: deckClip(panel, row, -drop, shift) }, { clipPath: openClip(panel) }], opening)
        row.animate([{ translate: `${shift}px ${-drop}px` }, { translate: '0 0' }], opening)
        // Notes and search drawn in from the deck's ends to their open places.
        row.querySelectorAll('.notes-control, .search-control').forEach(tile => {
          tile.animate([{ translate: '0 0' }, { translate: getComputedStyle(tile).translate }], opening)
        })
        const shadow = getComputedStyle(panel).boxShadow
        if (shadow && shadow !== 'none') {
          panel.animate([{ boxShadow: transparentShadow(shadow) }, { boxShadow: shadow }], { duration: 360, easing: 'ease-out' })
        }
        // Opened straight onto search or notes: the companion stepping back
        // and the tile in use growing, from the deck's sizes (they're drawn
        // anew open, already at their ends: a jump).
        const ease = { duration: 220, easing: 'cubic-bezier(0.2, 0, 0, 1)' }
        // (Compact: the collapsed face as large as the tiles, 40 of its 58.)
        const collapsedFace = panel.classList.contains('compact-layout') ? 'scale(0.6897)' : 'scale(1)'
        row.querySelectorAll('.ai-control').forEach(el => el.animate([{ transform: collapsedFace }, {}], ease))
        row.querySelectorAll('.search-control.active, .notes-control.active')
          .forEach(el => el.animate([{ transform: 'scale(1)' }, {}], ease))
        if (byUser) requestAiBlink()
        return
      }
      // Opened by the user (a tap on the icon): the bar's entrance, rising a
      // little into place and fading in, Material's emphasized deceleration,
      // the AI blinking as it settles. Opening by itself (a board, options
      // or captions coming) it grows out of the icon instead (below).
      if (byUser && !morphOn) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        panel.animate(
          reduce
            ? [{ opacity: 0 }, { opacity: 1 }]
            : [{ opacity: 0, translate: '0 16px' }, { opacity: 1, translate: '0 0' }],
          reduce
            ? { duration: 150, easing: 'ease' }
            : { duration: 280, easing: 'cubic-bezier(0.05, 0.7, 0.1, 1)' },
        )
        if (!reduce) requestAiBlink()
        return
      }
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        if (byUser) panel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease' })
        return
      }
      const p = panel.getBoundingClientRect()
      const i = icon.getBoundingClientRect()
      const dx = from.left + from.width / 2 - (i.left + i.width / 2)
      const dy = from.top + from.height / 2 - (i.top + i.height / 2)
      const iconClip = `inset(${i.top - p.top}px ${p.right - i.right}px ${p.bottom - i.bottom}px ${i.left - p.left}px round ${i.width / 2}px)`
      // Morph: its icon also starts at the collapsed one's size (scaled about
      // its own centre), so the shape that grows is the icon itself.
      const scale = morphOn ? from.width / i.width : 1
      const origin = `${i.left - p.left + i.width / 2}px ${i.top - p.top + i.height / 2}px`
      // The clip opens past the panel's edges, by SHADOW_ROOM with corners
      // that much rounder (the same curves, further out), so the panel is
      // never cut and its shadow comes into view as the clip grows, not all
      // at once when it lifts.
      const radii = getComputedStyle(panel).borderRadius.split(' ')
        .map(r => `${parseFloat(r) + SHADOW_ROOM}px`).join(' ')
      panel.animate(
        [
          { transform: `translate(calc(-50% + ${dx}px), ${dy}px) scale(${scale})`, transformOrigin: origin, clipPath: iconClip },
          { transform: 'translate(-50%, 0) scale(1)', transformOrigin: origin, clipPath: `inset(-${SHADOW_ROOM}px round ${radii})` },
        ],
        // Morph: Material's emphasized deceleration, as the bar's entrance.
        { duration: 320, easing: morphOn ? 'cubic-bezier(0.05, 0.7, 0.1, 1)' : 'cubic-bezier(0.2, 0, 0, 1)' },
      )
      if (morphOn && byUser) requestAiBlink()
      // And the shadow fades in alongside, from the same shadows see-through.
      const shadow = getComputedStyle(panel).boxShadow
      if (shadow && shadow !== 'none') {
        panel.animate(
          [{ boxShadow: transparentShadow(shadow) }, { boxShadow: shadow }],
          { duration: 360, easing: 'ease-out' },
        )
      }
    }, [collapsed])
    // (`openArea`: compact, the area opens with it, on the face's own tab;
    // there's no bar alone.)
    const expandFromIcon = (openArea = true) => {
      // The learner working a practice out alone: try first (core's rule).
      if (companionHeldBack()) {
        const w = PRACTICE_WORDS[isEnglish ? 'en' : 'ar']
        void showMessage({ tone: 'info', icon: Lightbulb, title: w.tryFirstTitle, description: w.tryFirstText, actions: [{ id: 'ok', label: w.tryFirstOk }] })
        return
      }
      openedByUser.current = true
      // Where the icon is now (the panel may have moved since it collapsed).
      const icon = panelRef.current?.querySelector('.ai-control')
      if (icon) collapsedIconRect.current = icon.getBoundingClientRect()
      setIsCollapsed(false)
      // (The face's own content, its conversations, not the tab last open:
      // core's tabOnExpand.)
      const tab = tabOnExpand()
      if (expandOpensArea(!compact) && openArea && !(areaOpen && panelTab === tab)) selectPanelTab(tab)
    }
    // The buttons beside the collapsed icon (not on the trial): open the panel
    // on that tab, as its tab in the bar would (no card).
    const openTabFromIcon = (tab: 'knowledge' | 'search' | 'notes') => {
      if (companionHeldBack()) return expandFromIcon()
      expandFromIcon(false)
      if (!(panelTab === tab && areaOpen)) selectPanelTab(tab)
    }
    // The arrow beside the companion's icon: collapse from wherever the panel
    // is: its area open, closed first (the collapse only runs from the bar
    // alone: it gave up otherwise, the panel coming straight back), then
    // collapsed once that's done.
    const collapsePending = useRef(false)
    const collapseFully = () => {
      if (!shown.open) return collapseToIcon()
      // Compact: the area closed, the panel goes into the deck in one
      // motion (the effect below).
      if (compact) return setIsMinimized(true)
      collapsePending.current = true
      setIsMinimized(true)
    }
    // Collapsing from the bar. Morph: the bar shrinks back into its icon,
    // moving to where the collapsed icon will be and growing to its size,
    // then collapses there (the collapsed icon doesn't pop in, see
    // Panel.css), Material's emphasized acceleration. Otherwise the mirror of
    // its entrance: it sinks a little and fades out, then the icon pops in.
    // Reduced motion: at once.
    // Whether it can still collapse when the morph ends (something may have
    // opened the panel meanwhile).
    const canCollapse = useRef(false)
    canCollapse.current = collapseOn && !shown.open
    // `whole` (compact): the open panel (its layout held, see holdLayout)
    // goes into the deck in one motion, its area closed at once as it lands
    // (usePanelLayout's `instant`), not folded first; from where a drag left
    // it (dragOffset), if one did. Something opening the area meanwhile
    // keeps it open.
    const collapseToIcon = (whole = false) => {
      const panel = panelRef.current
      const icon = panel?.querySelector<HTMLElement>('.ai-control')
      const dragged = dragOffset.current
      dragOffset.current = 0
      const land = () => {
        if (whole) {
          if (areaOpenRef.current) return
          closeAtOnce.current = true
        }
        setIsCollapsed(true)
      }
      if (panel && dragged) panel.style.removeProperty('translate')
      if (!panel || !icon || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        land()
        return
      }
      if (collapseAnimations.current.length) return
      // Held at its end until it's collapsed (see the layout effect); if the
      // panel opened meanwhile, dropped.
      const collapseAfter = (animations: Animation[]) => {
        collapseAnimations.current = animations
        void animations[0].finished.then(() => {
          if (whole && !areaOpenRef.current) {
            land()
          } else if (!whole && canCollapse.current) {
            setIsCollapsed(true)
          } else {
            animations.forEach(animation => animation.cancel())
            collapseAnimations.current = []
          }
        }, () => {
          collapseAnimations.current = []
        })
      }
      // The deck: the panel closes back into the deck (its clip to the
      // deck's pill), the icons where they are throughout.
      const row = deckOn ? panel.querySelector('.panel-icons') : null
      if (row) {
        const timing: KeyframeAnimationOptions = { duration: 240, easing: 'cubic-bezier(0.3, 0, 0.8, 0.15)', fill: 'forwards' }
        // (The row rising back by its drop to where the collapsed deck sits.)
        // (Compact: back to the screen's centre too.)
        const drop = deckDrop(panel)
        const shift = deckShift(panel, row)
        const animations = [
          panel.animate([{ clipPath: openClip(panel) }, { clipPath: deckClip(panel, row, -drop, shift) }], timing),
          // (Dragged down: back up into the deck from there as it closes.)
          ...(dragged ? [panel.animate([{ translate: `0 ${dragged}px` }, { translate: '0 0' }], timing)] : []),
          row.animate([{ translate: '0 0' }, { translate: `${shift}px ${-drop}px` }], timing),
          // Notes and search back out to the deck's ends.
          ...Array.from(row.querySelectorAll('.notes-control, .search-control'), tile =>
            tile.animate([{ translate: getComputedStyle(tile).translate }, { translate: '0 0' }], timing)),
        ]
        const shadow = getComputedStyle(panel).boxShadow
        if (shadow && shadow !== 'none') animations.push(panel.animate([{ boxShadow: shadow }, { boxShadow: transparentShadow(shadow) }], timing))
        collapseAfter(animations)
        return
      }
      if (!morphOn) {
        collapseAfter([panel.animate(
          [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 16px' }],
          { duration: 200, easing: 'cubic-bezier(0.3, 0, 0.8, 0.15)', fill: 'forwards' },
        )])
        return
      }
      const p = panel.getBoundingClientRect()
      const i = icon.getBoundingClientRect()
      // Where the collapsed icon will be: laid out collapsed for a moment
      // (measured, not painted).
      panel.classList.add('collapsed')
      const to = icon.getBoundingClientRect()
      panel.classList.remove('collapsed')
      const dx = to.left + to.width / 2 - (i.left + i.width / 2)
      const dy = to.top + to.height / 2 - (i.top + i.height / 2)
      const scale = to.width / i.width
      const origin = `${i.left - p.left + i.width / 2}px ${i.top - p.top + i.height / 2}px`
      const iconClip = `inset(${i.top - p.top}px ${p.right - i.right}px ${p.bottom - i.bottom}px ${i.left - p.left}px round ${i.width / 2}px)`
      const radii = getComputedStyle(panel).borderRadius.split(' ')
        .map(r => `${parseFloat(r) + SHADOW_ROOM}px`).join(' ')
      const timing: KeyframeAnimationOptions = { duration: 240, easing: 'cubic-bezier(0.3, 0, 0.8, 0.15)', fill: 'forwards' }
      const animations = [
        panel.animate(
          [
            { transform: 'translate(-50%, 0) scale(1)', transformOrigin: origin, clipPath: `inset(-${SHADOW_ROOM}px round ${radii})` },
            { transform: `translate(calc(-50% + ${dx}px), ${dy}px) scale(${scale})`, transformOrigin: origin, clipPath: iconClip },
          ],
          timing,
        ),
      ]
      // Its shadow fading out as it goes.
      const shadow = getComputedStyle(panel).boxShadow
      if (shadow && shadow !== 'none') {
        animations.push(panel.animate([{ boxShadow: shadow }, { boxShadow: transparentShadow(shadow) }], timing))
      }
      collapseAfter(animations)
    }
    // What a tap on the icon does: core's panelIconAction (an answer first;
    // collapsed, it opens the bar; on the idle bar, it collapses back).
    const iconActionName = panelIconAction({
      connected, stepPlaying, status: aiStatus, iconStatus, collapsed, areaOpen: shown.open, canCollapse: collapseOn,
    })
    const iconAction = iconActionName === 'expand' ? () => expandFromIcon()
      : iconActionName === 'collapse' ? () => collapseToIcon()
      : iconActionName && aiAction
    // What a tap does, on the character's badge: only while the tap acts on
    // the answer (collapsed and paused, it opens the bar instead: no badge).
    const iconControl = panelIconControl(iconActionName, iconStatus)
    const iconLabel = collapsed && iconActionName === 'expand'
      ? COMPANION_WORDS[isEnglish ? 'en' : 'ar'].open
      : aiLabel


    // The step's page, when the answer says which and it's not the one open
    // (another page, another book, or not reading): a button above the panel
    // takes the user there (the same book: to that page; another: opens it
    // there, see BookReaderView's `at`).
    const navigate = useNavigate();
    const openBookDirection = useSyncExternalStore(subscribeCurrentContext, getCurrentBookDirection);
    const goToStepPage = () => {
      if (!stepPage) return;
      if (stepPage.bookUid === openBookUid) goToPageIndex(stepPage.pageIndex);
      else navigate(`/book/${encodeURIComponent(stepPage.bookUid)}?at=${stepPage.pageIndex}`);
    };

    // The open page's terms and concepts, in their tab (only in the reader:
    // leaving it, the tab goes to the board). Loaded again after each
    // answer, as the tutor may have assessed the learner meanwhile.
    // The open page's section's items (core's; the page's in a book without sections).
    const knowledge = useSectionKnowledge(openBookUid, openPageIndex);
    // A page not analysed yet (no analysis task): the knowledge tab offers to
    // analyse it (see api/pageAnalysis), and keeps showing how that went
    // until the page's knowledge is in.
    const openPage = useSyncExternalStore(subscribeCurrentContext, getCurrentPage);
    const pageAnalysisState = usePageAnalysis(openPage?.uid);
    const knowledgeAnalysis = openPage && openBookUid && openPageIndex !== undefined
      && (!openPage.analysisTaskUid || pageAnalysisState.status === 'completed')
      ? {
        state: pageAnalysisState,
        onAnalyze: () => {
          void analyzePage({ pageUid: openPage.uid, pageIndex: openPageIndex, bookUid: openBookUid })
        },
      }
      : undefined;
    const answering = aiStatus === 'thinking' || aiStatus === 'speaking' || aiStatus === 'paused';
    const wasAnswering = useRef(false);
    useEffect(() => {
      if (wasAnswering.current && !answering) knowledge?.refresh();
      wasAnswering.current = answering;
    }, [answering, knowledge]);
    // The board tab's icon draws while the live board is being explained.
    const illustrating = boardIconDrawing(aiStatus, !!boardContent);
    const boardTabLabel = isEnglish ? 'Board' : 'السبورة';
    const knowledgePercent = Math.round((knowledge?.progress ?? 0) * 100);
    const onWhat = KNOWLEDGE_WORDS[isEnglish ? 'en' : 'ar'].onWhat(!!knowledge?.sectionTitle);
    // The knowledge tab's items, detailed or brief (its header's toggle).
    const [itemsView, setItemsView] = useItemsView();
    // What the + menu's Flashcards and Quiz practise: the open page's section
    // (its topics, as the knowledge tab shows them; the wizard opens on them
    // to filter); a book without sections, the page's topics; without any,
    // the open book.
    const practiceHere = useMemo(() => practiceEntryHere(openBookUid, knowledge, onWhat), [openBookUid, knowledge, onWhat])
    const attachWords = ATTACH_WORDS[isEnglish ? 'en' : 'ar']
    // A brief tile's item open on its own in the tab (Back in its header):
    // the list's scroll kept for the way back. Closed with another page, or
    // in detailed (every item's card is already open there).
    const [knowledgeItemOpen, setKnowledgeItemOpen] = useState<{ uid: string; at: string }>()
    const knowledgeListScroll = useRef(0)
    const knowledgeAt = `${openBookUid}:${openPageIndex}`
    const openKnowledgeItem = knowledgeItemOpen?.at === knowledgeAt && itemsView === 'tiles' && knowledge?.items.some(item => item.uid === knowledgeItemOpen.uid)
      ? knowledgeItemOpen.uid : undefined
    // An item open in the reader's knowledge (the docked sheet, or the side
    // column's half): what the learner's looking at (lib/viewContext).
    useViewContext({ knowledgeItemUid: knowledgeSheetOpen || knowledgeAboveOpen ? openKnowledgeItem : undefined })
    const openItemInTab = (uid: string) => {
      knowledgeListScroll.current = knowledgePaneRef.current?.scrollTop ?? 0
      setKnowledgeItemOpen({ uid, at: knowledgeAt })
    }
    const closeItemInTab = () => setKnowledgeItemOpen(undefined)
    // The header's title: the open item's topic (in the book's language, as
    // the list's), else where the page is (its sub-section, else section).
    const openItemTopicUid = openKnowledgeItem ? knowledge?.items.find(item => item.uid === openKnowledgeItem)?.topicUid : undefined
    const openItemTopic = openItemTopicUid ? knowledge?.topics.get(openItemTopicUid) : undefined
    const knowledgeLang = openBookDirection === 'ltr' ? 'en' : openBookDirection === 'rtl' ? 'ar' : (isEnglish ? 'en' : 'ar')
    const knowledgeTitle = openItemTopic ? topicLabel(openItemTopic, knowledgeLang) : (knowledge?.placeTitle || onWhat)
    const wasItemOpen = useRef(false)
    useLayoutEffect(() => {
      const pane = knowledgePaneRef.current
      if (pane && openKnowledgeItem) pane.scrollTop = 0
      else if (pane && wasItemOpen.current) pane.scrollTop = knowledgeListScroll.current
      wasItemOpen.current = !!openKnowledgeItem
    }, [openKnowledgeItem])
    const knowledgeTabLabel = knowledge
      ? (isEnglish ? `${onWhat}, progress ${knowledgePercent}%` : `${onWhat}، الإنجاز ${knowledgePercent}٪`)
      : onWhat;
    // A picked step's board as its replay goes (a line may switch to another
    // step's, see lib/boardVisuals), and the line it's at.
    const shownStepBoard = shownStep ? stepBoardAt(shownStep, shownBoardOwner, stepById, stepReplay, flow.boardEffects(shownStep)) : undefined;
    // The step playing in place in the chat: its board as its replay goes,
    // and its line's words, for its thumbnail and text (ConversationHistory
    // `replay`).
    const chatReplay = (() => {
      const shown = chatReplayOf(chatPlay.step, stepReplay, flow);
      return shown && { ...shown, getProgress: getStepProgress };
    })();
    const board = shownStep ? shownStepBoard?.owner?.board : boardContent;
    // A tap on one of its buttons asks the companion about it, with the
    // board's step (a picked step's board, or the live one's).
    const boardElementStepId = shownStep ? shownStepBoard?.owner?.stepId : boardStepId;
    const onBoardElementClick = (boardElementId: string, text: string) => {
      if (requireConnection()) void sendBoardElementClick({ boardElementId, stepId: boardElementStepId, text });
    };
    const boardDir = shownStep ? (shownStep.lang === 'en' ? 'ltr' : 'rtl') : (isEnglish ? 'ltr' : 'rtl');

    // Previous/Next was used on the live answer: all of the board shows until
    // it plays again (a plain pause keeps it as it was).
    const [liveNavigated, setLiveNavigated] = useState(false)
    // (Next while playing plays on, so that clears it straight away.)
    useEffect(() => {
      if (liveNavigated && !playback.paused) setLiveNavigated(false)
    }, [liveNavigated, playback.paused])

    // The line the board is at, for revealing its parts line by line as the
    // audio goes. Pausing keeps it as it is, and playing goes on from there.
    // A picked step before it's played (and after Previous/Next until
    // playing again) shows as at its first line's start; after it ends, as
    // its lines left it (core's stepBoardAt). Live, the line being
    // heard. A picked step's own board, the line its replay is at. An
    // earlier step's board standing in, as its last line left it.
    // (The replayed line's spotlight is useStepReplay's.)

    const shownBoardLines = ((): BoardLines | undefined => {
      if (!shownStep) return liveNavigated && playback.paused ? undefined : boardLines
      return shownStepBoard?.lines
    })()

    // Which of the list and the conversation the expanded area holds; it
    // keeps it while fading out on the way back to the live panel.
    const historyPaneRef = useRef<'list' | 'conversation' | 'knowledge' | 'search' | 'notes'>('conversation');
    if (view === 'list' || view === 'conversation' || view === 'knowledge' || view === 'search' || view === 'notes') historyPaneRef.current = view;
    const historyPane = historyPaneRef.current;

    // Between the list and a conversation (both in the expanded area, so no
    // layout animation runs), the one arriving fades in rather than popping.
    const listPaneRef = useRef<HTMLDivElement>(null);
    const conversationPaneRef = useRef<HTMLDivElement>(null);
    const knowledgePaneRef = useRef<HTMLDivElement>(null);
    // The docked sheet's head: a line under it only while its list is scrolled under it (2026-11-26, the user: as the
    // panel's lists'; data-scrolled, Panel.css). Its scroll box is the sheet's (h/Sheet's body).
    const knowledgeTopRef = useRef<HTMLDivElement>(null)
    useEffect(() => {
      const top = knowledgeTopRef.current
      const box = top?.closest('.h-sheet-body')
      if (!top || !box) return
      const mark = () => top.toggleAttribute('data-scrolled', box.scrollTop > 1)
      mark()
      box.addEventListener('scroll', mark, { passive: true })
      return () => box.removeEventListener('scroll', mark)
    }, [knowledgeSheetOpen])
    // The knowledge scrolls in its pane: kept while another tab shows; a new
    // page starts at the top.
    useKeepScroll(knowledgePaneRef, historyOpen && historyPane === 'knowledge', true, `${openBookUid}:${openPageIndex}`);
    const lastPane = useRef(historyPane);
    useLayoutEffect(() => {
      if (lastPane.current === historyPane) return;
      const from = lastPane.current;
      lastPane.current = historyPane;
      // Only within the conversations tab (the list and a conversation);
      // to or from the knowledge, it's a tab switch: a cut.
      if (from === 'knowledge' || historyPane === 'knowledge') return;
      if (!historyOpen || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const pane = historyPane === 'list' ? listPaneRef.current : conversationPaneRef.current;
      pane?.animate(
        [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }],
        { duration: 200, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
      );
    }, [historyPane]);
    const shownCount = shown.open ? Number(shown.main) + Number(shown.board) : 0

    // Which header is over the content: by what's displayed (which follows
    // the layout animation), not by the view being gone to, so the header,
    // and the height kept for it, change together with the content, when its
    // resize starts, rather than ahead of it (which made the panel jump taller
    // for a moment before resizing).
    // The live panel gets the step view's header too while it shows a board,
    // for the way to the chat. Leaving the step view for the conversation or
    // the list, its header (and the height kept for it) stays until the
    // history is displayed, rather than going as soon as the view changes,
    // while the step still shows: that dropped the panel to the live
    // panel's height for a moment, then back up.
    // The board tab, open, is laid out as the board view (`step-open`: the
    // board, captions under it), as tall as the other tabs, live or a step
    // picked from the chat, so switching tabs doesn't resize the panel.
    const header: 'conversation' | 'knowledge' | 'search' | 'notes' | 'step' | undefined =
      historyOpen ? (historyPane === 'conversation' ? 'conversation' : historyPane === 'knowledge' ? 'knowledge' : historyPane === 'search' ? 'search' : historyPane === 'notes' ? 'notes' : undefined)
      : shown.open && !shown.history ? 'step'
      : undefined

    // The history area's scroll state, for its dividers (see
    // lib/convDividers), in the conversation and the list of conversations:
    // whether the list showing (chat, files, or conversations) is scrolled from its top
    // (`data-scrolled`) and has more below (`data-more-below`), marked on the
    // content area. Checked as it scrolls, and as its content changes (new
    // messages, loading, switching tabs), at most once a frame.
    const historyShown = historyOpen
    useEffect(() => {
      const area = contentAreaRef.current
      if (!area || !historyShown) return
      let frame = 0
      const update = () => {
        frame = 0
        const list = [...area.querySelectorAll<HTMLElement>('.conv-history-list, .conv-files')]
          .find(el => el.offsetParent !== null)
        const scrolled = !!list && list.scrollTop > 1
        const below = !!list && list.scrollHeight - list.clientHeight - list.scrollTop > 1
        area.toggleAttribute('data-scrolled', scrolled)
        area.toggleAttribute('data-more-below', below)
        // The width its scrollbar really takes (0 where scrollbars float
        // over the content), and on which side: browsers differ (Safari keeps
        // it on the right even in Arabic). For the padding beside it (see
        // Panel.css). A scrollbar on the left is counted in clientLeft.
        if (list) {
          const width = list.offsetWidth - list.clientWidth
          const onLeft = list.clientLeft > 0
          const rtl = getComputedStyle(list).direction === 'rtl'
          const atStart = onLeft !== rtl
          area.style.setProperty('--scrollbar-start', `${atStart ? width : 0}px`)
          area.style.setProperty('--scrollbar-end', `${atStart ? 0 : width}px`)
        }
      }
      const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
      update()
      area.addEventListener('scroll', schedule, true)
      const observer = new MutationObserver(schedule)
      observer.observe(area, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] })
      return () => {
        cancelAnimationFrame(frame)
        area.removeEventListener('scroll', schedule, true)
        observer.disconnect()
        area.removeAttribute('data-scrolled')
        area.removeAttribute('data-more-below')
        area.style.removeProperty('--scrollbar-start')
        area.style.removeProperty('--scrollbar-end')
      }
    }, [historyShown])

    // The main area keeps its last caption/options while it fades out,
    // including the options' key: if that changed (the messages were cleared),
    // the options bubble would be re-created and replay its entrance, blinking
    // back in while the main area fades away.
    // The options in the board's place, kept while it fades out after them.
    const lastSlotOptions = useRef<{ message: Message<MessageOptionsData>; key: number } | undefined>(undefined)
    if (optionsInSlot && lastMsg) lastSlotOptions.current = { message: lastMsg, key: messages.length }
    else if (isBoardOpen) lastSlotOptions.current = undefined
    const slotOptions = shownStep ? undefined : lastSlotOptions.current
    // A board up when options come: they go over it (it stays, as it was
    // left), not in place of it.
    const optionsOverBoard = !!slotOptions && !!board;

    const currentMain = { showCaption: captionInMain, captionText, captionLang, aiTasks }
    const lastMain = useRef(currentMain)
    if (showMain) lastMain.current = currentMain
    const main = showMain ? currentMain : lastMain.current

    // With no board, the content area sizes to the caption/options; animate
    // it when they change (e.g. options appearing under a caption).
    useAutoHeightTransition(
      contentAreaRef,
      !animating && shown.open && shown.main && !shown.board,
      [captionText, showOptionsMessage, messages.length, aiTasks, shownStep, boardTabEmpty, ccEnabled],
    );
    const contentRef = useRef<HTMLDivElement>(null);

    // Fits the board content to the whiteboard, as it opens, resizes, and
    // its images and fonts load.
    useBoardFit(containerRef, contentRef, board);


    // At the bottom: it no longer moves out of the laser's way (the reader
    // scrolls the page instead, see Reader); 'up' is kept for its styles.
    const [toolLocation] = useState<'up' | 'down'>('down');
    // On a tablet, the panel rises above the on-screen keyboard while it's
    // open (at the bottom of the screen; at the top it isn't in the way).
    const keyboardInset = useKeyboardInset();
    const toolLocationRef = useRef(toolLocation);

    // How much of the screen's bottom the panel covers (its height and its
    // gap from the edge; none while it's moved to the top), as
    // --panel-space-bottom on the page, so the reader can leave as much room
    // to scroll under its pages (see .reader-container): what the panel
    // hides can be brought up above it. Follows the panel once it has
    // settled (PANEL_SPACE_SETTLE_MS after it last resized), not through its
    // open/close animation: a change on the page's root restyles the whole
    // page and re-lays out every page of the book, which every frame made
    // the animation stutter. Only when it really changed.
    useEffect(() => {
      const panel = panelRef.current
      if (!panel) return
      const root = document.documentElement
      let settle: ReturnType<typeof setTimeout> | undefined
      let shrinking: ReturnType<typeof setTimeout> | undefined
      let last: number | undefined
      const apply = (covered: number) => {
        last = covered
        root.style.setProperty('--panel-space-bottom', `${covered}px`)
        // The reader keeps the laser and spotlight in view above it (see Reader).
        window.dispatchEvent(new Event(PANEL_SPACE_CHANGE_EVENT))
      }
      // The panel's height and its gap from the screen's bottom edge (8px
      // floating, none as a sheet), not where its top is: lifted above an
      // on-screen keyboard, it covers no more of the page (the keyboard does),
      // so the page stays where it is while typing; measured from its top, it
      // made room for the lift and moved the page up with the keyboard, and
      // caught the panel part-way up its slide (a gap under it).
      const update = () => {
        const gap = document.documentElement.dataset.panelPosition === 'sheet' ? 0 : PANEL_BOTTOM_GAP
        const covered = Math.round(toolLocationRef.current === 'down' ? panel.offsetHeight + gap : 0)
        clearTimeout(shrinking)
        if (covered === last) return
        // Less room: the reader first glides a page scrolled into it back
        // (see Reader), then the room goes, rather than it jumping back as
        // the room is cut from under it.
        if (last !== undefined && covered < last) {
          window.dispatchEvent(new CustomEvent(PANEL_SPACE_SHRINK_EVENT, { detail: last - covered }))
          shrinking = setTimeout(() => apply(covered), PANEL_SPACE_SHRINK_MS)
        } else {
          apply(covered)
        }
      }
      const later = () => {
        clearTimeout(settle)
        settle = setTimeout(update, PANEL_SPACE_SETTLE_MS)
      }
      update()
      const observer = new ResizeObserver(later)
      observer.observe(panel)
      window.addEventListener('resize', later)
      return () => {
        clearTimeout(settle)
        clearTimeout(shrinking)
        observer.disconnect()
        window.removeEventListener('resize', later)
        root.style.removeProperty('--panel-space-bottom')
      }
    }, [toolLocation])

    // The tutor's latest options, to answer with a tap: in the board's place
    // (see optionsInSlot).
    const renderOptions = (message: Message<MessageOptionsData>, key: number) => (
      // Keyed by the message, so each new set of options animates in.
      <div className='panel-message' key={key}>
        {isEnglish ? 'Choose' : 'اختر'}:
        {/* Options can be simple HTML (MathML, simple SVG); each shows on
            one line, cut with an ellipsis if too long (in full on hover). */}
        {message.data.options.map((opt, i) => (
          <button
            key={i}
            type='button'
            // Its first letter's direction, else the panel's (see the bubble's).
            dir={textDirection(htmlText(opt.text))}
            className='pannel-message-option'
            onClick={() => { if (requireConnection()) sendText(opt.text) }}
            title={htmlText(opt.text)}
            dangerouslySetInnerHTML={{ __html: inlineHtml(opt.text) }}
          />
        ))}
      </div>
    )

    // The answer's options in the companion's bubble over its icon (see
    // optionsInBubble), open until collapsed (core's useCompanionBubble).
    const bubbleOptions = useMemo(() => (optionsInBubble && lastMsg?.type === 'options'
      ? lastMsg.data.options.map(opt => ({ html: inlineHtml(opt.text), title: htmlText(opt.text), text: opt.text }))
      : undefined), [optionsInBubble, lastMsg])
    // Captions there too, while the live board isn't showing (core's
    // captionInBubble): as the options' question when they're up.
    // A text-only line (no voice: 'new-audio-stream' with textOnly, 2026-12-01): in the bubble as options are, open and
    // whatever the captions' setting, until something follows it.
    const writtenText = lastMsg?.type === 'text' ? (lastMsg as unknown as Message<MessageTextData>).data : undefined
    const bubbleCaption = useMemo(() => (textInBubble && writtenText ? { text: writtenText.text, lang: writtenText.lang }
      : captionInBubble && captionText ? { text: captionText, lang: captionLang } : undefined),
      [textInBubble, writtenText, captionInBubble, captionText, captionLang])
    // New options come in open; captions keep one key while they go on, so
    // collapsed they stay collapsed line after line.
    const companionBubble = useCompanionBubble(bubbleOptions ? `options-${messages.length}` : textInBubble && writtenText ? `text-${messages.length}` : bubbleCaption ? 'caption' : undefined)
    const aiIconRef = useRef<HTMLButtonElement>(null)

    // A picked step's Previous / Play / Next. Like the live controls, they
    // keep the same order and direction in RTL.
    const renderStepControls = (ref?: React.Ref<HTMLDivElement>) => (
      <div ref={ref} className='playback-controls' dir='ltr'>
        <button
          className='playback-btn'
          disabled={!previousStep}
          onClick={() => previousStep && setBoardStep(previousStep)}
          aria-label={isEnglish ? 'Previous' : 'السابق'}
          title={isEnglish ? 'Previous' : 'السابق'}
        >
          <RotateCcw strokeWidth={2.25} />
        </button>
        {!!shownStep?.audio?.length && (
          <button
            className='playback-btn'
            onClick={() => void toggleStepAudio()}
            disabled={stepAudioLoading}
            aria-label={stepPlaying ? (isEnglish ? 'Pause' : 'إيقاف مؤقت') : (isEnglish ? 'Play' : 'تشغيل')}
            title={stepPlaying ? (isEnglish ? 'Pause' : 'إيقاف مؤقت') : (isEnglish ? 'Play' : 'تشغيل')}
          >
            {stepAudioLoading
              ? <LoaderCircle className='playback-btn-spinner' strokeWidth={2.25} />
              : stepPlaying ? <Pause strokeWidth={2.25} /> : <Play strokeWidth={2.25} />}
          </button>
        )}
        <button
          className='playback-btn'
          disabled={!nextStep}
          onClick={() => nextStep && setBoardStep(nextStep)}
          aria-label={isEnglish ? 'Next' : 'التالي'}
          title={isEnglish ? 'Next' : 'التالي'}
        >
          <RotateCw strokeWidth={2.25} />
        </button>
      </div>
    )

    // The live answer's Previous / Next: the step gone to plays (paused, it's
    // resumed once there, as the user asked for that step).
    const liveStep = (to: 'previous' | 'next') => {
      setLiveNavigated(true)
      const wasPaused = aiStatus === 'paused'
      // (Core's, shared with the mobile app.)
      if (mic) void stepLiveAnswer(mic, to, { wasPaused, resume: resumeRequest })
    }

    // Previous / Play / Next over the board (the 'overlay' trial, see
    // playbackLayout), for a picked step or the live answer alike.
    const playbackOverlay = (playbackLayout.use() ?? 'below') === 'overlay'
    const overlayControls = shownStep
      ? {
        hasPrevious: !!previousStep,
        previous: () => { if (previousStep) setBoardStep(previousStep) },
        hasNext: !!nextStep,
        next: () => { if (nextStep) setBoardStep(nextStep) },
        toggle: shownStep.audio?.length ? () => void toggleStepAudio() : undefined,
        canToggle: !!shownStep.audio?.length && !stepAudioLoading,
        loading: stepAudioLoading,
        // Loading its audio, and the moment the browser takes to start it,
        // count as playing: playing on into the next step, it loads and
        // starts there, and the buttons came up between steps (as they
        // don't for a pause between lines).
        playing: stepPlaying || stepAudioLoading || stepStarting,
        playLabel: isEnglish ? 'Play' : 'تشغيل',
      }
      : {
        hasPrevious: playback.hasPrevious,
        previous: () => liveStep('previous'),
        hasNext: playback.hasNext,
        next: () => liveStep('next'),
        toggle: () => {
          if (aiStatus === 'speaking') void pauseRequest()
          else if (aiStatus === 'paused') void resumeRequest()
        },
        canToggle: aiStatus === 'speaking' || aiStatus === 'paused',
        loading: false,
        // Still coming counts as playing (pausing it waits for its audio).
        playing: aiStatus === 'speaking' || aiStatus === 'thinking',
        playLabel: isEnglish ? 'Resume' : 'استئناف',
      }
    const boardControlled = shown.open && shown.controls && !slotOptions
    const overlayShown = boardControlled && playbackOverlay
    // Up while it's paused, fading away after a few seconds left alone
    // (core's useIdleControls); a tap on the board, the mouse moving over
    // it, or a press on one of them brings them back.
    const idleControls = useIdleControls(overlayShown && !overlayControls.playing)
    const lastPoke = useRef(0)
    const onBoardPointerMove = (event: React.PointerEvent) => {
      if (event.pointerType !== 'mouse' || overlayControls.playing) return
      // Not on every move: a few times a second is enough to keep them up.
      if (!idleControls.idle && event.timeStamp - lastPoke.current < 500) return
      lastPoke.current = event.timeStamp
      idleControls.poke()
    }
    // A tap on the board while it plays pauses it (with the buttons over the
    // board, bringing them up), in either layout (a tap only: not one on a
    // button, nor the end of selecting text).
    // Paused, a tap brings the buttons back (after they faded).
    const onBoardTap = (event: React.MouseEvent) => {
      if (boardControlled && !overlayControls.playing) {
        idleControls.poke()
        return
      }
      if (!boardControlled || !overlayControls.playing || !overlayControls.canToggle) return
      if ((event.target as Element).closest('button, a, input')) return
      if (window.getSelection()?.toString()) return
      overlayControls.toggle?.()
    }
    const renderBoardPlayback = () => {
      const c = overlayControls
      const pauseLabel = isEnglish ? 'Pause' : 'إيقاف مؤقت'
      return (
        // Media controls keep the same order and direction in RTL (see the
        // row's). Shown while it isn't playing, until left alone a while
        // (idleControls); otherwise only to the keyboard (focus on one of them).
        <div
          className='board-playback'
          dir='ltr'
          data-shown={idleControls.shown ? '' : undefined}
          data-idle={idleControls.idle ? '' : undefined}
          onPointerDown={idleControls.poke}
        >
          <button
            type='button'
            className='board-playback-btn board-playback-side'
            disabled={!c.hasPrevious}
            onClick={c.previous}
            aria-label={isEnglish ? 'Previous' : 'السابق'}
            title={isEnglish ? 'Previous' : 'السابق'}
          >
            <RotateCcw strokeWidth={2.25} />
          </button>
          {c.toggle && (
            <button
              type='button'
              className='board-playback-btn board-playback-main'
              disabled={!c.canToggle}
              onClick={c.toggle}
              aria-label={c.playing ? pauseLabel : c.playLabel}
              title={c.playing ? pauseLabel : c.playLabel}
            >
              {c.loading
                ? <LoaderCircle className='playback-btn-spinner' strokeWidth={2.25} />
                : c.playing ? <Pause strokeWidth={2.25} /> : <Play strokeWidth={2.25} />}
            </button>
          )}
          <button
            type='button'
            className='board-playback-btn board-playback-side'
            disabled={!c.hasNext}
            onClick={c.next}
            aria-label={isEnglish ? 'Next' : 'التالي'}
            title={isEnglish ? 'Next' : 'التالي'}
          >
            <RotateCw strokeWidth={2.25} />
          </button>
        </div>
      )
    }

    // Searching: where to look, as chips, in the bar over the field (the
    // user's call, 2026-11-14; the phone's too).
    const searchOptions = (
      <div className='search-options' role='radiogroup' aria-label={isEnglish ? 'Search in' : 'ابحث في'}>
        {(openBookUid ? (['book', 'books'] as const) : (['books'] as const)).map(key => {
          const on = key === 'books' ? !scopeBook : !!scopeBook
          return (
            <button
              key={key}
              type='button'
              role='radio'
              aria-checked={on}
              className={`search-option ${on ? 'on' : ''}`}
              onClick={() => setSearchScope(key)}
            >
              {key === 'book' ? SEARCH_WORDS[isEnglish ? 'en' : 'ar'].inThisBook : SEARCH_WORDS[isEnglish ? 'en' : 'ar'].allBooks}
            </button>
          )
        })}
      </div>
    )

    // Whether the panel shows open (not collapsed to its icon), on <html>,
    // for what's drawn against it elsewhere (the docked sheet's tint).
    useEffect(() => {
      document.documentElement.dataset.panelOpen = collapsed ? 'no' : 'yes'
      return () => { delete document.documentElement.dataset.panelOpen }
    }, [collapsed])

    // Compact: dragged down as every bottom sheet is (core's lib/swipeToClose,
    // the web's sheets' and the phone's): by the header, the field's row or
    // the deck's, or, by touch, its content while what's under the finger is
    // scrolled to its top (else, and upwards, the content scrolls). It
    // follows the finger down (never up); let go past a quarter of its
    // height or flicked, it goes into the deck from there (not off the
    // screen: the deck is where it closes to); else it settles back. A drag
    // starts past an 8px slop, mostly downwards, and the tap it would have
    // been is dropped. (Not on a board: its frame keeps its own touches.)
    const collapseFullyRef = useRef(collapseFully)
    collapseFullyRef.current = collapseFully
    useEffect(() => {
      const panel = panelRef.current
      if (!panel || !compact || collapsed) return
      const SLOP = 8
      let start: { id: number; x: number; y: number } | undefined
      let dragging = false
      let last = { y: 0, t: 0 }
      let velocity = 0
      const begin = (id: number, x: number, y: number, t: number) => {
        start = { id, x, y }
        dragging = false
        last = { y, t }
        velocity = 0
      }
      // Whether the move is the panel's (and it follows it).
      const follow = (x: number, y: number, t: number): boolean => {
        if (!start) return false
        const dx = x - start.x
        const dy = y - start.y
        if (!dragging) {
          if ((Math.abs(dx) > SLOP && Math.abs(dx) > Math.abs(dy)) || dy < -SLOP) { start = undefined; return false }
          if (dy < SLOP) return false
          dragging = true
        }
        const dt = t - last.t
        if (dt > 0) velocity = (y - last.y) / dt
        last = { y, t }
        panel.style.translate = `0 ${swipeOffset(dy - SLOP)}px`
        return true
      }
      const finish = (y: number, cancelled: boolean) => {
        if (!start) return
        const moved = y - start.y - SLOP
        start = undefined
        if (!dragging) return
        dragging = false
        // The tap under the finger is not a tap.
        const swallow = (e: MouseEvent) => { e.stopPropagation(); e.preventDefault() }
        window.addEventListener('click', swallow, { capture: true, once: true })
        setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 300)
        const dy = swipeOffset(moved)
        if (!cancelled && swipeCloses(moved, panel.getBoundingClientRect().height, velocity)) {
          dragOffset.current = dy
          collapseFullyRef.current()
          return
        }
        panel.style.removeProperty('translate')
        if (dy) panel.animate([{ translate: `0 ${dy}px` }, { translate: '0 0' }], { duration: 200, easing: 'cubic-bezier(0.2, 0, 0, 1)' })
      }
      // (The panel's own children: `:scope` in closest() is the element asked.)
      const within = (target: Element | null, selector: string) => target?.closest(selector)?.parentElement === panel
      // The handles: pointers (their vertical moves are the panel's, Panel.css touch-action).
      const down = (event: PointerEvent) => {
        if (event.button !== 0) return
        const target = event.target as Element | null
        if (!within(target, '[data-panel-head], .tools-bar, .panel-icons')) return
        begin(event.pointerId, event.clientX, event.clientY, event.timeStamp)
      }
      const move = (event: PointerEvent) => {
        if (start?.id !== event.pointerId) return
        if (follow(event.clientX, event.clientY, event.timeStamp)) panel.setPointerCapture?.(event.pointerId)
      }
      const up = (event: PointerEvent) => { if (start?.id === event.pointerId) finish(event.clientY, event.type === 'pointercancel') }
      // The content, by touch, from its top: touch events, as a pointer's
      // move there is the scroll's (the browser takes it).
      const TOUCH = -1
      const scrolledFromTop = (target: Element | null): boolean => {
        for (let el = target; el && el !== panel; el = el.parentElement) {
          if (el.scrollHeight > el.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(el).overflowY) && el.scrollTop > 1) return true
        }
        return false
      }
      const touchStart = (event: TouchEvent) => {
        if (event.touches.length !== 1) { start = undefined; return }
        const target = event.target as Element | null
        if (!within(target, '.panel-content') || target?.closest('iframe') || scrolledFromTop(target)) return
        const touch = event.touches[0]
        begin(TOUCH, touch.clientX, touch.clientY, event.timeStamp)
      }
      const touchMove = (event: TouchEvent) => {
        if (start?.id !== TOUCH) return
        const touch = event.touches[0]
        if (follow(touch.clientX, touch.clientY, event.timeStamp) && event.cancelable) event.preventDefault()
      }
      const touchEnd = (event: TouchEvent) => {
        if (start?.id !== TOUCH) return
        finish(event.changedTouches[0]?.clientY ?? last.y, event.type === 'touchcancel')
      }
      panel.addEventListener('pointerdown', down)
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', up)
      window.addEventListener('pointercancel', up)
      panel.addEventListener('touchstart', touchStart, { passive: true })
      panel.addEventListener('touchmove', touchMove, { passive: false })
      panel.addEventListener('touchend', touchEnd)
      panel.addEventListener('touchcancel', touchEnd)
      return () => {
        panel.removeEventListener('pointerdown', down)
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', up)
        window.removeEventListener('pointercancel', up)
        panel.removeEventListener('touchstart', touchStart)
        panel.removeEventListener('touchmove', touchMove)
        panel.removeEventListener('touchend', touchEnd)
        panel.removeEventListener('touchcancel', touchEnd)
        panel.style.removeProperty('translate')
      }
    }, [compact, collapsed])

    // Compact: no bar alone. The area closed (its tab's icon, back, or by
    // itself), the panel goes on into the deck once it has.
    useEffect(() => {
      // (Core's rule, the phone's too: lib/panelStages.)
      if (panelStageStep({ barStage: !compactOn, pinned: side, collapsed: isCollapsed, areaOpen }) === 'collapse') collapseToIcon(true)
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [compactOn, side, isCollapsed, areaOpen])

    // (The pending collapse, once the area has closed.)
    useEffect(() => {
      if (shown.open || !collapsePending.current) return
      collapsePending.current = false
      collapseToIcon()
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [shown.open])

    // The companion's icon (in the bar's trailing controls; alone at the
    // corner collapsed).
    const aiButton = (
    <button
      ref={aiIconRef}
      className={"ai-control " + iconStatus}
      // Always shown, home's banner too (it no longer steps back there).
      // Searching (the trial's bar), or on the notes: back to the companion.
      onClick={searchMode || notesMode ? () => selectPanelTab('chats') : iconAction}
      aria-disabled={!searchMode && !notesMode && !iconAction}
      aria-label={iconLabel}
      title={iconLabel}
    >
      <span className="ai-ring"></span>

      {/* Offline, the character keeps its shape with a searching wifi
          signal in its face's place (the same element, so it fades
          between them); the dot matrix shows a wifi-off glyph. */}
      {iconStatus == "offline" && AI_ICON_STYLE !== 'character' && (
        <span className="ai-core">
          <WifiOff className="ai-core-icon" strokeWidth={2.25} />
        </span>
      )}
      {(iconStatus != "offline" || AI_ICON_STYLE === 'character') && (
        <span className={`ai-core ${AI_ICON_STYLE}`}>
          {AI_ICON_STYLE === 'dot-matrix' && iconStatus != "offline" && <AiDotMatrix status={iconStatus} />}
          {AI_ICON_STYLE === 'character' && <AiCharacter status={previewStatus && previewStatus !== 'resting' ? previewStatus : iconStatus} control={previewStatus ? undefined : iconControl} resting={previewStatus === 'resting' || (!previewStatus && companionResting)} rtl={!isEnglish} />}
        </span>
      )}
    </button>
    )

    return (
      <div ref={panelRef} style={{ '--keyboard-inset': `${keyboardInset}px`, '--tile-shape': TILE_SHAPE } as React.CSSProperties} className={`panel panel-content-${shownCount} ${toolLocation} ${shown.open ? '' : 'minimized'} ${shown.open && shown.controls ? 'has-playback' : ''} ${shown.open && shown.controls && playbackOverlay ? 'playback-overlay' : ''} ${shown.open && shown.main && !shown.board ? 'main-only' : ''} ${shown.open && shown.history ? 'history-open' : ''} ${header === 'conversation' || header === 'knowledge' || header === 'search' || header === 'notes' ? 'conv-open' : ''} ${historyOpen && historyPane === 'knowledge' ? 'knowledge-open' : ''} ${header === 'step' ? 'step-open' : ''} ${collapsed ? 'collapsed' : ''} ${side ? 'side' : ''} ${pairOn && !collapsed ? 'bar-pair' : ''} ${searchMode ? 'search-mode' : ''} ${notesMode ? 'notes-mode' : ''} ${knowledgeSheetOpen ? 'sheet-docked' : ''} ${micStatus ? 'mic-on' : ''} ${arranged ? 'compact-layout' : ''}`}>
        {/* Actions above the panel, at its start side, as wide as what's
            in them: the step's page, when a step picked from the chat is
            about another page than the one open. */}
        {/* (On the trial with the panel open too: at the leading side, level
            with the companion's and search's row; collapsed, beside the icon.) */}
        {(!pairOn || !collapsed) && shown.open && stepPage && (
          <div className='panel-actions'>
            <button type='button' className='panel-action' onClick={goToStepPage}>
              <BookOpen strokeWidth={2} aria-hidden='true' />
              <span>{isEnglish ? 'Go to the page' : 'انتقل إلى الصفحة'}</span>
            </button>
          </div>
        )}
        {/* The trial's: above the panel (in the side column, its upper part),
            the card when one is open (the knowledge, or search: empty for
            now), then the buttons row between it and the panel: the
            knowledge and search toggles, and the step's page. */}
        {/* The trial's (panel open): the companion's icon and search above the
            panel, at its top edge on the trailing side, a small gap between;
            the one in use the larger (Panel.css, panel-icons). */}
        {/* The answer's options and captions, in a bubble right over the
            icon. In the panel itself, not the bar's row: that row scrolls
            sideways when full, which cut the bubble off above it (2026-12-01). */}
        <CompanionBubble
          options={bubbleOptions}
          caption={bubbleCaption}
          collapsed={companionBubble.collapsed}
          onCollapse={companionBubble.collapse}
          onExpand={companionBubble.expand}
          onPick={text => { if (requireConnection()) sendText(text) }}
          iconRef={aiIconRef}
          anchorKey={pairOn && !collapsed ? 'above' : 'bar'}
          lang={isEnglish ? 'en' : 'ar'}
        />
        {pairOn && !collapsed && (
          <div className='panel-icons'>
            {/* Collapse to the icon: a small arrow at the trailing side of the
                companion's icon (not beside the page as a column, which
                stays open). */}
            {collapseOn && !side && (
              <button
                type='button'
                className='panel-collapse-btn'
                onClick={collapseFully}
                aria-label={isEnglish ? 'Collapse' : 'تصغير'}
                title={isEnglish ? 'Collapse' : 'تصغير'}
              >
                <ChevronDown strokeWidth={2.4} aria-hidden='true' />
              </button>
            )}
            {aiButton}
              <button
                type='button'
                className={`search-control ${searchMode ? 'active' : ''}`}
                onClick={() => selectPanelTab(searchMode ? 'chats' : 'search')}
                aria-pressed={searchMode}
                aria-label={isEnglish ? 'Search' : 'بحث'}
                title={isEnglish ? 'Search' : 'بحث'}
              >
                <Search strokeWidth={2.25} aria-hidden='true' />
              </button>
              {/* Notes, after search (coming soon: its tab says so). */}
              <button
                type='button'
                className={`notes-control ${notesMode ? 'active' : ''}`}
                onClick={() => selectPanelTab('notes')}
                aria-pressed={notesMode}
                aria-label={NOTES_WORDS[isEnglish ? 'en' : 'ar'].title}
                title={NOTES_WORDS[isEnglish ? 'en' : 'ar'].title}
              >
                <NotebookPen strokeWidth={2.25} aria-hidden='true' />
              </button>
          </div>
        )}
        {/* Collapsed to the AI icon: the buttons row beside the icon, at its
            leading side, and an open card above it (Panel.css). */}
        {aboveOn && (
          <div className={`panel-above ${knowledgeAboveOpen ? 'open' : ''}`}>
            {knowledgeAboveOpen && (
              <div className='knowledge-above' role='region' aria-label={knowledgeTabLabel}>
                <div className='panel-conv-head knowledge-above-head'>
                  <KnowledgeHeader title={knowledgeTitle} view={itemsView} onView={setItemsView} onBack={openKnowledgeItem ? closeItemInTab : undefined} isEnglish={isEnglish} />
                </div>
                <div ref={knowledgeAboveOpen ? knowledgePaneRef : undefined} className='knowledge-pane knowledge-above-body'>
                  <PageKnowledgeList
                    knowledge={knowledge}
                    active={knowledgeAboveOpen}
                    analysis={knowledgeAnalysis}
                    onExplained={showLive}
                    isEnglish={isEnglish}
                    bookDir={openBookDirection}
                    view={itemsView}
                    openedUid={openKnowledgeItem}
                    onOpenItem={openItemInTab}
                    openPageIndex={openPageIndex}
                    onGoToPage={goToPageIndex}
                  />
                </div>
              </div>
            )}
            <div className='panel-above-actions'>
              {/* (No knowledge beside the collapsed icon: it's the reader's gem.) */}
              {collapsed && <button
                type='button'
                className='panel-action panel-action-knowledge panel-action-s'
                onClick={() => openTabFromIcon('search')}
                aria-label={isEnglish ? 'Search' : 'بحث'}
                title={isEnglish ? 'Search' : 'بحث'}
              >
                <Search strokeWidth={2} aria-hidden='true' />
              </button>}
              {collapsed && <button
                type='button'
                className='panel-action panel-action-knowledge panel-action-n'
                onClick={() => openTabFromIcon('notes')}
                aria-label={NOTES_WORDS[isEnglish ? 'en' : 'ar'].title}
                title={NOTES_WORDS[isEnglish ? 'en' : 'ar'].title}
              >
                <NotebookPen strokeWidth={2} aria-hidden='true' />
              </button>}
              {/* (On the trial with the panel open, it's in the icons' row.) */}
              {shown.open && stepPage && !(pairOn && !collapsed) && (
                <button type='button' className='panel-action' onClick={goToStepPage}>
                  <BookOpen strokeWidth={2} aria-hidden='true' />
                  <span>{isEnglish ? 'Go to the page' : 'انتقل إلى الصفحة'}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Compact (lib/panelLayout): the board a tab here, between Chat and
            Files, and the header over the board view too (no Board icon). */}
        {(header === 'conversation' || (arranged && header === 'step')) && (
          <div className='panel-conv-head' data-panel-head>
            <ConversationHeader
              lang={isEnglish ? 'en' : 'ar'}
              tab={tab}
              onTab={next => {
                if (panelTab !== 'chats') selectPanelTab('chats')
                selectTab(next)
              }}
              onShowAll={() => {
                showAllConversations()
                if (panelTab !== 'chats') selectPanelTab('chats')
              }}
              board={arranged ? {
                label: boardTabLabel,
                icon: <BoardTabIcon drawing={illustrating} />,
                selected: header === 'step',
                onSelect: () => { if (panelTab !== 'board') selectPanelTab('board') },
              } : undefined}
            />
          </div>
        )}
        {/* The knowledge tab's header: the conversation's band, its title
            and the detailed / brief toggle. */}
        {header === 'search' && (
          <div className='panel-conv-head' data-panel-head>
            <div className='conv-head knowledge-head'><span className='knowledge-head-title'>{isEnglish ? 'Search' : 'بحث'}</span></div>
          </div>
        )}
        {header === 'notes' && (
          <div className='panel-conv-head' data-panel-head>
            <div className='conv-head knowledge-head'><span className='knowledge-head-title'>{NOTES_WORDS[isEnglish ? 'en' : 'ar'].title}</span></div>
          </div>
        )}
                {header === 'knowledge' && (
          <div className='panel-conv-head' data-panel-head>
            <KnowledgeHeader title={knowledgeTitle} view={itemsView} onView={setItemsView} onBack={openKnowledgeItem ? closeItemInTab : undefined} isEnglish={isEnglish} />
          </div>
        )}

        <div
          ref={contentAreaRef}
          className={`panel-content`}
        >

          <div
            ref={mainRef}
            className={`panel-content-main ${shown.main ? "visible" : ""
              }`}
          >
            {/* A step picked from the chat: what the tutor said then, a line
                at a time as live: the first until its audio plays, then the
                one being heard. All of it if it has no audio. */}
            {shownStep?.text && ccEnabled && (
              shownStep.audio?.length
                ? (() => {
                  const line = shownStep.audio[Math.min(stepLine ?? 0, shownStep.audio.length - 1)]
                  return <CaptionText text={line.caption} lang={line.lang} getProgress={getStepProgress} />
                })()
                : (
                  // As the live caption: only the text follows its language
                  // (each line its own), the bubble keeps the panel's
                  // direction (its tail on the AI's side).
                  <div className='panel-caption'>
                    {shownStep.lines?.length
                      ? shownStep.lines.map((line, i) => (
                        <div key={i} className='panel-caption-text' dir={lineDirection(line.lang)}><MathText text={line.text} rtl={line.lang === 'ar'} /></div>
                      ))
                      : <div className='panel-caption-text' dir='auto'><MathText text={shownStep.text} /></div>}
                  </div>
                )
            )}
            {/* No board and captions off (not muted): nothing to see but how
                to read it. */}
            {shownStep && !board && !ccEnabled && (
              <p className='panel-board-empty'>
                {isEnglish
                  ? COMPANION_WORDS.en.muteToRead
                  : COMPANION_WORDS.ar.muteToRead}
              </p>
            )}
            {/* With no board to sit under, Previous/Next go here. */}
            {shownStep && !board && (
              <div className='panel-step-controls'>{renderStepControls()}</div>
            )}

            {!shownStep && boardTabEmpty && (
              <p className='panel-board-empty'>
                {isEnglish
                  ? COMPANION_WORDS.en.boardEmpty
                  : COMPANION_WORDS.ar.boardEmpty}
              </p>
            )}

            {!shownStep && !boardTabEmpty && main.showCaption && <CaptionText text={main.captionText!} lang={main.captionLang} />}

            {/* What the AI is working on in the background, under the caption. */}
            <AiTasks
              tasks={shownStep ? [] : main.aiTasks}
              lang={isEnglish ? 'en' : 'ar'}
              onStop={stopAiTask}
              onDismiss={dismissAiTask}
            />
          </div>

          <div ref={boardColumnRef} className='panel-board-column'>
            <div ref={containerRef}
              className={`panel-content-whiteboard ${shown.board ? "visible" : ""
                } ${slotOptions ? 'has-options' : ''}`}
              data-options-over={optionsOverBoard ? '' : undefined}
              onClick={onBoardTap}
              onPointerMove={onBoardPointerMove}
            >

                <div ref={contentRef} className='panel-content-whiteboard-content' hidden={!!slotOptions && !optionsOverBoard}>
                  <BoardView board={board} dir={boardDir} lines={shownBoardLines} onElementClick={onBoardElementClick} sounds={!muted} source={shownStep?.key ?? 'live'} />
                </div>
                {/* Options in the board's place: over the board up, else
                    on their own. */}
                {slotOptions && (
                  <div className='panel-slot-options'>{renderOptions(slotOptions.message, slotOptions.key)}</div>
                )}
                {overlayShown && renderBoardPlayback()}
                {/* Which step this is among the conversation's: over the
                    board while it's paused (not while it plays), as the
                    playback buttons. */}
                {shown.board && shownStep && stepIndex >= 0 && !slotOptions && (
                  <span
                    className='board-step-position'
                    data-shown={overlayControls.playing || (overlayShown && !idleControls.shown) ? undefined : ''}
                    data-idle={idleControls.idle ? '' : undefined}
                    dir='auto'
                  >
                    {isEnglish
                      ? `Step ${stepIndex + 1} of ${boardSteps.length}`
                      : `الخطوة ${stepIndex + 1} من ${boardSteps.length}`}
                  </span>
                )}
            </div>

            {/* Media controls keep the same order and direction in RTL, as in
                every major player; they follow time, not reading order. */}
            {/* (Previous / Play / Next: in the bar now, not under the board.) */}
            {/* Over the board in the overlay layout, but options in its
                place have nothing to be over: the row under them, then. */}
            {shown.controls && (!playbackOverlay || !!slotOptions) && !shownStep && (
              <div ref={controlsRef} className='playback-controls' dir='ltr'>
                <button
                  className='playback-btn'
                  disabled={!playback.hasPrevious}
                  onClick={() => liveStep('previous')}
                  aria-label={isEnglish ? 'Previous' : 'السابق'}
                  title={isEnglish ? 'Previous' : 'السابق'}
                >
                  <RotateCcw strokeWidth={2.25} />
                </button>

                {/* Pause / resume, like the AI icon (the same calls, which also
                    tell the backend; the icon itself is unchanged). Resume
                    also plays a step gone back to with Previous, which waits
                    paused at its start. Disabled while the answer is still
                    coming (stopping it stays on the AI icon) or when nothing
                    is playing. */}
                <button
                  className='playback-btn'
                  disabled={aiStatus !== 'speaking' && aiStatus !== 'paused'}
                  onClick={() => {
                    if (aiStatus === 'speaking') void pauseRequest()
                    else if (aiStatus === 'paused') void resumeRequest()
                  }}
                  aria-label={aiStatus === 'paused'
                    ? (isEnglish ? 'Resume' : 'استئناف')
                    : (isEnglish ? 'Pause' : 'إيقاف مؤقت')}
                  title={aiStatus === 'paused'
                    ? (isEnglish ? 'Resume' : 'استئناف')
                    : (isEnglish ? 'Pause' : 'إيقاف مؤقت')}
                >
                  {aiStatus === 'speaking' || aiStatus === 'thinking'
                    ? <Pause strokeWidth={2.25} />
                    : <Play strokeWidth={2.25} />}
                </button>

                <button
                  className='playback-btn'
                  disabled={!playback.hasNext}
                  onClick={() => liveStep('next')}
                  aria-label={isEnglish ? 'Next' : 'التالي'}
                  title={isEnglish ? 'Next' : 'التالي'}
                >
                  <RotateCw strokeWidth={2.25} />
                </button>
              </div>
            )}
            {/* Compact (lib/panelLayout): a step's Previous / Play / Next
                under its board too (the bar has no row for them; the board
                that much shorter). */}
            {arranged && shown.controls && !playbackOverlay && shownStep && renderStepControls(controlsRef)}
          </div>

          {/* Expanded, in place of the main area and board: all conversations,
              or the current one in tabs. */}
          <div ref={historyRef} className={`panel-history ${historyOpen ? 'visible' : ''}`} inert={!historyOpen}>
            <div ref={listPaneRef} className='panel-history-pane' hidden={historyPane !== 'list'}>
              <ConversationList
                loadKey={listLoadKey}
                active={historyOpen && historyPane === 'list'}
                lang={isEnglish ? 'en' : 'ar'}
                currentUid={conversationUid}
                onOpen={openConversation}
                onNew={startNewConversation}
              />
            </div>
            <div ref={conversationPaneRef} className='panel-history-pane conv-pane' hidden={historyPane !== 'conversation'}>
<div className='conv-tabpanel' role='tabpanel' id={tabPanelId('chat')} aria-labelledby={tabId('chat')} hidden={tab !== 'chat'}>
                <ConversationHistory
                  loadKey={historyLoadKey}
                  conversationUid={conversationUid}
                  following={historyLoadKey > 0}
                  visible={historyOpen && historyPane === 'conversation' && tab === 'chat'}
                  lang={isEnglish ? 'en' : 'ar'}
                  selectedKey={boardStep?.key}
                  onSelect={openHistoryStep}
                  onOpenImage={openImages}
                  onStepsChange={setChatSteps}
                  playing={liveAnswerPlaying}
                  replay={chatReplay}
                  onPlay={step => chatPlay.play(step, stepReplay.toggle)}
                  onShowLive={showLive}
                  onAnswerOption={option => { if (requireConnection()) sendText(option) }}
                />
              </div>

              <div className='conv-tabpanel' role='tabpanel' id={tabPanelId('files')} aria-labelledby={tabId('files')} hidden={tab !== 'files'}>
                <ConversationFiles
                  loadKey={filesLoadKey}
                  conversationUid={conversationUid}
                  active={historyOpen && historyPane === 'conversation' && tab === 'files'}
                  lang={isEnglish ? 'en' : 'ar'}
                  onOpenImage={openImages}
                  onAddImage={() => imageInputRef.current?.click()}
                  canAdd={connected}
                />
              </div>
            </div>
            {/* Notes (its tab): coming soon. */}
            <div className='panel-history-pane knowledge-pane' hidden={historyPane !== 'notes'}>
              <div className='notes-soon'>
                <span className='notes-soon-icon' aria-hidden='true'><NotebookPen strokeWidth={2} /></span>
                <strong>{NOTES_WORDS[isEnglish ? 'en' : 'ar'].soon}</strong>
                <p>{NOTES_WORDS[isEnglish ? 'en' : 'ar'].soonText}</p>
              </div>
            </div>
            {/* Search (its tab). */}
            <div className='panel-history-pane knowledge-pane' hidden={historyPane !== 'search'}>
              <PanelSearch resourceUid={scopeBook} enabled={searching} retryKey={searchRetry} lang={isEnglish ? 'en' : 'ar'} onOpen={openSearchHit} onRetry={() => setSearchRetry(n => n + 1)} />
            </div>
            {/* The open page's terms and concepts (its tab). Explain shows
                the answer in the board tab. */}
            <div ref={knowledgeAbove ? undefined : knowledgePaneRef} className='panel-history-pane knowledge-pane' hidden={historyPane !== 'knowledge' || knowledgeAbove}>
              <PageKnowledgeList
                knowledge={knowledge}
                active={historyOpen && historyPane === 'knowledge'}
                analysis={knowledgeAnalysis}
                onExplained={showLive}
                isEnglish={isEnglish}
                bookDir={openBookDirection}
                view={itemsView}
                openedUid={openKnowledgeItem}
                onOpenItem={openItemInTab}
                openPageIndex={openPageIndex}
                onGoToPage={goToPageIndex}
              />
            </div>
          </div>

        </div>

        {/* The trial's knowledge over the page: the shared sheet (a card
            centred over the page, from the bottom on a phone), its header
            the knowledge tab's; persistent: only its × (or the reader's gem)
            closes it, the page behind stays usable; a sheet from the bottom
            at every width. */}
        {/* Both open — the docked sheet and the panel in front of it — the page behind dimmed (2026-11-26, the
            user's call: asking about the sheet, two layers over the page, the page a distraction). Persistent as
            ever: the sheet alone leaves the page undimmed, usable. A tap on the dim does nothing (2026-11-28, the
            user's call: it put the panel away); it keeps the dimmed page from being used. Under the sheet (z 50)
            and the panel (100). */}
        {createPortal(
          <div
            aria-hidden
            data-state={(knowledgeSheetOpen || (imagesSheetOpen && !!viewer && !side)) && !collapsed ? 'open' : 'closed'}
            className='docked-dim fixed inset-0 z-[49] bg-scrim'
          />,
          document.body,
        )}
        {knowledgeAbove && !side && (
          <Sheet open={knowledgeSheetOpen} onOpenChange={setKnowledgeCardOpen} lang={isEnglish ? 'en' : 'ar'} title={knowledgeTabLabel} docked>
            {/* The title, and on its line the detailed / brief toggle (not
                while an item is open: its Back is below). */}
            {/* Its head (the title row, an item's Back) stays at the top as the list scrolls under it (2026-11-26, the
                user: the phone's does). */}
            <div className='knowledge-sheet-top' ref={knowledgeTopRef}>
            <div className='knowledge-sheet-title-row'>
              <h2 className='knowledge-sheet-title'>
                {KNOWLEDGE_WORDS[isEnglish ? 'en' : 'ar'].title(!!knowledge?.sectionTitle)}
              </h2>
              {!openKnowledgeItem && <KnowledgeViewToggle view={itemsView} onView={setItemsView} isEnglish={isEnglish} />}
              {/* Its × at the row's end. */}
              {/* (A sheet's own ×, Sheet's: a round on the surface's second
                  tone; on the tint, the tiles' fill: knowledge-tile.) */}
              <button
                type='button'
                className='knowledge-tile flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-text-muted transition-transform duration-100 hover:text-text active:scale-97'
                onClick={() => setKnowledgeCardOpen(false)}
                aria-label={isEnglish ? 'Close' : 'إغلاق'}
                title={isEnglish ? 'Close' : 'إغلاق'}
              >
                <X className='size-5' strokeWidth={2} aria-hidden='true' />
              </button>
            </div>
            {/* An item open: Back and its topic's name. (The section's name
                under the title is gone, the user's call, 2026-11-14.) */}
            {openKnowledgeItem && (
              <div className='panel-conv-head knowledge-sheet-head'>
                <KnowledgeHeader title={knowledgeTitle} view={itemsView} onView={setItemsView} onBack={closeItemInTab} isEnglish={isEnglish} toggle={false} />
              </div>
            )}
            </div>
            <div ref={knowledgeSheetOpen ? knowledgePaneRef : undefined} className='knowledge-sheet-body'>
              <PageKnowledgeList
                knowledge={knowledge}
                active={knowledgeSheetOpen}
                analysis={knowledgeAnalysis}
                onExplained={() => { setKnowledgeCardOpen(false); showLive() }}
                isEnglish={isEnglish}
                bookDir={openBookDirection}
                view={itemsView}
                openedUid={openKnowledgeItem}
                onOpenItem={openItemInTab}
                openPageIndex={openPageIndex}
                onGoToPage={goToPageIndex}
              />
            </div>
          </Sheet>
        )}

        {viewer && side && imagesSheetOpen && (
          <ImageViewer
            images={viewer.images}
            index={viewer.index}
            onIndexChange={index => setViewer(current => current && { ...current, index })}
            onClose={closeImages}
            panelAt={toolLocation}
            lang={isEnglish ? 'en' : 'ar'}
          />
        )}
        {!side && (
          <Sheet open={imagesSheetOpen && !!viewer} onOpenChange={next => { if (!next) closeImages() }} lang={isEnglish ? 'en' : 'ar'} title={isEnglish ? 'Files' : 'المرفقات'} docked>
            {viewer && (
              <ImageSheetBody
                images={viewer.images}
                index={viewer.index}
                onIndexChange={index => setViewer(current => current && { ...current, index })}
                onClose={closeImages}
                lang={isEnglish ? 'en' : 'ar'}
              />
            )}
          </Sheet>
        )}

        <div className='tools-bar'>


          {/* The bar's first row: the tabs, a step's Previous / Play / Next,
              the voice controls. As the bar's grid items (display: contents);
              compact (lib/panelLayout), one row in the deck's, at its leading
              side (Panel.css). */}
          <div className='bar-row'>
          {/* A step's board showing: its Previous / Play / Next in the bar's
              middle (not a row under the board: the panel's that much
              shorter, --playback-row 0). */}
          {shown.controls && !playbackOverlay && shownStep && !arranged && (
            <div className='bar-step-controls'>{renderStepControls(controlsRef)}</div>
          )}

          <div className='controls-right'>


            {/* On the trial (open), the icon is above the panel instead (panel-icons). */}
            {!(pairOn && !collapsed) && aiButton}


            {/* Mute the companion's voice (the mic is in the text box): captions come on with it. */}
            <button
              className={`control-btn mic-btn mute-btn ${muted ? 'muted' : ''}`}
              onClick={toggleMute}
              aria-pressed={muted}
              aria-label={muteLabel}
              title={muteLabel}
            >
              {muted ? <VolumeX strokeWidth={2.25} /> : <Volume2 strokeWidth={2.25} />}
            </button>

            {/* The speed only with the voice on (muted, the captions are
                read at the reader's own pace). */}
            {!muted && (
              <button
                className={`control-btn rate-btn ${speed.rate !== 1 ? 'changed' : ''}`}
                onClick={cycleRate}
                aria-label={speedLabel}
                title={speedLabel}
              >
                {/* The speedometer marks the control at normal speed; once
                    changed, it says which way. */}
                {speed.rate === 1
                  ? <SpeedometerIcon />
                  : <span>{isEnglish ? speed.en : speed.ar}</span>}
              </button>
            )}

            {/* No CC button for now (the room went to the tabs): the voice,
                captions and speed controls are to be reworked. Captions
                show while the tutor is muted (the mute button is their switch). */}
            {/* Last of the trailing group, round as the voice controls:
                opens the page's analysis tools (parts,
                words, markers...) in a bar at the screen's side, and closes it.
                In development only (npm run dev), as the design lab. */}
            {import.meta.env.DEV && (
            <button
              className={`control-btn parts-btn ${pageToolsOpen ? 'on' : ''}`}
              onClick={() => setPageToolsOpen(!pageToolsOpen)}
              aria-pressed={pageToolsOpen}
              aria-label={isEnglish ? 'Page analysis tools' : 'أدوات تحليل الصفحة'}
              title={isEnglish ? 'Page analysis tools' : 'أدوات تحليل الصفحة'}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
                <circle cx="15" cy="7" r="2" />
                <circle cx="9" cy="17" r="2" />
              </svg>
            </button>
            )}
            {import.meta.env.DEV && pageToolsOpen && <PageTools isEnglish={isEnglish} />}

          </div>


          {/* (Compact: no tabs here; the board's in the conversation's
              header, and the companion's face goes back to the
              conversations from search or notes.) */}
          {!arranged && <div className='control-group'>

{/* No Move up/down button. Nor does it move out of the laser's way by
    itself any more: the reader scrolls the page instead (see Reader). */}

            {/* No minimize/restore button: the panel opens and closes by
                itself (with captions, a board, options), and the AI icon
                collapses the idle bar. */}


            {/* The tabs, icons only, in this order (conversations,
                knowledge, board), grouped:
                each goes to its tab as it was left; the one showing hides
                the area (or shows it again). 'on' while its tab shows. */}
            <div className='panel-tabs' role='group' aria-label={isEnglish ? 'Panel' : 'اللوحة'}>
            <button
              className={`panel-tab ${areaOpen && panelTab === 'chats' ? 'on' : ''}`}
              onClick={() => selectPanelTab('chats')}
              aria-pressed={areaOpen && panelTab === 'chats'}
              aria-label={isEnglish ? 'Conversations' : 'المحادثات'}
              title={isEnglish ? 'Conversations' : 'المحادثات'}
            >
              <ChatIcon style={isEnglish ? undefined : { transform: 'scaleX(-1)' }} />
            </button>
            <button
              className={`panel-tab ${areaOpen && panelTab === 'board' ? 'on' : ''}`}
              onClick={() => selectPanelTab('board')}
              aria-pressed={areaOpen && panelTab === 'board'}
              aria-label={boardTabLabel}
              title={boardTabLabel}
            >
              <BoardTabIcon drawing={illustrating} />
            </button>
            </div>
          </div>}
          {/* Compact: searching, where to look is this row (the other
              controls step aside). */}
          {arranged && searching && searchOptions}
          </div>

          {/* Searching: where to look, over the field (the bar's first row). */}
          {searching && !arranged && searchOptions}
          {/* Searching: where to look, as chips over the field (placeholders
              for now: picking one only marks it). */}

          {/* On its own row under the buttons, across the whole panel. */}
          <div className='tools-input'>
            {/* A label, so a click or tap anywhere on the pill focuses the input. */}
            <label className={`input-wrapper ${connected ? '' : 'disabled'}`}>
              <PanelTextField
                  inputRef={textInputRef}
                  disabled={!connected}
                  searching={searching}
                  onSearchText={searchText.set}
                  onSend={sendText}
                  placeholder={searching
                    ? SEARCH_WORDS[isEnglish ? 'en' : 'ar'].placeholder
                    : connected && micStatus
                    ? COMPANION_WORDS[isEnglish ? 'en' : 'ar'].listening
                    : connected
                    ? (isEnglish ? 'Write..' : 'اكتب..')
                    : (isEnglish ? 'Offline — reconnecting..' : 'غير متصل — جارٍ إعادة الاتصال..')}
                />

                {/* At the input's end: the mic (speak instead of typing; on,
                    the live tint), then + (attach, practise) last, at the
                    trailing edge. */}
                {!searching && <button
                  type='button'
                  className={`input-attach-btn input-mic-btn ${micStatus ? 'on' : ''}`}
                  onClick={micStatus ? stopMic : startMic}
                  disabled={micStarting}
                  aria-pressed={micStatus}
                  aria-label={micLabel}
                  title={micLabel}
                >
                  <Mic strokeWidth={2.25} />
                </button>}
                {/* While an image uploads, its progress shows in +'s place.
                    Searching: neither the mic nor + (only the field). */}
                {searching ? null : uploading ? (
                  <span
                    className='input-attach-progress'
                    role='progressbar'
                    aria-label={isEnglish ? 'Uploading image' : 'جارٍ رفع الصورة'}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(uploadProgress * 100)}
                    style={{ '--progress': uploadProgress } as React.CSSProperties}
                  />
                ) : (
                  <DropdownMenu.Root dir={isEnglish ? 'ltr' : 'rtl'}>
                    <DropdownMenu.Trigger asChild>
                      <button
                        type='button'
                        className='input-attach-btn'
                        disabled={!connected}
                        aria-label={isEnglish ? 'Add' : 'إضافة'}
                        title={isEnglish ? 'Add' : 'إضافة'}
                      >
                        <Plus strokeWidth={2.25} />
                      </button>
                    </DropdownMenu.Trigger>
                    <DropdownMenu.Portal>
                      {/* As the design system's menus and the phone's + sheet (design-system.md): a floating card, its
                          title, each way a row: its icon on a tile, its name and a line saying what it does; the
                          reader's practice after a divider. */}
                      <DropdownMenu.Content
                        side={toolLocation === 'up' ? 'bottom' : 'top'}
                        align='end'
                        sideOffset={10}
                        collisionPadding={12}
                        onCloseAutoFocus={e => e.preventDefault()}
                        // Above the panel (z-index 100).
                        className='z-[200] w-[300px] max-w-[calc(100vw-24px)] rounded-[22px] bg-surface p-2 shadow-[var(--shadow-floating)]'
                      >
                        <DropdownMenu.Label className='px-2.5 pb-1.5 pt-1 text-[13px] font-semibold text-text-muted'>
                          {attachWords[inReader && practiceHere ? 'add' : 'attach']}
                        </DropdownMenu.Label>
                        {([
                          { key: 'camera', icon: Camera, sailorIcon: 'camera', tint: 'sea', title: attachWords.takePhoto, line: attachWords.takePhotoLine, onSelect: takePhoto },
                          { key: 'library', icon: ImageIcon, sailorIcon: 'photo', tint: 'sand', title: attachWords.choosePhoto, line: attachWords.choosePhotoLine, onSelect: () => imageInputRef.current?.click() },
                        ] as const).map(row => (
                          <AttachRow key={row.key} icon={row.icon} sailorIcon={row.sailorIcon} tint={row.tint} title={row.title} line={row.line} onSelect={row.onSelect} />
                        ))}
                        {/* Practise what's open: cards or a quiz on the open
                            page's section (its topics; the page's in a book
                            without sections), the type already picked. */}
                        {inReader && practiceHere && (
                          <>
                            <DropdownMenu.Separator className='mx-2 my-1.5 h-px bg-border' />
                            {(['flashcards', 'quiz'] as const).map(kind => (
                              <AttachRow
                                key={kind}
                                icon={kind === 'flashcards' ? Layers : CircleHelp}
                                sailorIcon={kind === 'flashcards' ? 'cards' : 'quiz'}
                                tint={kind === 'flashcards' ? 'sand' : 'sea'}
                                title={PRACTICE_WORDS[isEnglish ? 'en' : 'ar'].kinds[kind].name}
                                line={PRACTICE_WORDS[isEnglish ? 'en' : 'ar'].kinds[kind].line}
                                onSelect={() => openPracticeStart({ ...practiceHere, kind })}
                              />
                            ))}
                          </>
                        )}
                      </DropdownMenu.Content>
                    </DropdownMenu.Portal>
                  </DropdownMenu.Root>
                )}
                </label>

                <input
                  ref={imageInputRef}
                  type='file'
                  accept='image/*'
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (file && requireConnection()) void uploadImage(file)
                  }}
                />
                <input
                  ref={cameraInputRef}
                  type='file'
                  accept='image/*'
                  capture='environment'
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (file && requireConnection()) void uploadImage(file)
                  }}
                />
                <CameraDialog
                  open={cameraOpen}
                  lang={isEnglish ? 'en' : 'ar'}
                  onClose={() => setCameraOpen(false)}
                  onCapture={(file) => {
                    setCameraOpen(false)
                    if (requireConnection()) void uploadImage(file)
                  }}
                />
          </div>


        </div>
      </div>
    );
  });

export default Panel;

// A row of the field's + menu (as the phone's + sheet's): its icon on a tile, its name and a line saying what it does.
// The kids' theme: its own icon (core's sailorIcons) on the sea's tint or sand (as its practice start cards).
function AttachRow({ icon: Icon, sailorIcon, tint, title, line, onSelect }: { icon: React.ComponentType<{ className?: string; strokeWidth?: number; 'aria-hidden'?: boolean | 'true' }>; sailorIcon: SailorIconName; tint: 'sea' | 'sand'; title: string; line: string; onSelect: () => void }) {
  const sailor = useAppStyle() === 'sailor'
  return (
    <DropdownMenu.Item
      onSelect={onSelect}
      className='group flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl px-2 py-1.5 text-start outline-none transition-colors data-[highlighted]:bg-surface-2'
    >
      {sailor ? (
        <span className={`flex size-11 shrink-0 items-center justify-center rounded-[15px] ${tint === 'sea' ? 'sailor-start-quiz' : 'sailor-start-cards'}`}>
          <SailorIcon name={sailorIcon} size={30} />
        </span>
      ) : (
        <span className='flex size-10 shrink-0 items-center justify-center rounded-[14px] bg-surface-2 text-text transition-colors group-data-[highlighted]:bg-surface-3'>
          <Icon className='size-5' strokeWidth={2} aria-hidden='true' />
        </span>
      )}
      <span className='flex min-w-0 flex-col gap-0.5'>
        <span className='text-[15px] font-semibold text-text'>{title}</span>
        <span className='text-[12.5px] leading-[18px] text-text-muted'>{line}</span>
      </span>
    </DropdownMenu.Item>
  )
}

// The panel's text field, with what's typed as its own state: a keystroke re-renders only it (in the panel it re-rendered
// the whole panel and its conversation, and typing lagged: the user, 2026-12-01). Enter sends it to the companion (not
// while searching); while searching, the text goes up to the search as it's typed (and when search opens).
function PanelTextField({ inputRef, disabled, searching, placeholder, onSend, onSearchText }: {
  inputRef: React.RefObject<HTMLInputElement | null>
  disabled: boolean
  searching: boolean
  placeholder: string
  onSend: (text: string) => void
  onSearchText: (text: string) => void
}) {
  const [draft, setDraft] = useState('')
  const draftRef = useRef(draft)
  draftRef.current = draft
  useEffect(() => {
    if (searching) onSearchText(draftRef.current)
  }, [searching, onSearchText])
  return (
    <input
      ref={inputRef}
      type="text"
      dir={textDirection(draft)}
      value={draft}
      disabled={disabled}
      onChange={(e) => {
        setDraft(e.target.value)
        if (searching) onSearchText(e.target.value)
      }}
      // iOS scrolls the page up to show an input as it's tapped;
      // focus it without that (the panel rises above the
      // keyboard instead).
      onTouchEnd={(e) => {
        const input = e.currentTarget
        if (document.activeElement === input) return
        e.preventDefault()
        input.focus({ preventScroll: true })
      }}
      placeholder={placeholder}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          // Searching: not a message to the companion (the
          // search itself is to come).
          if (searching) return;
          const value = draft.trim();
          if (value) {
            onSend(value)
            setDraft("")
          }
        }
      }}
    />
  )
}

// What's typed while searching, for the search alone (PanelSearch): a store, not the panel's state, so a keystroke
// re-renders only the field and the results (the phone's panelDraft alike).
const searchText = (() => {
  let text = ''
  const listeners = new Set<() => void>()
  return {
    get: () => text,
    set: (next: string) => {
      if (next === text) return
      text = next
      listeners.forEach(listener => listener())
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }
})()

function PanelSearch({ resourceUid, enabled, retryKey, lang, onOpen, onRetry }: {
  resourceUid: string | undefined
  enabled: boolean
  retryKey: number
  lang: 'ar' | 'en'
  onOpen: (hit: SearchHit) => void
  onRetry: () => void
}) {
  const text = useSyncExternalStore(searchText.subscribe, searchText.get)
  const search = useContentSearch({ text, resourceUid, enabled, lang, retryKey })
  return <SearchResults search={search} lang={lang} showBook={!resourceUid} onOpen={onOpen} onRetry={onRetry} />
}
