import { Profiler, useEffect, useMemo, useRef, useState, type ReactNode, memo } from 'react';
import { speedAt } from '@edu-ai/core/lib/playbackSpeeds';
import { Alert, BackHandler, I18nManager, Linking, PixelRatio, Platform, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { PanelListTop, PanelWidth } from './panelScroll';
import Animated, { FadeIn, FadeOut, runOnJS, type EntryAnimationsValues, type ExitAnimationsValues, type SharedValue, useAnimatedKeyboard, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { motion } from '../../lib/motion';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getCurrentBookDirection, getCurrentPage, goToPageIndex } from '@edu-ai/core/api/books';
import { usePageAnalysis } from '@edu-ai/core/api/pageAnalysis';
import { usePageKnowledge } from '@edu-ai/core/api/knowledge';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import tokens from '@edu-ai/tokens/tokens.json';
import { CompanionFreeze, useCompanion, type PanelTab } from '../../companion/CompanionProvider';
import { MIC_ACTIONS, micErrorWords } from '@edu-ai/core/lib/micWords';
import { panelIconAction, panelIconControl } from '@edu-ai/core/lib/panelIcon';
import { companionHeldBack } from '@edu-ai/core/lib/companionRest';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { showMessage } from '../ui/message-dialog';
import { getAppLang } from '../../lib/appLanguage';
import { requireConnection } from '../../lib/connection';
import { useThemeColors, useAppScheme } from '../../lib/theme';
import { AiIcon, type IconControl } from './AiIcon';
import { AttachSheet } from './AttachSheet';
import { AiTasks } from './AiTasks';
import { BoardStage } from './BoardStage';
import { ChatArea } from './ChatArea';
import { ConversationList } from './ConversationList';
import { FilesArea } from './FilesArea';
import { KnowledgeArea } from './KnowledgeArea';
import { StepView } from './StepView';
import { useReaderContext } from '../../hooks/useReaderContext';
import { COMPANION_COPY } from './copy';
import { BackIcon, BookOpenIcon, BoardIcon, ChatIcon, CloseIcon, LightbulbIcon, MicIcon, PlusIcon, SendIcon, SpeakerIcon, SpeedIcon } from './icons';
import { KnowledgeTabIcon } from './KnowledgeTabIcon';
import { logSinceTouch, logSlowRender, markJs } from '../../lib/jsStalls';
import { CaptionWords } from './CaptionWords';
import { SIDE_COLUMN, SIDE_GAP, useScreenLayout } from '../../lib/layout';

// The companion's panel, look H (design canvas: HPanelBar, HPanelConv, and
// their dark versions; docs/design-system.md, The companion; the web's is
// tutor-panel.md). A sheet against the bottom edge, over every signed-in
// screen, so the companion is always within reach:
// - the bar: the tabs at the start (conversation; in the reader the page's
//   knowledge, its ring; board), then mute, the microphone and the AI
//   icon at the end; under it the field (اكتب..);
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
// On a tablet: the sheet is at most SHEET_MAX wide, centred (Material 3's
// bottom sheet on large screens), its area taller; turned sideways in the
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
const AREA_HEAD = 48;
const SIDE_HEAD = 56;
// The sheet's widest, on a tablet.
const SHEET_MAX = 640;
// The board's box on the board tab (the web's board slot on phones); a
// tablet's, larger.
export const BOARD_HEIGHT = 270;
const BOARD_HEIGHT_TABLET = 340;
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
  const keyboard = useAnimatedKeyboard();
  // Above the keyboard while typing (its height includes the safe area).
  const lift = useAnimatedStyle(() => ({ transform: [{ translateY: -Math.max(0, keyboard.height.value - insets.bottom) }] }));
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
  // The open page's knowledge (the reader's), for its tab and ring.
  const reader = useReaderContext();
  const knowledge = usePageKnowledge(panel.docked ? reader.bookUid : undefined, reader.pageIndex);
  const percent = Math.round((knowledge?.progress ?? 0) * 100);
  // The open page being analysed (its ring circles).
  const analysisState = usePageAnalysis(panel.docked ? getCurrentPage()?.uid : undefined).status;
  const analysing = analysisState === 'starting' || analysisState === 'running';
  // (Leaving the reader on the knowledge tab goes to the board: the flow's.)
  const { flow } = companion;
  const tab: PanelTab = panel.tab;
  // The conversation tab's two levels (HPanelConv): the conversation, and
  // the list of them (its head's back goes there; the list's hides the
  // area: the flow's goBack). (The conversation has its files beside it,
  // HPanelConv's segmented head.)
  const chatView: 'conversation' | 'files' | 'list' = flow.chatsView === 'list' ? 'list' : flow.conversationTab === 'files' ? 'files' : 'conversation';
  const setChatView = (view: 'conversation' | 'files') => flow.selectConversationTab(view === 'files' ? 'files' : 'chat');
  // Each tab's content (the chat's three) kept once shown, the one showing
  // on top: made again at each switch, the chat (its boards each a web view)
  // was slow to come from another tab. The knowledge only in the reader.
  type Pane = 'board' | 'knowledge' | 'files' | 'list' | 'conversation';
  const pane: Pane = tab === 'board' ? 'board' : tab === 'knowledge' ? 'knowledge' : chatView;
  const [shownPanes, setShownPanes] = useState<Pane[]>([]);
  if (!shownPanes.includes(pane)) setShownPanes(current => (current.includes(pane) ? current : [...current, pane]));
  const visited = shownPanes.filter(key => key !== 'knowledge' || panel.docked);
  // Back: within the tab (a conversation to the list), or the area closes,
  // from the tap itself (see moveArea).
  const onBack = () => {
    if (flow.view !== 'conversation' && !side) moveArea(false);
    flow.goBack();
  };

  // The area opening and closing (design-system.md, Motion: the panel opening
  // 320ms on the enter ease; closing shorter): its height grows from the
  // bar, its content fading in once there; closing, it stays drawn as it
  // goes, then leaves.
  const areaHeight = layout.tablet ? Math.min(460, Math.round(windowHeight * 0.38)) : Math.min(318, Math.round(windowHeight * 0.42));
  // The board tab has no head band (the web's board view): its tab icon hides
  // it. Every tab is the same height (the web's): the others' content is
  // shorter by their head band.
  // (The side column's has one for every tab.)
  const headed = side || tab !== 'board';
  const boardHeight = layout.tablet ? BOARD_HEIGHT_TABLET : BOARD_HEIGHT;
  const fullHeight = areaHeight + 1;
  const contentHeight = headed ? areaHeight - AREA_HEAD : areaHeight;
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
  const moveArea = (open: boolean) => {
    if (movingTo.current === open) return;
    movingTo.current = open;
    if (open) {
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
    areaCover.value = open && !side && !stepsAside ? fullHeight : 0;
  };
  useEffect(() => {
    if (panel.open) {
      markJs('panel opened');
      logSinceTouch('panel area starts opening');
      setAreaShown(true);
    }
    moveArea(panel.open);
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
  const slid = (value: number) => {
    'worklet';
    return Math.round((1 - value) * fullHeight * pixel) / pixel;
  };
  // The bar dragged down (in the bar stage, to collapse it): the sheet follows.
  const barDrag = useSharedValue(0);
  const sheetSlide = useAnimatedStyle(() => ({ transform: [{ translateY: slid(opened.value) + barDrag.value }] }));
  const barStay = useAnimatedStyle(() => ({ transform: [{ translateY: -slid(opened.value) }] }));
  // The sheet rising in from below the screen and going back down past it
  // (after the corner icon, or as it collapses), to and from its slide for
  // the area (a slide of their own ended at none, then jumped to it).
  // Whether the sheet (the bar) was up a moment ago: the corner icon then
  // waits for it to go down, and the side column for it.
  const lastSheet = useRef(!panel.collapsed);
  const justClosed = lastSheet.current && panel.collapsed;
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
  const sheetEnter = (values: EntryAnimationsValues) => {
    'worklet';
    const rest = slid(fromSide ? 0 : opened.value);
    return {
      initialValues: { transform: [{ translateY: rest + values.targetHeight }] },
      animations: { transform: [{ translateY: withDelay(enterDelay, withTiming(rest, { duration: motion.emphasized, easing: motion.enter })) }] },
    };
  };
  const sheetExit = (values: ExitAnimationsValues) => {
    'worklet';
    // (From where a drag down left it.)
    const rest = slid(opened.value) + barDrag.value;
    return {
      initialValues: { transform: [{ translateY: rest }] },
      animations: { transform: [{ translateY: withTiming(rest + values.currentHeight, { duration: motion.standard - 20, easing: motion.exit }) }] },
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
  const knowledgeTop = useSharedValue(true);
  const filesTop = useSharedValue(true);
  const listTop = useSharedValue(true);
  const conversationTop = useSharedValue(true);
  const paneTops: Record<Pane, SharedValue<boolean>> = { board: boardTop, knowledge: knowledgeTop, files: filesTop, list: listTop, conversation: conversationTop };
  const showingPane = useSharedValue<Pane>(pane);
  useEffect(() => {
    showingPane.value = pane;
  }, [pane, showingPane]);
  const listAtTop = useDerivedValue(() => {
    'worklet';
    const tops = { board: boardTop, knowledge: knowledgeTop, files: filesTop, list: listTop, conversation: conversationTop };
    return tops[showingPane.value].value;
  });
  const touchAt = useSharedValue({ x: 0, y: 0 });
  // (Both stable: the provider's actions.)
  const closeArea = companion.closePanel;
  const openPanel = companion.openPanel;
  const collapse = companion.collapsePanel;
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
    const openArea = () => openPanel();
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
      })
      .onUpdate(event => {
        'worklet';
        // By the finger's place on the screen (what it's on moves with it).
        const dy = event.absoluteY - dragStartY.value;
        lastDy.value = dy;
        if (dragFrom.value > 0.5) opened.value = Math.min(1, Math.max(0, dragFrom.value - dy / fullHeight));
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
          if (dy > fullHeight * 0.25 || flickDown) runOnJS(closeArea)();
          else opened.value = withTiming(1, { duration: motion.standard, easing: motion.enter });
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
      content: tab === 'board' ? swipe() : listSwipe(),
    };
  }, [fullHeight, windowHeight, closeArea, openPanel, collapse, dragFrom, dragStartY, lastDy, collapsedByDrag, opened, barDrag, tab, listAtTop, touchAt]);


  // The open area's height over the pages, for the reader (the web's room
  // under the panel): set as it opens, 0 as it closes.
  // (Every hook comes before the returns below: one after them broke the
  // hooks' order as the book's index opened.)
  const covering = panel.open && !side && !stepsAside;
  useEffect(() => {
    areaCover.value = covering ? fullHeight : 0;
  }, [covering, fullHeight, areaCover]);

  // Out of the way of overlays that don't use the companion (the book's
  // index): on Android a sheet is in the app's own window, under the panel.
  if (stepsAside) return null;

  // The step shown is about another page than the open one (the web's "Go
  // to the page", above the panel; the flow's stepPage): the same book turns
  // to it, another opens it there.
  const stepPage = panel.open ? flow.stepPage : undefined;
  const goToStepPage = () => {
    if (!stepPage) return;
    if (stepPage.bookUid === reader.bookUid) goToPageIndex(stepPage.pageIndex);
    else router.push({ pathname: '/book/[uid]', params: { uid: stepPage.bookUid, at: String(stepPage.pageIndex) } });
  };

  // Collapsed to the corner (nothing open): the sheet goes
  // down, then the icon comes back; opening, the icon goes, then the sheet
  // rises (one thing out before the next). While the companion shows
  // elsewhere (home's banner), none: it rises in from below once that's
  // scrolled away, and goes as it comes back (one icon at a time).
  if (panel.collapsed) {
    if (companion.cornerHidden) return null;
    return (
      <Animated.View
        key="corner"
        // Up from below the screen's bottom edge (after the sheet has gone
        // down, if it just closed), and back down past it as it goes.
        entering={riseFromEdge(insets.bottom + 16 + CORNER_SIZE + 24, justClosed ? motion.standard - 20 : 0)}
        exiting={sinkToEdge(insets.bottom + 16 + CORNER_SIZE + 24)}
        className="absolute"
        style={{ bottom: insets.bottom + (layout.tablet ? 24 : 16), end: layout.tablet ? 24 : 16 }}
      >
        <Pressable accessibilityRole="button" accessibilityLabel={iconAction === 'expand' ? t.open : t.status[iconStatus as 'ready']} onPress={onIcon} className="active:scale-97">
          <AiIcon status={iconStatus} control={control} alone levels={companion.getLevels} />
        </Pressable>
      </Animated.View>
    );
  }
  // The head band: back (within the tab), the tab's name, or the
  // conversation's two tabs; the list's New conversation. No back on the
  // list of conversations (its tab's icon, a swipe or Back hide the area), nor
  // at the side column's top level (nothing to go back to); a conversation's
  // goes to the list.
  const showBack = side ? flow.panelDepth > 0 : !(tab === 'chat' && chatView === 'list');
  const back = showBack ? (
    <RoundButton label={t.back} onPress={onBack} size={40} plain>
      <BackIcon color={colors.text} rtl={rtl} />
    </RoundButton>
  ) : (
    <View className="w-10" />
  );
  const head = (
    <View className="flex-row items-center border-b border-surface-3 px-2" style={{ height: side ? SIDE_HEAD : AREA_HEAD, marginHorizontal: side ? 0 : -17 }}>
      {tab === 'chat' && chatView !== 'list' ? (
        <>
          {back}
          <View className="flex-1 items-center">
            <View accessibilityRole="tablist" className="flex-row gap-0.5 rounded-full bg-surface-2 p-[3px]">
              {(['conversation', 'files'] as const).map(view => (
                <Pressable
                  key={view}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: chatView === view }}
                  onPress={() => setChatView(view)}
                  className={`justify-center rounded-full ${side ? 'h-[34px] px-4' : 'h-8 px-3.5'} ${chatView === view ? 'bg-surface shadow-sm' : ''}`}
                >
                  <Text className={`text-[13px] ${chatView === view ? 'font-title text-text' : 'font-title-medium text-text-muted'}`}>
                    {view === 'files' ? t.files : t.chat}
                  </Text>
                </Pressable>
              ))}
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
            className="h-9 items-center justify-center rounded-full bg-surface-2 px-3 active:scale-97"
          >
            <Text className="font-body-medium text-[13px] text-text">{t.newConversation}</Text>
          </Pressable>
        </>
      ) : (
        <>
          {back}
          <Text accessibilityRole="header" className="flex-1 text-center font-title text-[14px] text-text">
            {tab === 'knowledge' ? t.knowledge : t.board}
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
    contentReady &&
    visited.map(key => (
      <View
        key={key}
        pointerEvents={key === pane ? 'auto' : 'none'}
        accessibilityElementsHidden={key !== pane}
        importantForAccessibility={key === pane ? 'auto' : 'no-hide-descendants'}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: key === pane ? 1 : 0 }}
      >
        <PanelListTop.Provider value={paneTops[key]}>
        <CompanionFreeze active={panel.open && key === pane}>
        {key === 'board' ? (
          flow.shownStep ? <StepView height={boardHeight} /> : <BoardArea height={boardHeight} />
        ) : key === 'knowledge' ? (
          <KnowledgeArea knowledge={knowledge} />
        ) : key === 'files' ? (
          <FilesArea />
        ) : key === 'list' ? (
          <ConversationList currentUid={companion.conversationUid} onOpen={companion.openConversation} />
        ) : (
          <Profiler id="chat" onRender={logSlowRender}>
            <ChatArea />
          </Profiler>
        )}
        </CompanionFreeze>
        </PanelListTop.Provider>
      </View>
    ));
  // The bar: the tabs at the start, then the speed, mute, the microphone and
  // the AI icon.
  const barRow = (
    <View className="flex-row items-center gap-2">
      <View accessibilityRole="tablist" className="flex-row gap-0.5 rounded-full bg-surface-2 p-0.5">
        <Tab label={t.chats} selected={panel.open && tab === 'chat'} onPress={() => pressTab('chat')}>
          {color => <ChatIcon color={color} />}
        </Tab>
        {panel.docked && (
          <Tab label={t.knowledgeLabel(percent)} selected={panel.open && tab === 'knowledge'} onPress={() => pressTab('knowledge')}>
            {color => (
              <KnowledgeTabIcon
                pageKey={`${reader.bookUid}:${reader.pageIndex}`}
                progress={knowledge?.progress}
                busy={analysing}
                color={color}
              />
            )}
          </Tab>
        )}
        <Tab label={t.board} selected={panel.open && tab === 'board'} onPress={() => pressTab('board')}>
          {color => <BoardIcon color={color} />}
        </Tab>
      </View>
      <View className="flex-1" />
      {/* The speed (not while muted, as the web): its rate, once changed. */}
      {!companion.muted && (
        <RoundButton label={t.speed(companion.rate)} onPress={() => companion.setRate(nextRate(companion.rate))}>
          {companion.rate === 1 ? (
            <SpeedIcon color={colors.text} />
          ) : (
            <Text className="font-body-semibold text-[12px] text-text">{companion.rate > 1 ? t.fast : t.slow}</Text>
          )}
        </RoundButton>
      )}
      <RoundButton label={companion.muted ? t.unmute : t.mute} onPress={() => companion.setMuted(!companion.muted)} on={companion.muted}>
        <SpeakerIcon color={companion.muted ? colors['primary-foreground'] : colors.text} muted={companion.muted} />
      </RoundButton>
      <MicButton />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={companion.status === 'speaking' ? t.pause : companion.status === 'paused' ? t.resume : t.companion}
        onPress={onIcon}
        className="size-11 items-center justify-center active:scale-97"
      >
        <AiIcon status={iconStatus} control={control} levels={companion.getLevels} />
      </Pressable>
    </View>
  );
  const goToPageButton = (
    <Pressable
      accessibilityRole="button"
      onPress={goToStepPage}
      className="h-10 flex-row items-center gap-2 rounded-full bg-surface pe-4 ps-3.5 active:scale-97"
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
    return (
      <Animated.View
        key="side"
        entering={columnEnter}
        exiting={columnExit}
        className="absolute"
        style={[{ top: insets.top + SIDE_GAP, end: SIDE_GAP + endInset, width: SIDE_COLUMN, borderRadius: tokens.radius.xl, boxShadow: dark ? SIDE_SHADOW.dark : SIDE_SHADOW.light }, sideBottom]}
      >
        <PanelWidth.Provider value={SIDE_COLUMN}>
        <View className="flex-1 overflow-hidden bg-surface" style={{ borderRadius: tokens.radius.xl }}>
          {head}
          <View className="flex-1 px-4">
            {panes}
            {stepPage && (
              <Animated.View entering={FadeIn.duration(motion.standard - 40)} className="absolute bottom-3 start-3">
                {goToPageButton}
              </Animated.View>
            )}
          </View>
          <View className="gap-2.5 border-t border-surface-3 px-4 pb-4 pt-3">
            {barRow}
            <Field />
          </View>
        </View>
        </PanelWidth.Provider>
      </Animated.View>
    );
  }

  const sheetShadow = dark
    ? { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)' }
    : // Its hairline ring along the top edge only: on the sides it set the
      // panel's content a pixel in from the screen's edges.
      { borderTopWidth: 1, borderTopColor: colors['card-ring'] };
  // A phone's from edge to edge, a pixel past each (Android draws the raised
  // sheet's shadow round all of it, a line and a gap at the screen's sides
  // otherwise); a tablet's centred, at most SHEET_MAX wide.
  const sheetWidth = Math.min(layout.width, SHEET_MAX);
  const sheetPlace = layout.tablet ? { left: Math.round((layout.width - sheetWidth) / 2), width: sheetWidth } : { left: -1, right: -1 };

  return (
    <PanelWidth.Provider value={layout.tablet ? sheetWidth : layout.width}>
    <Animated.View pointerEvents="box-none" className="absolute bottom-0" style={[sheetPlace, lift]}>
      {stepPage && (
        <Animated.View entering={FadeIn.duration(motion.standard - 40)} className="absolute start-2" style={{ bottom: '100%', marginBottom: 8 }}>
          {goToPageButton}
        </Animated.View>
      )}
      <Animated.View
        key="sheet"
        entering={sheetEnter}
        exiting={sheetExit}
        className="bg-surface"
        // The content keeps its 16 from the screen (the sheet is 1 wider each side).
        style={[
          { borderTopLeftRadius: tokens.radius.sheet, borderTopRightRadius: tokens.radius.sheet, paddingHorizontal: 17 },
          sheetShadow,
          sheetSlide,
          Platform.select({
            ios: { shadowColor: '#12141C', shadowOpacity: dark ? 0.75 : 0.22, shadowRadius: 16, shadowOffset: { width: 0, height: -12 } },
            android: { elevation: 16 },
          }),
        ]}
      >
        {/* The handle: the sheet can be swiped (down to close, up to open). */}
        <GestureDetector gesture={swipes.handle}>
          <View accessible={false} className="items-center" style={{ height: GRABBER, paddingTop: 6 }}>
            <View className="h-1 w-9 rounded-full bg-surface-3" />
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
          style={[{ height: fullHeight, overflow: 'hidden', marginHorizontal: -17, paddingHorizontal: 17 }, areaStyle]}
        >
          {areaShown && (
          <>
            {headed && <GestureDetector gesture={swipes.head}>{head}</GestureDetector>}
            <GestureDetector gesture={swipes.content}>
            <View style={{ height: contentHeight }}>{panes}</View>
            </GestureDetector>
            <View className="h-px bg-surface-3" style={{ marginHorizontal: -17 }} />
          </>
          )}
        </Animated.View>

        {/* The bar, staying put as the sheet slides (barStay), over the area
            (solid, to the screen's bottom edge). */}
        <Animated.View className="bg-surface" style={[{ marginHorizontal: -17, paddingHorizontal: 17, paddingBottom: Math.max(insets.bottom, 12) + 12 }, barStay]}>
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
        <View className="gap-2.5" style={{ paddingTop: 6 }} onLayout={e => !panel.open && companion.setPanelHeight(GRABBER + e.nativeEvent.layout.height + Math.max(insets.bottom, 12) + 12)}>
          <GestureDetector gesture={swipes.bar}>{barRow}</GestureDetector>
          <Field />
        </View>
        </Animated.View>
      </Animated.View>
    </Animated.View>
    </PanelWidth.Provider>
  );
}

// The side column's lift (TabletReader: a hairline ring and a soft shadow;
// in dark, a lit hairline and a deeper one).
const SIDE_SHADOW = {
  light: '0 0 0 1px #E6E8EF, 0 12px 32px -16px rgba(18,20,28,0.25)',
  dark: '0 0 0 1px rgba(255,255,255,0.07), 0 12px 32px -16px rgba(0,0,0,0.75)',
};

function Tab({ label, selected, onPress, children }: { label: string; selected: boolean; onPress: () => void; children: (color: string) => ReactNode }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      className={`h-10 w-11 items-center justify-center rounded-full active:scale-97 ${selected ? 'bg-primary' : ''}`}
    >
      {children(selected ? colors['primary-foreground'] : colors.text)}
    </Pressable>
  );
}

function RoundButton({
  label,
  onPress,
  children,
  on = false,
  plain = false,
  size = 44,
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
      className={`items-center justify-center rounded-full active:scale-97 ${on ? 'bg-primary' : plain ? '' : 'bg-surface-2'}`}
      style={{ width: size, height: size }}
    >
      {children}
    </Pressable>
  );
}

// Hands-free, as on the web: on, the button is the live colour and the
// field says it's listening; each question goes by itself when the user
// pauses. Tapped again, it's off.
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
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.mic}
      accessibilityState={{ selected: companion.recording }}
      onPress={() => void toggle()}
      className={`size-11 items-center justify-center rounded-full active:scale-97 ${companion.recording ? 'bg-live-tint' : 'bg-surface-2'}`}
    >
      <MicIcon color={companion.recording ? colors['live-ink'] : colors.text} />
    </Pressable>
  );
}

// The field (اكتب..): on the page colour, 48 tall; Send at its end once
// something's typed (waiting while offline). Listening, it says so instead.
function Field() {
  const lang = getAppLang();
  const t = COMPANION_COPY[lang];
  const colors = useThemeColors();
  const companion = useCompanion();
  const [text, setText] = useState('');
  const send = () => {
    if (!requireConnection()) return;
    companion.ask(text);
    setText('');
    companion.openPanel('chat');
  };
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
  if (companion.recording) {
    return (
      <View className="h-12 flex-row items-center gap-2 rounded-full bg-bg pe-1 ps-[18px]">
        <Text numberOfLines={1} className="flex-1 font-body text-[14px] text-text-muted" accessibilityLiveRegion="polite">
          {companion.userSpeaking ? t.hearing : t.listening}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.discard}
          onPress={() => void companion.stopVoice(true)}
          className="size-10 items-center justify-center rounded-full active:scale-97"
        >
          <CloseIcon color={colors['text-muted']} />
        </Pressable>
      </View>
    );
  }
  return (
    <View className="h-12 flex-row items-center gap-2 rounded-full bg-bg pe-1 ps-[18px]">
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={t.write}
        placeholderTextColor={colors['text-faint']}
        cursorColor={colors.text}
        selectionColor={colors['text-muted']}
        returnKeyType="send"
        submitBehavior="blurAndSubmit"
        onSubmitEditing={send}
        className="h-full flex-1 font-body text-[15px] text-text"
        style={{ writingDirection: textDirection(text) }}
      />
      {text.trim() ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.send}
          onPress={send}
          className={`size-10 items-center justify-center rounded-full bg-primary active:scale-97 ${companion.connected ? '' : 'opacity-40'}`}
        >
          <SendIcon color={colors['primary-foreground']} rtl={I18nManager.isRTL} />
        </Pressable>
      ) : (
        // An image to send (HPanelBar's «+»): a photo now, or one of the
        // device's; the conversation shows it as it goes.
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.attach}
          disabled={companion.uploadProgress !== undefined}
          onPress={() => setAttaching(true)}
          className="size-10 items-center justify-center rounded-full active:scale-97"
        >
          <PlusIcon color={colors['text-muted']} />
        </Pressable>
      )}
      {attaching && <AttachSheet onPick={source => void attach(source)} onClose={() => setAttaching(false)} />}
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
        earlier={companion.flow.boardIsEarlier}
        lines={companion.boardLines}
        height={Math.max(150, height - companion.aiTasks.length * 50)}
        playing={companion.status !== 'paused'}
        onToggle={companion.status === 'speaking' ? companion.pause : companion.status === 'paused' ? companion.resume : undefined}
        // The live answer's Previous / Next (the web's), where there's somewhere to go.
        onPrevious={companion.liveSteps.hasPrevious ? () => companion.stepLive('previous') : undefined}
        onNext={companion.liveSteps.hasNext ? () => companion.stepLive('next') : undefined}
        caption={companion.muted ? companion.caption?.text : undefined}
        options={options}
        onChoose={option => requireConnection() && companion.ask(option)}
      />
      {tasks}
    </View>
  );
});

// The sheet's handle's height (a 4 tall grabber 6 down from the top edge).
const GRABBER = 16;
// How far the bar is dragged down to collapse it.
const COLLAPSE_DRAG = 40;

// The corner icon's way in and out: from below the screen's bottom edge
// (`distance` down) up to its place, and back down past it.
const CORNER_SIZE = tokens.ai.iconSize.collapsed;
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
