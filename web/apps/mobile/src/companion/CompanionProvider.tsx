import { expandOpensArea, panelStageStep, tabOnExpand } from '@edu-ai/core/lib/panelStages';
import { chatReplayOf, useChatStepPlay, type ChatReplay } from '@edu-ai/core/hooks/useChatStepPlay';
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Alert } from 'react-native';
import {
  cancelAnswer,
  getCurrentBookUid,
  getCurrentPageIndex,
  pauseAnswer,
  resumeAnswer,
  sendBoardElementClick,
  sendText,
  stopAiTask,
  subscribeCurrentContext,
} from '@edu-ai/core/api/books';
import { getConversationUid, subscribeConversation } from '@edu-ai/core/api/conversation';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { sendImageToCompanion } from '@edu-ai/core/api/uploadImage';
import type { SpeechProgress } from '@edu-ai/core/lib/captionTiming';
import type { HistoryStep } from '@edu-ai/core/lib/conversationEntries';
import { useConversationFeed, type ConversationFeed } from '@edu-ai/core/hooks/useConversationFeed';
import { requestSent } from '@edu-ai/core/lib/conversationEvents';
import { getMicLevel, getTutorLevel } from '@edu-ai/core/lib/voiceLevel';
import { playAnswersFrom, stepLiveAnswer } from '@edu-ai/core/lib/audioStreamPlayer';
import { useAnswerStatus } from '@edu-ai/core/hooks/useAnswerStatus';
import { usePanelFlow, type PanelFlow, type PanelTab as FlowTab } from '@edu-ai/core/hooks/usePanelFlow';
import { useStepReplay, type StepReplay } from '@edu-ai/core/hooks/useStepReplay';
import { useLiveAnswer, type AiTaskItem } from '@edu-ai/core/hooks/useLiveAnswer';
import { isSocketConnected, startSocket, subscribeConnection } from '@edu-ai/core/socket';
import type { AiAgentStatus, BoardData, BoardLines, StepId } from '@edu-ai/core/types/book';
import { getAppLang } from '../lib/appLanguage';
import { pickImage } from './images';
import { newestUserMessage, nextPendingExpiry, pendingShown } from '@edu-ai/core/lib/pendingMessages';
import { createCompanionMic, RECORDING_TYPE, type MicPermission } from './mic';
import { createCompanionPlayer } from './player';
import { logSlowRender } from '../lib/jsStalls';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';
import { createPhoneReplayAudio } from './stepPlayer';
import { useScreenLayout } from '../lib/layout';

// The companion's state for the whole signed-in app (as the web's
// TutorProvider): the live connection, what it's doing, the conversation so
// far in this session, its board and options, and asking it (typed or by
// voice). The socket, the books glue, the protocol, the live voice's player,
// sending a spoken question and what the icon shows (useAnswerStatus) are
// core's, the web's own; mobile's are the audio engine (./player), finding
// speech in the mic (./mic) and playing saved steps (./stepPlayer).

// A message the user sent, shown before the saved conversation has it (the
// web waits for the reload): until a load asked for after it comes in.
// (`spokenBefore`: the learner's newest saved message when a spoken one was sent, core's lib/pendingMessages.)
export type PendingMessage = { id: number; at: number; text?: string; voice?: boolean; image?: string; spokenBefore?: string };

export type PanelTab = 'chat' | 'knowledge' | 'board' | 'search' | 'notes';
// The panel's tab as the flow (core's, the web's) names it.
const flowTab = (tab: PanelTab): FlowTab => (tab === 'chat' ? 'chats' : tab);

type CompanionState = {
  connected: boolean;
  status: AiAgentStatus;
  // The conversation as the chat shows it (core's, the web's): saved, then
  // the answer streaming in; and the user's messages not in it yet.
  feed: ConversationFeed;
  pending: PendingMessage[];
  // Counts the questions asked (typed, spoken, an image) this session.
  asked: number;
  caption?: { text: string; lang?: 'ar' | 'en'; lineId?: string };
  // A text-only line the answer last wrote ('new-audio-stream' with textOnly): in the companion's bubble (core's textInBubble).
  writtenText?: { text: string; lang?: 'ar' | 'en' };
  board?: { content: BoardData; stepId?: StepId };
  // The live board's step's line being heard (its parts revealed line by line).
  boardLines?: BoardLines;
  // Sending an image (the panel's «+»): picked, shown straight away, uploaded
  // into the conversation (the companion answers it by itself).
  attachImage: (source: 'camera' | 'library') => Promise<'denied' | 'unavailable' | undefined>;
  // How far the image being sent has got (0–1), while one is.
  uploadProgress?: number;
  // How loud each voice is now (0–1), for the AI icon (its listening eyes,
  // its mouth).
  getLevels: () => { mic: number; tutor: number };
  // How far the line heard has got (its words' highlight).
  getSpeechProgress: () => SpeechProgress | undefined;
  // The voice's speed (live and replayed).
  rate: number;
  setRate: (rate: number) => void;
  // The options the answer ends on, and what tells one set from the next
  // (new options open the companion's bubble again).
  options: string[];
  optionsKey: number;
  // The companion's background tasks (page analysis...), the web's.
  aiTasks: AiTaskItem[];
  stopAiTask: (task: AiTaskItem) => void;
  dismissAiTask: (key: string) => void;
  conversationUid: string | undefined;
  newConversation: () => void;
  openConversation: (uid: string) => void;
  // Leaving the conversation (another profile, another conversation): its
  // answer stops, here and on the server, and what it left goes.
  resetTutor: () => void;
  // What the panel shows and how that moves (core's usePanelFlow, the
  // web's): its tabs, the live answer or a step of the conversation (the
  // step view), its area shown or hidden, options in the board's place.
  flow: PanelFlow;
  // The step view's playback (core's useStepReplay, the web's).
  replay: StepReplay;
  // A step playing in place in the chat (core's useChatStepPlay): what it
  // shows there; and play / pause one there.
  chatReplay: ChatReplay | undefined;
  playChatStep: (step: HistoryStep) => void;
  openStep: (step: HistoryStep) => void;
  // The mic is on (listening hands-free); `userSpeaking`: a question is
  // being spoken now.
  recording: boolean;
  // The record type: the recorder is hearing (the bar's recording look; before it, getting ready).
  recordingReady: boolean;
  // The mic tapped on and not on yet (its permission asked, the recorder starting).
  voiceStarting: boolean;
  userSpeaking: boolean;
  muted: boolean;
  setMuted: (muted: boolean) => void;
  // The panel (components/companion/CompanionPanel), in the web's three
  // stages (core's lib/panelIcon): collapsed to the icon in the corner, the
  // bar, or open (a tab's area shown, the flow's), on which tab; docked in
  // the reader (it opens there on its bar, the pages keeping its room);
  // `side`: docked on a tablet turned sideways, a column beside the page,
  // always open (lib/layout; design-system.md, Reader with the companion).
  panel: { open: boolean; tab: PanelTab; docked: boolean; collapsed: boolean; side: boolean };
  // The AI icon's: collapsed → the bar, and the idle bar → collapsed.
  // (On `tab`, else the face's own: the conversations.)
  expandPanel: (tab?: PanelTab) => void;
  collapsePanel: () => void;
  // A tab's icon: goes to it, or hides the area if it's the one showing.
  selectTab: (tab: PanelTab) => void;
  openPanel: (tab?: PanelTab) => void;
  closePanel: () => void;
  setDocked: (docked: boolean) => void;
  // How much of the screen's bottom the docked panel's bar takes, for the
  // reader (its pages fit above it; kept while collapsed, so they don't
  // change size: the web's page moves for the panel, never resizes).
  panelHeight: number;
  // How much more its open area covers, over the pages (0 with it hidden),
  // as a shared value: the panel sets it as its area starts to open or
  // close, and the reader's page moves with it on the UI thread, in the same
  // frame (through React state, the page began a few renders late).
  areaCover: SharedValue<number>;
  // The corner icon steps aside while the companion shows elsewhere (home's
  // banner has it): one icon at a time.
  setPanelHeight: (height: number) => void;
  ask: (text: string) => void;
  // A button on a board tapped: asks about it (core's sendBoardElementClick,
  // the web's), about the step whose board it's on.
  clickBoardElement: (boardElementId: string, text: string, stepId: StepId | undefined) => void;
  startVoice: () => Promise<MicPermission>;
  stopVoice: (discard?: boolean) => Promise<void>;
  pause: () => void;
  resume: () => void;
  // The live answer's Previous / Next (the web's; core's stepLiveAnswer):
  // whether there's somewhere to go, and going there.
  liveSteps: { hasPrevious: boolean; hasNext: boolean };
  stepLive: (to: 'previous' | 'next') => void;
  stop: () => void;
  closeBoard: () => void;
};

const Context = createContext<CompanionState | undefined>(undefined);

// Everything, re-rendering with every change (the panel's parts).
export function useCompanion(): CompanionState {
  const value = useContext(Context);
  if (!value) throw new Error('useCompanion outside CompanionProvider');
  return value;
}

// What's inside sees the companion as it was when `active` last was true,
// and so doesn't render again while it isn't (the panel's tabs not showing,
// and all of them while the panel is closed: kept, each re-rendered with
// every change, the chat with all its messages, 400ms a time). Its children
// are memoised, so only a change it sees renders them.
export function CompanionFreeze({ active, children }: { active: boolean; children: ReactNode }) {
  const live = useContext(Context);
  const kept = useRef(live);
  if (active) kept.current = live;
  return <Context.Provider value={kept.current}>{children}</Context.Provider>;
}

// The companion's state as a store, for a screen that needs only a little
// of it (`useCompanionPick`): it re-renders only when that changes, not with
// everything (playback, the board's lines, the status...). With useCompanion,
// a whole screen (home, the reader and its pages) re-rendered several times a
// second while an answer played.
type CompanionStore = { get: () => CompanionState; subscribe: (listener: () => void) => () => void };
const StoreContext = createContext<CompanionStore | undefined>(undefined);

// `pick` returns something stable: an action, a number, a flag.
export function useCompanionPick<T>(pick: (state: CompanionState) => T): T {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useCompanionPick outside CompanionProvider');
  return useSyncExternalStore(store.subscribe, () => pick(store.get()));
}


export function CompanionProvider({ children }: { children: ReactNode }) {
  // Development only: how long its own render takes (lib/jsStalls).
  const renderStarted = __DEV__ ? performance.now() : 0;
  const player = useMemo(() => createCompanionPlayer(), []);
  const { playback, playing } = useSyncExternalStore(player.subscribe, player.snapshot);
  const [sent, setSent] = useState<PendingMessage[]>([]);
  // The step playing when recording was tapped (see the mic's playingStepId).
  const stepAtRecord = useRef<StepId | undefined>(undefined);
  // The learner's newest saved message, as a spoken one is sent (see PendingMessage).
  const spokenRef = useRef<string | undefined>(undefined);
  const nextId = useRef(0);
  const add = (message: Omit<PendingMessage, 'id' | 'at'>) => setSent(current => [...current, { ...message, id: nextId.current++, at: Date.now() }]);
  const [asked, setAsked] = useState(0);
  const conversationUid = useSyncExternalStore(subscribeConversation, getConversationUid);
  // The chat's loads: bumped as a conversation is opened or started afresh
  // (the web's historyLoadKey); it follows the conversation meanwhile.
  const [chatLoadKey, setChatLoadKey] = useState(1);
  const [userSpeaking, setUserSpeaking] = useState(false);
  // Hands-free (./mic): it finds each question by itself while on.
  const mic = useMemo(
    () =>
      createCompanionMic(startSocket(), {
        // (The step playing as recording was tapped, which it then paused: a paused player says none.)
        playingStepId: () => stepAtRecord.current ?? player.getPlayingStepId(),
        // The live voice or a replayed step (the mic hears either).
        companionSpeaking: () => player.snapshot().playing || replayAudio.getLevel() > 0 || replayPlaying.current,
        onSpeechStart: () => setUserSpeaking(true),
        onSpeechEnd: sent => {
          stepAtRecord.current = undefined;
          setUserSpeaking(false);
          if (sent) add({ voice: true, spokenBefore: spokenRef.current });
        },
        // (The record type's 2-minute cap: its question sent, the mic off.)
        onStopped: () => setRecording(false),
        // (The record type: the recorder is hearing; until then the bar shows it getting ready.)
        onReady: () => setRecordingReady(true),
      }),
    // `add` only uses state setters and a ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [player],
  );
  const connected = useSyncExternalStore(subscribeConnection, isSocketConnected);

  const [recording, setRecording] = useState(false);
  const [recordingReady, setRecordingReady] = useState(false);
  // From the mic's tap until it's on (its permission asked, the recorder started): the mic shows it at once.
  const [voiceStarting, setVoiceStarting] = useState(false);
  // Thinking, speaking, paused, listening, as the web's (core's).
  const answer = useAnswerStatus(() => player, { playing, playback, micOn: recording });
  // What the live answer has put up (core's useLiveAnswer, the web's): its
  // board, the line its step is at, the caption, the options it ends on, its
  // tasks.
  const live = useLiveAnswer({ onServerStatus: answer.onServerStatus });
  const caption = live.captionText ? { text: live.captionText, lang: live.captionLang, lineId: live.captionLineId } : undefined;
  const board = live.isBoardOpen && live.boardContent ? { content: live.boardContent, stepId: live.boardStepId } : undefined;
  const feed = useConversationFeed({
    loadKey: chatLoadKey,
    conversationUid,
    following: true,
    lang: getAppLang(),
    playingCaption: (playing || playback.paused) && caption ? caption.text : undefined,
    playingStepId: (playing || playback.paused) && caption ? live.captionStepId : undefined,
  });
  // The learner's messages shown as sent until the saved conversation has them (core's lib/pendingMessages): a spoken
  // one until a new message of the learner's is saved, at most 20s (looked at again as it runs out).
  const spokenNow = newestUserMessage(feed.entries);
  spokenRef.current = spokenNow;
  const [pendingClock, setPendingClock] = useState(() => Date.now());
  useEffect(() => {
    const end = nextPendingExpiry(sent, Date.now());
    if (end === undefined) return;
    const timer = setTimeout(() => setPendingClock(Date.now()), end - Date.now() + 20);
    return () => clearTimeout(timer);
  }, [sent, pendingClock]);
  const shownPending = pendingShown(sent, feed.loadedAt, spokenNow, Date.now());
  const [muted, setMutedState] = useState(false);
  const [rate, setRateState] = useState(1);
  const [docked, setDockedState] = useState(false);
  const side = useScreenLayout().side && docked;
  // Collapsed to the corner icon (the area hidden): opening the area, by the
  // user or by itself (a board, options, captions), leaves it (the web's).
  const [collapsed, setCollapsed] = useState(true);
  // Leaving the reader from its side column (a tablet turned sideways): the
  // panel goes straight back to the corner (home has the companion's banner),
  // not by way of the sheet; while rendering, so the sheet never shows in
  // between. (Turning the screen in the reader, it stays docked: the sheet.)
  const [wasSide, setWasSide] = useState(side);
  if (wasSide !== side) {
    setWasSide(side);
    if (!side && !docked) setCollapsed(true);
  }
  const [panelHeight, setPanelHeight] = useState(0);
  const areaCover = useSharedValue(0);
  const [uploadProgress, setUploadProgress] = useState<number>();
  const openBookUid = useSyncExternalStore(subscribeCurrentContext, getCurrentBookUid);
  const openPageIndex = useSyncExternalStore(subscribeCurrentContext, getCurrentPageIndex);
  // Leaving the conversation (another opened, a new one): what it had in the
  // panel is cleared (the web's resetTutor).
  const resetTutor = () => {
    // The answer stops, here and on the server, only if there is one (the web's).
    if (answer.status === 'thinking' || answer.status === 'speaking' || answer.status === 'paused') {
      player.cancel();
      void cancelAnswer();
    }
    answer.endBusy();
    setSent([]);
    live.clear();
    setChatLoadKey(n => n + 1);
  };
  const flow = usePanelFlow({
    // (No conversation open: the conversations' tab opens on their list, core's rule, the web's.)
    hasConversation: !!conversationUid,
    boardContent: live.boardContent,
    boardWrites: live.boardWrites,
    isBoardOpen: live.isBoardOpen,
    optionsShown: live.options.length > 0,
    optionsKey: live.optionsKey,
    // The companion's tasks; captions (only while muted, the web's
    // ccEnabled) and options go in the companion's bubble over its icon,
    // captions under the board while it's up and showing (core's rules,
    // the web's, 2026-11-01).
    showMain: live.aiTasks.length > 0,
    captionUp: muted && !!caption,
    captionsInBubble: false,   // (the bubble only for options: the user, 2026-11-20; captions in the panel)
    optionsInBubble: true,
    textShown: !!live.writtenText,
    chatSteps: feed.steps,
    openBookUid,
    openPageIndex,
    resetTutor,
    pinnedOpen: side,
  });
  const liveRef = useRef(live);
  liveRef.current = live;
  // Messages carry the live board's step only while it's seen (the web's
  // isBoardHidden).
  useEffect(() => live.setIsBoardHidden(!(flow.view === 'live' && !flow.isMinimized)), [flow.view, flow.isMinimized]);
  const flowRef = useRef(flow);
  // (Collapsed: see `collapsed` above.)
  useEffect(() => {
    if (flow.areaOpen) setCollapsed(false);
  }, [flow.areaOpen]);
  // Collapsed or open, never the bar alone (core's lib/panelStages, the
  // web's; 2026-11-20): the area closing (Back, a swipe, the arrow, the flow
  // by itself) takes the whole sheet into the deck in one motion, collapsed
  // in the same render (`panel.collapsed`), so the sheet goes down whole.
  // The reader opens collapsed too (it opened on the bar before).
  const stage = panelStageStep({ barStage: false, pinned: side, collapsed, areaOpen: flow.areaOpen });
  useEffect(() => {
    if (stage === 'collapse') setCollapsed(true);
  }, [stage]);
  flowRef.current = flow;
  const replayAudio = useMemo(() => createPhoneReplayAudio(), []);
  // Or a step played in place in the chat, from its board's play button
  // (core's useChatStepPlay, the web's), while the chat shows.
  const chatPlay = useChatStepPlay(flow.view === 'conversation' && flow.conversationTab === 'chat' && flow.areaOpen);
  const replay = useStepReplay(replayAudio, {
    lines: flow.view === 'step' ? (flow.boardStep?.audio?.length ? flow.boardStep.audio : undefined) : chatPlay.lines,
    // (A step played in the chat: no spotlight, its page may not be open.)
    onItsPage: flow.view === 'step' && !flow.stepOnOtherPage,
    rate,
    busy: answer.status === 'thinking' || answer.status === 'speaking',
    nextStepWithAudio: flow.nextStepWithAudio,
    openStep: flow.setBoardStep,
    beforePlay: () => {
      if (answer.status !== 'speaking') return;
      void pauseAnswer();
      void player.pause();
    },
    onError: err => {
      console.warn('[step] could not play', err);
      const lang = getAppLang();
      Alert.alert(lang === 'en' ? "Couldn't play this step" : 'تعذّر تشغيل هذه الخطوة', errorMessage(err, lang));
    },
  });
  const replayPlaying = useRef(false);
  replayPlaying.current = replay.playing;
  // A step just picked in the chat: plays once the replay has its lines.
  useEffect(() => {
    chatPlay.start(replay.toggle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatPlay.step?.key]);
  const chatReplay = chatReplayOf(chatPlay.step, replay, flow);

  useEffect(() => {
    playAnswersFrom(startSocket(), player);
    // Something new asked (its answer is let in, and the one before it stops
    // once the server is thinking about it; see useAnswerStatus).
    const unsubscribeRequests = requestSent.subscribe(() => {
      setAsked(n => n + 1);
    });
    // Offline, nothing more of the answer comes: it doesn't stay thinking
    // (the player gives up on its lines still to come).
    const unsubscribeConnection = subscribeConnection(() => {
      if (!isSocketConnected()) answer.endBusy();
    });
    return () => {
      unsubscribeRequests();
      unsubscribeConnection();
      player.cancel();
    };
  }, [player]);

  // As the web's (useAnswerStatus); a replayed step playing is the
  // companion speaking too, for the icon (the web's stepPlaying).
  const status: AiAgentStatus = replay.playing ? 'speaking' : answer.status;
  const statusRef = useRef(status);
  statusRef.current = status;
  // Previous / Next used on the live answer: all of its board shows until it
  // plays again (a plain pause keeps it as it was; the web's liveNavigated).
  const [liveNavigated, setLiveNavigated] = useState(false);
  useEffect(() => {
    if (liveNavigated && !playback.paused) setLiveNavigated(false);
  }, [liveNavigated, playback.paused]);

  // The actions are the same functions from render to render: screens use
  // them in effects (the reader docks the panel), and a new function each
  // time re-ran those effects, which changed the state, without end.
  // Stable, as the icon reads it on a timer.
  const levelsOf = useMemo(
    () => () => ({
      mic: getMicLevel(),
      tutor: Math.max(getTutorLevel(), replayAudio.getLevel()),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [player],
  );

  const actions = useMemo(
    () => ({
      setMuted: (value: boolean) => {
        setMutedState(value);
        player.setMuted(value);
        replayAudio.setMuted(value);
        // The captions come with it: the area opens to show them, under the
        // board or in its place (never in the companion's bubble: options only; the web's).
        if (value) flowRef.current.setIsMinimized(false);
      },
      // Opens the area, on this tab (as it was left).
      openPanel: (tab?: PanelTab) => {
        const current = flowRef.current;
        if (tab && flowTab(tab) !== current.panelTab) current.selectPanelTab(flowTab(tab));
        else if (!current.areaOpen) current.selectPanelTab(current.panelTab);
      },
      closePanel: () => flowRef.current.setIsMinimized(true),
      // Expanding opens the area too (core's expandOpensArea: no bar
      // alone), on the button's own tab: the face's, the conversations;
      // search's or notes' (`tab`). Not the tab last open (core's
      // tabOnExpand; the user, 2026-11-20).
      expandPanel: (tab?: PanelTab) => {
        setCollapsed(false);
        const current = flowRef.current;
        const next = tabOnExpand(tab && flowTab(tab));
        if (expandOpensArea(false) && !(current.areaOpen && current.panelTab === next)) current.selectPanelTab(next);
      },
      collapsePanel: () => {
        flowRef.current.setIsMinimized(true);
        setCollapsed(true);
      },
      selectTab: (tab: PanelTab) => flowRef.current.selectPanelTab(flowTab(tab)),
      setDocked: setDockedState,
      setPanelHeight,
      ask: (text: string) => {
        const trimmed = text.trim();
        if (!trimmed) return;
        add({ text: trimmed });
        void sendText(trimmed);
      },
      clickBoardElement: (boardElementId: string, text: string, stepId: StepId | undefined) => {
        void sendBoardElementClick({ boardElementId, stepId, text });
      },
      startVoice: async () => {
        // Recording (the record type, ./mic) pauses the answer playing at once: its first chunk, which the server
        // pauses on, goes only after 5s.
        stepAtRecord.current = undefined;
        if (RECORDING_TYPE === 'record' && statusRef.current === 'speaking') {
          stepAtRecord.current = player.getPlayingStepId();
          void pauseAnswer();
          void player.pause();
        }
        setRecordingReady(false);
        setVoiceStarting(true);
        try {
          const permission = await mic.start();
          if (permission === 'granted') setRecording(true);
          return permission;
        } finally {
          setVoiceStarting(false);
        }
      },
      // Off; a question being spoken is sent (`discard`: dropped).
      stopVoice: async (discard?: boolean) => {
        await mic.stop(discard);
        setRecording(false);
      },
      // The message goes out while the stream is playing (before pausing,
      // after resuming), so it carries that stream's step (the web's).
      pause: () => {
        void pauseAnswer();
        void player.pause();
      },
      resume: () => {
        void player.resume().then(() => resumeAnswer());
      },
      stepLive: (to: 'previous' | 'next') => {
        setLiveNavigated(true);
        void stepLiveAnswer(player, to, {
          wasPaused: statusRef.current === 'paused',
          resume: () => player.resume().then(() => resumeAnswer()),
        });
      },
      stop: () => {
        player.cancel();
        void cancelAnswer();
        answer.endBusy();
      },
      closeBoard: () => liveRef.current.setIsBoardOpen(false),
      newConversation: () => flowRef.current.startNewConversation(),
      openConversation: (uid: string) => flowRef.current.openConversation(uid, getConversationUid()),
      attachImage: async (source: 'camera' | 'library') => {
        const picked = await pickImage(source);
        if (!picked || picked === 'denied' || picked === 'unavailable') return picked;
        // Shown in the chat at once; sent as core sends it (the web's): a new
        // question once it's in, a failure asking whether to try again.
        add({ image: picked.uri });
        const lang = getAppLang();
        let file: Blob;
        try {
          file = await (await fetch(picked.uri)).blob();
        } catch (err) {
          Alert.alert(lang === 'en' ? "Couldn't upload the image" : 'تعذّر رفع الصورة', errorMessage(err, lang));
          return undefined;
        }
        await sendImageToCompanion({
          file,
          name: picked.name,
          language: lang,
          onProgress: setUploadProgress,
          askRetry: err =>
            new Promise<boolean>(resolve =>
              Alert.alert(lang === 'en' ? "Couldn't upload the image" : 'تعذّر رفع الصورة', errorMessage(err, lang), [
                { text: lang === 'en' ? 'Close' : 'إغلاق', style: 'cancel', onPress: () => resolve(false) },
                { text: lang === 'en' ? 'Try again' : 'حاول مرة أخرى', onPress: () => resolve(true) },
              ], { cancelable: true, onDismiss: () => resolve(false) }),
            ),
        });
        setUploadProgress(undefined);
        return undefined;
      },
      setRate: (value: number) => {
        setRateState(value);
        player.setPlaybackRate(value);
      },
      // A step picked from the chat opens in the step view (the board tab).
      openStep: (step: HistoryStep) => flowRef.current.openHistoryStep(step),
    }),
    // `add` only uses state setters and a ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [player, mic],
  );

  const value: CompanionState = {
    connected,
    status,
    feed,
    pending: shownPending,
    asked,
    caption,
    board,
    // Revealed only while it's being explained; paused or done, all of it.
    // (All of it after Previous / Next, until it plays again: the web's.)
    boardLines: status === 'speaking' && !(liveNavigated && playback.paused) ? live.boardLines : undefined,
    liveSteps: { hasPrevious: playback.hasPrevious, hasNext: playback.hasNext },
    rate,
    getSpeechProgress: player.getSpeechProgress,
    getLevels: levelsOf,
    uploadProgress,
    options: live.options,
    optionsKey: live.optionsKey,
    writtenText: live.writtenText,
    aiTasks: live.aiTasks,
    stopAiTask,
    dismissAiTask: live.dismissAiTask,
    recording,
    recordingReady,
    voiceStarting,
    userSpeaking,
    muted,
    panel: { open: flow.areaOpen, tab: flow.panelTab === 'chats' ? 'chat' : flow.panelTab, docked, collapsed: (collapsed || stage === 'collapse') && !flow.areaOpen, side },
    panelHeight,
    areaCover,
    conversationUid,
    flow,
    replay,
    chatReplay,
    playChatStep: (step: HistoryStep) => chatPlay.play(step, replay.toggle),
    resetTutor,
    ...actions,
  };

  // The store: the latest state, its readers told after each render.
  const latest = useRef(value);
  latest.current = value;
  const listeners = useRef(new Set<() => void>());
  const store = useMemo<CompanionStore>(
    () => ({
      get: () => latest.current,
      subscribe: listener => {
        listeners.current.add(listener);
        return () => listeners.current.delete(listener);
      },
    }),
    [],
  );
  useLayoutEffect(() => {
    listeners.current.forEach(listener => listener());
  });

  if (__DEV__) logSlowRender('companion provider', 'own', performance.now() - renderStarted);
  return (
    <StoreContext.Provider value={store}>
      <Context.Provider value={value}>{children}</Context.Provider>
    </StoreContext.Provider>
  );
}
