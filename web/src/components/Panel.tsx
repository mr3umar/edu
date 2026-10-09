import React, { forwardRef, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import './Panel.css';
import { useTutor } from '../api/tutor/hook';
import { useDocumentLang } from '../lib/useDocumentLang';
import { textDirection } from '../lib/textDirection';
import { htmlText, inlineHtml } from '../lib/inlineHtml';
import { useAutoHeightTransition } from '../lib/useAutoHeightTransition';
import { useKeyboardInset } from '../lib/useKeyboardInset';
import { usePanelLayout } from '../lib/usePanelLayout';
import BoardView from './board/BoardView';
import CaptionText from './CaptionText';
import AiTasks from './AiTasks';
import { useApp } from '../App';
import type { Message, MessageOptionsData } from '../types/book';
import { onLaserShown, sendText } from '../api/books';
import { useBoardFit } from '../lib/useBoardFit';
import { loadStepAudio, meterStepAudio } from '../lib/stepAudio';
import { useWakeLock } from '../lib/useWakeLock';
import { Camera, ChevronLeft, ChevronRight, LoaderCircle, Play, Pause, Image as ImageIcon, Mic, Plus, RotateCcw, RotateCw, WifiOff } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { requireConnection, useSocketConnected } from '../lib/connection';
import { SpeedometerIcon } from './icons/SpeedIcons';
import { ChatIcon } from './icons/ChatIcon';
import AiDotMatrix from './AiDotMatrix';
import AiCharacter from './AiCharacter';
import { AI_ICON_STYLE } from '../config/aiIcon';
import ConversationHistory, { type HistoryStep } from './ConversationHistory';
import ConversationList from './ConversationList';
import ConversationHeader from './ConversationHeader';
import { tabId, tabPanelId, type ConversationTab } from '../lib/conversationTabs';
import ConversationFiles from './ConversationFiles';
import { getConversationUid, resetConversation, subscribeConversation, switchConversation } from '../api/conversation';
import { requestSent } from '../lib/conversationEvents';
import { uploadImageToConversation } from '../api/uploadImage';
import { loadConversationImages, type ChatImage } from '../api/conversationImages';
import ImageViewer from './ImageViewer';
import CameraDialog from './CameraDialog';
import { ApiError, errorMessage } from '../api/rest/apiError';
import { showMessage } from './ui/message-dialog';

// Sliding between the top and bottom of the screen.
const PANEL_SLIDE_MS = 350;
// The panel moves out of the way when at least this share of the laser's
// points are behind it.
const LASER_COVERED_RATIO = 0.8;
// How long to wait for the laser's zones to show (they need the page analysis).
const LASER_CHECK_MS = 150;
const LASER_CHECKS = 10;
// A resize finishing this soon after the user opened or minimized the panel is
// theirs (it fades out, resizes and fades in, well within this).
const USER_RESIZE_MS = 1500;


// Whether closed captions are on, remembered between visits.
const CC_STORAGE_KEY = 'panel-cc';
const readCcPreference = (): boolean => {
  try {
    return localStorage.getItem(CC_STORAGE_KEY) === 'on';
  } catch {
    return false;
  }
};
const saveCcPreference = (on: boolean) => {
  try {
    localStorage.setItem(CC_STORAGE_KEY, on ? 'on' : 'off');
  } catch {
    // Not remembered; still applies for this visit.
  }
};

// Tapping the speed button steps through these, starting again after the last.
const PLAYBACK_SPEEDS = [
  { rate: 1, en: 'Normal', ar: 'عادي' },
  { rate: 1.15, en: 'Fast', ar: 'سريع' },
  { rate: 0.85, en: 'Slow', ar: 'بطيء' },
];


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


    const { isBoardOpen, setIsBoardHidden, boardContent, captionText, aiTasks, stopAiTask, dismissAiTask, messages, aiStatus, micStarting, startMic, stopMic, cancelRequest, pauseRequest, resumeRequest, resetTutor } = useTutor()
    const { mic, playback, micStatus } = useApp()

    // Follows the page: the book's language in the reader, the UI language elsewhere.
    const isEnglish = useDocumentLang() === "en"

    // The board's Previous/Next row: shown while there's another step to go to.
    const showPlayback = isBoardOpen && (playback.hasPrevious || playback.hasNext)

    const speedIndex = Math.max(0, PLAYBACK_SPEEDS.findIndex(speed => speed.rate === playback.rate))
    const speed = PLAYBACK_SPEEDS[speedIndex]
    const speedLabel = isEnglish ? `Playback speed: ${speed.en}` : `سرعة التشغيل: ${speed.ar}`

    const cycleRate = () => {
      mic?.setPlaybackRate(PLAYBACK_SPEEDS[(speedIndex + 1) % PLAYBACK_SPEEDS.length].rate)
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
      setUploadProgress(0)
      const localUrl = URL.createObjectURL(file)
      const local: ChatImage = { key: `local:${localUrl}`, url: localUrl }
      localImageUrl.current = localUrl
      setViewer({ images: [local], index: 0 })
      try {
        const { uploadUid, conversationUid } = await uploadImageToConversation({ file, language: lang, onProgress: setUploadProgress })
        // Sent like a message: the conversation view picks it up.
        requestSent.emit()
        // Once it's in, the conversation's other images come before it, so
        // the arrows go back through them. It keeps showing from the device
        // (no reload), and only if it's still what the viewer shows.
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
      } catch (err) {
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
        if (choice === 'retry') return uploadImage(file)
      } finally {
        setUploadProgress(undefined)
      }
    }

    // Offline, nothing can be asked: the input is disabled and the AI icon
    // says so (tapping it explains why).
    const connected = useSocketConnected()
    // A step of an earlier answer playing from the step view (see
    // toggleStepAudio): the tutor is speaking, as far as the icon shows.
    const stepAudio = useRef<HTMLAudioElement | undefined>(undefined);
    const stepMeterStop = useRef<(() => void) | undefined>(undefined);
    const [stepPlaying, setStepPlaying] = useState(false);
    useWakeLock(stepPlaying)
    const iconStatus = !connected ? "offline" : stepPlaying ? "speaking" : aiStatus

    // The AI icon acts only while there's an answer: cancel it while it's
    // coming, pause it while it plays, resume it while paused.
    const aiAction =
      !connected ? () => { requireConnection() }
      // Speaking a replayed step: pauses it, as it would the live answer.
      : stepPlaying ? () => { stepAudio.current?.pause() }
      : aiStatus === "thinking" ? cancelRequest
      : aiStatus === "speaking" ? pauseRequest
      : aiStatus === "paused" ? resumeRequest
      : undefined
    const aiLabel = isEnglish
      ? { ready: 'AI tutor', listening: 'AI tutor, listening', thinking: 'Stop answer', speaking: 'Pause', paused: 'Resume', offline: 'AI tutor offline, reconnecting' }[iconStatus]
      : { ready: 'المعلم الذكي', listening: 'المعلم الذكي يستمع', thinking: 'إيقاف الإجابة', speaking: 'إيقاف مؤقت', paused: 'استئناف', offline: 'المعلم الذكي غير متصل، جارٍ إعادة الاتصال' }[iconStatus]
    const micLabel = micStatus
      ? (isEnglish ? 'Turn mic off' : 'إيقاف الميكروفون')
      : (isEnglish ? 'Turn mic on' : 'تشغيل الميكروفون')




    // const [showMain, setShowMain] = useState(messages.length > 0);
    const lastMsg: Message<MessageOptionsData> | undefined = messages.length > 0 ? messages[messages.length - 1] : undefined

    // Closed captions: the text of the stream being heard, shown in the main
    // area while the user has CC on (remembered between visits).
    const [ccEnabled, setCcEnabled] = useState(readCcPreference);
    const showCaption = ccEnabled && !!captionText;

    const showOptionsMessage = messages.length > 0 && lastMsg?.type == "options";
    const showTasks = aiTasks.length > 0;
    const showMain = showOptionsMessage || showCaption || showTasks;

    const visibleCount =
      Number(isBoardOpen) + Number(showMain);


    const [isMinimized, setIsMinimized] = useState(visibleCount == 0);
    // When the user last opened or minimized the panel themselves (see the
    // laser check after a resize, below).
    const userResizedAt = useRef(-Infinity);

    // What the panel shows: the live tutor (caption, options and board), or,
    // expanded in their place, the list of conversations or the current one
    // in tabs (its chat and its files), or one step of it: the step view,
    // opened from the chat (or by a board from the tutor), with the way back
    // to the conversation.
    const [view, setView] = useState<'live' | 'list' | 'conversation' | 'step'>('live');
    const [tab, setTab] = useState<ConversationTab>('chat');
    // The step showing in the step view: one picked from the chat, or none
    // for the live one (what the tutor is explaining now). Both show the
    // same way; only where they come from differs.
    const [boardStep, setBoardStep] = useState<HistoryStep>();
    // The conversation's steps in order (from the chat), for Previous/Next.
    const [chatSteps, setChatSteps] = useState<HistoryStep[]>([]);
    // Bumped each time the chat / files / list opens, so it loads afresh.
    const [historyLoadKey, setHistoryLoadKey] = useState(0);
    const [filesLoadKey, setFilesLoadKey] = useState(0);
    const [listLoadKey, setListLoadKey] = useState(0);
    const conversationUid = useSyncExternalStore(subscribeConversation, getConversationUid);

    const selectTab = (next: ConversationTab) => {
      if (next === 'files' && tab !== 'files') setFilesLoadKey(key => key + 1)
      setTab(next)
    }
    const openConversationView = (next: ConversationTab = 'chat') => {
      if (next === 'chat') setHistoryLoadKey(key => key + 1)
      if (next === 'files') setFilesLoadKey(key => key + 1)
      setTab(next)
      setView('conversation')
    }
    const toggleHistory = () => {
      userResizedAt.current = performance.now()
      if (view === 'live') {
        openConversationView('chat')
      } else {
        // Shown as minimize while open: closes the conversation down to the
        // minimized live panel.
        setView('live')
        setIsMinimized(true)
      }
    }
    // A step picked from the chat opens in the step view.
    const openHistoryStep = (step: HistoryStep) => {
      setBoardStep(step)
      setView('step')
    }
    // Back from the step view to the conversation (the tab it was on).
    const backToConversation = () => {
      setView('conversation')
    }
    // A new board from the tutor opens the live step in the step view while
    // the conversation (or the list) is open, to follow it as it's
    // explained. Only a board does this; the rest of an answer leaves the
    // view alone.
    useEffect(() => {
      if (!boardContent || view === 'live') return
      setBoardStep(undefined)
      setView('step')
    }, [boardContent])

    const showAllConversations = () => {
      setListLoadKey(key => key + 1)
      setView('list')
    }
    // Continues a conversation from the list: what the one being left had in
    // the panel is cleared, and its chat shows.
    const openConversation = (uid: string) => {
      if (uid !== conversationUid) {
        resetTutor()
        switchConversation(uid)
        setBoardStep(undefined)
      }
      openConversationView('chat')
    }
    // A fresh conversation, created with its first message; back to the live
    // tutor to ask it.
    const startNewConversation = () => {
      userResizedAt.current = performance.now()
      resetTutor()
      resetConversation()
      setBoardStep(undefined)
      setView('live')
    }

    // The live board is active (its step goes out with messages) while it can
    // be seen: in the open live panel, or in the step view showing it.
    const liveBoardVisible = view === 'live'
      ? !isMinimized
      : view === 'step' && !boardStep
    useEffect(() => {
      setIsBoardHidden(!liveBoardVisible)
    }, [liveBoardVisible])

    useEffect(() => {
      if (visibleCount > 0) {
        setIsMinimized(false);
      }
    }, [visibleCount]);

    // Restore the panel whenever new board content arrives
    useEffect(() => {
      if (isBoardOpen) {
        setIsMinimized(false);
      }
    }, [boardContent, isBoardOpen]);

    // Turning CC on opens the panel up, so the captions can be seen.
    const toggleCc = () => {
      const next = !ccEnabled
      setCcEnabled(next)
      saveCcPreference(next)
      if (next) {
        userResizedAt.current = performance.now()
        setIsMinimized(false)
      }
    }

    // Restore the panel whenever a new options message arrives for the main area
    useEffect(() => {
      if (showMain) {
        setIsMinimized(false);
      }
    }, [lastMsg, showMain]);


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
    const hasLive = showMain || isBoardOpen
    const boardTabEmpty = onBoardTab && !boardStep && !hasLive
    const { shown, animating } = usePanelLayout(
      view === 'list' || view === 'conversation'
        ? { main: false, board: false, controls: false, history: true, open: true }
        : onBoardTab && boardStep
          ? {
            // The main area: the step's text if captions are on, the way back
            // to live if there's any, and (with no board for them to sit
            // under) Previous/Next.
            main: !boardStep.board || (ccEnabled && !!boardStep.text) || hasLive,
            board: !!boardStep.board,
            controls: !!boardStep.board,
            history: false,
            open: true,
          }
          : {
            main: showMain || boardTabEmpty,
            board: isBoardOpen,
            controls: showPlayback,
            history: false,
            open: onBoardTab || (!isMinimized && hasLive),
          },
      { panel: panelRef, content: contentAreaRef, main: mainRef, board: boardColumnRef, controls: controlsRef, history: historyRef },
    );

    // Whose content the main area and board hold: the step picked from the
    // chat while the step view shows it, and still while they fade out (it
    // stays until the live tutor's comes back).
    const stepSource = useRef<HistoryStep | undefined>(undefined);
    if (onBoardTab && boardStep) stepSource.current = boardStep;
    else if (view === 'live' || onBoardTab) stepSource.current = undefined;
    const shownStep = stepSource.current;
    const board = shownStep ? shownStep.board : boardContent;
    const boardDir = shownStep ? (shownStep.lang === 'en' ? 'ltr' : 'rtl') : (isEnglish ? 'ltr' : 'rtl');

    // Previous/Next through the conversation's steps. A step that streamed in
    // is found again by its step id once the saved one has replaced it.
    const stepIndex = shownStep
      ? (() => {
        const byKey = chatSteps.findIndex(step => step.key === shownStep.key)
        if (byKey >= 0 || !shownStep.stepId) return byKey
        return chatSteps.findIndex(step => step.stepId === shownStep.stepId)
      })()
      : -1
    const previousStep = stepIndex > 0 ? chatSteps[stepIndex - 1] : undefined
    const nextStep = stepIndex >= 0 ? chatSteps[stepIndex + 1] : undefined

    // A step's recorded audio, played from the step view's play button
    // (pausing the live answer first), at the app's playback speed. It stops
    // when another step shows, when the step is left (another tab, the live
    // panel), and when the tutor starts on a new answer.
    // Fetching it the first time (see loadStepAudio): the button waits.
    const [stepAudioLoading, setStepAudioLoading] = useState(false);
    const stepAudioUrl = onBoardTab && boardStep ? boardStep.audioUrl : undefined;
    // The step it's for, so audio that arrives after the step was left
    // doesn't start.
    const stepAudioFor = useRef(stepAudioUrl);
    stepAudioFor.current = stepAudioUrl;
    useEffect(() => () => {
      stepAudio.current?.pause();
      stepAudio.current = undefined;
      stepMeterStop.current?.();
      stepMeterStop.current = undefined;
      setStepPlaying(false);
      setStepAudioLoading(false);
    }, [stepAudioUrl]);
    useEffect(() => {
      if (aiStatus === 'thinking' || aiStatus === 'speaking') stepAudio.current?.pause();
    }, [aiStatus]);
    useEffect(() => {
      if (stepAudio.current) stepAudio.current.playbackRate = playback.rate;
    }, [playback.rate]);
    const stepAudioFailed = (reason: unknown) => {
      setStepPlaying(false);
      setStepAudioLoading(false);
      stepAudio.current = undefined;
      stepMeterStop.current?.();
      stepMeterStop.current = undefined;
      const lang = isEnglish ? 'en' : 'ar';
      void showMessage({
        tone: 'warning',
        title: isEnglish ? "Couldn't play this step" : 'تعذّر تشغيل هذه الخطوة',
        description: reason instanceof ApiError
          ? errorMessage(reason, lang)
          : (isEnglish ? "Its audio couldn't be played. Try again in a moment." : 'تعذّر تشغيل الصوت. حاول مرة أخرى بعد قليل.'),
      });
    };
    const toggleStepAudio = async () => {
      const url = stepAudioUrl;
      if (!url || stepAudioLoading) return;
      if (stepPlaying) {
        stepAudio.current?.pause();
        return;
      }
      if (aiStatus === 'speaking') void pauseRequest();
      let audio = stepAudio.current;
      if (!audio) {
        setStepAudioLoading(true);
        let source: string;
        try {
          source = await loadStepAudio(url);
        } catch (err) {
          if (stepAudioFor.current === url) stepAudioFailed(err);
          return;
        }
        setStepAudioLoading(false);
        // Left the step meanwhile: don't start it.
        if (stepAudioFor.current !== url) return;
        audio = new Audio(source);
        stepAudio.current = audio;
        audio.onplay = () => setStepPlaying(true);
        audio.onpause = audio.onended = () => setStepPlaying(false);
        audio.onerror = () => {
          console.warn('[step audio] the browser could not play it', url, audio?.error?.code, audio?.error?.message);
          stepAudioFailed(undefined);
        };
        // Its loudness drives the AI icon while it speaks.
        const playing = audio;
        void meterStepAudio(playing).then(stop => {
          if (stepAudio.current === playing) stepMeterStop.current = stop;
          else stop();
        });
      }
      audio.playbackRate = playback.rate;
      void audio.play().catch(err => {
        console.warn('[step audio] play() refused', url, err);
        setStepPlaying(false);
      });
    };

    // Which of the list and the conversation the expanded area holds; it
    // keeps it while fading out on the way back to the live panel.
    const historyPaneRef = useRef<'list' | 'conversation'>('conversation');
    if (view === 'list' || view === 'conversation') historyPaneRef.current = view;
    const historyPane = historyPaneRef.current;

    // Between the list and a conversation (both in the expanded area, so no
    // layout animation runs), the one arriving fades in rather than popping.
    const listPaneRef = useRef<HTMLDivElement>(null);
    const conversationPaneRef = useRef<HTMLDivElement>(null);
    const lastPane = useRef(historyPane);
    useLayoutEffect(() => {
      if (lastPane.current === historyPane) return;
      lastPane.current = historyPane;
      if (!shown.history || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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
    const header: 'conversation' | 'step' | undefined =
      shown.history ? (historyPane === 'conversation' ? 'conversation' : undefined)
      : view === 'step' && shown.open ? 'step'
      : undefined

    // The main area keeps its last caption/options while it fades out,
    // including the options' key: if that changed (the messages were cleared),
    // the options bubble would be re-created and replay its entrance, blinking
    // back in while the main area fades away.
    const currentMain = { showCaption, captionText, showOptionsMessage, lastMsg, optionsKey: messages.length, aiTasks }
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


    const [toolLocation, setToolLocation] = useState<'up' | 'down'>('down');
    // On a tablet, the panel rises above the on-screen keyboard while it's
    // open (at the bottom of the screen; at the top it isn't in the way).
    const keyboardInset = useKeyboardInset();
    const toolLocationRef = useRef(toolLocation);
    const slide = useRef<Animation | undefined>(undefined);

    // Moves the panel to the top or bottom of the screen, sliding from where it
    // is now (even mid-slide) to its new place.
    const moveTo = (location: 'up' | 'down') => {
      const panel = panelRef.current;
      if (!panel || location === toolLocationRef.current) return;
      const before = panel.getBoundingClientRect().top;
      slide.current?.cancel();
      flushSync(() => {
        toolLocationRef.current = location;
        setToolLocation(location);
      });
      const dy = before - panel.getBoundingClientRect().top;
      if (Math.abs(dy) < 1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      slide.current = panel.animate(
        [{ transform: `translate(-50%, ${dy}px)` }, { transform: 'translate(-50%, 0)' }],
        { duration: PANEL_SLIDE_MS, easing: 'cubic-bezier(0.2, 0, 0, 1)', composite: 'replace' },
      );
    };

    // When the laser points at the page, keep the panel off what it points at:
    // if most of the points are behind it, move it to the other end of the
    // screen, as long as it covers fewer of them there. The user can still move
    // it back; it's only looked at again when the laser points somewhere new,
    // or when the panel changes size by itself (see below).
    const checkLaser = useRef<(retries: number) => void>(() => {});
    useEffect(() => {
      let frame = 0;
      let retry: ReturnType<typeof setTimeout> | undefined;
      const check = (attempt: number, retries: number) => {
        const panel = panelRef.current;
        if (!panel) return;
        const points = [...document.querySelectorAll('.page-laser-overlay [data-laser-point]')]
          .map(el => el.getBoundingClientRect())
          .filter(r => r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth)
          .map(r => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 }));
        // The zones show once the page's analysis has them; wait a little.
        if (points.length === 0) {
          if (attempt < retries) retry = setTimeout(() => check(attempt + 1, retries), LASER_CHECK_MS);
          return;
        }
        const rect = panel.getBoundingClientRect();
        const covered = (top: number) => points.filter(p =>
          p.x >= rect.left && p.x <= rect.right && p.y >= top && p.y <= top + rect.height).length;
        // Where it's meant to be, not where it is mid-slide.
        const edge = 8;
        const current = toolLocationRef.current;
        const here = covered(current === 'up' ? edge : window.innerHeight - edge - rect.height);
        if (here / points.length < LASER_COVERED_RATIO) return;
        const other = current === 'up' ? 'down' : 'up';
        const there = covered(other === 'up' ? edge : window.innerHeight - edge - rect.height);
        if (there < here) moveTo(other);
      };
      checkLaser.current = retries => {
        cancelAnimationFrame(frame);
        clearTimeout(retry);
        // After the zones have rendered.
        frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => check(0, retries)); });
      };
      const unsubscribe = onLaserShown(() => checkLaser.current(LASER_CHECKS));
      return () => {
        unsubscribe();
        cancelAnimationFrame(frame);
        clearTimeout(retry);
      };
    }, []);

    // The panel grew or shrank by itself (e.g. opened for a board or a
    // caption) and may now be over the laser: check again once it has its new
    // size. Not when the user opened or minimized it; it stays where they had it.
    const wasAnimating = useRef(false);
    useEffect(() => {
      const finished = wasAnimating.current && !animating;
      wasAnimating.current = animating;
      if (!finished) return;
      if (performance.now() - userResizedAt.current < USER_RESIZE_MS) return;
      // The laser is already showing, if it is: no need to wait for it.
      checkLaser.current(0);
    }, [animating]);


    // The tutor's latest options, to answer with a tap: in the live panel's
    // main area, and in the step view.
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
        {shownStep?.audioUrl && (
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

    return (
      <div ref={panelRef} style={{ '--keyboard-inset': `${keyboardInset}px` } as React.CSSProperties} className={`panel panel-content-${shownCount} ${toolLocation} ${shown.open ? '' : 'minimized'} ${shown.open && shown.controls ? 'has-playback' : ''} ${shown.open && shown.main && !shown.board ? 'main-only' : ''} ${shown.open && shown.history ? 'history-open' : ''} ${header === 'conversation' ? 'conv-open' : ''} ${header === 'step' ? 'step-open' : ''}`}>
        {/* The conversation's header and tabs, over whichever tab is open. */}
        {/* The step view's header: back to the conversation, and which step
            this is (live, or its place among the conversation's). */}
        {header === 'step' && (
          <div className='panel-step-head'>
            <button type='button' className='conv-header-back' onClick={backToConversation}>
              {isEnglish
                ? <ChevronLeft strokeWidth={2.25} aria-hidden='true' />
                : <ChevronRight strokeWidth={2.25} aria-hidden='true' />}
              <span className='conv-header-label'>{isEnglish ? 'Back to conversation' : 'العودة إلى المحادثة'}</span>
            </button>
            {boardStep ? (
              stepIndex >= 0 && (
                <span className='panel-step-position' dir='auto'>
                  {isEnglish
                    ? `Step ${stepIndex + 1} of ${chatSteps.length}`
                    : `الخطوة ${stepIndex + 1} من ${chatSteps.length}`}
                </span>
              )
            ) : (
              <span className='panel-step-live'>
                <span className='conv-board-live-dot' aria-hidden='true' />
                {isEnglish ? 'Live' : 'مباشر'}
              </span>
            )}
          </div>
        )}

        {header === 'conversation' && (
          <div className='panel-conv-head'>
            <ConversationHeader
              lang={isEnglish ? 'en' : 'ar'}
              tab={tab}
              onTab={selectTab}
              onShowAll={showAllConversations}
              onNew={startNewConversation}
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
            {/* A step picked from the chat: what the tutor said then, and the
                way back to what's live, if anything is. */}
            {shownStep && hasLive && (
              <button type='button' className='conv-board-live' onClick={() => setBoardStep(undefined)}>
                <span className='conv-board-live-dot' aria-hidden='true' />
                {isEnglish ? 'Back to live' : 'العودة إلى المباشر'}
              </button>
            )}
            {shownStep?.text && ccEnabled && (
              // As the live caption: only the text follows its language, the
              // bubble keeps the panel's direction (its tail on the AI's side).
              <div className='panel-caption'>
                <div className='panel-caption-text' dir='auto'>{shownStep.text}</div>
              </div>
            )}
            {/* No board and captions off: nothing to see but how to read it. */}
            {shownStep && !shownStep.board && !ccEnabled && (
              <p className='panel-board-empty'>
                {isEnglish
                  ? 'Captions are off. Turn on CC to read what the tutor said here.'
                  : 'الترجمة النصية متوقفة. شغّل CC لقراءة ما قاله المعلم هنا.'}
              </p>
            )}
            {/* With no board to sit under, Previous/Next go here. */}
            {shownStep && !shownStep.board && (
              <div className='panel-step-controls'>{renderStepControls()}</div>
            )}

            {!shownStep && boardTabEmpty && (
              <p className='panel-board-empty'>
                {isEnglish
                  ? 'Nothing on the board yet. When the tutor explains with the board, it shows here.'
                  : 'لا شيء على السبورة بعد. عندما يشرح المعلم باستخدام السبورة، يظهر الشرح هنا.'}
              </p>
            )}

            {!shownStep && !boardTabEmpty && main.showCaption && <CaptionText text={main.captionText!} />}

            {!shownStep && !boardTabEmpty && main.showOptionsMessage && main.lastMsg && renderOptions(main.lastMsg, main.optionsKey)}

            {/* What the AI is working on in the background, under the options. */}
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
                }`}

            >

                <div ref={contentRef} className='panel-content-whiteboard-content'>
                  <BoardView board={board} dir={boardDir} />
                </div>
            </div>

            {/* Media controls keep the same order and direction in RTL, as in
                every major player; they follow time, not reading order. */}
            {shown.controls && shownStep && renderStepControls(controlsRef)}
            {shown.controls && !shownStep && (
              <div ref={controlsRef} className='playback-controls' dir='ltr'>
                <button
                  className='playback-btn'
                  disabled={!playback.hasPrevious}
                  onClick={() => mic?.rewindStream()}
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
                  onClick={() => mic?.playNextStream()}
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
          <div ref={historyRef} className={`panel-history ${shown.history ? 'visible' : ''}`} inert={!shown.history}>
            <div ref={listPaneRef} className='panel-history-pane' hidden={historyPane !== 'list'}>
              <ConversationList
                loadKey={listLoadKey}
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
                  following={view === 'conversation' || view === 'step'}
                  visible={shown.history && historyPane === 'conversation' && tab === 'chat'}
                  lang={isEnglish ? 'en' : 'ar'}
                  selectedKey={boardStep?.key}
                  onSelect={openHistoryStep}
                  onOpenImage={openImages}
                  onStepsChange={setChatSteps}
                />
              </div>

              <div className='conv-tabpanel' role='tabpanel' id={tabPanelId('files')} aria-labelledby={tabId('files')} hidden={tab !== 'files'}>
                <ConversationFiles
                  loadKey={filesLoadKey}
                  conversationUid={conversationUid}
                  active={shown.history && historyPane === 'conversation' && tab === 'files'}
                  lang={isEnglish ? 'en' : 'ar'}
                  onOpenImage={openImages}
                />
              </div>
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
              onClick={aiAction}
              aria-disabled={!aiAction}
              aria-label={aiLabel}
              title={aiLabel}
            >
              <span className="ai-ring"></span>

              {iconStatus == "offline" && (
                <span className="ai-core">
                  <WifiOff className="ai-core-icon" strokeWidth={2.25} />
                </span>
              )}
              {iconStatus != "offline" && (
                <span className={`ai-core ${AI_ICON_STYLE}`}>
                  {AI_ICON_STYLE === 'dot-matrix' && <AiDotMatrix status={iconStatus} />}
                  {AI_ICON_STYLE === 'character' && <AiCharacter status={iconStatus} rtl={!isEnglish} />}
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

            <button
              className={`control-btn cc-btn ${ccEnabled ? 'on' : ''}`}
              onClick={toggleCc}
              aria-pressed={ccEnabled}
              aria-label={isEnglish ? 'Captions' : 'الترجمة النصية'}
              title={isEnglish ? 'Captions' : 'الترجمة النصية'}
            >
              CC
            </button>

<button
  className="control-btn toggle"
  style={{padding: "0px"}}
  title={toolLocation === "down" ? "Move up" : "Move down"}
  aria-pressed="false"
  onClick={() =>
    moveTo(toolLocation === "down" ? "up" : "down")
  }
>
<svg viewBox="0 0 26 26" width={26} height={26}>
  {toolLocation === "down" && (
    <rect
      x="0"
      y="2"
      width="26"
      height="10"
      rx="4"
      fill="currentColor"
      strokeWidth={0}
    />
  )}

  {toolLocation === "up" && (
    <rect
      x="0"
      y="15"
      width="26"
      height="10"
      rx="4"
      fill="currentColor"
      strokeWidth={0}
    />
  )}
</svg>
</button>

            {/* Only for the live panel: while the conversation is open, the
                chat button itself minimizes it. */}
            {visibleCount > 0 && view === 'live' && (
            <button
                className="control-btn toggle"
                title={isMinimized ? "Restore" : "Minimize"}
                aria-label={isMinimized ? "Restore" : "Minimize"}
                aria-pressed={!isMinimized}

                onClick={() => {
                  userResizedAt.current = performance.now()
                  setIsMinimized(!isMinimized)
                }}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  {isMinimized ? (
                    <path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3" />

                  ) : (
                    <path d="M5 12h14" />
                  )}
                </svg>
              </button>
              )}

            {/* At the panel's edge: the conversation's history in place of
                the live tutor, and back. */}
            {/* While the conversation is open, it shows the minimize line
                (and does that), in place of the separate minimize button. */}
            <button
              className={`control-btn history-btn ${view !== 'live' ? 'on' : ''}`}
              onClick={toggleHistory}
              aria-pressed={view !== 'live'}
              aria-label={view === 'live'
                ? (isEnglish ? 'Conversation history' : 'سجل المحادثة')
                : (isEnglish ? 'Minimize conversation' : 'تصغير المحادثة')}
              title={view === 'live'
                ? (isEnglish ? 'Conversation history' : 'سجل المحادثة')
                : (isEnglish ? 'Minimize conversation' : 'تصغير المحادثة')}
            >
              {view === 'live'
                ? <ChatIcon style={isEnglish ? undefined : { transform: 'scaleX(-1)' }} />
                : (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 12h14" />
                  </svg>
                )}
            </button>
          </div>
        </div>
      </div>
    );
  });

export default Panel;
