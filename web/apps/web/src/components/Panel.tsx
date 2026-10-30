import React, { forwardRef, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { COMPANION_WORDS } from '@edu-ai/core/lib/companionWords';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import './Panel.css';
import { useTutor } from '../api/tutor/hook';
import { useDocumentLang } from '../lib/useDocumentLang';
import { lineDirection, textDirection } from '@edu-ai/core/lib/textDirection';
import { htmlText, inlineHtml } from '../lib/inlineHtml';
import { useAutoHeightTransition } from '../lib/useAutoHeightTransition';
import { useKeyboardInset } from '../lib/useKeyboardInset';
import { usePanelLayout } from '../lib/usePanelLayout';
import BoardView from './board/BoardView';
import CaptionText from './CaptionText';
import MathText from './MathText';
import AiTasks from './AiTasks';
import { useApp } from '../App';
import type { BoardLines, Message, MessageOptionsData } from '../types/book';
import { getCurrentBookDirection, getCurrentBookUid, getCurrentPage, getCurrentPageIndex, goToPageIndex, sendText, subscribeCurrentContext } from '../api/books';
import { analyzePage, usePageAnalysis } from '../api/pageAnalysis';
import { useBoardFit } from '../lib/useBoardFit';
import { useKeepScroll } from '../lib/useKeepScroll';
import { createBrowserReplayAudio, setStepAudioMuted } from '../lib/stepAudio';
import { stepBoardLines, useStepReplay } from '@edu-ai/core/hooks/useStepReplay';
import { useWakeLock } from '../lib/useWakeLock';
import { BookOpen, Camera, LoaderCircle, Play, Pause, Image as ImageIcon, Mic, Plus, RotateCcw, RotateCw, Volume2, VolumeX, WifiOff } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { requireConnection, useSocketConnected } from '../lib/connection';
import { SpeedometerIcon } from './icons/SpeedIcons';
import { ChatIcon } from './icons/ChatIcon';
import AiDotMatrix from './AiDotMatrix';
import AiCharacter from './AiCharacter';
import { requestAiBlink } from '@edu-ai/core/lib/aiBlink';
import { playbackLayout } from '../lib/playbackLayout';
import { panelCollapse } from '../lib/panelCollapse';
import { panelIconAction, panelIconControl } from '@edu-ai/core/lib/panelIcon';
import { iconMorph } from '../lib/iconMorph';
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
import CameraDialog from './CameraDialog';
import { setPageToolsOpen, usePageToolsOpen } from '../lib/partsOverlay';
import PageTools from './PageTools';
import { ApiError, errorMessage } from '@edu-ai/core/api/rest/apiError';
import { showMessage } from './ui/message-dialog';
import { usePageKnowledge } from '@edu-ai/core/api/knowledge';
import { KnowledgeTabIcon, PageKnowledgeList } from './PageKnowledge';
import { BoardTabIcon } from './icons/BoardTabIcon';
import { useBulbDemoProgress } from '../lib/bulbDemo';
import { usePanelFlow } from '@edu-ai/core/hooks/usePanelFlow';
import { speedAt } from '@edu-ai/core/lib/playbackSpeeds';
import { stepLiveAnswer } from '@edu-ai/core/lib/audioStreamPlayer';

// How long after the panel last resized it's taken to have settled, for the
// room the reader leaves under its pages (see Panel).
const PANEL_SPACE_SETTLE_MS = 150;
// The room shrinking: told first (PANEL_SPACE_SHRINK_EVENT), then taken
// this long after, once the reader has scrolled back out of it.
const PANEL_SPACE_SHRINK_MS = 320;
// The floating panel's gap from the screen's bottom edge (Panel.css, `bottom`).
const PANEL_BOTTOM_GAP = 8;
// How many steps back each view is from the live panel, for the browser's
// back (see Panel).
// How long a tab switch holds the panel's animations and transitions off.
const TAB_SWITCH_MS = 300;
// Room past the panel's edges for its shadow (the light theme's reaches
// about 70px below it), when the panel opens from the collapsed icon.
const SHADOW_ROOM = 80;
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
    ref
  ) => {


    const { isBoardOpen, setIsBoardHidden, boardContent, boardLines, boardStale, boardWrites, captionText, captionLang, aiTasks, stopAiTask, dismissAiTask, messages, aiStatus, micStarting, startMic, stopMic, cancelRequest, pauseRequest, resumeRequest, resetTutor } = useTutor()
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

    const [draft, setDraft] = useState('');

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

    // The image viewer, over the page and under the panel: the conversation's
    // images, at the one being shown. The panel itself is left as it is.
    const [viewer, setViewer] = useState<{ images: ChatImage[]; index: number }>();
    const openImages = (images: ChatImage[], index: number) => setViewer({ images, index })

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
      setViewer({ images: [local], index: 0 })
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
          if (choice === 'retry') setViewer({ images: [local], index: 0 })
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
      () => ((aiStatus === 'speaking' || aiStatus === 'paused') && captionText ? { caption: captionText, boardLines } : undefined),
      [aiStatus, captionText, boardLines],
    );

    // The tutor's voice muted (off at the start of each visit, not saved). The
    // answer still plays in time, silently, so its captions show while muted
    // (`ccEnabled`, above), and go with unmuting.
    const mutedRef = useRef(muted);
    mutedRef.current = muted;

    const showOptionsMessage = messages.length > 0 && lastMsg?.type == "options";
    const showTasks = aiTasks.length > 0;
    const showMain = showCaption || showTasks;

    // On trial (see lib/panelCollapse): below the bar, just the AI icon.
    // Starts there; anything opening the panel (below) leaves it.
    const collapseOn = panelCollapse.use() === 'on';
    // How the icon and the bar go into each other (trial, see lib/iconMorph).
    const morphOn = iconMorph.use() === 'morph';
    const [isCollapsed, setIsCollapsed] = useState(true);

    // The conversation's steps in order (from the chat), for Previous/Next.
    const [chatSteps, setChatSteps] = useState<HistoryStep[]>([]);
    const conversationUid = useSyncExternalStore(subscribeConversation, getConversationUid);
    const openBookUid = useSyncExternalStore(subscribeCurrentContext, getCurrentBookUid);
    const openPageIndex = useSyncExternalStore(subscribeCurrentContext, getCurrentPageIndex);
    // What the panel shows and how that moves (core's, shared with the
    // mobile app): its tabs, the live answer or a step of the conversation,
    // its area shown or hidden, options in the board's place.
    const flow = usePanelFlow({
      boardContent, boardWrites, isBoardOpen, boardStale,
      optionsShown: showOptionsMessage, optionsKey: messages.length,
      showMain, chatSteps, openBookUid, openPageIndex, resetTutor,
    })
    const {
      view, panelTab, conversationTab: tab, boardStep, isMinimized, areaOpen, panelDepth,
      optionsInSlot, slotOpen, boardTabEmpty, inReader,
      historyLoadKey, filesLoadKey, listLoadKey,
      shownStep, shownBoardOwner, boardIsEarlier, boardOwner, stepPage, stepOnOtherPage,
      stepIndex, previousStep, nextStep,
      setIsMinimized, setBoardStep,
      selectPanelTab, selectConversationTab: selectTab, showLive, openHistoryStep,
      showAllConversations, startNewConversation,
    } = flow
    const boardSteps = chatSteps
    const openConversation = (uid: string) => flow.openConversation(uid, conversationUid)

    // A step's recorded audio, played from the step view's play button
    // (pausing the live answer first), at the app's playback speed: core's
    // useStepReplay (shared with the mobile app) through one <audio> element.
    const stepAudioLines = view === 'step' && boardStep?.audio?.length ? boardStep.audio : undefined;
    const replayAudio = useMemo(() => createBrowserReplayAudio(), []);
    const stepReplay = useStepReplay(replayAudio, {
      lines: stepAudioLines,
      onItsPage: !stepOnOtherPage,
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

    // A step of an earlier answer playing from the step view: the tutor is
    // speaking, as far as the icon shows.
    useWakeLock(stepPlaying)
    const iconStatus = !connected ? "offline" : stepPlaying ? "speaking" : aiStatus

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
      // The captions come with it: the area opens to show them.
      if (next) setIsMinimized(false)
    }
    const muteLabel = muted
      ? COMPANION_WORDS[isEnglish ? 'en' : 'ar'].unmute
      : COMPANION_WORDS[isEnglish ? 'en' : 'ar'].mute



    const containerRef = useRef<HTMLDivElement>(null);

    // The panel's parts, for the layout animation (see usePanelLayout).
    const panelRef = useRef<HTMLDivElement>(null);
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
    const { shown, animating } = usePanelLayout(
      view === 'list' || view === 'conversation' || view === 'knowledge'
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
          },
      { panel: panelRef, content: contentAreaRef, main: mainRef, board: boardColumnRef, controls: controlsRef, history: historyRef },
      // A tab switch swaps at once (see usePanelLayout).
      panelTab,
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
    const collapsed = collapseOn && isCollapsed && !shown.open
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
        collapsedIconRect.current = icon.getBoundingClientRect()
        return
      }
      const from = collapsedIconRect.current
      collapsedIconRect.current = undefined
      const byUser = openedByUser.current
      openedByUser.current = false
      if (!from) return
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
    const expandFromIcon = () => {
      openedByUser.current = true
      // Where the icon is now (the panel may have moved since it collapsed).
      const icon = panelRef.current?.querySelector('.ai-control')
      if (icon) collapsedIconRect.current = icon.getBoundingClientRect()
      setIsCollapsed(false)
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
    const collapseToIcon = () => {
      const panel = panelRef.current
      const icon = panel?.querySelector<HTMLElement>('.ai-control')
      if (!panel || !icon || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setIsCollapsed(true)
        return
      }
      if (collapseAnimations.current.length) return
      // Held at its end until it's collapsed (see the layout effect); if the
      // panel opened meanwhile, dropped.
      const collapseAfter = (animations: Animation[]) => {
        collapseAnimations.current = animations
        void animations[0].finished.then(() => {
          if (canCollapse.current) {
            setIsCollapsed(true)
          } else {
            animations.forEach(animation => animation.cancel())
            collapseAnimations.current = []
          }
        }, () => {
          collapseAnimations.current = []
        })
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
    const iconAction = iconActionName === 'expand' ? expandFromIcon
      : iconActionName === 'collapse' ? collapseToIcon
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
    const knowledge = usePageKnowledge(openBookUid, openPageIndex);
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
    // Development only (Design lab, "Bulb demo"): the ring rising every 10s.
    const bulbDemoProgress = useBulbDemoProgress();
    const answering = aiStatus === 'thinking' || aiStatus === 'speaking' || aiStatus === 'paused';
    const wasAnswering = useRef(false);
    useEffect(() => {
      if (wasAnswering.current && !answering) knowledge?.refresh();
      wasAnswering.current = answering;
    }, [answering, knowledge]);
    // The board tab's icon draws while the live board is being explained.
    const illustrating = aiStatus === 'speaking' && !!boardContent;
    const boardTabLabel = isEnglish ? 'Board' : 'السبورة';
    const knowledgePercent = Math.round((knowledge?.progress ?? 0) * 100);
    const knowledgeTabLabel = knowledge
      ? (isEnglish ? `On this page, progress ${knowledgePercent}%` : `في هذه الصفحة، الإنجاز ${knowledgePercent}٪`)
      : (isEnglish ? 'On this page' : 'في هذه الصفحة');
    const board = shownStep ? shownBoardOwner?.board : boardContent;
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
    // All of it shows after Previous/Next until playing again, and for a
    // picked step before it's played and after it ends. Live, the line being
    // heard. A picked step's own board, the line its replay is at. An
    // earlier step's board standing in, as its last line left it.
    // (The replayed line's spotlight is useStepReplay's.)

    const shownBoardLines = ((): BoardLines | undefined => {
      if (!shownStep) return liveNavigated && playback.paused ? undefined : boardLines
      return stepBoardLines(shownStep, shownBoardOwner, stepReplay)
    })()

    // Which of the list and the conversation the expanded area holds; it
    // keeps it while fading out on the way back to the live panel.
    const historyPaneRef = useRef<'list' | 'conversation' | 'knowledge'>('conversation');
    if (view === 'list' || view === 'conversation' || view === 'knowledge') historyPaneRef.current = view;
    const historyPane = historyPaneRef.current;

    // Between the list and a conversation (both in the expanded area, so no
    // layout animation runs), the one arriving fades in rather than popping.
    const listPaneRef = useRef<HTMLDivElement>(null);
    const conversationPaneRef = useRef<HTMLDivElement>(null);
    const knowledgePaneRef = useRef<HTMLDivElement>(null);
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
    const header: 'conversation' | 'step' | undefined =
      historyOpen ? (historyPane === 'conversation' ? 'conversation' : undefined)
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

    const currentMain = { showCaption, captionText, captionLang, aiTasks }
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
            dir='auto'
            className='pannel-message-option'
            onClick={() => { if (requireConnection()) sendText(opt.text) }}
            title={htmlText(opt.text)}
            dangerouslySetInnerHTML={{ __html: inlineHtml(opt.text) }}
          />
        ))}
      </div>
    )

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
    // A tap on the board while it plays pauses it (with the buttons over the
    // board, bringing them up), in either layout (a tap only: not one on a
    // button, nor the end of selecting text).
    const onBoardTap = (event: React.MouseEvent) => {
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
        // row's). Shown while it isn't playing; while it plays, only to the
        // keyboard (focus on one of them).
        <div className='board-playback' dir='ltr' data-shown={c.playing ? undefined : ''}>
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

    return (
      <div ref={panelRef} style={{ '--keyboard-inset': `${keyboardInset}px` } as React.CSSProperties} className={`panel panel-content-${shownCount} ${toolLocation} ${shown.open ? '' : 'minimized'} ${shown.open && shown.controls ? 'has-playback' : ''} ${shown.open && shown.controls && playbackOverlay ? 'playback-overlay' : ''} ${shown.open && shown.main && !shown.board ? 'main-only' : ''} ${shown.open && shown.history ? 'history-open' : ''} ${header === 'conversation' ? 'conv-open' : ''} ${historyOpen && historyPane === 'knowledge' ? 'knowledge-open' : ''} ${header === 'step' ? 'step-open' : ''} ${collapsed ? 'collapsed' : ''} ${micStatus ? 'mic-on' : ''}`}>
        {/* Actions above the panel, at its start side, as wide as what's
            in them: the step's page, when a step picked from the chat is
            about another page than the one open. */}
        {shown.open && stepPage && (
          <div className='panel-actions'>
            <button type='button' className='panel-action' onClick={goToStepPage}>
              <BookOpen strokeWidth={2} aria-hidden='true' />
              <span>{isEnglish ? 'Go to the page' : 'انتقل إلى الصفحة'}</span>
            </button>
          </div>
        )}

        {header === 'conversation' && (
          <div className='panel-conv-head' data-panel-head>
            <ConversationHeader
              lang={isEnglish ? 'en' : 'ar'}
              tab={tab}
              onTab={selectTab}
              onShowAll={showAllConversations}
            />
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
              data-earlier={boardIsEarlier && !slotOptions ? '' : undefined}
              onClick={onBoardTap}
            >

                <div ref={contentRef} className='panel-content-whiteboard-content' hidden={!!slotOptions}>
                  <BoardView board={board} dir={boardDir} lines={shownBoardLines} />
                </div>
                {/* Options without a board, in its place. */}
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
                    data-shown={overlayControls.playing ? undefined : ''}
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
            {shown.controls && !playbackOverlay && shownStep && renderStepControls(controlsRef)}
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
                />
              </div>
            </div>
            {/* The open page's terms and concepts (its tab). Explain shows
                the answer in the board tab. */}
            <div ref={knowledgePaneRef} className='panel-history-pane knowledge-pane' hidden={historyPane !== 'knowledge'}>
              <PageKnowledgeList
                knowledge={knowledge}
                active={historyOpen && historyPane === 'knowledge'}
                analysis={knowledgeAnalysis}
                onExplained={showLive}
                isEnglish={isEnglish}
                bookDir={openBookDirection}
              />
            </div>
          </div>

        </div>

        {viewer && (
          <ImageViewer
            images={viewer.images}
            index={viewer.index}
            onIndexChange={index => setViewer(current => current && { ...current, index })}
            onClose={() => setViewer(undefined)}
            panelAt={toolLocation}
            lang={isEnglish ? 'en' : 'ar'}
          />
        )}

        <div className='tools-bar'>


          <div className='controls-right'>


            <button
              className={"ai-control " + iconStatus}
              onClick={iconAction}
              aria-disabled={!iconAction}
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
                  {AI_ICON_STYLE === 'character' && <AiCharacter status={iconStatus} control={iconControl} rtl={!isEnglish} />}
                </span>
              )}
            </button>

            {/* The mic, always here: black when off, green when on. */}
            <button
              className={`control-btn mic-btn ${micStatus ? 'on' : ''}`}
              onClick={micStatus ? stopMic : startMic}
              disabled={micStarting}
              aria-pressed={micStatus}
              aria-label={micLabel}
              title={micLabel}
            >
              <Mic strokeWidth={2.25} />
            </button>

            {/* Mute the tutor's voice, after the mic: captions come on with it. */}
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


          {/* On its own row under the buttons, across the whole panel. */}
          <div className='tools-input'>
            {/* A label, so a click or tap anywhere on the pill focuses the input. */}
            <label className={`input-wrapper ${connected ? '' : 'disabled'}`}>
              <input
                  type="text"
                  dir={textDirection(draft)}
                  value={draft}
                  disabled={!connected}
                  onChange={(e) => setDraft(e.target.value)}
                  // iOS scrolls the page up to show an input as it's tapped;
                  // focus it without that (the panel rises above the
                  // keyboard instead).
                  onTouchEnd={(e) => {
                    const input = e.currentTarget
                    if (document.activeElement === input) return
                    e.preventDefault()
                    input.focus({ preventScroll: true })
                  }}
                  placeholder={connected
                    ? (isEnglish ? 'Write..' : 'اكتب..')
                    : (isEnglish ? 'Offline — reconnecting..' : 'غير متصل — جارٍ إعادة الاتصال..')}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      const value = draft.trim();

                      if (value) {
                        sendText(value)
                        setDraft("")
                      }
                    }
                  }}
                />

                {/* At the input's end: attach something to the conversation.
                    While an image uploads, its progress shows here instead. */}
                {uploading ? (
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
                      <DropdownMenu.Content
                        side={toolLocation === 'up' ? 'bottom' : 'top'}
                        align='end'
                        sideOffset={10}
                        collisionPadding={12}
                        onCloseAutoFocus={e => e.preventDefault()}
                        // Above the panel (z-index 100).
                        className='z-[200] min-w-40 rounded-2xl border border-border bg-surface p-1.5 shadow-e2'
                      >
                        <DropdownMenu.Item
                          onSelect={() => imageInputRef.current?.click()}
                          className='flex min-h-10 cursor-pointer items-center gap-2.5 rounded-xl px-3 text-[14px] text-text outline-none transition-colors data-[highlighted]:bg-surface-2'
                        >
                          <ImageIcon className='size-4 text-text-muted' strokeWidth={2} aria-hidden='true' />
                          {isEnglish ? 'Image' : 'صورة'}
                        </DropdownMenu.Item>
                        <DropdownMenu.Item
                          onSelect={takePhoto}
                          className='flex min-h-10 cursor-pointer items-center gap-2.5 rounded-xl px-3 text-[14px] text-text outline-none transition-colors data-[highlighted]:bg-surface-2'
                        >
                          <Camera className='size-4 text-text-muted' strokeWidth={2} aria-hidden='true' />
                          {isEnglish ? 'Take photo' : 'التقاط صورة'}
                        </DropdownMenu.Item>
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


          <div className='control-group'>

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
            {inReader && (
              <button
                className={`panel-tab ${areaOpen && panelTab === 'knowledge' ? 'on' : ''}`}
                onClick={() => selectPanelTab('knowledge')}
                aria-pressed={areaOpen && panelTab === 'knowledge'}
                aria-label={knowledgeTabLabel}
                title={knowledgeTabLabel}
              >
                <KnowledgeTabIcon
                  progress={bulbDemoProgress ?? knowledge?.progress}
                  pageKey={bulbDemoProgress !== undefined ? 'bulb-demo' : `${openBookUid}:${openPageIndex}`}
                  busy={pageAnalysisState.status === 'starting' || pageAnalysisState.status === 'running'}
                />
              </button>
            )}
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
          </div>
        </div>
      </div>
    );
  });

export default Panel;
