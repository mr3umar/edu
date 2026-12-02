import { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { SvgLayer } from '../ui/svg-layer';
import { DECK_H, DECK_PAD, deckBottomOf, useAnyOutOfReach, useSheetsOverDeck } from '../../lib/deck';
import { DECK_OVER_SHEET } from '../../config/deckOverSheet';
import { Profiler, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, memo } from 'react';
import { speedAt } from '@edu-ai/core/lib/playbackSpeeds';
import { COMPANION_SHEET_MAX } from '@edu-ai/core/lib/companionSide';
import { ActivityIndicator, Alert, BackHandler, I18nManager, Linking, PixelRatio, Platform, Pressable, ScrollView, useWindowDimensions, View, type HostInstance, type TextInputInstance } from 'react-native';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { Text, TextInput } from '../ui/text';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { PanelHiddenBelow, PanelListMore, PanelListTop, PanelWidth } from './panelScroll';
import Animated, { FadeIn, FadeOut, cancelAnimation, runOnJS, withRepeat, type EntryAnimationsValues, type ExitAnimationsValues, type SharedValue, useAnimatedKeyboard, useReducedMotion, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { motion } from '../../lib/motion';
import { getMicLevel } from '@edu-ai/core/lib/voiceLevel';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getCurrentBookDirection, goToPageIndex } from '@edu-ai/core/api/books';
import { useSectionKnowledge } from '@edu-ai/core/api/bookDetails';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import tokens from '@edu-ai/tokens/tokens.json';
import { CompanionFreeze, useCompanion, type PanelTab } from '../../companion/CompanionProvider';
import { RECORDING_TYPE } from '../../companion/mic';
import { MIC_ACTIONS, micErrorWords } from '@edu-ai/core/lib/micWords';
import { panelIconAction, panelIconControl } from '@edu-ai/core/lib/panelIcon';
import { companionHeldBack } from '@edu-ai/core/lib/companionRest';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { showMessage } from '../ui/message-dialog';
import { getAppLang } from '../../lib/appLanguage';
import { requireConnection } from '../../lib/connection';
import { mixColors, useThemeColors, useAppScheme, useSailorColors, useSailorTheme } from '../../lib/theme';
import { AiIcon, type IconControl } from './AiIcon';
import { AttachSheet } from './AttachSheet';
import { useSailorRing, useSailorShadows } from '../../lib/sailor';
import { AiTasks } from './AiTasks';
import { BoardStage } from './BoardStage';
import { ChatArea, ChatShown } from './ChatArea';
import { ConversationList } from './ConversationList';
import { FilesArea } from './FilesArea';
import { KnowledgeContent } from './KnowledgeSheet';
import { setKnowledgeCardOpen, useKnowledgeCardOpen } from '@edu-ai/core/lib/knowledgeCard';
import { KNOWLEDGE_WORDS } from '@edu-ai/core/lib/knowledgeWords';
import { practiceHere } from '@edu-ai/core/lib/practiceHere';
import { swipeCloses, swipeOffset } from '@edu-ai/core/lib/swipeToClose';
import { panelFullOnRelease } from '@edu-ai/core/lib/panelStages';
import { PANEL_FULL_SCREEN } from '../../config/panelFullScreen';
import { NOTES_WORDS } from '@edu-ai/core/lib/notesWords';
import { NotesArea } from './NotesArea';
import type { PracticeEntry } from '@edu-ai/core/hooks/usePracticeWizard';
import { openPracticeStart } from '../../lib/openedPractice';
import { SearchArea, SearchScopes, panelDraft, usePanelDraft, type SearchScope } from './SearchArea';
import { CollapseButton, GrowBox, ICON_LARGE, ICON_SMALL, NotesTile, SearchTile } from './PanelIcons';
import { SEARCH_WORDS } from '@edu-ai/core/lib/searchWords';
import { StepView } from './StepView';
import { PlaybackControls } from './PlaybackControls';
import { useReaderContext } from '../../hooks/useReaderContext';
import { COMPANION_COPY } from './copy';
import { BOARD_BASE_HEIGHT, BOARD_DRAW_SIZE } from '@edu-ai/core/lib/boardSize';
import { BoardTabIcon } from './BoardTabIcon';
import { boardIconDrawing } from '@edu-ai/core/lib/boardTabIcon';
import { BackIcon, BookOpenIcon, CloseIcon, MessageSquareIcon, PaperclipIcon, LightbulbIcon, MicIcon, PlusIcon, SendIcon, SpeakerIcon, SpeedIcon } from './icons';
import { logSinceTouch, logSlowRender, markJs, useAlive } from '../../lib/jsStalls';
import { CaptionWords } from './CaptionWords';
import { CompanionBubble } from './CompanionBubble';
import { useCompanionBubble } from '@edu-ai/core/lib/useCompanionBubble';
import { SIDE_COLUMN, SIDE_GAP, useScreenLayout } from '../../lib/layout';
import { PANEL_SHADOW } from '../../config/panelShadow';
import { WebViewsRest } from '../HtmlView';
import { textDirStyle } from '../../lib/textDir';

// The companion's panel, look H (design canvas: HPanelBar, HPanelConv, and
// their dark versions; docs/design-system.md, The companion; the web's is
// tutor-panel.md). A sheet against the bottom edge, over every signed-in
// screen, so the companion is always within reach:
// - above it, on its top edge at the trailing side, search and the AI icon
//   (the one in use the larger), the collapse arrow at the edge;
// - the bar: the tabs at the start (conversations, board), a saved step's
//   Previous / Play / Next in the middle, then speed and mute; under it the
//   field (اكتب..), the microphone and + at its end; searching, only the
//   field;
// - in the reader, the knowledge's docked sheet on its top edge (the
//   reader's gem opens it), or, beside the page, the column's upper half;
// - open: a 48px head (back hides the area, the tab's name), the tab's area
//   (the conversation, or the board and the answer's options), over the
//   page;
// - collapsed: just the AI icon in the corner.
// The web's stages and its icon (core's lib/panelIcon): the corner icon
// opens the bar; a tab's icon opens its area, or hides it back to the bar;
// the AI icon on an answer pauses, stops or plays it, and on the idle bar
// collapses it (it never opens an area). Docked in the reader, it opens on
// the bar, the pages keeping its room. Android's back, with an area open,
// goes back within it (a conversation to the list, then the bar: the flow's
// goBack); on the bar, the screen goes back.
// On a tablet: the sheet is at most SHEET_MAX wide (560), centred, its area
// taller; turned sideways in the
// reader, the panel is a column beside the page instead (TabletReader;
// `panel.side`): always open, its head, the tab's content, then the bar and
// the field, with no swipes or slide (core's flow keeps it open: pinnedOpen).
// Sheets and pages the panel steps aside for, so they're over it
// (design-system.md, Overlays and the companion panel, Which sheets are
// over it): the account's, its energy balance, the profile and password
// pages (about the app, not what's learned), and the book's index (it needs
// the whole bottom). Content overlays that work with the companion (an
// item's sheet with Explain, a plan, the new-plan and practice start
// sheets) keep it above them.
// A phone's only: a tablet's sheets are cards of their own, clear of the
// panel (components/ui/sheet-frame).
const STEPS_ASIDE = ['/book/sections', '/account', '/balance', '/profile-edit', '/profile-new', '/change-password'];
// The area's head band (the tab's name, back); the side column's, taller.
// (44: 48 under the grabber left a wide space over the tab's name.) The tabs' 38 pill 3 under the grabber's handle (the
// strip's own 3) and 4 above the band's bottom (AREA_HEAD_BELOW); centred in 44 it sat low, 48 read tall (the user,
// 2026-12-01).
const AREA_HEAD_BELOW = 4;
const AREA_HEAD = 38 + AREA_HEAD_BELOW;
const SIDE_HEAD = 56;
// The sheet's widest, on a tablet (core's, the web's too).
const SHEET_MAX = COMPANION_SHEET_MAX;
// The board's box on the board tab (the web's board slot on phones); a
// tablet's, larger.
// (Laid out for 250-tall boards, less the difference to core's board size,
// lib/boardSize: the web's --board-cut.)
const BOARD_CUT = BOARD_BASE_HEIGHT - BOARD_DRAW_SIZE.height;
export const BOARD_HEIGHT = 270 - BOARD_CUT;
const BOARD_HEIGHT_TABLET = 340 - BOARD_CUT;
// The speeds the button goes through.
// As the web's PLAYBACK_SPEEDS: normal, fast, slow.
// The speeds are core's (the web's).
const nextRate = (rate: number) => speedAt(rate).next.rate;

export function CompanionPanel() {
  const lang = getAppLang();
  const rtl = I18nManager.isRTL;
  const t = COMPANION_COPY[lang];
  const colors = useThemeColors();
  const dark = useAppScheme() === 'dark';
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const layout = useScreenLayout();
  const companion = useCompanion();
  const { panel } = companion;
  const side = panel.side;
  // Out of the way of the book's index (a phone's sheet, under the panel).
  const pathname = usePathname();
  const stepsAside = !layout.tablet && STEPS_ASIDE.includes(pathname);
  // Collapsed, the sheet stays made, put away below the screen (`away`: 1 away, 0 up), so the last conversation
  // is there at once as it opens again (the user, 2026-11-26: made anew each time, a large one was slow). Its rise
  // and sink are this slide (as the mount's were: the press's wait, then the enter curve; out on the exit curve); its
  // web views go after 3s away (chatResting). Not lifted with the keyboard while away (typing elsewhere would show it).
  const away = useSharedValue(panel.collapsed ? 1 : 0);
  const keyboard = useAnimatedKeyboard();
  // Above the keyboard while typing (its height includes the safe area).
  const lift = useAnimatedStyle(() => ({ transform: [{ translateY: -Math.max(0, keyboard.height.value - insets.bottom) * (1 - away.value) }] }));
  // The side column's bottom, above the keyboard while typing.
  const sideBottom = useAnimatedStyle(() => ({ bottom: Math.max(insets.bottom, keyboard.height.value) + SIDE_GAP }));

  // What a tap on the AI icon does (core's panelIconAction, the web's), and
  // its badge.
  const iconStatus = !companion.connected ? 'offline' : companion.replay.playing ? 'speaking' : companion.status;
  const iconAction = panelIconAction({
    connected: companion.connected,
    stepPlaying: companion.replay.playing,
    status: companion.status,
    iconStatus,
    collapsed: panel.collapsed,
    areaOpen: panel.open,
    // (The side column stays: it has nowhere to collapse to.)
    canCollapse: !side,
  });
  const control: IconControl | undefined = panelIconControl(iconAction, iconStatus);
  const onIcon = () => {
    // The learner working a practice out alone: try first (core's rule).
    if (iconAction === 'expand' && companionHeldBack()) {
      const w = PRACTICE_WORDS[getAppLang()];
      void showMessage({ tone: 'info', icon: LightbulbIcon, title: w.tryFirstTitle, description: w.tryFirstText, actions: [{ id: 'ok', label: w.tryFirstOk }] });
      return;
    }
    if (iconAction === 'offline') requireConnection();
    else if (iconAction === 'pauseStep') companion.replay.pause();
    else if (iconAction === 'stop') companion.stop();
    else if (iconAction === 'pause') companion.pause();
    else if (iconAction === 'resume') companion.resume();
    else if (iconAction === 'expand') companion.expandPanel();
    else if (iconAction === 'collapse') companion.collapsePanel();
  };
  // Android's back: with an area open, back within it, then to the bar
  // (the flow's goBack); on the bar or collapsed, the screen's own back.
  // Added again as the area opens, so it comes before the navigator's.
  // (The flow's depth: 0 with the area hidden, or at the side column's top
  // level, where Back leaves the screen.)
  const goBackInPanel = companion.flow.goBack;
  const inPanel = companion.flow.panelDepth > 0;
  useEffect(() => {
    if (!inPanel) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      goBackInPanel();
      return true;
    });
    return () => sub.remove();
  }, [inPanel, goBackInPanel]);
  // The open page's section's knowledge (the reader's docked sheet; the
  // side column's upper half).
  const reader = useReaderContext();
  // The open page's section's items (core's; the page's in a book without sections).
  const knowledge = useSectionKnowledge(panel.docked ? reader.bookUid : undefined, reader.pageIndex);
  // The docked sheet open (the reader's gem, a topic's link: core's
  // knowledgeCard); only in the reader. Beside the page, always.
  const cardOpen = useKnowledgeCardOpen() && panel.docked;
  // The docked sheet swiped down by its grabber, or its content from the top (core's lib/swipeToClose):
  // it follows the finger; past a quarter of its height, or flicked, it
  // closes (as its ×); else it settles back.
  const dockDrag = useSharedValue(0);
  const dockHeight = useSharedValue(300);
  // Coming and going, one animation for the whole sheet (its × and head
  // with it; layout animations beside the drag's transform let parts fade
  // on their own, and leaving jumped back up after a swipe): rising by its
  // height as it comes, sinking as it goes (after a swipe, already off the
  // screen). Kept drawn until it's gone.
  const dockShown = useSharedValue(0);
  const [dockKept, setDockKept] = useState(false);
  const dockDrawn = cardOpen || dockKept;
  useEffect(() => {
    if (cardOpen) {
      setDockKept(true);
      dockDrag.value = 0;
      dockShown.value = withTiming(1, { duration: motion.emphasized, easing: motion.enter });
    } else {
      dockShown.value = withTiming(0, { duration: 220, easing: motion.exit }, done => {
        if (done) runOnJS(setDockKept)(false);
      });
    }
  }, [cardOpen, dockDrag, dockShown]);
  // (the web's: up from below by its whole height — from behind the panel, or from the screen's bottom — no fade; with
  // reduced motion, a fade in place. 2026-11-26, the user: it faded up a little, not as the web's)
  const dockReduced = useReducedMotion();
  const dockDragStyle = useAnimatedStyle(() => ({
    opacity: dockReduced ? dockShown.value : 1,
    transform: [{ translateY: dockDrag.value + (dockReduced ? 0 : (1 - dockShown.value) * (dockHeight.value + 8)) }],
  }));
  const closeCard = useCallback(() => setKnowledgeCardOpen(false), []);
  // Letting go (the grabber's drag or the content's): closes past a
  // quarter or flicked, else settles back.
  const dockLetGo = useCallback(
    (dy: number, speed: number) => {
      'worklet';
      if (swipeCloses(dy, dockHeight.value, speed)) {
        dockDrag.value = withTiming(dockHeight.value, { duration: 200, easing: motion.exit }, done => {
          if (done) runOnJS(closeCard)();
        });
      } else dockDrag.value = withTiming(0, { duration: motion.standard, easing: motion.enter });
    },
    [dockDrag, dockHeight, closeCard],
  );
  const dockSwipe = useMemo(
    () =>
      Gesture.Pan()
        // (its strip is 16: its touch 8 further down, into the head)
        .hitSlop({ bottom: 8 })
        .activeOffsetY(6)
        .failOffsetX([-20, 20])
        .onUpdate(e => {
          'worklet';
          dockDrag.value = swipeOffset(e.translationY);
        })
        .onEnd(e => {
          'worklet';
          dockLetGo(e.translationY, e.velocityY / 1000);
        }),
    [dockDrag, dockLetGo],
  );
  // Its content too, dragged down while its list is at the top (core's rule,
  // the web's sheets'): the drag works beside the list's scroll, moving the
  // sheet only if it began at the top (else the list scrolls, as before);
  // a drag up always scrolls.
  // (it goes on as the finger leaves the list — onto its head, off the sheet — as a plain list does: the gesture
  // library cancels a native one there by default, and the scroll stopped dead; 2026-11-26, the user)
  const dockScroll = useMemo(() => Gesture.Native().shouldCancelWhenOutside(false), []);
  const dockScrollY = useSharedValue(0);
  const dockFromTop = useSharedValue(0);
  const dockContentSwipe = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY(6)
        .failOffsetX([-20, 20])
        .simultaneousWithExternalGesture(dockScroll)
        .onStart(() => {
          'worklet';
          dockFromTop.value = dockScrollY.value <= 1 ? 1 : 0;
        })
        .onUpdate(e => {
          'worklet';
          if (dockFromTop.value) dockDrag.value = swipeOffset(e.translationY);
        })
        .onEnd(e => {
          'worklet';
          if (dockFromTop.value) dockLetGo(e.translationY, e.velocityY / 1000);
        }),
    [dockScroll, dockScrollY, dockFromTop, dockDrag, dockLetGo],
  );
  // What the + sheet's Flashcards and Quiz practise in the reader (core's practiceHere).
  const practice = useMemo(
    () => (panel.docked ? practiceHere(reader.bookUid, knowledge, KNOWLEDGE_WORDS[lang].onWhat(!!knowledge?.sectionTitle)) : undefined),
    [panel.docked, reader.bookUid, knowledge, lang],
  );
  useEffect(() => {
    if (!panel.docked) setKnowledgeCardOpen(false);
  }, [panel.docked]);
  const { flow } = companion;
  const tab: PanelTab = panel.tab;
  // (whether the area was open before this render: a pane changing as it opens is a cut)
  const openBefore = useRef(panel.open);
  useEffect(() => {
    openBefore.current = panel.open;
  });
  // The conversation tab's two levels (HPanelConv): the conversation, and
  // the list of them (its head's back goes there; the list's hides the
  // area: the flow's goBack). (The conversation has its files beside it,
  // HPanelConv's segmented head.)
  const chatView: 'conversation' | 'files' | 'list' = flow.chatsView === 'list' ? 'list' : flow.conversationTab === 'files' ? 'files' : 'conversation';
  const setChatView = (view: 'conversation' | 'files') => flow.selectConversationTab(view === 'files' ? 'files' : 'chat');
  // Each tab's content (the chat's three) kept once shown, the one showing
  // on top: made again at each switch, the chat (its boards each a web view)
  // was slow to come from another tab.
  type Pane = 'board' | 'search' | 'notes' | 'files' | 'list' | 'conversation';
  const pane: Pane = tab === 'board' ? 'board' : tab === 'search' ? 'search' : tab === 'notes' ? 'notes' : chatView;
  // Into a conversation from the list and back (its Files and its Board are its level too): moved as a page is pushed
  // and popped (PaneSlot; the user, 2026-11-26); the rest (another tab, Chat ↔ Files, the area opening with it) a cut.
  const paneLevel = (p: Pane) => (p === 'list' ? 0 : p === 'conversation' || p === 'files' || p === 'board' ? 1 : -1);
  const [paneNav, setPaneNav] = useState<{ pane: Pane; from: Pane | null; move: 'push' | 'pop' | null; n: number }>({ pane, from: null, move: null, n: 0 });
  if (paneNav.pane !== pane) {
    const a = paneLevel(paneNav.pane), b = paneLevel(pane);
    const move = panel.open && openBefore.current && a >= 0 && b >= 0 && a !== b ? (b > a ? 'push' : 'pop') : null;
    setPaneNav({ pane, from: paneNav.pane, move, n: paneNav.n + 1 });
  }
  // The list's current conversation as it was while it showed: tapping one opens it, and the list, still seen as it
  // slides away under it, marked the new one current as it went (the user, 2026-11-26: its text changed). Brought up
  // to date when the list shows again.
  const [listCurrent, setListCurrent] = useState(companion.conversationUid);
  if (pane === 'list' && listCurrent !== companion.conversationUid) setListCurrent(companion.conversationUid);
  // Searching (core's search tab, open): the area shows what's found, the
  // bar only the field (the web's search mode).
  const searching = tab === 'search' && panel.open;
  // The search field's focus once the area has opened (not while it moves):
  // opening with it, after its slide (the sheet's rise too, from the deck);
  // the area already open, at once.
  const areaWasOpen = useRef(panel.open);
  const sheetWasUp = useRef(!panel.collapsed);
  const searchFocusDelay = areaWasOpen.current ? 0 : motion.emphasized + (sheetWasUp.current ? 0 : motion.press) + 40;
  useEffect(() => {
    areaWasOpen.current = panel.open;
    sheetWasUp.current = !panel.collapsed;
  });
  // Where a search looks (its chips over the field, its results the area's).
  const [searchScope, setSearchScope] = useState<SearchScope>('book');
  // On the notes (its tab open): its icon the one in use, the larger (as search's).
  const onNotes = tab === 'notes' && panel.open;
  const [shownPanes, setShownPanes] = useState<Pane[]>([]);
  if (!shownPanes.includes(pane)) setShownPanes(current => (current.includes(pane) ? current : [...current, pane]));
  const visited = shownPanes;
  // Back: within the tab (a conversation to the list), or the area closes,
  // from the tap itself (see moveArea).
  const onBack = () => {
    // The board's (its head is the conversation's): to the list of them, as
    // the web's.
    if (tab === 'board') {
      flow.showAllConversations();
      companion.selectTab('chat');
      return;
    }
    if (flow.view !== 'conversation' && !side) moveArea(false);
    flow.goBack();
  };

  // The area opening and closing (design-system.md, Motion: the panel opening
  // 320ms on the enter ease; closing shorter): its height grows from the
  // bar, its content fading in once there; closing, it stays drawn as it
  // goes, then leaves.
  // A tablet sideways, outside the reader (its bottom panel): the web's (Panel.css --expanded-height: 360, less on a
  // shorter screen so the whole panel is at most 60% of it with its 110 of tools, never under 160; the user,
  // 2026-11-26: it was 38% of the screen, shorter than the web's).
  const landscapeTablet = layout.tablet && layout.width > windowHeight;
  const areaHeight = landscapeTablet
    ? Math.max(160, Math.min(360, Math.round(windowHeight * 0.6) - 110))
    : layout.tablet ? Math.min(460, Math.round(windowHeight * 0.38)) : Math.min(318, Math.round(windowHeight * 0.42));
  // The board tab has no head band (the web's board view): its tab icon hides
  // it. Every tab is the same height (the web's): the others' content is
  // shorter by their head band.
  // (The side column's has one for every tab.)
  // (Since 2026-11-20 the board tab has the conversation's head too, its
  // Board tab between Chat and Files, the web's: every tab headed.)
  const headed = true;
  // Beside the page the panel is the column's lower card: a shorter board (the web's, min(240px, 28dvh)).
  const fullHeight = areaHeight + 1;
  const contentHeight = headed ? areaHeight - AREA_HEAD : areaHeight;
  // The board under the head, its Previous / Play / Next under it (the web's
  // compact panel): what the area leaves (its 12 over it, the row's 44 and
  // 8 above that), at most the board's own size.
  const boardHeight = side ? Math.min(240, Math.round(windowHeight * 0.28)) - BOARD_CUT : Math.min(layout.tablet ? BOARD_HEIGHT_TABLET : BOARD_HEIGHT, contentHeight - 12 - 44 - 8);
  const [areaShown, setAreaShown] = useState(panel.open);
  const opened = useSharedValue(panel.open ? 1 : 0);
  // Closed, its content is kept (behind the bar, out of reach): made again
  // at each opening, its web views (each board's, the board tab's) were made
  // on the UI thread in the middle of the opening, and it stuttered. Only the
  // first opening makes them.
  // The tab's content made just after the opening starts: made with it, the
  // whole conversation was built before the area began to move (it opened
  // late). It's still hidden then (its fade starts a quarter in).
  const [contentReady, setContentReady] = useState(panel.open);
  useEffect(() => {
    if (!panel.open || contentReady) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setContentReady(true));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [panel.open, contentReady]);
  // The area's opening and closing, and its cover over the pages (the
  // reader's page moves with it, on the UI thread): started straight from a
  // tap (pressTab) or the back, not after React has rendered the change (it
  // started late, the page later still); or here, when the area opens or
  // closes by itself (an answer coming, a swipe). Once each way.
  const areaCover = companion.areaCover;
  const movingTo = useRef(panel.open);
  // Closed, its content is out of the screen reader's reach; set only while
  // it's out of sight (opening: at once, behind the bar still; closing: once
  // down), as changing it lays the content out again (the list of
  // conversations shifted a pixel as the area moved). Touches can't reach it
  // closed anyway: it's behind the bar, and below the screen.
  const [readerHidden, setReaderHidden] = useState(!panel.open);
  const hideFromReader = () => {
    if (!movingTo.current) setReaderHidden(true);
  };
  // `atOnce`: the whole sheet rising in open (from the corner straight to a
  // tab): the area open from the start, rising with it (its own slide ran
  // under the sheet's rise, unseen: the bar alone came up, the icons already
  // high, then the area appeared at once).
  // What the open sheet hides of the reader's page: the sheet, less the
  // room the page keeps at its bottom anyway (the collapsed deck's, the
  // reader's margin: no bar alone to keep room for).
  const readerRoom = deckBottomOf(insets.bottom) + DECK_H + 12;
  const sheetCover = () => Math.max(0, GRABBER + fullHeight + barTotal.value - readerRoom);
  const moveArea = (open: boolean, atOnce = false) => {
    if (movingTo.current === open) return;
    movingTo.current = open;
    if (open && atOnce) {
      setReaderHidden(false);
      fadingIn.value = false;
      opened.value = 1;
    } else if (open) {
      setReaderHidden(false);
      fadingIn.value = true;
      opened.value = withTiming(1, { duration: motion.emphasized, easing: motion.enter }, () => {
        fadingIn.value = false;
      });
    } else {
      fadingIn.value = false;
      opened.value = withTiming(0, { duration: motion.standard - 20, easing: motion.exit }, done => {
        if (done) runOnJS(hideFromReader)();
      });
    }
    areaCover.value = open && !side && !stepsAside ? sheetCover() : 0;
  };
  useEffect(() => {
    if (panel.open) {
      markJs('panel opened');
      logSinceTouch('panel area starts opening');
      setAreaShown(true);
    }
    // (Just risen from the corner, the sheet comes in open: see moveArea.)
    moveArea(panel.open, panel.open && !lastSheet.current && !side);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panel.open]);
  // A tab's icon: the area opens (closed), or closes (its tab showing),
  // from the tap itself; then the flow changes the tab (selectTab).
  const pressTab = (next: PanelTab) => {
    if (side) return companion.selectTab(next);
    if (!panel.open) moveArea(true);
    else if (next === tab) moveArea(false);
    companion.selectTab(next);
  };
  // Search beside the companion's icon (the web's): searching, back to the
  // companion (the conversations, the area staying open); else the area
  // opens on the search.
  const pressSearch = () => {
    if (searching) return companion.selectTab('chat');
    if (!side && !panel.open) moveArea(true);
    companion.selectTab('search');
  };
  // The companion's icon: searching, back to the companion; else its own
  // action (onIcon).
  const pressIcon = () => (searching || onNotes ? companion.selectTab('chat') : onIcon());
  // Opening and closing by transforms, not the area's height: animated, the
  // height laid the whole panel out again each frame (the chat, its boards),
  // and the area and the page's glide stuttered. The area keeps its full
  // height; the sheet slides down by what's closed of it, and the bar slides
  // back up as much, staying put, the area going behind it (the bar is solid,
  // down to the screen's edge). Its content fades in a quarter in.
  // Its content fades in as it opens, and doesn't fade out (closing, or
  // dragged down, it goes behind the bar): see-through, Android draws it in a
  // layer of its own, its text a pixel off, and the list of conversations
  // shifted a pixel as the fade began.
  const fadingIn = useSharedValue(false);
  const areaStyle = useAnimatedStyle(() => ({ opacity: fadingIn.value ? Math.min(1, opened.value * 1.6 - 0.4) : 1 }));
  // On whole device pixels, the same for both: by fractions, the sheet and the
  // bar were each rounded their own way, and the area's last frames sat a
  // pixel off, snapping back as it came to rest.
  const pixel = PixelRatio.get();
  // Full screen (a phone, config/panelFullScreen; the user, 2026-11-26): dragged up, the panel's top follows the
  // finger to the screen's top, the bar staying at the bottom. Its area is always laid out at full screen's height
  // (`laid` taller), at its open height the rest behind the bar; a drag only moves things (`raise`, how far above
  // its open height its top is: the sheet down by what isn't raised, the bar back up as much), nothing laid out again
  // mid-drag (laid out taller as a drag began, the layout and the motion were a frame or two apart: the panel flashed
  // above itself, and the page through a gap). The chat, its newest at the bottom, kept level with the bar (PaneSlot's
  // `lift`); each list given room at its end behind the bar while at its open height (PanelHiddenBelow), changed only
  // once it's settled. Let go: core's panelFullOnRelease.
  const canFull = PANEL_FULL_SCREEN && !layout.tablet && !side;
  const raise = useSharedValue(0);
  const raiseFrom = useSharedValue(0);
  const [full, setFull] = useState(false);
  const [barHeight, setBarHeight] = useState(0);
  const fullExtra = canFull ? Math.max(0, Math.round(windowHeight - insets.top - (GRABBER + fullHeight + barHeight))) : 0;
  const laid = fullExtra;
  const laidSv = useSharedValue(laid);
  useLayoutEffect(() => {
    laidSv.value = laid;
  }, [laid, laidSv]);
  // (what of each list is behind the bar, settled: at its open height all that's laid out past it, full screen none)
  const hiddenBelow = full ? 0 : laid;
  const chatLift = useDerivedValue(() => laidSv.value - raise.value);
  const slid = (value: number) => {
    'worklet';
    return Math.round((1 - value) * fullHeight * pixel) / pixel;
  };
  // The bar dragged down (in the bar stage, to collapse it): the sheet follows.
  const barDrag = useSharedValue(0);
  const sheetSlide = useAnimatedStyle(() => ({ transform: [{ translateY: slid(opened.value) + barDrag.value + laidSv.value - raise.value }] }));
  // The icons above the panel (the companion's and search), on the sheet's
  // top edge, 1 into it, wherever it is: the handle, the area as open as it
  // is, and the bar (measured), above the keyboard while typing.
  const barTotal = useSharedValue(0);
  // The docked sheet rides the panel (2026-11-26, the user: it jumped, then flickered, as the panel opened): its place
  // on the panel moved by the panel's own put-away (`away`, the one value its slide below the screen runs on: the same
  // frame, an interrupted one too), never lower than its rest at the screen's bottom. Nothing about it switches as the
  // panel collapses or opens — its room under its content is always the deck's (on the panel, the part past the
  // panel's edge's, DOCK_UNDER, is under the panel: `roomShift` lower) — so no frame shows the layout changed before
  // the move (a flicker).
  // (the panel's laid-out height, for its put-away: awayStyle)
  const sheetHeight = useSharedValue(0);
  const roomShift = deckBottomOf(insets.bottom) + DECK_H + 12 - DOCK_UNDER;
  const dockSlide = useAnimatedStyle(() => {
    const onPanel = -(GRABBER + fullHeight + raise.value + barTotal.value - slid(opened.value) - barDrag.value - DOCK_UNDER) - Math.max(0, keyboard.height.value - insets.bottom) + roomShift;
    return { transform: [{ translateY: Math.min(onPanel + away.value * ((sheetHeight.value || windowHeight) + 40), 0) }] };
  });
  // Both open — the docked sheet and the panel in front of it — the page behind dimmed (2026-11-26, the user's call:
  // asking about the sheet, two layers over the page, the page a distraction); the sheet alone leaves it undimmed and
  // usable, as ever. On the UI thread only, from the panel's put-away and the sheet's coming and going (no switch as
  // the panel collapses: it flickered); a tap on it does nothing. The web's.
  const pageDim = useAnimatedStyle(() => ({ opacity: (1 - away.value) * dockShown.value }));
  const barStay = useAnimatedStyle(() => ({ transform: [{ translateY: -slid(opened.value) - (laidSv.value - raise.value) }] }));
  // The kids' theme: the sheet's sea tint carried on in the bar while the area's closed (bar mode: the bar starts just
  // under the grabber, and its solid colour cut the tint there), gone as the area opens.
  const barTint = useAnimatedStyle(() => ({ opacity: 1 - opened.value }));
  // The sheet rising in from below the screen and going back down past it
  // (after the corner icon, or as it collapses), to and from its slide for
  // the area (a slide of their own ended at none, then jumped to it).
  // Whether the sheet (the bar) was up a moment ago: the side column then
  // waits for it to go down.
  const lastSheet = useRef(!panel.collapsed);
  useEffect(() => {
    lastSheet.current = !panel.collapsed;
  });
  // A turn of the screen in the reader hands the panel over one face at a
  // time (CLAUDE.md, status changes; the side column's way in and out below):
  // to portrait, the column slides off to its side, then the sheet rises (its
  // area closed: the flow hides it as the column goes); to landscape, the
  // sheet sinks, then the column slides in.
  const lastSide = useRef(side);
  const fromSide = lastSide.current && !side;
  const toSide = !lastSide.current && side;
  useEffect(() => {
    lastSide.current = side;
  });
  const enterDelay = fromSide ? motion.standard - 40 : panel.docked ? 0 : motion.press;
  const sheetUp = !stepsAside && !panel.collapsed && !side;
  // The search tab's content made ahead, quietly (the sheet up a moment,
  // nothing moving), hidden behind the bar: made as the area opened on it,
  // the opening jumped (its building in the middle of the slide).
  const [searchWarm, setSearchWarm] = useState(false);
  useEffect(() => {
    if (!sheetUp || searchWarm) return;
    let idle: number | undefined;
    const timer = setTimeout(() => {
      idle = requestIdleCallback(() => setSearchWarm(true), { timeout: 2000 });
    }, 800);
    return () => {
      clearTimeout(timer);
      if (idle !== undefined) cancelIdleCallback(idle);
    };
  }, [sheetUp, searchWarm]);
  // The companion's deck (the web's, its lib/companionDeck; decided
  // 2026-11-14): collapsed, notes, the companion and search on a solid pill
  // at the bottom centre; open, the sheet rises round it and it's the
  // sheet's bottom row, its pill gone, the row a little lower (DECK_DROP),
  // notes and search a little nearer the companion (before 2026-11-20), the
  // companion's face 52 (never smaller than the tile in use), a step back while search or
  // notes is in use (to the tiles' 40), the tile in use a little larger.
  // Collapsing, it rises back and draws out, and once the sheet has gone the
  // companion grows to its own size. One deck throughout (its icon a web
  // view: made again, it blinked blank).
  const deckOpen = useSharedValue(panel.collapsed ? 0 : 1);
  // How far the open row is from the centre, towards the sheet's trailing
  // side (signed for Arabic: a transform isn't mirrored).
  const deckShift = (rtl ? -1 : 1) * (((layout.tablet ? Math.min(layout.width, SHEET_MAX) : layout.width) - DECK_W) / 2 - DECK_END);
  // The kids' theme: the deck's pill white with a thin line of the shallow water round it and the float shadow.
  const sailorTheme = useSailorTheme(), sailorShadows = useSailorShadows(), sailorPairs = useSailorColors().pairs;
  // (its ring the token's waterHi, as the panel's hairline and the web's --sailor-waterHi; it was a hard-coded #C2E9F8)
  // (by night the surface-2 step, as the web's: the full sea-blue read strong on the dark; 2026-12-01, the user)
  const sailorDeck = sailorTheme ? { ring: dark ? colors['surface-2'] : tokens.sailor.world.waterHi, float: sailorShadows.float } : null;
  const deckAi = useSharedValue(panel.collapsed ? DECK_AI_COLLAPSED : DECK_AI_OPEN);
  const deckSearch = useSharedValue(1);
  const deckNotes = useSharedValue(1);
  const deckReduced = useReducedMotion();
  useEffect(() => {
    const open = !panel.collapsed;
    const timing = deckReduced ? { duration: 0 } : open ? { duration: motion.emphasized, easing: motion.enter } : { duration: motion.standard - 20, easing: motion.exit };
    deckOpen.value = withTiming(open ? 1 : 0, timing);
  }, [panel.collapsed, deckOpen, deckReduced]);
  useEffect(() => {
    const step = { duration: deckReduced ? 0 : 220, easing: motion.enter };
    if (panel.collapsed) {
      // To the tiles' size once the sheet has gone (as it sinks, at its open size).
      deckAi.value = deckReduced ? DECK_AI_COLLAPSED : withDelay(motion.standard - 20, withTiming(DECK_AI_COLLAPSED, { duration: 260, easing: motion.enter }));
    } else {
      deckAi.value = withTiming(searching || onNotes ? DECK_AI_STEP : DECK_AI_OPEN, step);
    }
    deckSearch.value = withTiming(!panel.collapsed && searching ? DECK_TILE_ACTIVE : 1, step);
    deckNotes.value = withTiming(!panel.collapsed && onNotes ? DECK_TILE_ACTIVE : 1, step);
  }, [panel.collapsed, searching, onNotes, deckAi, deckSearch, deckNotes, deckReduced]);
  // Its row: lower open, and above the keyboard with the sheet.
  const deckPlace = useAnimatedStyle(() => ({
    transform: [
      { translateX: deckOpen.value * deckShift },
      { translateY: deckOpen.value * DECK_DROP - deckOpen.value * Math.max(0, keyboard.height.value - insets.bottom) },
    ],
  }));
  // How far the AI icon has moved from where its layout puts it, as it moves (the deck sliding open, the keyboard
  // lifting it; beside the page, the side column's foot over the keyboard): the bubble follows it on the UI thread,
  // its measured place taken with this at that moment (2026-12-01; it stayed up when the keyboard closed).
  const iconBeside = side && !panel.collapsed;
  const iconShift = useDerivedValue(() => {
    const lifted = Math.max(0, keyboard.height.value - insets.bottom);
    if (iconBeside) return { x: 0, y: -lifted };
    return { x: deckOpen.value * deckShift, y: deckOpen.value * DECK_DROP - deckOpen.value * lifted };
  });
  // The deck as a short panel under a sheet open over it (config/deckOverSheet 'bar', the web's trial): the knowledge's
  // docked sheet, or a phone's sheet from the bottom (lib/deck's useSheetsOverDeck). Both looks (Sailor's as its own
  // panel, short); not beside the page.
  const sheetsOverDeck = useSheetsOverDeck();
  const outOfReachOpen = useAnyOutOfReach();
  const deckBar = DECK_OVER_SHEET === 'bar' && !outOfReachOpen && panel.collapsed && !side && (cardOpen || sheetsOverDeck);
  // (its pill gone then: the bar is its surface. Opening from it, the pill stays gone — it came back for a moment, the
  // collapsed deck, before the open row; 2026-11-26, the user — until the panel is collapsed again without the bar.)
  const barHeld = useRef(false);
  if (deckBar) barHeld.current = true;
  else if (panel.collapsed) barHeld.current = false;
  const pillHidden = barHeld.current;
  const deckPill = useAnimatedStyle(() => ({ opacity: pillHidden ? 0 : 1 - deckOpen.value }));
  const deckBarFade = useAnimatedStyle(() => ({ opacity: away.value }));
  const deckCollapseStyle = useAnimatedStyle(() => ({ opacity: deckOpen.value }));
  // (The same pill collapsed and open: nothing drawn in, only the one in use larger.)
  const deckNotesStyle = useAnimatedStyle(() => ({ transform: [{ scale: deckNotes.value }] }));
  const deckSearchStyle = useAnimatedStyle(() => ({ transform: [{ scale: deckSearch.value }] }));
  const deckAiStyle = useAnimatedStyle(() => ({ transform: [{ scale: deckAi.value }] }));
  // The side column's row (landscape): the deck's order and sizes, its tiles
  // the same 40, the one in use a little larger, in place.
  const sideNotesStyle = useAnimatedStyle(() => ({ transform: [{ scale: deckNotes.value }] }));
  const sideSearchStyle = useAnimatedStyle(() => ({ transform: [{ scale: deckSearch.value }] }));
  const paneKeys: Pane[] = contentReady ? (searchWarm && !visited.includes('search') ? [...visited, 'search'] : visited) : searchWarm ? ['search'] : [];
  // The sheet's rise and sink are on a wrapper of their own, its slide for
  // the area on the sheet inside: on the one view, the two wrote the same
  // transform, and the area's slide set as the sheet rose in (opened at once,
  // just after it mounted) showed it up for a frame, then the rise went on
  // (it seemed to come up twice, a shake).
  useEffect(() => {
    away.value = panel.collapsed
      ? withTiming(1, { duration: motion.standard - 20, easing: motion.exit })
      : withDelay(enterDelay, withTiming(0, { duration: motion.emphasized, easing: motion.enter }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panel.collapsed]);
  // (the screen's height until it's measured: not a frame of it showing as the app starts)
  const awayStyle = useAnimatedStyle(() => ({ transform: [{ translateY: away.value * ((sheetHeight.value || windowHeight) + 40) }] }));
  // (mounted and unmounted now only for the side column's coming and going)
  const sheetEnter = (values: EntryAnimationsValues) => {
    'worklet';
    return {
      initialValues: { transform: [{ translateY: values.targetHeight }] },
      animations: { transform: [{ translateY: withDelay(enterDelay, withTiming(0, { duration: motion.emphasized, easing: motion.enter })) }] },
    };
  };
  const sheetExit = (values: ExitAnimationsValues) => {
    'worklet';
    // (A drag down's offset stays on the sheet inside: it goes from there.)
    return {
      initialValues: { transform: [{ translateY: 0 }] },
      animations: { transform: [{ translateY: withTiming(values.currentHeight, { duration: motion.standard - 20, easing: motion.exit }) }] },
    };
  };

  // The side column in and out at its side (the trailing one: the left in
  // Arabic), after the sheet if it was up.
  const sideOut = (rtl ? -1 : 1) * (SIDE_COLUMN + SIDE_GAP * 2 + 24);
  const columnDelay = toSide && lastSheet.current ? motion.standard - 20 : 0;
  const columnEnter = () => {
    'worklet';
    return {
      initialValues: { opacity: 0, transform: [{ translateX: sideOut }] },
      animations: {
        opacity: withDelay(columnDelay, withTiming(1, { duration: motion.quick })),
        transform: [{ translateX: withDelay(columnDelay, withTiming(0, { duration: motion.emphasized, easing: motion.enter })) }],
      },
    };
  };
  const columnExit = () => {
    'worklet';
    const config = { duration: motion.standard - 40, easing: motion.exit };
    return {
      initialValues: { opacity: 1, transform: [{ translateX: 0 }] },
      animations: { opacity: withTiming(0, config), transform: [{ translateX: withTiming(sideOut, config) }] },
    };
  };

  // Swiping the sheet (its handle, the head band, the bar; the content keeps
  // its own scrolling): open, the area follows the finger down and closes
  // past a quarter of its height or on a flick (else it settles back open);
  // closed, a swipe up opens it, on its tab.
  const dragFrom = useSharedValue(0);
  // Where the finger began on the screen: the bar dragged down moves with it,
  // and a drag measured within the moving bar fed back on itself (it bounced).
  const dragStartY = useSharedValue(0);
  // The drag's last distance (a cancelled one's end has stale coordinates:
  // Android takes a touch reaching the screen's bottom edge for its own bar),
  // and whether it has collapsed the panel already.
  const lastDy = useSharedValue(0);
  const collapsedByDrag = useSharedValue(false);
  // Whether each tab's list lets the panel move (panelScroll: at its top, or,
  // the chat's and the list of conversations', having nothing to scroll),
  // one each, as the tabs are kept: one for all, reset as a tab showed again,
  // let a long chat close the panel. The swipe reads the one showing.
  const boardTop = useSharedValue(true);
  const filesTop = useSharedValue(true);
  const listTop = useSharedValue(true);
  const conversationTop = useSharedValue(true);
  const searchTop = useSharedValue(true);
  // (Notes: nothing to scroll yet, always at its top.)
  const notesTop = useSharedValue(true);
  // The list of conversations in H (design-system.md, "Lists in the panel"):
  // no line under its head, and the one over the tools only while more of
  // it is below.
  const listMore = useSharedValue(false);
  // (Sailor too since 2026-12-01: its lines cut down, the user's pick C2)
  const listLinesQuiet = pane === 'list';
  const toolsLine = useAnimatedStyle(() => ({ opacity: withTiming(listLinesQuiet && !listMore.value ? 0 : 1, { duration: 150 }) }), [listLinesQuiet]);
  const paneTops: Record<Pane, SharedValue<boolean>> = { board: boardTop, search: searchTop, notes: notesTop, files: filesTop, list: listTop, conversation: conversationTop };
  const showingPane = useSharedValue<Pane>(pane);
  useEffect(() => {
    showingPane.value = pane;
  }, [pane, showingPane]);
  const listAtTop = useDerivedValue(() => {
    'worklet';
    const tops = { board: boardTop, search: searchTop, notes: notesTop, files: filesTop, list: listTop, conversation: conversationTop };
    return tops[showingPane.value].value;
  });
  // The line under the head (H): only while the showing tab's content is scrolled under it (2026-11-26, the user's
  // call, the web's: the platforms' own; the list had none and the conversation always one). The chat opens at its
  // newest, so with older messages above it shows; at the list's top it doesn't. Sailor's too (2026-12-01; it kept its line).
  const headLine = useAnimatedStyle(() => ({ opacity: withTiming(listAtTop.value ? 0 : 1, { duration: 150 }) }));
  const touchAt = useSharedValue({ x: 0, y: 0 });
  // (Both stable: the provider's actions.)
  const closeArea = companion.closePanel;
  const openPanel = companion.openPanel;
  const collapse = companion.collapsePanel;
  const expand = companion.expandPanel;
  // The drag is done with as the sheet comes back (expanded again), not as it
  // collapses: reset then, it could reach the screen before the sheet's way
  // out had read it, which then started from the bar's place (the sheet
  // jumped back up once, then went down).
  useEffect(() => {
    if (!panel.collapsed) barDrag.value = 0;
  }, [panel.collapsed, barDrag]);
  // Made once (a gesture made anew each render, as the panel re-renders while
  // an answer plays, could drop a drag part-way); one for each place.
  const swipes = useMemo(() => {
    // Up from the collapsed deck: the panel opens (as the face's tap).
    // (Expanding opens the area too: core's lib/panelStages.)
    const openArea = () => {
      if (companionHeldBack()) return;
      expand();
    };
    const swipe = () =>
    Gesture.Pan()
      .activeOffsetY([-12, 12])
      .failOffsetX([-24, 24])
      .onStart(event => {
        'worklet';
        dragFrom.value = opened.value;
        dragStartY.value = event.absoluteY - event.translationY;
        lastDy.value = 0;
        collapsedByDrag.value = false;
        raiseFrom.value = raise.value;
      })
      .onUpdate(event => {
        'worklet';
        // By the finger's place on the screen (what it's on moves with it).
        const dy = event.absoluteY - dragStartY.value;
        lastDy.value = dy;
        // Open: the whole sheet follows the finger down (as every sheet,
        // core's lib/swipeToClose), the deck staying where it is. On a phone,
        // up its top follows the finger towards full screen (and down from
        // there back to its open height, then on down as ever).
        if (dragFrom.value > 0.5 && fullExtra > 0) {
          const raised = raiseFrom.value - dy;
          if (raised > 0) {
            raise.value = Math.min(fullExtra, raised);
            barDrag.value = 0;
          } else {
            raise.value = 0;
            barDrag.value = swipeOffset(-raised);
          }
        } else if (dragFrom.value > 0.5) barDrag.value = swipeOffset(dy);
        else if (!collapsedByDrag.value) {
          // The bar stage, down: the sheet follows the finger (to collapse);
          // far enough and at the screen's bottom edge, where the finger can't
          // go on (and Android would take the touch), collapsed there.
          barDrag.value = Math.max(0, dy);
          if (dy > COLLAPSE_DRAG && event.absoluteY > windowHeight - 32) {
            collapsedByDrag.value = true;
            runOnJS(collapse)();
          }
        }
      })
      .onEnd(event => {
        'worklet';
        if (collapsedByDrag.value) return;
        const dy = lastDy.value;
        // A flick counts only the way the finger went.
        const flickDown = event.velocityY > 700 && dy > 0;
        const flickUp = event.velocityY < -700 && dy < 0;
        if (dragFrom.value > 0.5) {
          // Raised (towards full screen, or from it): full screen or back to
          // its open height (core's panelFullOnRelease), laid out at that again
          // once there.
          if (fullExtra > 0 && barDrag.value <= 0 && (raise.value > 0 || raiseFrom.value > 0)) {
            const toFull = panelFullOnRelease(raise.value, fullExtra, event.velocityY / 1000);
            raise.value = withTiming(toFull ? fullExtra : 0, { duration: motion.emphasized, easing: motion.enter });
            runOnJS(setFull)(toFull);
          }
          // Past a quarter of the sheet or flicked: into the deck from there
          // (the area closing collapses it: core's lib/panelStages); else back.
          else if (swipeCloses(barDrag.value, GRABBER + fullHeight + barTotal.value, event.velocityY / 1000)) runOnJS(closeArea)();
          else {
            barDrag.value = withTiming(0, { duration: motion.standard, easing: motion.enter });
            if (raise.value === 0) runOnJS(setFull)(false);
          }
        } else if (dy < -30 || flickUp) {
          barDrag.value = withTiming(0, { duration: motion.standard, easing: motion.enter });
          runOnJS(openArea)();
        } else if (dy > COLLAPSE_DRAG || flickDown) {
          // Down from the bar: collapsed to the corner icon (as the AI icon on
          // the idle bar does); the sheet goes on down from where it is.
          runOnJS(collapse)();
        } else if (barDrag.value > 0) {
          barDrag.value = withTiming(0, { duration: motion.standard, easing: motion.enter });
        }
      });
    // A list (the conversation, the list of them, the files, the knowledge):
    // a drag down moves the panel only while the list is at its top (as a
    // sheet's list does); else, and up, the list scrolls as ever.
    // (Its own callbacks marked as worklets: chained onto `swipe()`, not
    // straight onto Gesture.Pan(), they aren't made worklets on their own, and
    // a gesture with some of each fails.)
    const listSwipe = () =>
      swipe()
        .manualActivation(true)
        .onTouchesDown(event => {
          'worklet';
          touchAt.value = { x: event.allTouches[0].absoluteX, y: event.allTouches[0].absoluteY };
        })
        .onTouchesMove((event, state) => {
          'worklet';
          const dx = event.allTouches[0].absoluteX - touchAt.value.x;
          const dy = event.allTouches[0].absoluteY - touchAt.value.y;
          if (Math.abs(dx) > 24 || dy < -12 || (dy > 12 && !listAtTop.value)) state.fail();
          else if (dy > 12) state.activate();
        });
    // The board tab has no head band: its board takes the swipe too (taps on
    // it, its buttons and options, still go through: the swipe starts only
    // after 12 down or up).
    return {
      handle: swipe(),
      head: swipe(),
      bar: swipe(),
      // The deck's row: open, the sheet's bottom row (down drags the sheet);
      // collapsed, a swipe up opens it.
      deck: swipe(),
      content: tab === 'board' ? swipe() : listSwipe(),
    };
  }, [fullHeight, windowHeight, closeArea, openPanel, expand, collapse, dragFrom, dragStartY, lastDy, collapsedByDrag, opened, barDrag, tab, listAtTop, touchAt, fullExtra, raise, raiseFrom, laidSv]);

  // (Before the returns below, as every hook.)
  // The chat put away a while (CHAT_REST_MS hidden: behind the list, another tab, the panel closed): its boards' and
  // maths' web views taken down, made again as it shows (HtmlView's WebViewsRest; the user, 2026-11-26: after a heavy
  // conversation the app stayed heavy). Not at once: a quick look elsewhere and back doesn't remake them.
  const chatShowing = panel.open && pane === 'conversation';
  const [chatResting, setChatResting] = useState(false);
  // (dev: whether the chat is put away)
  useAlive('chat resting', chatResting);
  if (chatShowing && chatResting) setChatResting(false);
  useEffect(() => {
    if (chatShowing) return;
    const timer = setTimeout(() => setChatResting(true), CHAT_REST_MS);
    return () => clearTimeout(timer);
  }, [chatShowing]);
  // Closed from full screen (a drag on down, Back, the arrow): back to its open height once out of sight.
  useEffect(() => {
    if (panel.open || !full) return;
    const timer = setTimeout(() => {
      raise.value = 0;
      setFull(false);
    }, motion.standard);
    return () => clearTimeout(timer);
  }, [panel.open, full, raise]);


  // The open area's height over the pages, for the reader (the web's room
  // under the panel): set as it opens, 0 as it closes.
  // (Every hook comes before the returns below: one after them broke the
  // hooks' order as the book's index opened.)
  const covering = panel.open && !side && !stepsAside;
  useEffect(() => {
    // (full screen: all of the page)
    areaCover.value = covering ? sheetCover() + (full ? fullExtra : 0) : 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [covering, fullHeight, areaCover, full, fullExtra]);

  // Out of the way of overlays that don't use the companion (the book's
  // index): on Android a sheet is in the app's own window, under the panel.
  // The companion's bubble over its icon (the web's, core's rules): the
  // answer's options, and captions while the live board isn't showing; open
  // until collapsed (new options come in open; captions keep one key, so
  // collapsed they stay so line after line). Over everything, placed by the
  // icon (measured again as the panel moves).
  const bubbleOptions = companion.flow.optionsInBubble && companion.options.length ? companion.options : undefined;
  // A text-only line (no voice, 2026-12-01): in the bubble as options are, open, whatever the captions' setting, until
  // something follows it (core's textInBubble).
  const writtenText = companion.flow.textInBubble ? companion.writtenText : undefined;
  const bubbleCaption = writtenText ?? (companion.flow.captionInBubble ? companion.caption : undefined);
  const bubble = useCompanionBubble(bubbleOptions ? `options-${companion.optionsKey}` : writtenText ? `text-${companion.optionsKey}` : bubbleCaption ? 'caption' : undefined);
  const aiIconRef = useRef<HostInstance>(null);
  const pick = useCallback((option: string) => {
    if (requireConnection()) companion.ask(option);
  }, [companion]);

  if (stepsAside) return null;

  // The step shown is about another page than the open one (the web's "Go
  // to the page", above the panel; the flow's stepPage): the same book turns
  // to it, another opens it there.
  const stepPage = panel.open ? flow.stepPage : undefined;
  const bubbleView = (
    <CompanionBubble
      options={bubbleOptions}
      caption={bubbleCaption}
      getProgress={companion.getSpeechProgress}
      collapsed={bubble.collapsed}
      onCollapse={bubble.collapse}
      onExpand={bubble.expand}
      onPick={pick}
      iconRef={aiIconRef}
      iconShift={iconShift}
      measureKey={`${panel.collapsed}|${panel.open}|${side}|${tab}|${companion.flow.view}|${!!stepPage}`}
    />
  );
  // Collapsed (16 up, clear of the home bar) or open (the sheet's bottom row).
  const deckBottom = deckBottomOf(insets.bottom);
  // (Since 2026-11-20, the web's compact panel: from the start, search,
  // notes, then the companion's face at the trailing end; the same pill
  // collapsed and open, centred collapsed, sliding to the sheet's trailing
  // side as it opens (deckShift); the collapse arrow before it, open.)
  // (collapsed, gone while a view out of the companion's reach is open: lib/deck's OUT_OF_REACH)
  const deckView = (side && !panel.collapsed) || (panel.collapsed && outOfReachOpen) ? null : (
    <Animated.View
      key="deck"
      // In from below the edge where it first shows, out the same way (not
      // between collapsed and open: it stays).
      entering={riseFromEdge(deckBottom + DECK_H + 24, 0)}
      exiting={sinkToEdge(deckBottom + DECK_H + 24)}
      pointerEvents="box-none"
      style={{ position: 'absolute', bottom: deckBottom, left: (layout.width - DECK_W) / 2, width: DECK_W, height: DECK_H }}
    >
      <GestureDetector gesture={swipes.deck}>
      <Animated.View style={[{ flex: 1, justifyContent: 'center' }, deckPlace]}>
        {/* The pill (collapsed only). */}
        <Animated.View
          pointerEvents="none"
          style={[
            { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, borderRadius: 999, backgroundColor: dark ? colors['surface-2'] : colors.surface, boxShadow: sailorDeck ? `0 0 0 1px ${sailorDeck.ring}, ${sailorDeck.float}` : dark ? DECK_LIFT_DARK(colors['border-strong']) : DECK_LIFT(colors.border) },
            deckPill,
          ]}
        />
        <View className="flex-row items-center" style={{ height: DECK_H, paddingStart: DECK_START, paddingEnd: DECK_PAD }}>
          <Animated.View style={deckSearchStyle}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.search}
              accessibilityState={{ selected: searching }}
              onPress={() => (panel.collapsed ? searchFromCorner() : pressSearch())}
              className="active:scale-94"
            >
              <SearchTile size={ICON_SMALL} />
            </Pressable>
          </Animated.View>
          <Animated.View style={[{ marginStart: DECK_TILE_GAP }, deckNotesStyle]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={NOTES_WORDS[lang].title}
              accessibilityState={{ selected: onNotes }}
              onPress={() => (panel.collapsed ? notesFromCorner() : pressTab('notes'))}
              className="active:scale-94"
            >
              <NotesTile size={ICON_SMALL} />
            </Pressable>
          </Animated.View>
          <Animated.View style={[{ marginStart: DECK_FACE_GAP }, deckAiStyle]}>
            <Pressable
              ref={aiIconRef}
              accessibilityRole="button"
              accessibilityLabel={searching || onNotes ? t.companion : iconAction === 'expand' ? t.open : companion.status === 'speaking' ? t.pause : companion.status === 'paused' ? t.resume : t.status[iconStatus as 'ready'] ?? t.companion}
              onPress={pressIcon}
              className="active:scale-97"
            >
              <AiIcon status={iconStatus} control={searching || onNotes ? undefined : control} alone levels={companion.getLevels} />
            </Pressable>
          </Animated.View>
        </View>
        {/* Open, the collapse arrow before the pill, in the middle between
            the controls' room and the first tile. */}
        <Animated.View pointerEvents={panel.collapsed ? 'none' : 'box-none'} className="absolute" style={[{ start: (DECK_START - DECK_ARROW_GAP) / 2 - 13, top: (DECK_H - 26) / 2 }, deckCollapseStyle]}>
          <CollapseButton label={t.collapse} onPress={companion.collapsePanel} />
        </Animated.View>
      </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
  // A phone's from edge to edge, a pixel past each (Android draws the raised
  // sheet's shadow round all of it, a line and a gap at the screen's sides
  // otherwise); a tablet's centred, at most SHEET_MAX wide.
  const sheetWidth = Math.min(layout.width, SHEET_MAX);
  const sheetPlace = layout.tablet ? { left: Math.round((layout.width - sheetWidth) / 2), width: sheetWidth } : { left: -1, right: -1 };
  // The docked sheet as wide as the panel.
  const dockPlace = layout.tablet ? sheetPlace : { left: 0, right: 0 };
  // (the collapsed deck's room at the screen's bottom: lib/deck's useDeckRoom, as it's worked out there)
  const dockDeckRoom = deckBottomOf(insets.bottom) + DECK_H + 12;
  // The short panel (deckBar): across the screen as the sheet over it is, from its bottom up to the room the sheet keeps
  // for the deck (as tall as it), the panel's surface, top corners, edge and lift over a docked sheet (soft).
  // Opening from it, it stays till the panel has risen round the icons, fading as the panel comes (its put-away,
  // `away`); collapsing onto the sheet, it fades in as the panel goes.
  const deckBarView = deckBar || pillHidden ? (
    <Animated.View
      key="deck-bar"
      exiting={FadeOut.duration(120)}
      pointerEvents="none"
      style={[deckBarFade, cardOpen ? dockPlace : { left: 0, right: 0 }, {
        // (under the docked sheet, as wide as it: the panel's; under another sheet, the screen's)
        position: 'absolute', bottom: 0, height: dockDeckRoom,
        backgroundColor: colors.surface,
        borderTopLeftRadius: tokens.radius.sheet, borderTopRightRadius: tokens.radius.sheet,
        ...liftEdge(dark, colors, sailorTheme ? sailorHairline(dark, colors) : undefined),
        // (Sailor: its own hairline, H's shadow; 2026-12-01, the user's call)
        boxShadow: sailorTheme ? `0 0 0 1px ${sailorHairline(dark, colors)}, ${liftShadow(dark, colors, true)}` : liftShadow(dark, colors, true),
        overflow: 'hidden',
      }]}
    >
      {/* (Sailor: it rises from the sea, as its panel: the sea's tint at its top fading to the surface) */}
      {sailorTheme && (
        <SvgLayer place={{ bottom: undefined, height: PANEL_TINT }}>
          <Defs><LinearGradient id="deckBarSea" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={sailorPairs['sea-tint']} /><Stop offset="1" stopColor={sailorPairs['sea-tint']} stopOpacity={0} /></LinearGradient></Defs>
          <Rect width="100%" height={PANEL_TINT} fill="url(#deckBarSea)" />
        </SvgLayer>
      )}
    </Animated.View>
  ) : null;
  const withBubble = (node: ReactNode) => <>{node}{deckBarView}{deckView}{bubbleView}</>;
  const goToStepPage = () => {
    if (!stepPage) return;
    if (stepPage.bookUid === reader.bookUid) goToPageIndex(stepPage.pageIndex);
    else router.push({ pathname: '/book/[uid]', params: { uid: stepPage.bookUid, at: String(stepPage.pageIndex) } });
  };


  // The knowledge's docked sheet (the web's: the shared sheet, docked): over
  // the page, on the panel's top edge (its bottom under the panel's rounded
  // corners), as wide as the panel, as tall as it holds, at most 40% of the
  // screen; persistent (the page behind stays usable), only its × (floating
  // above its corner) or the reader's gem closes it. The panel's icons lie
  // over its bottom (room kept for them). Collapsed, at the screen's bottom,
  // the corner icon over it.
  const dockedSheet = (collapsedMode: boolean) =>
    dockDrawn && (
      <Animated.View
        key="docked"
        pointerEvents="box-none"
        className="absolute bottom-0"
        // (the panel's width collapsed too — a tablet's centred sheet, a phone's the screen's: 2026-11-28, the user; it
        // spanned the screen collapsed and snapped to the panel's as it opened)
        style={[dockPlace, dockSlide]}
      >
        <Animated.View
          pointerEvents={cardOpen ? 'auto' : 'none'}
          onLayout={e => {
            dockHeight.value = e.nativeEvent.layout.height;
          }}
          style={dockDragStyle}
        >
          <View
            style={{
              // (plain with the panel open too, both looks — the user, 2026-11-26: H's accent wash and Sailor's sea tint
              // removed; the web's)
              backgroundColor: colors.surface,
              // (collapsed: the room under its content the deck's, as every sheet's — its content always ends above
              // the deck, not only scrolled to its end; 2026-11-26, the user's call)
              // (the same collapsed or on the panel: dockSlide)
              maxHeight: Math.round(windowHeight * 0.4) + dockDeckRoom,
              paddingBottom: dockDeckRoom,
              borderTopLeftRadius: tokens.radius.sheet,
              borderTopRightRadius: tokens.radius.sheet,
              // Lifted as the panel is (the web's h-sheet-docked).
              ...liftEdge(dark, colors),
              boxShadow: liftShadow(dark, colors, false),
            }}
          >
            {/* Its grabber (the web's sheets'), on a strip across its top: dragged down, it closes. 16 tall, 6 above and
                below the handle (2026-11-26, the user's call: it was 24, the head sat far under it); its touch 8 more into
                the head (dockSwipe's hitSlop: a tap there still reaches the head's buttons, a drag down takes the sheet). */}
            <GestureDetector gesture={dockSwipe}>
              <View accessible={false} className="h-4 items-center justify-center">
                <View className="h-1 w-9 rounded-full bg-border-strong" />
              </View>
            </GestureDetector>
            <GestureDetector gesture={dockContentSwipe}>
              <View style={{ flexShrink: 1 }}>
                <KnowledgeContent
                  knowledge={knowledge}
                  bookDir={getCurrentBookDirection()}
                  active={cardOpen}
                  fit
                  bottomRoom={8}
                  scrollGesture={dockScroll}
                  scrollY={dockScrollY}
                  // Its × at its header's end (the web's; it floated above its corner).
                  onClose={() => setKnowledgeCardOpen(false)}
                  // On the tint (panel open): the cards white in light, the
                  // tint's own step up in dark (the web's).
                  cardTone={undefined}
                />
              </View>
            </GestureDetector>
          </View>
        </Animated.View>
      </Animated.View>
    );

  // Search on the collapsed deck: the panel opens on it (while the learner
  // works a practice out alone, on the conversations, as the face would).
  const searchFromCorner = () => companion.expandPanel(companionHeldBack() ? undefined : 'search');
  // Notes beside it, the same way.
  const notesFromCorner = () => companion.expandPanel(companionHeldBack() ? undefined : 'notes');

  // Collapsed to the deck (nothing open; the deck is withBubble's, the same
  // one open): the sheet sinks away round it, kept made (`away`).
  // The head band: back (within the tab), the tab's name, or the
  // conversation's two tabs; the list's New conversation. No back on the
  // list of conversations (its tab's icon, a swipe or Back hide the area), nor
  // at the side column's top level (nothing to go back to); a conversation's
  // goes to the list.
  const showBack = tab !== 'search' && tab !== 'notes' && (side ? flow.panelDepth > 0 : !(tab === 'chat' && chatView === 'list'));
  const back = showBack ? (
    <RoundButton label={t.back} onPress={onBack} size={40} plain>
      <BackIcon color={colors.text} rtl={rtl} />
    </RoundButton>
  ) : (
    <View className="w-10" />
  );
  const head = (
    <View className="flex-row items-center px-2" style={{ height: side ? SIDE_HEAD : AREA_HEAD, paddingBottom: side ? 0 : AREA_HEAD_BELOW, marginHorizontal: side ? 0 : -16 }}>
      {/* (every look: Sailor's always-there line went 2026-12-01, the user's pick C2) */}
      <Animated.View pointerEvents="none" className="absolute inset-x-0 bottom-0 h-px bg-surface-3" style={headLine} />
      {(tab === 'chat' && chatView !== 'list') || tab === 'board' ? (
        <>
          {back}
          <View className="flex-1 items-center">
            {/* Chat, Board, Files (the board's tab between them, the web's,
                2026-11-20: no tab icons in the bar). */}
            {/* (Sailor: no track, the chosen alone raised white — 2026-12-01, the user's call: surface-3 sat heavy; tried: the
                chosen on the sea's tint, a sea-tint track, a surface-2 track; the web's) */}
            {/* (its track only outlined, Sailor's hairline, no fill — 2026-12-01, the user; none by night) */}
            {/* (Sailor: 2 shorter, 2 in round the tabs, the 2 kept under it, over the header's bottom edge; 2026-12-01, the user) */}
            {/* (its outline a real border, 1 of its 2 in: a shadow ring drew square corners on the phone, 2026-12-01) */}
            <View accessibilityRole="tablist" className={`flex-row gap-0.5 rounded-full ${sailorTheme ? 'p-px' : 'bg-surface-2 p-[3px]'}`} style={sailorTheme ? { borderWidth: 1, borderColor: dark ? colors.border : tokens.sailor.light['card-ring'], borderRadius: 999, marginBottom: 2 } : undefined}>
              {(['conversation', 'board', 'files'] as const).map(view => {
                const on = view === 'board' ? tab === 'board' : tab === 'chat' && chatView === view;
                return (
                  <Pressable
                    key={view}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: on }}
                    onPress={() => {
                      if (view === 'board') return tab !== 'board' && companion.selectTab('board');
                      if (tab !== 'chat') companion.selectTab('chat');
                      setChatView(view);
                    }}
                    className={`flex-row items-center justify-center gap-1.5 rounded-full ${side ? 'h-[34px] px-4' : 'h-8 px-3'} ${on ? (sailorTheme ? 'bg-surface' : 'bg-surface shadow-sm') : ''}`}
                    // (Sailor: raised by the float's first, softest layer — the sticker read heavy, the hairline a different
                    // feel; 2026-12-01, the user)
                    style={sailorTheme && on ? { boxShadow: SAILOR_TAB_LIFT } : undefined}
                  >
                    {/* Each with its icon (the web's): the board's draws while the companion explains on it. */}
                    {view === 'board' ? (
                      <BoardTabIcon size={15} color={on ? colors.text : colors['text-muted']} accent={colors.accent} drawing={boardIconDrawing(companion.status, !!companion.board)} />
                    ) : view === 'files' ? (
                      <PaperclipIcon color={on ? colors.text : colors['text-muted']} />
                    ) : (
                      <MessageSquareIcon color={on ? colors.text : colors['text-muted']} />
                    )}
                    {/* The design system's Label (13/500, the text font; Sailor a size up, 14, the web's): the
                        one open told by its raised fill, not heavier text (2026-11-20; the title font before). */}
                    <Text className={`${sailorTheme ? 'text-[14px]' : 'text-[13px]'} font-body-medium ${on ? 'text-text' : 'text-text-muted'}`}>
                      {view === 'files' ? t.files : view === 'board' ? t.board : t.chat}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View className="w-10" />
        </>
      ) : tab === 'chat' ? (
        <>
          <Text accessibilityRole="header" className="flex-1 ps-2 text-start font-title text-[14px] text-text">
            {t.chats}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={companion.newConversation}
            // (the kids' theme: on sand, 15 semibold)
            className={`h-9 items-center justify-center rounded-full active:scale-97 ${sailorTheme ? 'px-3.5' : 'bg-surface-2 px-3'}`}
            style={sailorTheme ? { backgroundColor: sailorPairs['sand-tint'] } : undefined}
          >
            <Text className={sailorTheme ? 'font-body-semibold text-[15px]' : 'font-body-medium text-[13px] text-text'} style={sailorTheme ? { color: sailorPairs['sand-ink'] } : undefined}>{t.newConversation}</Text>
          </Pressable>
        </>
      ) : (
        <>
          {back}
          <Text accessibilityRole="header" className="flex-1 text-center font-title text-[14px] text-text">
            {tab === 'search' ? t.search : NOTES_WORDS[lang].title}
          </Text>
          <View className="w-10" />
        </>
      )}
    </View>
  );
  // Each tab's content, kept once shown, stacked, the one showing seen:
  // hidden by display none, a tab shown again was laid out afresh as it came
  // (the chat, its bubbles and boards), slowly.
  const panes =
    paneKeys.map(key => (
      <PaneSlot
        key={key}
        shown={key === pane}
        move={paneNav.move && (key === pane || key === paneNav.from) ? { dir: paneNav.move, n: paneNav.n } : undefined}
        rtl={rtl}
        fill={colors.surface}
        lift={key === 'conversation' ? chatLift : undefined}
      >
        <PanelListTop.Provider value={paneTops[key]}>
        <CompanionFreeze active={panel.open && key === pane}>
        {key === 'board' ? (
          flow.shownStep ? <StepView height={boardHeight} /> : <BoardArea height={boardHeight} />
        ) : key === 'search' ? (
          <SearchArea bookUid={panel.docked ? reader.bookUid : undefined} active={searching} scope={searchScope} />
        ) : key === 'notes' ? (
          <NotesArea />
        ) : key === 'files' ? (
          <FilesArea />
        ) : key === 'list' ? (
          <PanelListMore.Provider value={listMore}>
            <ConversationList currentUid={listCurrent} onOpen={companion.openConversation} />
          </PanelListMore.Provider>
        ) : (
          <Profiler id="chat" onRender={logSlowRender}>
            <WebViewsRest.Provider value={chatResting}>
              <ChatShown.Provider value={chatShowing}>
                <ChatArea />
              </ChatShown.Provider>
            </WebViewsRest.Provider>
          </Profiler>
        )}
        </CompanionFreeze>
        </PanelListTop.Provider>
      </PaneSlot>
    ));
  // The companion's icon and search (the web's panel-icons): above the
  // sheet; in the side column's bar, at its end.
  const aiIcon = (large: boolean) => (
    <Pressable
      ref={aiIconRef}
      accessibilityRole="button"
      accessibilityLabel={searching || onNotes ? t.companion : companion.status === 'speaking' ? t.pause : companion.status === 'paused' ? t.resume : t.companion}
      onPress={pressIcon}
      className="active:scale-97"
    >
      <GrowBox large={large} shadow={false}>
        <AiIcon status={iconStatus} control={searching || onNotes ? undefined : control} size={ICON_LARGE} levels={companion.getLevels} />
      </GrowBox>
    </Pressable>
  );
  // Notes, after search (coming soon: its tab says so); the larger while its tab's open.
  const notesButton = (
    <Animated.View style={sideNotesStyle}>
      <Pressable accessibilityRole="button" accessibilityLabel={NOTES_WORDS[lang].title} accessibilityState={{ selected: onNotes }} onPress={() => pressTab('notes')} className="active:scale-94">
        <NotesTile size={ICON_SMALL} />
      </Pressable>
    </Animated.View>
  );
  const searchButton = (
    <Animated.View style={sideSearchStyle}>
      <Pressable accessibilityRole="button" accessibilityLabel={t.search} accessibilityState={{ selected: searching }} onPress={pressSearch} className="active:scale-94">
        <SearchTile size={ICON_SMALL} />
      </Pressable>
    </Animated.View>
  );
  // The voice controls, from the leading side: mute, then speed (not while
  // muted, as the web; the user's order, 2026-11-20, both apps).
  const voiceButtons = (
    <>
      <RoundButton label={companion.muted ? t.unmute : t.mute} onPress={() => companion.setMuted(!companion.muted)} on={companion.muted}>
        <SpeakerIcon color={companion.muted ? colors['primary-foreground'] : colors.text} muted={companion.muted} />
      </RoundButton>
      {!companion.muted && (
        <RoundButton label={t.speed(companion.rate)} onPress={() => companion.setRate(nextRate(companion.rate))}>
          {companion.rate === 1 ? (
            <SpeedIcon color={colors.text} />
          ) : (
            <Text className="font-body-semibold text-12 text-text">{companion.rate > 1 ? t.fast : t.slow}</Text>
          )}
        </RoundButton>
      )}
    </>
  );
  // The bottom panel's (the web's compact panel, 2026-11-20): no row over
  // the field; under it, level with the deck, the voice controls at the
  // leading side, or searching, where to look (scrolling sideways if it
  // doesn't fit), up to the collapse arrow's room.
  const deckRowControls = (
    <View
      className="absolute start-0"
      style={{ end: DECK_END + DECK_W + DECK_ARROW_GAP - 16, bottom: deckBottomOf(insets.bottom) - DECK_DROP + (DECK_H - 44) / 2, height: 44 }}
    >
      {searching ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center', paddingHorizontal: 16 }}>
          <SearchScopes bookUid={panel.docked ? reader.bookUid : undefined} scope={searchScope} onScope={setSearchScope} />
        </ScrollView>
      ) : (
        <View className="flex-1 flex-row items-center gap-2 px-4">{voiceButtons}</View>
      )}
    </View>
  );
  const goToPageButton = (
    <Pressable
      accessibilityRole="button"
      onPress={goToStepPage}
      className="h-11 flex-row items-center gap-2 rounded-full bg-surface pe-4 ps-3.5 active:scale-97"
      style={{ shadowColor: '#12141C', shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8 }}
    >
      <BookOpenIcon color={colors.text} />
      <Text className="font-body-medium text-[14px] text-text">{t.goToPage}</Text>
    </Pressable>
  );

  // The side column (TabletReader): beside the page at the trailing side
  // (the left in Arabic), as tall as the screen less its gap, a floating
  // card; it fades in with the reader.
  if (side) {
    const endInset = rtl ? insets.left : insets.right;
    // Both cards' lift (the web's side column, either theme): a ring in the
    // border colour and a soft drop.
    const sideShadow = `0 0 0 1px ${colors.border}, 0 16px 40px -12px rgba(18,20,28,0.25)`;
    // The column in two cards (the web's): the knowledge in its upper half,
    // the panel below, its icons the deck's row under its field (as the
    // bottom panel's: the user's call, 2026-11-14). One column
    // filling the room, shared by layout (not worked out from the window's
    // height, which needn't be the screen's): the panel 60%, the knowledge
    // 40% (the user, 2026-11-26: a tenth of it more for the panel; it was half each).
    return withBubble(
      <Animated.View
        key="side"
        entering={columnEnter}
        exiting={columnExit}
        pointerEvents="box-none"
        className="absolute"
        style={[{ top: insets.top + SIDE_GAP, end: SIDE_GAP + endInset, width: SIDE_COLUMN }, sideBottom]}
      >
        <View
          className="overflow-hidden bg-surface"
          accessibilityLabel={KNOWLEDGE_WORDS[lang].title(!!knowledge?.sectionTitle)}
          style={{ flex: SIDE_KNOWLEDGE_SHARE, borderRadius: tokens.radius.xl, boxShadow: sideShadow }}
        >
          <KnowledgeContent knowledge={knowledge} bookDir={getCurrentBookDirection()} active />
        </View>
        {/* The gap between the two cards. */}
        <View style={{ height: SIDE_GAP }} />
        <View style={{ flex: 1 - SIDE_KNOWLEDGE_SHARE, borderRadius: tokens.radius.xl, boxShadow: sideShadow }}>
          <PanelWidth.Provider value={SIDE_COLUMN}>
          <View className="flex-1 overflow-hidden bg-surface" style={{ borderRadius: tokens.radius.xl }}>
            {head}
            <View className="flex-1 px-4">
              {/* (their own box inside the padding, as the sheet's: laid over each other, absolutely, the panes didn't
                  keep the padding and ran to the card's edges, the list's rows almost touching them; 2026-11-26) */}
              <View className="flex-1">{panes}</View>
              {stepPage && (
                <Animated.View entering={FadeIn.duration(motion.standard - 40)} className="absolute bottom-3 start-3">
                  {goToPageButton}
                </Animated.View>
              )}
            </View>
            <Animated.View className="h-px bg-surface-3" style={toolsLine} />
            <View className="gap-2.5 px-4 pb-2 pt-3">
              <Field searching={searching} practice={practice} />
              {/* The deck's row under the field, arranged as the bottom
                  panel's (the user, 2026-11-20): the voice controls at the
                  leading side (searching, where to look, scrolling sideways),
                  then search, notes and the companion's face at the trailing
                  end, 12 apart, no box; no collapse arrow (it stays open). */}
              <View className="flex-row items-center" style={{ height: ICON_LARGE + 8, gap: 12 }}>
                <View className="flex-1">
                  {searching ? (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center' }}>
                      <SearchScopes bookUid={panel.docked ? reader.bookUid : undefined} scope={searchScope} onScope={setSearchScope} />
                    </ScrollView>
                  ) : (
                    <View className="flex-row items-center gap-2">{voiceButtons}</View>
                  )}
                </View>
                {searchButton}
                {notesButton}
                {aiIcon(!searching && !onNotes)}
              </View>
            </View>
          </View>
          </PanelWidth.Provider>
        </View>
      </Animated.View>
    );
  }

  // The sheet's trailing edge from the screen's (a tablet's centred sheet).
  const sheetEdge = layout.tablet ? Math.round((layout.width - sheetWidth) / 2) : 0;

  // Under the bar, the deck's row (open: up to the companion's face at its
  // open size, a 52 face, the row's drop taken off), the field 8 above it.
  const deckRoom = deckBottom - DECK_DROP + DECK_PAD + 32 + 26 + 8;
  return withBubble(
    <PanelWidth.Provider value={layout.tablet ? sheetWidth : layout.width}>
    {/* Under the panel (its shadow over it). */}
    {/* Both open, the page behind dimmed (pageDim); then the docked sheet, then the panel. */}
    {dockDrawn && (
      <Animated.View
        pointerEvents={panel.collapsed || !cardOpen ? 'none' : 'auto'}
        className="absolute inset-0"
        style={pageDim}
      >
        {/* (a tap on it does nothing: it only keeps the dimmed page from being used; 2026-11-28, the user's call — it put
            the panel away) */}
        <View accessible={false} className="flex-1 bg-scrim" />
      </Animated.View>
    )}
    {dockedSheet(panel.collapsed)}
    <Animated.View pointerEvents="box-none" className="absolute bottom-0" style={[sheetPlace, lift]}>
      {/* (touches through it, but for what it holds: the sheet is kept made, put away below the screen while collapsed, and
          laid out nearly the screen's height on a phone; caught here, the screen under it couldn't be scrolled, 2026-11-26) */}
      <Animated.View key="sheet" entering={sheetEnter} exiting={sheetExit} pointerEvents="box-none">
      <Animated.View
        style={awayStyle}
        pointerEvents={panel.collapsed ? 'none' : 'box-none'}
        accessibilityElementsHidden={panel.collapsed}
        importantForAccessibility={panel.collapsed ? 'no-hide-descendants' : 'auto'}
        onLayout={e => {
          sheetHeight.value = e.nativeEvent.layout.height;
        }}
      >
      <Animated.View
        className="bg-surface"
        // The content keeps its 16 from the screen (the sheet is 1 wider each
        // side, its edge 1 inside that).
        style={[
          { borderTopLeftRadius: tokens.radius.sheet, borderTopRightRadius: tokens.radius.sheet, paddingHorizontal: 16 },
          // Lifted over the page (the web's), lighter over the docked sheet
          // (the full one read heavy cast on it). Sailor: its hairline, H's shadow (the user, 2026-12-01).
          liftEdge(dark, colors, sailorTheme ? sailorHairline(dark, colors) : undefined),
          { boxShadow: sailorTheme ? `0 0 0 1px ${sailorHairline(dark, colors)}, ${liftShadow(dark, colors, cardOpen)}` : liftShadow(dark, colors, cardOpen) },
          sheetSlide,
        ]}
      >
        {/* "Go to the page", just above the panel's top edge. On the sheet itself, which moves to where its top shows (it
            was above the wrapper, which is laid out nearly the screen's height: off the top of the screen, unseen;
            2026-11-26, the user). */}
        {stepPage && (
          <Animated.View entering={FadeIn.duration(motion.standard - 40)} className="absolute start-3" style={{ bottom: '100%', marginBottom: 3 }}>
            {goToPageButton}
          </Animated.View>
        )}
        {/* The kids' theme (docs/kids-theme.md, The panel): it rises from the sea, the sea's tint at its top fading to
            the surface; a long soft shadow over its hairline. */}
        {sailorTheme && (
          <SvgLayer place={{ bottom: undefined, height: PANEL_TINT, borderTopLeftRadius: tokens.radius.sheet, borderTopRightRadius: tokens.radius.sheet, overflow: 'hidden' }}>
            <Defs><LinearGradient id="panelSea" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={sailorPairs['sea-tint']} /><Stop offset="1" stopColor={sailorPairs['sea-tint']} stopOpacity={0} /></LinearGradient></Defs>
            <Rect width="100%" height={PANEL_TINT} fill="url(#panelSea)" />
          </SvgLayer>
        )}
        {/* The handle: the sheet can be swiped (down to close, up to open). */}
        <GestureDetector gesture={swipes.handle}>
          <View accessible={false} className="items-center" style={{ height: GRABBER, paddingTop: 5 }}>
            {/* (Sailor: a soft sea colour, its sea-ink at 15% — surface-3 was lost on its sea tint, water too strong;
                2026-12-01, the user) */}
            <View className={`h-1 w-9 rounded-full ${sailorTheme ? '' : 'bg-surface-3'}`} style={sailorTheme ? { backgroundColor: sailorPairs['sea-ink'], opacity: 0.15 } : undefined} />
          </View>
        </GestureDetector>
        {/* Always there (0 tall closed), so a tap's opening shows at once; its
            content made once React has the change (areaShown). Clipped for its
            opening, to the panel's full width: the head band reaches its edges. */}
        <Animated.View
          // iOS only: Android's importantForAccessibility laid the content out
          // again each time it changed (the list moved a pixel, and opening
          // to it was slow). There, closed, it's behind the bar.
          accessibilityElementsHidden={readerHidden}
          style={[{ height: fullHeight + laid, overflow: 'hidden', marginHorizontal: -16, paddingHorizontal: 16 }, areaStyle]}
        >
          {areaShown && (
          <>
            {headed && <GestureDetector gesture={swipes.head}>{head}</GestureDetector>}
            <GestureDetector gesture={swipes.content}>
            {/* (as wide as the panel, each tab 16 in (PaneSlot): its clip at the panel's edges, so a list's rows can run edge
                to edge (the conversations; the user, 2026-11-30); it was the content's box, 16 in, and cut them short) */}
            <View style={{ height: contentHeight + laid, overflow: 'hidden', marginHorizontal: -16 }}>
              <PanelHiddenBelow.Provider value={hiddenBelow}>{panes}</PanelHiddenBelow.Provider>
            </View>
            </GestureDetector>
          </>
          )}
        </Animated.View>

        {/* The bar, staying put as the sheet slides (barStay), over the area
            (solid, to the screen's bottom edge). */}
        <Animated.View
          className="bg-surface"
          style={[{ marginHorizontal: -16, paddingHorizontal: 16, paddingBottom: deckRoom }, barStay]}
          onLayout={e => {
            barTotal.value = e.nativeEvent.layout.height;
            setBarHeight(Math.round(e.nativeEvent.layout.height));
          }}
        >
        {sailorTheme && (
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: PANEL_TINT - GRABBER, overflow: 'hidden' }, barTint]}>
            <SvgLayer place={{ top: -GRABBER, bottom: undefined, height: PANEL_TINT }}>
              <Defs><LinearGradient id="barSea" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={sailorPairs['sea-tint']} /><Stop offset="1" stopColor={sailorPairs['sea-tint']} stopOpacity={0} /></LinearGradient></Defs>
              <Rect width="100%" height={PANEL_TINT} fill="url(#barSea)" />
            </SvgLayer>
          </Animated.View>
        )}
        {/* The line between the open area and the tools, on the bar's top edge (it was under the area's content, which
            is laid out taller than shows — the screen's height, the rest behind the bar — so it sat behind the bar,
            unseen; 2026-11-26, the user). The list's only while more of it is below (toolsLine). */}
        {areaShown && <Animated.View pointerEvents="none" className="absolute inset-x-0 top-0 h-px bg-surface-3" style={toolsLine} />}
        {/* Muted, what it says shows here (the web: captions follow mute). */}
        {/* (Once the area is down: shown as it closes, it grew the bar and
            pushed the area up as it went.) */}
        {companion.muted && !!companion.caption && readerHidden && (
          <CaptionWords
            text={companion.caption.text}
            getProgress={companion.getSpeechProgress}
            numberOfLines={3}
            accessibilityLiveRegion="polite"
            className="px-1 pt-3 font-body text-[14px] leading-6 text-text"
          />
        )}
        {/* The bar and the field: what the reader keeps room for (the handle too). */}
        {/* (Sailor 8 above: its field's 1.5 outline, drawn outside it, ate into the 6 and it read tighter; 2026-12-01, the user) */}
        <View className="gap-2.5" style={{ paddingTop: sailorTheme ? 8 : 6 }} onLayout={e => companion.setPanelHeight(1 + GRABBER + e.nativeEvent.layout.height + deckRoom)}>
          <GestureDetector gesture={swipes.bar}>
            <View>
              <Field searching={searching} practice={practice} focusDelay={searchFocusDelay} />
            </View>
          </GestureDetector>
        </View>
        {deckRowControls}
        </Animated.View>
      </Animated.View>
      </Animated.View>
      </Animated.View>
    </Animated.View>
    </PanelWidth.Provider>
  );
}

// The panel over the page, and the docked sheet, lifted (the web's, the
// panel mockup's depth 2, 2026-11-08): a hairline edge (liftEdge) and a long
// soft shadow rising above it; in dark, where a shadow barely shows, its top
// edge a touch lit. `soft`: the panel over the docked sheet, a
// short faint one instead. (The phone's sheet runs a pixel past the screen's
// sides, so only its top edge's line shows.)
// The edge is a real border, not a shadow ring: a ring outside the sheet,
// under a tight shadow, read as a gap and a double line on Android
// (2026-11-14); the tight shadow went with it.
// How strong: config/panelShadow ('native', short and light, as platform sheets; 'middle'; 'deep', the long one before).
function liftShadow(dark: boolean, colors: ReturnType<typeof useThemeColors>, soft: boolean): string {
  if (PANEL_SHADOW === 'native') {
    if (dark) return soft ? '0 -1px 6px rgba(0,0,0,0.35)' : '0 -2px 12px rgba(0,0,0,0.45)';
    return soft ? '0 -1px 6px rgba(18,20,28,0.06)' : '0 -2px 12px rgba(18,20,28,0.10)';
  }
  if (PANEL_SHADOW === 'middle') {
    if (dark) return soft ? '0 -5px 14px -6px rgba(0,0,0,0.4)' : '0 -12px 30px -8px rgba(0,0,0,0.6)';
    return soft ? '0 -5px 14px -6px rgba(18,20,28,0.12)' : '0 -12px 30px -8px rgba(18,20,28,0.24)';
  }
  if (dark) return soft ? '0 -10px 22px -12px rgba(0,0,0,0.45)' : '0 -24px 50px -16px rgba(0,0,0,0.75)';
  return soft ? '0 -10px 22px -12px rgba(18,20,28,0.18)' : '0 -24px 50px -16px rgba(18,20,28,0.42)';
}
// In dark, its top a touch lit (one line: the lit hairline inside and the
// ring outside read as a double line, 2026-11-14).
// `ring`: its own hairline colour (Sailor's, waterHi: the deck pill's, by day and night; 2026-12-01, the user).
function liftEdge(dark: boolean, colors: ReturnType<typeof useThemeColors>, ring?: string) {
  if (ring) return { borderWidth: 1, borderBottomWidth: 0, borderColor: ring } as const;
  if (dark) return { borderWidth: 1, borderBottomWidth: 0, borderColor: colors['border-strong'], borderTopColor: mixColors(colors['border-strong'], '#ffffff', 0.1) } as const;
  return { borderWidth: 1, borderBottomWidth: 0, borderColor: colors.border } as const;
}


function RoundButton({
  label,
  onPress,
  children,
  on = false,
  plain = false,
  size = 36,
}: {
  label: string;
  onPress: () => void;
  children: ReactNode;
  on?: boolean;
  plain?: boolean;
  size?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      onPress={onPress}
      // (Its tap area at least 44.)
      hitSlop={Math.max(0, (44 - size) / 2)}
      // (The kids' theme as the standard one: the user, 2026-11-20; they were white rounds with the hairline.)
      className={`items-center justify-center rounded-full active:scale-97 ${on ? 'bg-primary' : plain ? '' : 'bg-surface-2'}`}
      style={{ width: size, height: size }}
    >
      {children}
    </Pressable>
  );
}

// Hands-free, as on the web: on, the button is the live colour and the
// The recording's dot: pulsing gently (still with reduced motion).
function RecordingDot({ color }: { color: string }) {
  const reduce = useReducedMotion();
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (reduce) return;
    pulse.value = withRepeat(withTiming(0.35, { duration: 700, easing: motion.move }), -1, true);
    return () => cancelAnimation(pulse);
  }, [reduce, pulse]);
  const style = useAnimatedStyle(() => ({ opacity: pulse.value }));
  return <Animated.View style={[{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }, style]} />;
}

// The voice as it's heard: the mic's level (core's voiceLevel, set as each frame is sent) as short bars, the newest
// at the end, the older moving back; as many as fit (its own render, 12 a second).
const WAVE_BAR = 3, WAVE_GAP = 2, WAVE_MIN = 3, WAVE_MAX = 22;
function RecordingWave({ color }: { color: string }) {
  const [width, setWidth] = useState(0);
  const count = Math.max(0, Math.floor((width + WAVE_GAP) / (WAVE_BAR + WAVE_GAP)));
  const [levels, setLevels] = useState<number[]>([]);
  useEffect(() => {
    if (!count) return;
    const timer = setInterval(() => {
      const level = getMicLevel();
      setLevels(current => [...current, level].slice(-count));
    }, 80);
    return () => clearInterval(timer);
  }, [count]);
  const shown = [...Array(Math.max(0, count - levels.length)).fill(0), ...levels];
  return (
    <View className="h-6 flex-1 flex-row items-center overflow-hidden" style={{ gap: WAVE_GAP }} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      {shown.map((level, i) => (
        <View key={i} style={{ width: WAVE_BAR, height: WAVE_MIN + (WAVE_MAX - WAVE_MIN) * Math.min(1, level), borderRadius: WAVE_BAR / 2, backgroundColor: color }} />
      ))}
    </View>
  );
}

// How long the recording has gone on (m:ss, from the bar's showing; its own render each second).
function RecordingTime({ color }: { color: string }) {
  const [startedAt] = useState(() => Date.now());
  const [now, setNow] = useState(startedAt);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.floor((now - startedAt) / 1000);
  return (
    <Text className="font-body-medium text-[14px]" style={[{ color, fontVariant: ['tabular-nums'] }, textDirStyle('ltr')]}>
      {`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`}
    </Text>
  );
}

// field says it's listening; each question goes by itself when the user
// pauses (live), or records until Send or ✕ (record, ./mic's RECORDING_TYPE). Tapped again, it's off (a question being
// recorded is sent).
function MicButton() {
  const lang = getAppLang();
  const t = COMPANION_COPY[lang];
  const colors = useThemeColors();
  const companion = useCompanion();
  const toggle = async (): Promise<void> => {
    if (companion.recording) return companion.stopVoice();
    const result = await companion.startVoice();
    if (result === 'granted') return;
    // Why not (core's words, the web's): not allowed, to the app's settings;
    // either way, to try again.
    const words = micErrorWords(result === 'denied' ? 'blockedApp' : 'unknown', lang);
    const a = MIC_ACTIONS[lang];
    Alert.alert(words.title, words.description, [
      { text: a.close, style: 'cancel' },
      ...(result === 'denied' ? [{ text: a.settings, onPress: () => void Linking.openSettings() }] : []),
      { text: a.retry, onPress: () => void toggle() },
    ]);
  };
  // The record type's recorder starting up (2026-12-01, the user): the mic's icon faded, as pressed (no round
  // behind it), and a spinner in its place only if it takes a while (core's useLoadingPlaceholder); live once it hears.
  // No animation between.
  // (From the tap itself: it waited for the recorder to be on, a moment late, 2026-12-01.)
  const preparing = RECORDING_TYPE === 'record' && (companion.voiceStarting || (companion.recording && !companion.recordingReady));
  // (The spinner only after 500ms: before, the faded mic says it's starting; the user, 2026-12-01.)
  const spinner = useLoadingPlaceholder(preparing, { delayMs: 500 }) !== 'hidden';
  const live = companion.recording && !preparing;
  // (The kids' theme as the standard one: the user, 2026-11-20; it was a coral round, the deck's notes colour.)
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={preparing ? t.recordingPreparing : t.mic}
      accessibilityState={{ selected: companion.recording, busy: preparing }}
      onPress={() => void toggle()}
      className={`size-10 items-center justify-center rounded-full active:scale-97 ${live ? 'bg-live-tint' : ''}`}
    >
      {spinner && preparing
        ? <ActivityIndicator size="small" color={colors['text-muted']} />
        // (Faded to a third: the faint grey was too near its own to see, 2026-12-01.)
        : <View style={{ opacity: preparing ? 0.35 : 1 }}><MicIcon color={live ? colors['live-ink'] : colors['text-muted']} /></View>}
    </Pressable>
  );
}

// The field (اكتب..): on the page colour, 44 tall (48 read tall on a small phone; 2026-12-01, the user); at its end the
// microphone, then + (attach), or Send once something's typed (waiting while
// offline). Listening, it says so instead. Searching (the web's search mode):
// it asks what to look for and takes the focus, with neither the microphone
// nor +; what's typed is the search (the panel's one draft, panelDraft).
// `focusDelay`: how long it waits before taking the focus as search opens
// (the area's opening: the keyboard rising in the middle of it, 2026-11-14).
function Field({ searching, practice, focusDelay = 0 }: { searching: boolean; practice?: PracticeEntry; focusDelay?: number }) {
  const lang = getAppLang();
  const t = COMPANION_COPY[lang];
  const colors = useThemeColors();
  const companion = useCompanion();
  const text = usePanelDraft();
  const setText = panelDraft.set;
  const input = useRef<TextInputInstance>(null);
  useEffect(() => {
    if (!searching) return;
    if (!focusDelay) {
      input.current?.focus();
      return;
    }
    const timer = setTimeout(() => input.current?.focus(), focusDelay);
    return () => clearTimeout(timer);
    // Only as search opens (the delay as it was then).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searching]);
  const send = () => {
    if (searching) return;
    if (!requireConnection()) return;
    companion.ask(text);
    setText('');
    companion.openPanel('chat');
  };
  // The kids' theme (docs/kids-theme.md, The panel): the field white with the hairline, + on sand.
  // (the kids' theme: an outline in the border colour, light and dark alike, a step stronger while typing: the web's.
  // Sailor's card hairline is off by night, and the field lost its edge.)
  const fieldSailor = useSailorTheme(), fieldPairs = useSailorColors().pairs;
  const [typing, setTyping] = useState(false);
  // (1px, as Sailor's other hairlines: 1.5 read thick; 2026-12-01, the user)
  const fieldRing = `0 0 0 1px ${typing ? colors['border-strong'] : colors.border}`;
  const [attaching, setAttaching] = useState(false);
  const attach = async (source: 'camera' | 'library') => {
    if (!requireConnection()) return;
    companion.openPanel('chat');
    const result = await companion.attachImage(source);
    if (result === 'denied') Alert.alert(t.photoDenied);
    else if (result === 'unavailable') Alert.alert(t.photoUnavailable);
  };

  // Offline the AI icon says so (its searching wifi); the field stays, Send
  // dimmed, and tapped it says why (core's offline notice).
  // (The record type: the field stays while the recorder starts, its mic grey with the spinner in its place, where it
  // was tapped; the recording bar once it hears. MicButton.)
  if (companion.recording && !searching && (RECORDING_TYPE !== 'record' || companion.recordingReady)) {
    return (
      // (the kids' theme: listening, the field on the sea's tint)
      <View className={`h-11 flex-row items-center gap-2 rounded-full pe-1 ps-[18px] ${fieldSailor ? '' : 'bg-bg'}`} style={fieldSailor ? { backgroundColor: fieldPairs['sea-tint'] } : undefined}>
        {/* Record then send (the user, 2026-12-01): a pulsing dot, how long so far, and the voice's waveform as it's
            heard — no words (a label and a time felt passive); live: listening or hearing. */}
        {RECORDING_TYPE === 'record' ? (
          <View className="flex-1 flex-row items-center gap-2.5" accessible accessibilityLabel={t.recordingNow} accessibilityLiveRegion="polite">
            <RecordingDot color={colors['live-ink']} />
            <RecordingTime color={fieldSailor ? fieldPairs['sea-ink'] : colors.text} />
            <RecordingWave color={fieldSailor ? fieldPairs['sea-ink'] : colors['text-muted']} />
          </View>
        ) : (
          <Text numberOfLines={1} className={`flex-1 font-body text-[14px] ${fieldSailor ? '' : 'text-text-muted'}`} style={fieldSailor ? { color: fieldPairs['sea-ink'] } : undefined} accessibilityLiveRegion="polite">
            {companion.userSpeaking ? t.hearing : t.listening}
          </Text>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.discard}
          onPress={() => void companion.stopVoice(true)}
          className="size-10 items-center justify-center rounded-full active:scale-97"
        >
          <CloseIcon color={fieldSailor ? fieldPairs['sea-ink'] : colors['text-muted']} />
        </Pressable>
        {/* Record then send (./mic's RECORDING_TYPE, 2026-12-01): Send ends the recording and the question goes; ✕
            drops it. (Live, each question goes by itself: ✕ alone.) */}
        {RECORDING_TYPE === 'record' && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.send}
            onPress={() => void companion.stopVoice()}
            className={`size-10 items-center justify-center rounded-full bg-primary active:scale-97 ${companion.connected ? '' : 'opacity-40'}`}
          >
            <SendIcon color={colors['primary-foreground']} rtl={I18nManager.isRTL} />
          </Pressable>
        )}
      </View>
    );
  }
  return (
    <View className={`h-11 flex-row items-center gap-2 rounded-full pe-1 ps-[18px] ${fieldSailor ? 'bg-surface' : 'bg-bg'}`} style={fieldSailor && fieldRing ? { boxShadow: fieldRing } : undefined}>
      <TextInput
        ref={input}
        value={text}
        onChangeText={setText}
        placeholder={searching ? SEARCH_WORDS[lang].placeholder : t.write}
        placeholderTextColor={colors['text-faint']}
        cursorColor={colors.text}
        selectionColor={colors['text-muted']}
        returnKeyType={searching ? 'search' : 'send'}
        // Sent, the keyboard stays up for the next question (the user closes it when done, 2026-11-20); a search
        // closes it, its results to see
        submitBehavior={searching ? 'blurAndSubmit' : 'submit'}
        onSubmitEditing={send}
        onFocus={() => setTyping(true)}
        onBlur={() => setTyping(false)}
        className="h-full flex-1 font-body text-[15px] text-text"
        style={textDirStyle(textDirection(text))}
      />
      {searching ? null : text.trim() ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.send}
          onPress={send}
          className={`size-10 items-center justify-center rounded-full bg-primary active:scale-97 ${companion.connected ? '' : 'opacity-40'}`}
        >
          <SendIcon color={colors['primary-foreground']} rtl={I18nManager.isRTL} />
        </Pressable>
      ) : (
        <>
        <MicButton />
        {/* An image to send (HPanelBar's «+»): a photo now, or one of the
            device's; the conversation shows it as it goes. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.attach}
          disabled={companion.uploadProgress !== undefined}
          onPress={() => setAttaching(true)}
          // (The kids' theme as the standard one: the user, 2026-11-20; it was on sand.)
          className="size-10 items-center justify-center rounded-full active:scale-97"
        >
          <PlusIcon color={colors['text-muted']} />
        </Pressable>
        </>
      )}
      {attaching && <AttachSheet onPick={source => void attach(source)} onPractice={practice && (kind => openPracticeStart({ ...practice, kind }))} onClose={() => setAttaching(false)} />}
    </View>
  );
}

// The board tab: the live board, or the answer's options in its place (the
// web's board slot).
const BoardArea = memo(function BoardArea({ height }: { height: number }) {
  const lang = getAppLang();
  const t = COMPANION_COPY[lang];
  const companion = useCompanion();
  const dir = getCurrentBookDirection() ?? (lang === 'ar' ? 'rtl' : 'ltr');
  // In the board's place while no board has come after them (the web's slot).
  const options = companion.flow.optionsInSlot ? companion.options : [];
  // The companion's tasks, under the board (the web's main area), which
  // gives them room.
  const tasks = (
    <AiTasks tasks={companion.aiTasks} lang={lang} onStop={companion.stopAiTask} onDismiss={companion.dismissAiTask} />
  );
  if (!companion.board && options.length === 0) {
    return companion.aiTasks.length > 0 ? (
      <View className="flex-1 pt-3">{tasks}</View>
    ) : (
      <Text className="py-6 text-center font-body text-sm text-text-muted">{t.boardEmpty}</Text>
    );
  }
  return (
    <View className="flex-1 gap-2 pt-3">
      <BoardStage
        board={companion.board?.content}
        dir={dir}
        lines={companion.boardLines}
        height={Math.max(150, height - companion.aiTasks.length * 50)}
        playing={companion.status !== 'paused'}
        onToggle={companion.status === 'speaking' ? companion.pause : undefined}
        // The live answer's Previous / Pause / Next under it (the web's):
        // Pause resumes once paused; dimmed with nowhere to go, or nothing
        // playing.
        controls={
          <PlaybackControls
            onPrevious={companion.liveSteps.hasPrevious ? () => companion.stepLive('previous') : undefined}
            onNext={companion.liveSteps.hasNext ? () => companion.stepLive('next') : undefined}
            onToggle={companion.status === 'speaking' ? companion.pause : companion.status === 'paused' ? companion.resume : undefined}
            playing={companion.status === 'speaking' || companion.status === 'thinking'}
          />
        }
        // Under the board while it's up and showing; else in the bubble (core's).
        caption={companion.flow.captionInMain ? companion.caption?.text : undefined}
        options={options}
        onChoose={option => requireConnection() && companion.ask(option)}
        onElementClick={(id, text) => requireConnection() && companion.clickBoardElement(id, text, companion.board?.stepId)}
        sounds={!companion.muted}
      />
      {tasks}
    </View>
  );
});

// The sheet's handle's height (a 4 tall grabber 5 down from the top edge;
// 16 left a wide space over the area's head).
const GRABBER = 12;
// The kids' theme: how far down the sheet the sea's tint fades out (the web's 64px).
const PANEL_TINT = 64;
// Sailor's chosen conversation tab: the float's first layer (tokens sailor.shadow.float), a small soft lift.
const SAILOR_TAB_LIFT = tokens.sailor.shadow.float.split(/,(?![^(]*\))/)[0].trim();
// Sailor's panel hairline: the sea's light blue (the deck pill's ring); by night faded into the surface, 30% of it (full,
// it read thick on the dark; 2026-12-01, the user).
const sailorHairline = (dark: boolean, colors: ReturnType<typeof useThemeColors>) => (dark ? mixColors(colors.surface, tokens.sailor.world.waterHi, 0.3) : tokens.sailor.world.waterHi);
// How far the docked sheet's bottom goes under the panel (past its rounded
// corners).
const DOCK_UNDER = 28;
// The side column's (landscape) share for the knowledge card above the panel; the panel has the rest.
const SIDE_KNOWLEDGE_SHARE = 0.4;
// How long the chat is hidden before its web views are taken down (chatResting).
const CHAT_REST_MS = 3000;
// The icons above the panel: the collapse arrow in from its trailing edge,
// the companion's and search's row beyond it (8 between).
const COLLAPSE_IN = 12;
const ICONS_IN = COLLAPSE_IN + 26 + 8;
// How far the bar is dragged down to collapse it.
const COLLAPSE_DRAG = 40;
// The deck (the web's Panel.css, --deck-*): the companion's 64 face 3 inside
// the pill top and bottom, the tiles as far in from its ends; open, the row
// 10 lower, notes and search 12 nearer; the companion's face 52 open (the
// tile in use, 48, never larger), the
// tiles' 40 (by its 58 face) while search or notes is in use; the tile in
// use 1.2 times.
// (Since 2026-11-20, the web's compact panel: search 15 in from the pill's
// start, notes 12 after it, the face's 64 box 3 after notes (it shows
// smaller: about 9 apart open, 6 collapsed) and 3 from the pill's end; open,
// the pill's end DECK_END from the sheet's trailing edge, the arrow before
// it, in the middle of the 36 before the first tile.)
const DECK_START = 15;
const DECK_TILE_GAP = 12;
const DECK_FACE_GAP = 3;
const DECK_W = DECK_START + 40 + DECK_TILE_GAP + 40 + DECK_FACE_GAP + 64 + DECK_PAD;
const DECK_END = 8;
const DECK_ARROW_GAP = 36;
const DECK_DROP = 10;
const DECK_AI_OPEN = 52 / 58;
// Collapsed, the face as large as the tiles beside it, 40 (the user, 2026-11-20; it was its full 58).
const DECK_AI_COLLAPSED = 40 / 58;
const DECK_AI_STEP = 40 / 58;
const DECK_TILE_ACTIVE = 1.2;
const DECK_LIFT = (ring: string) => `0 0 0 1px ${ring}, 0 1px 2px rgba(18,20,28,0.06), 0 12px 32px -10px rgba(18,20,28,0.32)`;
const DECK_LIFT_DARK = (ring: string) => `inset 0 1px 0 rgba(255,255,255,0.07), 0 0 0 1px ${ring}, 0 14px 34px -10px rgba(0,0,0,0.8)`;

// The deck's way in and out where it first shows: from below the screen's
// bottom edge (`distance` down) up to its place, and back down past it.
// A kept pane (CompanionPanel's panes): shown or not, and moved as the app's own pages are pushed and popped when the
// learner goes into a conversation from the list and back (the user, 2026-11-26: as standard as the pages). The
// platform's defaults, drawn here (a native stack inside the sheet would undo its tuning):
// - Android (13+, react-native-screens' rns_default_*): pushed, the new one slides in from a tenth of the width on
//   the reading side and fades in at once (50ms in, over 83ms) over the old, which slides a tenth the other way; back,
//   the top one slides out a tenth and fades quickly (35ms in, over 83ms) as the one under comes back; 450ms.
// - iOS (UINavigationController's push): the new one across the whole width over the old, which goes a third of the
//   way back; popped, the reverse.
// The one on top is filled with the sheet's surface while it moves (the panes have no fill of their own: the list's
// text showed through), and only then: at rest Sailor's sea tint reaches a little way under the head.
// (Both platforms the iOS push now, as the app's screens: Android's screens take the iOS-style push too, so the panel's
// pages move the same way, the user 2026-11-29; Android's Material fade-through before.)
const IOS_PUSH = true;
const PAGE = IOS_PUSH
  ? { duration: 400, over: 1, under: 0.3 }
  : { duration: 450, over: 0.1, under: 0.1 };
// `lift`: kept that much higher (the chat level with the bar while the panel goes full screen: see `laid`).
function PaneSlot({ shown, move, rtl, fill, lift, children }: { shown: boolean; move?: { dir: 'push' | 'pop'; n: number }; rtl: boolean; fill: string; lift?: SharedValue<number>; children: ReactNode }) {
  const reduce = useReducedMotion();
  const width = useSharedValue(0);
  // (in screen terms: forward is to the left in English, to the right in Arabic)
  const ahead = rtl ? -1 : 1;
  // on top: the page coming in, pushed; the page leaving, popped (in this render, so neither covers the other a frame)
  const moving = !!move && !reduce;
  const top = moving && (move!.dir === 'push' ? shown : !shown);
  // (made as it's pushed, the first conversation opened: it starts where the push starts it, not seen a frame first)
  const entering = moving && move!.dir === 'push' && shown;
  const x = useSharedValue(entering ? ahead * PAGE.over : 0), o = useSharedValue(entering && !IOS_PUSH ? 0 : shown ? 1 : 0);
  const filled = useSharedValue(top ? 1 : 0);
  const moveKey = move ? `${move.dir}:${move.n}` : '';
  useEffect(() => {
    if (!moving) {
      x.value = 0;
      o.value = shown ? 1 : 0;
      filled.value = 0;
      return;
    }
    const ease = { duration: PAGE.duration, easing: motion.enter };
    const settle = (done?: boolean) => {
      'worklet';
      if (!done) return;
      filled.value = 0;
      x.value = 0;
      if (!shown) o.value = 0;
    };
    filled.value = top ? 1 : 0;
    if (move!.dir === 'push') {
      if (shown) {
        // in over the old one
        x.value = ahead * PAGE.over;
        o.value = IOS_PUSH ? 1 : 0;
        x.value = withTiming(0, ease, settle);
        if (!IOS_PUSH) o.value = withDelay(50, withTiming(1, { duration: 83 }));
      } else {
        // back under it
        x.value = withTiming(-ahead * PAGE.under, ease, settle);
      }
    } else if (shown) {
      // back from under the one leaving
      o.value = 1;
      x.value = -ahead * PAGE.under;
      x.value = withTiming(0, ease, settle);
    } else {
      // out from over it
      x.value = withTiming(ahead * PAGE.over, ease, settle);
      if (!IOS_PUSH) o.value = withDelay(35, withTiming(0, { duration: 83 }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, moveKey, reduce, rtl]);
  // (a whole width is the pane's and the area's 16 each side, so it clears the panel's edge)
  const style = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateX: x.value * (width.value + 32) }, { translateY: lift ? -lift.value : 0 }] }));
  // the fill reaches over the area's 16 each side too: the one under, shifted, showed in them
  const fillStyle = useAnimatedStyle(() => ({ opacity: filled.value }));
  return (
    <Animated.View
      pointerEvents={shown ? 'auto' : 'none'}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      onLayout={e => { width.value = e.nativeEvent.layout.width; }}
      style={[{ position: 'absolute', top: 0, left: 16, right: 16, bottom: 0, zIndex: top ? 2 : shown ? 1 : 0 }, style]}
    >
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, left: -16, right: -16, backgroundColor: fill }, fillStyle]} />
      {children}
    </Animated.View>
  );
}

function riseFromEdge(distance: number, delay: number) {
  return () => {
    'worklet';
    const config = { duration: motion.emphasized, easing: motion.enter };
    return {
      initialValues: { opacity: 0, transform: [{ translateY: distance }] },
      animations: {
        opacity: withDelay(delay, withTiming(1, { duration: motion.quick })),
        transform: [{ translateY: withDelay(delay, withTiming(0, config)) }],
      },
    };
  };
}
function sinkToEdge(distance: number) {
  return () => {
    'worklet';
    const config = { duration: motion.standard - 40, easing: motion.exit };
    return {
      initialValues: { opacity: 1, transform: [{ translateY: 0 }] },
      animations: { opacity: withTiming(0, config), transform: [{ translateY: withTiming(distance, config) }] },
    };
  };
}

