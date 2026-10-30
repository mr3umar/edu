import { useEffect, useRef, useState } from 'react';
import { setViewedStepId } from '../api/books';
import { resetConversation, switchConversation } from '../api/conversation';
import { onThinkingStarted } from '../lib/aiThinking';
import { liveAnswerAsked } from '../lib/conversationEvents';
import type { HistoryStep } from '../lib/conversationEntries';
import type { BoardData } from '../types/book';

// The companion's panel, what it shows and how that moves, for every
// platform (moved from the web's Panel, where it was tested). The platform
// draws it and animates it; this decides it.
//
// What the panel shows: the live answer (captions, options and board), or
// in their place the list of conversations or the current one in tabs (its
// chat and its files), the open page's knowledge, or one step of the
// conversation (the step view, in the board tab), opened from the chat.
// The tabs each keep where they were: the board its step (none: live), the
// conversations the list or the conversation.

export type PanelTab = 'board' | 'chats' | 'knowledge';
export type ConversationTab = 'chat' | 'files';
export type PanelView = 'live' | 'list' | 'conversation' | 'step' | 'knowledge';

export type PanelFlowInput = {
  // The live answer: its board (`boardWrites` counts every write, the same
  // board again too), whether it's up, whether it's an earlier step's (the
  // one heard has none), and the options it ends on (`optionsKey` tells one
  // set from the next: the web's message count).
  boardContent: BoardData | undefined;
  boardWrites: number;
  isBoardOpen: boolean;
  boardStale: boolean;
  optionsShown: boolean;
  optionsKey: number;
  // Something else live shows (captions while muted, the companion's tasks).
  showMain: boolean;
  // The conversation's steps in order (core's feed), for the step view.
  chatSteps: HistoryStep[];
  // The book and page open (none: not reading): the knowledge tab is only
  // there in the reader, and a step about another page offers to go there.
  openBookUid: string | undefined;
  openPageIndex: number | undefined;
  // What leaving the conversation clears of the panel (the platform's
  // companion state: the answer, its board, captions).
  resetTutor: () => void;
  // The area always shows (a side column beside the page, design-system.md,
  // Reader with the companion): a tab's icon only switches, Back goes back
  // within it only, and nothing hides it. Unpinned, it hides.
  pinnedOpen?: boolean;
};

export function usePanelFlow(input: PanelFlowInput) {
  const { boardContent, boardWrites, isBoardOpen, boardStale, optionsShown, optionsKey, showMain, chatSteps, openBookUid, openPageIndex } = input;
  const pinned = !!input.pinnedOpen;
  const resetTutor = useRef(input.resetTutor);
  resetTutor.current = input.resetTutor;

  // Options take the board's place (a step has a board or options, never
  // both), so the panel keeps its size from a board step to an options step.
  // They replace the last board still up; a board coming after them
  // replaces them in turn (they're marked superseded by it, by their key).
  // (Any board written: also the same one again, gone back to with
  // Previous from the options, by `boardWrites`.)
  const lastBoard = useRef({ content: boardContent, writes: boardWrites });
  const supersededOptions = useRef<number | undefined>(undefined);
  if (boardContent !== lastBoard.current.content || boardWrites !== lastBoard.current.writes) {
    lastBoard.current = { content: boardContent, writes: boardWrites };
    if (boardContent) supersededOptions.current = optionsKey;
  }
  const optionsInSlot = optionsShown && supersededOptions.current !== optionsKey;
  // The board's place in use: by the board, or by options.
  const slotOpen = isBoardOpen || optionsInSlot;
  const visibleCount = Number(slotOpen) + Number(showMain);

  const [isMinimized, setIsMinimized] = useState(visibleCount === 0);
  const [panelTab, setPanelTab] = useState<PanelTab>('board');
  const [chatsView, setChatsView] = useState<'list' | 'conversation'>('conversation');
  const [conversationTab, setConversationTab] = useState<ConversationTab>('chat');
  // The step showing in the board tab: one picked from the chat, or none
  // for the live one (what the companion is explaining now).
  const [boardStep, setBoardStep] = useState<HistoryStep>();
  const view: PanelView =
    panelTab === 'chats' ? chatsView
    : panelTab === 'knowledge' ? 'knowledge'
    : boardStep ? 'step' : 'live';
  // The step showing follows the chat's copy of it: a step opened while it
  // was streaming in is replaced by the saved one once the chat has it (by
  // its step id), which has its recorded audio.
  useEffect(() => {
    if (!boardStep) return;
    const current = chatSteps.find(step => step.key === boardStep.key)
      ?? (boardStep.stepId ? chatSteps.find(step => step.stepId === boardStep.stepId) : undefined);
    if (current && current !== boardStep) setBoardStep(current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatSteps]);
  // Bumped each time the chat / files / list opens, so it loads afresh.
  const [historyLoadKey, setHistoryLoadKey] = useState(0);
  const [filesLoadKey, setFilesLoadKey] = useState(0);
  const [listLoadKey, setListLoadKey] = useState(0);

  const selectConversationTab = (next: ConversationTab) => {
    if (next === 'files' && conversationTab !== 'files') setFilesLoadKey(key => key + 1);
    setConversationTab(next);
  };
  const openConversationView = (next: ConversationTab = 'chat') => {
    if (next === 'chat') setHistoryLoadKey(key => key + 1);
    if (next === 'files') setFilesLoadKey(key => key + 1);
    setConversationTab(next);
    setChatsView('conversation');
    setPanelTab('chats');
    setIsMinimized(false);
  };
  // The board tab with nothing live and no step: opened by the user, it
  // shows that there's nothing yet (by itself it stays closed, as the live
  // panel did between answers).
  const [boardEmptyAsked, setBoardEmptyAsked] = useState(false);

  const hasLive = showMain || slotOpen;
  // Something live again: the empty board no longer needs asking for.
  useEffect(() => {
    if (hasLive) setBoardEmptyAsked(false);
  }, [hasLive]);
  const boardTabEmpty = view === 'live' && !hasLive && boardEmptyAsked;
  // Whether the panel's area shows (in any tab; hidden, just the bar): the
  // tab's icon shows and hides it (see selectPanelTab).
  const areaOpen = pinned || (!isMinimized && (view !== 'live' || hasLive || boardEmptyAsked));
  // Unpinned (the side column gone: the reader left, the screen turned), the
  // area hides, as the panel goes back to its bar: while rendering, so it's
  // never drawn open in between.
  const [wasPinned, setWasPinned] = useState(pinned);
  if (wasPinned !== pinned) {
    setWasPinned(pinned);
    if (!pinned) setIsMinimized(true);
  }
  // A step opened from the chat (its board tapped there): Back returns to the
  // chat. Cleared as the user goes elsewhere (another tab, the live answer).
  const [stepFromChat, setStepFromChat] = useState(false);
  // How deep the panel is: 0 with its area hidden, 1 open on a tab, 2 in a
  // conversation (under the list), 3 in a step opened from it, for the
  // platform's back.
  // Pinned, its tabs' top level is the screen's (Back leaves it).
  const panelDepth = !areaOpen ? 0 : view === 'step' && stepFromChat ? 3 : view === 'conversation' ? 2 : pinned ? 0 : 1;

  // A tab's icon: goes to it, as it was left (the area open); the tab
  // showing, hides the area (or shows it again).
  const selectPanelTab = (next: PanelTab) => {
    setStepFromChat(false);
    if (next === panelTab) {
      if (pinned) return;
      setIsMinimized(areaOpen);
      if (!areaOpen && next === 'board') setBoardEmptyAsked(true);
      return;
    }
    // The chat loads the first time it's opened; after that it follows the
    // conversation, keeping its place.
    if (next === 'chats' && chatsView === 'conversation' && historyLoadKey === 0) setHistoryLoadKey(1);
    if (next === 'chats' && chatsView === 'list' && listLoadKey === 0) setListLoadKey(1);
    if (next === 'board') setBoardEmptyAsked(true);
    setPanelTab(next);
    setIsMinimized(false);
  };
  // The live answer, the panel open on it (the chat's playing step's
  // button; an answer starting; Explain from the knowledge tab).
  const showLive = () => {
    setStepFromChat(false);
    setBoardStep(undefined);
    setPanelTab('board');
    setIsMinimized(false);
    // Kept open while nothing's live yet (an answer just asked for).
    setBoardEmptyAsked(true);
  };
  // Explain asked elsewhere (an item on a subject page) opens it too.
  useEffect(() => liveAnswerAsked.subscribe(() => showLive()), []);
  // A step picked from the chat opens in the board tab.
  const openHistoryStep = (step: HistoryStep) => {
    setStepFromChat(panelTab === 'chats' && chatsView === 'conversation');
    setBoardStep(step);
    setPanelTab('board');
  };
  // A new board from the companion replaces a step being looked at in the
  // board tab with the live one. In another tab it's left alone: the board
  // tab is shown as an answer starts (below), and the user may go elsewhere
  // while it plays.
  useEffect(() => {
    if (!boardContent || panelTab !== 'board') return;
    setBoardStep(undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardContent]);
  // A new question: its answer shows in the board tab, from whichever tab
  // was open, once something of it comes (a board, options, captions).
  const answerStarting = useRef(false);
  useEffect(() => onThinkingStarted(() => { answerStarting.current = true; }), []);
  useEffect(() => {
    if (visibleCount > 0) {
      setIsMinimized(false);
      if (answerStarting.current) {
        answerStarting.current = false;
        setBoardStep(undefined);
        setPanelTab('board');
      }
    }
  }, [visibleCount]);
  // The area opens whenever a new board comes in, and for captions or
  // options.
  useEffect(() => {
    if (isBoardOpen) setIsMinimized(false);
  }, [boardContent, isBoardOpen]);
  useEffect(() => {
    if (showMain || optionsInSlot) setIsMinimized(false);
  }, [optionsKey, showMain, optionsInSlot]);

  const showAllConversations = () => {
    setListLoadKey(key => key + 1);
    setChatsView('list');
  };
  // Continues a conversation from the list: what the one being left had in
  // the panel is cleared, and its chat shows.
  const openConversation = (uid: string, currentUid: string | undefined) => {
    if (uid !== currentUid) {
      resetTutor.current();
      switchConversation(uid);
      setBoardStep(undefined);
    }
    openConversationView('chat');
  };
  // A fresh conversation, created with its first message: the panel stays
  // open, on its (empty) chat, which follows it as it starts.
  const startNewConversation = () => {
    resetTutor.current();
    resetConversation();
    setBoardStep(undefined);
    openConversationView('chat');
  };
  // Back (the platform's: the browser's, Android's): within the tab first (a
  // conversation back to the list), then the area hides; to another tab only
  // from a step opened from the chat, back to the chat.
  const goBack = () => {
    if (view === 'step' && stepFromChat) {
      // Back to the chat it came from (the board tab back to what's live).
      setStepFromChat(false);
      setBoardStep(undefined);
      setPanelTab('chats');
    } else if (view === 'conversation') showAllConversations();
    else if (!pinned) setIsMinimized(true);
  };

  // Leaving the reader on the knowledge tab goes to the board.
  const inReader = openBookUid !== undefined;
  useEffect(() => {
    if (!inReader && panelTab === 'knowledge') setPanelTab('board');
  }, [inReader, panelTab]);

  // The step whose board a picked step shows: its own, or if it has none,
  // the last one before it in the conversation, as live keeps the last
  // board up.
  const boardOwner = (step: HistoryStep): HistoryStep | undefined => {
    if (step.board) return step;
    let i = chatSteps.findIndex(other => other.key === step.key);
    if (i < 0 && step.stepId) i = chatSteps.findIndex(other => other.stepId === step.stepId);
    for (i--; i >= 0; i--) {
      if (chatSteps[i].board) return chatSteps[i];
    }
    return undefined;
  };
  // A step open in the step view: messages say its step, the one whose board
  // shows (an earlier step's, for one without a board; its own when there's
  // none before it either).
  const viewedStep = view === 'step' && (pinned || !isMinimized) && boardStep ? boardOwner(boardStep) ?? boardStep : undefined;
  const viewedStepId = viewedStep?.stepId;
  useEffect(() => {
    setViewedStepId(viewedStepId);
  }, [viewedStepId]);
  useEffect(() => () => setViewedStepId(undefined), []);

  // Whose content the board shows: the step picked from the chat while the
  // step view shows it, and still while it fades out (it stays until the
  // live answer's comes back).
  const onBoardTab = view === 'step';
  const stepSource = useRef<HistoryStep | undefined>(undefined);
  if (onBoardTab && boardStep) stepSource.current = boardStep;
  else if (view === 'live' || onBoardTab) stepSource.current = undefined;
  const shownStep = stepSource.current;
  const shownBoardOwner = shownStep ? boardOwner(shownStep) : undefined;
  // The step heard (live) or shown has no board of its own, the board up
  // being an earlier step's: dimmed, so it doesn't read as this step's.
  const boardIsEarlier = shownStep ? !!shownBoardOwner && shownBoardOwner !== shownStep : boardStale;

  // The step's page, when the answer says which and it's not the one open
  // (another page, another book, or not reading): the platform offers to go
  // there. Only in the step view, for the step it shows.
  const pageStep = view === 'step' ? boardStep : undefined;
  const stepPage = pageStep?.bookUid && pageStep.pageIndex !== undefined
    && (pageStep.bookUid !== openBookUid || pageStep.pageIndex !== openPageIndex)
    ? { bookUid: pageStep.bookUid, pageIndex: pageStep.pageIndex }
    : undefined;
  // The step shown is about another page than the one open: its parts aren't
  // on this one, so a replay doesn't light them up here.
  const stepOnOtherPage = !!shownStep?.bookUid && shownStep.pageIndex !== undefined
    && (shownStep.bookUid !== openBookUid || shownStep.pageIndex !== openPageIndex);

  // Previous/Next (and the count, and playing on) go through all the
  // conversation's steps, those without a board too (they show the board
  // before them, dimmed, as live). A step that streamed in is found again by
  // its step id once the saved one has replaced it.
  const stepIndex = shownStep
    ? (() => {
      const byKey = chatSteps.findIndex(step => step.key === shownStep.key);
      if (byKey >= 0 || !shownStep.stepId) return byKey;
      return chatSteps.findIndex(step => step.stepId === shownStep.stepId);
    })()
    : -1;
  const previousStep = stepIndex > 0 ? chatSteps[stepIndex - 1] : undefined;
  const nextStep = stepIndex >= 0 ? chatSteps[stepIndex + 1] : undefined;
  // Play goes on through the conversation: the next step with audio (others
  // are passed over).
  const nextStepWithAudio = stepIndex >= 0 ? chatSteps.slice(stepIndex + 1).find(step => step.audio?.length) : undefined;

  return {
    view, panelTab, chatsView, conversationTab, boardStep, isMinimized: isMinimized && !pinned, areaOpen, panelDepth,
    optionsInSlot, slotOpen, hasLive, visibleCount, boardTabEmpty, inReader,
    historyLoadKey, filesLoadKey, listLoadKey,
    shownStep, shownBoardOwner, boardIsEarlier, boardOwner, stepPage, stepOnOtherPage,
    stepIndex, previousStep, nextStep, nextStepWithAudio,
    setIsMinimized, setBoardStep, setPanelTab, setChatsView, setBoardEmptyAsked,
    selectPanelTab, selectConversationTab, openConversationView, showLive, openHistoryStep,
    showAllConversations, openConversation, startNewConversation, goBack,
  };
}

export type PanelFlow = ReturnType<typeof usePanelFlow>;
