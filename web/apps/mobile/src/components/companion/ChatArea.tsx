import { Profiler, createContext, memo, type Component, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { FLIP_INVERTED_BAR, PanelHiddenBelow, PanelWidth, listEdge, listEdgeContent, usePanelListScroll } from './panelScroll';
import { Image, Pressable, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { Text } from '../ui/text';
import Animated, { Easing, cancelAnimation, measure, runOnJS, runOnUI, scrollTo, useAnimatedReaction, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withRepeat, withTiming, type AnimatedRef, type SharedValue } from 'react-native-reanimated';
import { feedEntryKey, feedLineKey } from '@edu-ai/core/hooks/useConversationFeed';
import { CHAT_AT_BOTTOM_SLACK, CHAT_FOLLOW_EASE, CHAT_FOLLOW_MAX_MS, CHAT_FOLLOW_MIN_MS, CHAT_FOLLOW_MS_PER_PX } from '@edu-ai/core/lib/chatFollow';
import { BOARD_DRAW_SIZE } from '@edu-ai/core/lib/boardSize';
import type { ChatReplay } from '@edu-ai/core/hooks/useChatStepPlay';
import { useScreenLayout } from '../../lib/layout';
import { getCurrentBookDirection } from '@edu-ai/core/api/books';
import type { FeedBlock } from '@edu-ai/core/hooks/useConversationFeed';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import type { SpeechProgress } from '@edu-ai/core/lib/captionTiming';
import type { BoardData, BoardLines } from '@edu-ai/core/types/book';
import { stepBoardAt } from '@edu-ai/core/hooks/useStepReplay';
import { isSaidLine, stepWithBoard, type HistoryStep } from '@edu-ai/core/lib/conversationEntries';
import { stripTashkeel, useHideTashkeel } from '@edu-ai/core/lib/tashkeel';
import { lineUnderBoard } from '@edu-ai/core/lib/chatScrollBoard';
import { useChatBoardsReadStore, type ChatBoardsStore } from '@edu-ai/core/hooks/useChatBoardsRead';
import { useCompanion, type PendingMessage } from '../../companion/CompanionProvider';
import { getAppLang } from '../../lib/appLanguage';
import { requireConnection } from '../../lib/connection';
import { hasOverlinedDigits, looksLikeHtml } from '@edu-ai/core/lib/richText';
import { plainText } from '../../lib/itemLine';
import { HtmlMeasurer, HtmlView, WebViewsRest, WebViewsWait, createWaitFlag, measureHtml, useWebViewsWait, type HtmlInput } from '../HtmlView';
import { SimpleHtml, runsText } from '../SimpleHtml';
import { simpleHtmlRuns } from '@edu-ai/core/lib/simpleHtml';
import { motion } from '../../lib/motion';
import { mixColors, useSailorColors, useSailorTheme, useThemeColors } from '../../lib/theme';
import { useSailorRing } from '../../lib/sailor';
import { Button } from '../ui/button';
import { BoardView } from './BoardView';
import { CaptionWords } from './CaptionWords';
import { COMPANION_COPY } from './copy';
import { COMPANION_WORDS } from '@edu-ai/core/lib/companionWords';
import { ImageViewer } from './ImageViewer';
import { MaximizeIcon, MicIcon, PauseIcon, PlayIcon } from './icons';
import { htmlDirection, inAppDirection } from './textDir';
import { CHAT_SKELETON, CHAT_SKELETON_PULSE } from '@edu-ai/core/lib/chatSkeleton';
import { logSlowRender, useAlive } from '../../lib/jsStalls';
import { BOARD_CLIP, BOARD_WEBVIEWS, STICKY_BOARDS } from '../../config/chatDiagnostics';
import { textDirStyle } from '../../lib/textDir';


// A step of an answer as the chat shows it: its lines (each in its own
// language), its board, and whether it opens in the step view (saved, with a
// board: the web's steps open from their board only).
// `key`: the same live and saved (core's feedEntryKey: its step id), its
// React key; `feedKey`: the feed's (live:… then saved), to find it and to
// tell the step the live answer is at. Each line's `key` too (feedLineKey).
// `startLines`: its board before it's played, as at its first line's start (core's stepBoardAt).
// `images`: its board's pictures (start, end), when the conversation gives them (core's boardImages).
type ChatStep = { key: string; feedKey: string; lines: { key: string; text: string; lang?: 'ar' | 'en'; lineId?: string }[]; board?: BoardData; startLines?: BoardLines; dir?: 'rtl' | 'ltr'; playable: boolean; hasAudio: boolean; images?: { start: string; end: string } };
type Bubble =
  | { kind: 'user'; key: string; text?: string; voice?: boolean; image?: string }
  | { kind: 'answer'; key: string; steps: ChatStep[]; options?: string[] };

// The chat's blocks from core's feed (the web's ConversationHistory's):
// the user's messages, and between them the companion's answers, all the
// steps between two of the user's messages in one bubble, the options an
// answer ended on at its end; then the user's messages not saved yet.
function bubblesOf(blocks: FeedBlock[], pending: PendingMessage[], allSteps: HistoryStep[]): Bubble[] {
  const bubbles: Bubble[] = blocks.map((block): Bubble => {
    if (block.kind === 'user') {
      const { entry } = block;
      return { kind: 'user', key: entry.key, text: entry.text, voice: entry.source === 'audio', image: entry.image?.url };
    }
    return {
      kind: 'answer',
      // By what stays the same from live to saved (its first step's id): by
      // the feed's key, a reload swapped it for a new bubble (the web's).
      key: block.steps[0] ? feedEntryKey(block.steps[0]) : block.options?.key ?? block.key,
      steps: block.steps.map(step => {
        // Its board (its own, or the one its lines switch to), as it will
        // be the moment it starts, not all of it until played (the web's
        // boardOf).
        const start = stepBoardAt(step, step.board ? step : undefined, (of, id) => stepWithBoard(allSteps, of, id), { midway: false, line: undefined });
        return {
        key: feedEntryKey(step),
        feedKey: step.key,
        lines: step.lines?.length
          ? step.lines.map((line, i) => ({ key: feedLineKey(step, i), text: line.text, lang: line.lang, lineId: line.lineId }))
          : step.text ? [{ key: feedLineKey(step, 0), text: step.text, lang: step.lang }] : [],
        board: start.owner?.board,
        startLines: start.lines,
        dir: step.lang === 'en' ? 'ltr' : 'rtl',
        // As the web's: a step opens (the step view) from its board only.
        playable: !!step.board,
        hasAudio: !!step.audio?.length,
        // (only its own board's: one its lines switch to is drawn live)
        images: step.board ? step.boardImages : undefined,
        };
      }),
      options: block.options?.options,
    };
  });
  for (const message of pending) bubbles.push({ kind: 'user', key: `live:${message.id}`, text: message.text, voice: message.voice, image: message.image });
  return bubbles;
}

// A message coming in (docs/tutor-panel.md, New messages come in from
// below): it rises 12px and fades in, 260ms on the enter ease.
const RISE_MS = 260;
const rise = () => {
  'worklet';
  const config = { duration: RISE_MS, easing: motion.enter };
  return {
    initialValues: { opacity: 0, transform: [{ translateY: 12 }] },
    animations: { opacity: withTiming(1, config), transform: [{ translateY: withTiming(0, config) }] },
  };
};
// A line added to a step already showing: a lighter rise (the web's).
const riseLine = () => {
  'worklet';
  const config = { duration: 300, easing: motion.enter };
  return {
    initialValues: { opacity: 0, transform: [{ translateY: 6 }] },
    animations: { opacity: withTiming(1, config), transform: [{ translateY: withTiming(0, config) }] },
  };
};
// A bubble by what it says, so its saved copy replacing the live one (a new
// key) doesn't come in again.
const signature = (bubble: Bubble) =>
  bubble.kind === 'user' ? `u:${bubble.text ?? bubble.image ?? 'voice'}` : `a:${bubble.steps[0]?.lines[0]?.text ?? bubble.steps[0]?.key ?? ''}`;

// Its own corner small, at the bubble's side (the web's: the user's at its
// end, the companion's at its start, both at the bottom); the H mock's sides
// and colours.
const USER_SHAPE = { borderRadius: 16, borderBottomStartRadius: 4 };
const ANSWER_SHAPE = { borderRadius: 16, borderBottomEndRadius: 4 };

// After a conversation has loaded and shown, how long before it counts as settled (the panel's slide into it, 450ms,
// and its first layout over): its boards' line effects animate from then.
const BOARDS_SETTLE_MS = 600;

// As the scrolling turns (down ↔ up), how long a board eases between stuck and its place (StickyStep).
const STICK_TURN_MS = 200;

// After the chat is made, how long before its maths lines are queued for measuring (the panel's opening over).
const MEASURE_AFTER_MS = 600;

// How many messages each side of those showing count as near the screen (their maths and boards made: ChatArea's
// nearKeys). Two (was three: a long chat with boards held 30-odd board web views; 2026-11-26).
const NEAR_ITEMS = 2;

// The keys near the screen, each answer subscribing to its own (as state, each change as the list scrolled rendered
// the whole chat again: 30–60ms, many times a scroll; 2026-11-26).
type NearStore = { has: (key: string) => boolean; set: (keys: ReadonlySet<string>) => void; subscribe: (listener: () => void) => () => void };
// An answer's nearness, read where it's used (its boards, its sticky steps, its maths lines), not by the answer: each
// change rendered the whole answer again (~30ms for a long one; 2026-11-26).
const AnswerNear = createContext<{ store: NearStore; key: string } | undefined>(undefined);
function useAnswerNear(): boolean {
  const near = useContext(AnswerNear);
  const subscribe = useCallback((listener: () => void) => (near ? near.store.subscribe(listener) : () => {}), [near]);
  return useSyncExternalStore(subscribe, () => (near ? near.store.has(near.key) : true));
}
// A maths line made only near the screen (HtmlView's `defer`).
function NearHtmlView(props: Omit<Parameters<typeof HtmlView>[0], 'defer'>) {
  return <HtmlView {...props} defer={!useAnswerNear()} />;
}
function createNearStore(initial: ReadonlySet<string>): NearStore {
  let keys = initial;
  const listeners = new Set<() => void>();
  return {
    has: key => keys.has(key),
    set: next => {
      if (next.size === keys.size && [...next].every(key => keys.has(key))) return;
      keys = next;
      listeners.forEach(listener => listener());
    },
    subscribe: listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
// A message counts as showing once any of it is on screen.
const VIEWABILITY = { itemVisiblePercentThreshold: 1 };

// After a drag or a coast, how long still before the list counts as stopped.
const SCROLL_STOPPED_MS = 150;

// The conversation (look H's HPanelConv, laid out as the web's
// ConversationHistory): the user's messages in ink at the start; between
// them the companion's answer at the end, one bubble for all its steps,
// each step a section of it (a hairline between them): its board first
// (its fixed box in the boards' shape, a tap opening the step: boardWidth) and its lines,
// each on its own, in its own direction; the options it ended on as its last
// section, each in full (the conversation's last ones answer it, earlier
// ones faded). The saved conversation, then what's live and not saved yet.
// Whether the chat is in view (the panel open on it; CompanionPanel's): kept made while the panel's collapsed, put away
// below the screen, its stuck boards measure where they are again as it comes back (measured while away, they'd be off
// by the sheet's way down).
export const ChatShown = createContext(true);

export const ChatArea = memo(function ChatArea() {
  const lang = getAppLang();
  // At its top, a drag down moves the panel (panelScroll).
  const listScroll = usePanelListScroll({ inverted: true });
  const t = COMPANION_COPY[lang];
  const colors = useThemeColors();
  const companion = useCompanion();
  // The panel's width (its side column's, a tablet's sheet's), else the window's.
  const windowWidth = useWindowDimensions().width;
  const width = useContext(PanelWidth) ?? windowWidth;
  const scroll = useAnimatedRef<Animated.FlatList<Bubble>>();
  const layout = useScreenLayout();
  const { feed } = companion;
  const loading = feed.load.status === 'loading';
  const placeholderPhase = useLoadingPlaceholder(loading);
  const placeholder = placeholderPhase !== 'hidden';

  // A step's board sticks at the chat's top while its text scrolls under
  // it, and follows the reading, only forward; a step the live answer played
  // through keeps its end; out of view below, each starts again (the web's,
  // core's useChatBoardsRead). Each step with a board tells how far it's
  // got (StickyStep): -2 out of view below, -1 not stuck, else the line.
  // (a store each answer reads its own steps from: a line going under a board renders only its answer, not the whole
  // chat, which took 50–150ms a time while scrolling; 2026-11-26)
  const { store: boardsRead, report: reportBoard } = useChatBoardsReadStore(feed.steps, feed.playingKey);

  // Every step in order, for the step view (Previous, Next).
  const openStep = (key: string) => {
    const step = feed.steps.find(other => other.key === key);
    if (step) companion.openStep(step);
  };
  // (worked out again only as the conversation changes: each render made it anew, and the list with it)
  const allBubbles = useMemo(() => bubblesOf(feed.blocks, companion.pending, feed.steps), [feed.blocks, companion.pending, feed.steps]);
  const bubbles = allBubbles;
  const lastBubble = bubbles[bubbles.length - 1];
  // The images sent, for the viewer (oldest first).
  const images = allBubbles.flatMap(b => (b.kind === 'user' && b.image ? [{ key: b.key, url: b.image }] : []));
  const [viewer, setViewer] = useState<number>();
  const lastImageKey = images[images.length - 1]?.key;
  // A board's thumbnail (the web's): above the text, centred, sticky, everywhere (2026-11-26, the user: the tablet's
  // too, as the web's wide screens; it was at the end with the text beside it); in the boards' own shape (core's board
  // size), a fifth smaller (BOARD_THUMB_SCALE; the user, 2026-11-26). A phone: 90% of a bubble across the chat. A
  // tablet, as the web's wide screens: the bubble at the answers' side as wide as the board at its drawn size and its
  // padding (374), never past 92%, the board centred in it at a fifth under that (280 × 160), its text wrapping there.
  const BOARD_THUMB_SCALE = 0.8;
  const bubbleWidth = width - 34 - 28;
  const tabletBoardBubble = Math.min(BOARD_DRAW_SIZE.width + 24, Math.round(bubbleWidth * 0.92));
  const boardWidth = layout.tablet
    ? Math.min(Math.round(BOARD_DRAW_SIZE.width * BOARD_THUMB_SCALE), tabletBoardBubble - 24)
    : Math.round(bubbleWidth * 0.9 * BOARD_THUMB_SCALE);
  // The widest a bubble's text gets (85% / 88% of the area, less its padding;
  // the companion's past its margin), for what's drawn as HTML.
  const userTextWidth = Math.round((width - 34) * 0.85) - 24;
  const answerTextWidth = Math.min(Math.round((width - 34) * 0.88), width - 34 - 28) - 24;
  // The answers' lines drawn by a web view (maths, a drawing, overlined digits: AnswerBubble's), measured ahead by
  // one hidden web view (HtmlMeasurer) and their sizes kept on the device, so each shows at its size from the start:
  // no line growing as its maths comes in, as a conversation opens, scrolling back to older ones (their web views
  // made once the scrolling stops), or opened again later (the user, 2026-11-26). The same props AnswerBubble gives.
  const sailorChat = useSailorTheme();
  // (what lines there are: a step's key and how many it has; a line's text doesn't change once in)
  const linesSignature = allBubbles.map(b => (b.kind === 'answer' ? b.steps.map(step => `${step.key}:${step.lines.length}`).join(',') : '')).join('|');
  const htmlLines = useMemo(() => {
    const list: HtmlInput[] = [];
    for (const bubble of allBubbles) {
      if (bubble.kind !== 'answer') continue;
      // (at the width its bubble's text wraps at: a tablet's with a board, the board's)
      const fitWidth = layout.tablet && bubble.steps.some(step => step.board) ? tabletBoardBubble - 24 : answerTextWidth;
      for (const step of bubble.steps) {
        for (const line of step.lines) {
          const html = looksLikeHtml(line.text);
          const text = html ? plainText(line.text) : line.text;
          const dir = line.lang === 'en' ? 'ltr' : line.lang === 'ar' ? 'rtl' : textDirection(text);
          const base = { color: colors.text, fontSize: 14.5, lineHeight: sailorChat ? 24 : 25, dir, fitWidth } as const;
          if (html && !simpleHtmlRuns(line.text)) list.push({ ...base, content: { html: line.text } });
          else if (!html && hasOverlinedDigits(text)) list.push({ ...base, content: { text, rtl: dir === 'rtl' } });
        }
      }
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linesSignature, colors.text, sailorChat, answerTextWidth, tabletBoardBubble, layout.tablet]);
  // (queued once the opening is over: a long conversation's lines, each worked out, held its opening up)
  useEffect(() => {
    const timer = setTimeout(() => htmlLines.forEach(measureHtml), MEASURE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [htmlLines]);
  // Stable, for the memoised bubbles (the latest of what they act on).
  const latest = useRef({ openStep, images, companion });
  latest.current = { openStep, images, companion };
  const onOpenStep = useCallback((key: string) => latest.current.openStep(key), []);
  const onImage = useCallback((key: string) => setViewer(latest.current.images.findIndex(image => image.key === key)), []);
  const onPlay = useCallback((feedKey: string) => {
    const step = latest.current.companion.feed.steps.find(other => other.key === feedKey);
    if (step) latest.current.companion.playChatStep(step);
  }, []);
  const onShowLive = useCallback(() => latest.current.companion.flow.showLive(), []);
  const onChoose = useCallback((option: string) => {
    if (requireConnection()) latest.current.companion.ask(option);
  }, []);

  // What's shown already: what's there as it opens just shows; what's added
  // while it shows rises in.
  const seen = useRef<Set<string> | undefined>(undefined);
  const firstShow = !seen.current && !placeholder && !loading;
  const isNew = (bubble: Bubble) => !!seen.current && !seen.current.has(signature(bubble));
  // Another conversation opened: hidden at once (what was there doesn't show a moment), then faded in once as soon
  // as it's loaded (2026-11-26, the user's call: it was held hidden after that while its height settled, read as a
  // loading box over the chat; each board now loads in its own kept place, its maths lines start at their measured
  // size). Not by the loading spinner's own coming and going: hidden for it, the chat showed, went and came back.
  // Whether the chat shows, and the loading placeholder only while it doesn't (2026-11-26, the user's calls: the
  // placeholder over the messages, then the chat appearing twice): hidden as another conversation opens (what was
  // there doesn't show a moment) and while it's loading with nothing in it yet; shown once loading and the
  // placeholder are over (what loaded shows once the placeholder's gone, as the web's), faded in once; once shown,
  // never hidden again for the same conversation.
  const ready = feed.load.status !== 'loading' && !placeholder;
  const empty = bubbles.length === 0;
  const [chatVisible, setChatVisible] = useState(!loading);
  const visibleFor = useRef(companion.conversationUid);
  let nextVisible = chatVisible;
  if (visibleFor.current !== companion.conversationUid) {
    // (not one just started, which had nothing to show)
    if (visibleFor.current !== undefined) nextVisible = false;
    visibleFor.current = companion.conversationUid;
  }
  if (ready) nextVisible = true;
  else if (empty) nextVisible = false;
  if (nextVisible !== chatVisible) setChatVisible(nextVisible);
  const shown = useSharedValue(chatVisible ? 1 : 0);
  useEffect(() => {
    if (!chatVisible) shown.value = 0;
    else if (shown.value < 1) shown.value = withTiming(1, { duration: motion.quick, easing: motion.enter });
  }, [chatVisible, shown]);
  const fadeIn = useAnimatedStyle(() => ({ opacity: shown.value }));
  // Settled: a moment after the conversation has loaded and shown (the panel's slide into it, the list's first
  // layout and its boards' web views done). Until then, the boards' line effects are drawn at once, not animated
  // (the user, 2026-11-26: animating them as it opened, every thumbnail at once, slowed it down); after, they
  // animate as the reading moves them.
  const [settled, setSettled] = useState(false);
  const settledFor = useRef(companion.conversationUid);
  if (settledFor.current !== companion.conversationUid) {
    settledFor.current = companion.conversationUid;
    if (settled) setSettled(false);
  }
  useEffect(() => {
    if (!ready || settled) return;
    const timer = setTimeout(() => setSettled(true), BOARDS_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [ready, settled, companion.conversationUid]);
  const shownUid = useRef(companion.conversationUid);
  if (shownUid.current !== companion.conversationUid) {
    shownUid.current = companion.conversationUid;
    seen.current = undefined;
  }
  // All of them (those built later too): older ones coming in just show.
  const signatures = allBubbles.map(signature).join('|');
  useEffect(() => {
    if (!seen.current && !firstShow) return;
    seen.current ??= new Set();
    for (const key of signatures.split('|')) seen.current.add(key);
  }, [signatures, firstShow]);

  // Scrolling (a drag, then its coast): web views coming into view wait for
  // it to stop (WebViewsWait). A drag's end waits a moment for a coast.
  // (a flag the web views subscribe to: as state, its every change rendered the whole chat again)
  const scrolling = useMemo(() => createWaitFlag(), []);
  const stopTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const startScrolling = useCallback(() => {
    clearTimeout(stopTimer.current);
    scrolling.set(true);
  }, []);
  const stopScrollingSoon = useCallback(() => {
    clearTimeout(stopTimer.current);
    stopTimer.current = setTimeout(() => scrolling.set(false), SCROLL_STOPPED_MS);
  }, []);
  useEffect(() => () => clearTimeout(stopTimer.current), []);

  // Following (core's chatFollow, the web's useChatFollow): something added
  // or growing at the bottom while the learner is there is held in place as
  // it's laid out (maintainVisibleContentPosition: what's above it keeps
  // its place, the new part just below the view), then glides down into
  // view. `stick`: they're at the bottom by their own doing (their drags
  // set it; the list's own shifts don't). Their drag stops a glide.
  const offset = useSharedValue(0);
  // Whether the learner is scrolling up, to older messages (the list inverted: its offset growing): boards don't
  // stick then (StickyStep; the user, 2026-11-26).
  const goingUp = useSharedValue(false);
  const stick = useSharedValue(true);
  // The learner's finger on it, or its coast after: their scrolling.
  const dragging = useSharedValue(false);
  const coasting = useSharedValue(false);
  const glideY = useSharedValue(-1);
  // When the stuck boards measure where they are (StickyStep): only while
  // the list is still (a drag starting, a coast ended, its content changed),
  // as a measure is a frame behind a moving list (they shook).
  const measureTick = useSharedValue(0);
  // Whether the learner is scrolling it (a drag, its coast): a measure asked for then (more items rendered as it
  // scrolls change its size; a step laid out again) waits until it's still (StickyStep), else the boards shook again
  // (2026-11-26). Not the glide down: the list's hold moves the steps against the scroll then, which only a measure
  // catches (the older items it renders while scrolled are at the far end, and move nothing shown).
  const moving = useDerivedValue(() => dragging.value || coasting.value);
  // What of its view is above what shows (PanelHiddenBelow, the chat lifted by it): its stuck boards stick below it,
  // measured again as it changes (the panel settled at its open height or full screen).
  const hiddenBelow = useContext(PanelHiddenBelow);
  const hiddenBelowSv = useSharedValue(hiddenBelow);
  useEffect(() => {
    hiddenBelowSv.value = hiddenBelow;
    const timer = setTimeout(() => runOnUI(() => {
      'worklet';
      measureTick.value += 1;
    })(), motion.emphasized + 60);
    return () => clearTimeout(timer);
  }, [hiddenBelow, hiddenBelowSv, measureTick]);
  // Back in view (the panel open on it again): its stuck boards measured once its rise is over.
  const inView = useContext(ChatShown);
  useEffect(() => {
    if (!inView) return;
    const timer = setTimeout(() => runOnUI(() => {
      'worklet';
      measureTick.value += 1;
    })(), motion.emphasized + motion.press + 60);
    return () => clearTimeout(timer);
  }, [inView, measureTick]);
  // A drag let go with no coast (no momentum end to say so): still once the scrolling's over, the boards measure.
  useEffect(() => scrolling.subscribe(() => {
    if (scrolling.get()) return;
    runOnUI(() => {
      'worklet';
      if (!dragging.value && !coasting.value) measureTick.value += 1;
    })();
  }), [scrolling, dragging, coasting, measureTick]);
  useAnimatedReaction(() => glideY.value, y => {
    if (y >= 0) scrollTo(scroll, 0, y, false);
  });
  const glide = () => {
    'worklet';
    if (!stick.value || offset.value < 1 || glideY.value >= 0) return;
    const from = offset.value;
    cancelAnimation(glideY);
    glideY.value = from;
    // (core's chatFollowDuration, by its numbers: a function of the JS
    // thread can't be called here.)
    const duration = Math.min(CHAT_FOLLOW_MAX_MS, CHAT_FOLLOW_MIN_MS + from * CHAT_FOLLOW_MS_PER_PX);
    glideY.value = withTiming(0, { duration, easing: Easing.bezier(...CHAT_FOLLOW_EASE) }, () => {
      glideY.value = -1;
      // (still again: the boards measure where they are)
      measureTick.value += 1;
    });
  };
  const onListScroll = listScroll.onScroll;
  const reportScroll = (y: number) => onListScroll({ nativeEvent: { contentOffset: { x: 0, y } } } as NativeSyntheticEvent<NativeScrollEvent>);
  const onScroll = useAnimatedScrollHandler({
    onScroll: event => {
      // (only the learner's own scrolling turns it — a drag, its coast — not the list holding its place as an answer
      // grows, nor its glide down to it; and only a real move; it stays as their last scrolling left it)
      const moved = event.contentOffset.y - offset.value;
      if ((dragging.value || coasting.value) && Math.abs(moved) > 0.5) goingUp.value = moved > 0;
      offset.value = event.contentOffset.y;
      runOnJS(reportScroll)(event.contentOffset.y);
      // Moved off the bottom by the list itself (its hold, as something
      // below grew or came in), not by the learner nor the glide: glide
      // back down. From this event, which has where it really is: started
      // from the size change, it could run before it and see 0, and the new
      // part stayed below (following seemed to stop by itself).
      if (!dragging.value && !coasting.value) glide();
    },
    onBeginDrag: () => {
      measureTick.value += 1;
      dragging.value = true;
      cancelAnimation(glideY);
      glideY.value = -1;
      runOnJS(startScrolling)();
    },
    onEndDrag: event => {
      dragging.value = false;
      stick.value = event.contentOffset.y < CHAT_AT_BOTTOM_SLACK;
      runOnJS(stopScrollingSoon)();
    },
    onMomentumBegin: () => {
      coasting.value = true;
      runOnJS(startScrolling)();
    },
    onMomentumEnd: event => {
      measureTick.value += 1;
      coasting.value = false;
      stick.value = event.contentOffset.y < CHAT_AT_BOTTOM_SLACK;
      runOnJS(stopScrollingSoon)();
    },
  });

  // The list's hold (maintainVisibleContentPosition) picks what to hold at
  // a scroll event: before any (Android), it held nothing until the learner
  // first scrolled, so following started only then. A 1px scroll and back
  // once the conversation is laid out gives it one (unseen).
  const primedFor = useRef<string | undefined | null>(null);
  const prime = () => {
    const uid = companion.conversationUid;
    if (primedFor.current === uid) return;
    primedFor.current = uid;
    const list = scroll.current;
    list?.scrollToOffset({ offset: 1, animated: false });
    requestAnimationFrame(() => list?.scrollToOffset({ offset: 0, animated: false }));
  };

  // The learner sending something (a message, an option): back to
  // following, whatever they'd scrolled to.
  const pendingCount = companion.pending.length;
  useEffect(() => {
    if (pendingCount > 0) stick.value = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingCount]);

  const stickValue = useMemo(() => ({ offset, measureTick, moving, topCut: hiddenBelowSv, goingUp, list: scroll as unknown as AnimatedRef<Component>, report: reportBoard }), [offset, measureTick, moving, hiddenBelowSv, goingUp, scroll, reportBoard]);

  // Newest first, for the inverted list (its start at the bottom).
  // (the same array while the bubbles are: a new one each render made the list check every item again)
  const newestFirst = useMemo(() => [...bubbles].reverse(), [bubbles]);
  // The messages near the screen (those showing and NEAR_ITEMS each side, from the list's viewable items): only their
  // maths lines' web views are made (HtmlView's `defer`; the others show their plain text at their known size), so a
  // long conversation doesn't hold dozens of them (each made on Android's UI thread; the user, 2026-11-26). Until the
  // list first says, the newest few.
  const nearKeys = useMemo(() => createNearStore(new Set(newestFirst.slice(0, NEAR_ITEMS * 2).map(b => b.key))), []);
  const newestRef = useRef(newestFirst);
  newestRef.current = newestFirst;
  const onViewable = useRef(({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
    const indexes = viewableItems.map(item => item.index).filter((index): index is number => typeof index === 'number');
    if (!indexes.length) return;
    const list = newestRef.current;
    const from = Math.max(0, Math.min(...indexes) - NEAR_ITEMS), to = Math.min(list.length - 1, Math.max(...indexes) + NEAR_ITEMS);
    const next = new Set(list.slice(from, to + 1).map(b => b.key));
    nearKeys.set(next);
  }).current;
  const renderItem = ({ item: bubble }: { item: Bubble }) =>
    bubble.kind === 'user' ? (
      <UserBubble
        bubble={bubble}
        isNew={isNew(bubble)}
        uploading={companion.uploadProgress !== undefined && bubble.key === lastImageKey && bubble.key.startsWith('live:') ? companion.uploadProgress : undefined}
        onImage={onImage}
        textWidth={userTextWidth}
      />
    ) : (
      // (dev: an answer's own renders, apart from the list's: `[perf] render answer`)
      <Profiler id="answer" onRender={logSlowRender}>
      <AnswerBubble
        bubble={bubble}
        isNew={isNew(bubble)}
        answerable={bubble === lastBubble}
        liveStepKey={bubble.steps.some(step => step.feedKey === feed.playingKey) ? feed.playingKey : undefined}
        liveText={bubble.steps.some(step => step.feedKey === feed.playingKey) ? companion.caption?.text : undefined}
        liveLineId={bubble.steps.some(step => step.feedKey === feed.playingKey) ? companion.caption?.lineId : undefined}
        liveBoardLines={bubble.steps.some(step => step.feedKey === feed.playingKey) ? companion.boardLines : undefined}
        getProgress={companion.getSpeechProgress}
        replay={companion.chatReplay && bubble.steps.some(step => step.feedKey === companion.chatReplay?.key) ? companion.chatReplay : undefined}
        getReplayProgress={companion.replay.getProgress}
        onPlay={onPlay}
        onShowLive={onShowLive}
        tablet={layout.tablet}
        onOpenStep={onOpenStep}
        onChoose={onChoose}
        boardWidth={boardWidth}
        // (a tablet's bubble with a board: as wide as the board's, its text wrapping there)
        boardBubbleWidth={layout.tablet ? tabletBoardBubble : undefined}
        textWidth={layout.tablet && bubble.steps.some(step => step.board) ? tabletBoardBubble - 24 : answerTextWidth}
        boardsRead={boardsRead}
        settled={settled}
        nearKeys={nearKeys}
      />
      </Profiler>
    );

  return (
    <View className="flex-1">
      {!placeholder && feed.load.status === 'error' && (
        <View className="items-center gap-3 py-4">
          <Text className="text-center font-body text-sm text-text-muted">{feed.load.message}</Text>
          <Button variant="tonal" onPress={feed.retry}>
            {t.tryAgain}
          </Button>
        </View>
      )}
      {/* Nothing said yet: what to do, and a few ways to start, each sent as
          the learner's question (stand-ins until the backend suggests them:
          docs/waiting.md; tutor-panel.md, 2026-11-16, both themes). */}
      {!placeholder && feed.load.status === 'ready' && bubbles.length === 0 && (
        <View className="items-center gap-3 px-2 py-6">
          <Text className="text-center font-body text-sm text-text-muted">{t.empty}</Text>
          <View className="flex-row flex-wrap justify-center gap-2">
            {COMPANION_WORDS[lang].starters.map(starter => (
              <Pressable key={starter} accessibilityRole="button" onPress={() => onChoose(starter)} className="min-h-11 justify-center rounded-full bg-surface-2 px-4 active:scale-[0.97] active:opacity-80">
                <Text className="font-body-medium text-sm text-text">{starter}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
      {/* Virtualised and inverted (a chat's): only the messages near what's
          in view are made, older ones as it's scrolled up (a conversation
          opened made all of its messages at once, its boards and maths:
          300–500ms in development); it starts at the newest, and a message
          coming in shows at the bottom by itself. */}
      {/* (to 4 from the panel's edges, its content back to 16: the bar near the edge; on Android flipped back across, its
          bar on the same side as the other lists': panelScroll) */}
      <Animated.View style={[fadeIn, listEdge, FLIP_INVERTED_BAR ? { transform: [{ scaleX: -1 }] } : null]} className="flex-1">
        <WebViewsWait.Provider value={scrolling}>
        <HtmlMeasurer />
        <ChatStick.Provider value={stickValue}>
        <Animated.FlatList
          {...listScroll}
          // Every frame: the stuck boards move with it (StickyStep).
          scrollEventThrottle={16}
          ref={scroll}
          onScroll={onScroll}
          onViewableItemsChanged={onViewable}
          viewabilityConfig={VIEWABILITY}
          // Held in place as something below the first message grows or is
          // added (the newest answer is item 0: its growth is held by the
          // one above it), then glided down (see Following).
          maintainVisibleContentPosition={{ minIndexForVisible: 1 }}
          inverted
          data={newestFirst}
          keyExtractor={bubble => bubble.key}
          renderItem={FLIP_INVERTED_BAR ? (info) => <View style={{ transform: [{ scaleX: -1 }] }}>{renderItem(info)}</View> : renderItem}
          // (the newest few made with the chat, the rest just after: eight answers with boards held its opening up)
          initialNumToRender={4}
          // (two answers a batch, three screens kept built: each answer in a long chat is large — steps, boards,
          // lines — and six a batch blocked the JS thread 400–870ms as it scrolled; 2026-11-26)
          maxToRenderPerBatch={2}
          windowSize={3}
          // Its web views (boards, maths) blank when clipped away on Android.
          removeClippedSubviews={false}
          // Inverted: its top padding is at the bottom.
          // (its top's room — inverted: its bottom padding — for what's above its view: on a phone the panel's laid
          // out at full screen's height while at its open height, the chat lifted level with the bar)
          contentContainerStyle={{ gap: 8, paddingTop: 4, paddingBottom: 12 + hiddenBelow, ...listEdgeContent }}
          onContentSizeChange={(width, height) => {
            listScroll.onContentSizeChange(width, height);
            requestAnimationFrame(() => {
              measureTick.value += 1;
            });
            if (height > 0) prime();
          }}
          keyboardShouldPersistTaps="handled"
        />
        </ChatStick.Provider>
        </WebViewsWait.Provider>
      </Animated.View>
      {/* Loading: placeholder bubbles over the chat's area, taking no room (the user, 2026-11-26: the spinner's
          block above the messages, kept up its minimum and its fade, pushed down what had loaded). */}
      {placeholder && !chatVisible && <ChatSkeleton leaving={placeholderPhase === 'leaving'} />}
      {viewer !== undefined && viewer >= 0 && <ImageViewer images={images} start={viewer} onClose={() => setViewer(undefined)} />}
    </View>
  );
});

// A message of the user's, memoised: it renders again only when what it
// shows changes (the chat rendered every message with each change, the
// whole conversation at once as the panel opened: 400ms in development).
const UserBubble = memo(function UserBubble({ bubble, isNew, uploading, onImage, textWidth }: {
  bubble: Extract<Bubble, { kind: 'user' }>;
  isNew: boolean;
  uploading?: number;
  onImage: (key: string) => void;
  textWidth: number;
}) {
  const t = COMPANION_COPY[getAppLang()];
  const themeColors = useThemeColors(), sailor = useSailorTheme(), pairs = useSailorColors().pairs;
  // (the kids' theme: the learner's messages on the sea's tint, its ink: docs/kids-theme.md, The panel)
  const colors = sailor ? { ...themeColors, 'primary-foreground': pairs['sea-ink'] } : themeColors;
  const ink = sailor ? { color: pairs['sea-ink'] } : undefined;
  return (
    <Animated.View key={bubble.key} entering={isNew ? rise : undefined} className={`max-w-[85%] gap-1.5 self-start ${sailor ? '' : 'bg-primary'}`} style={[USER_SHAPE, sailor ? { backgroundColor: pairs['sea-tint'] } : null, { padding: bubble.image ? 4 : undefined, paddingHorizontal: bubble.image ? 4 : 12, paddingVertical: bubble.image ? 4 : 7 }]}>
      {!!bubble.image && (
        <Pressable accessibilityRole="imagebutton" accessibilityLabel={t.image} onPress={() => onImage(bubble.key)}>
          <Image source={{ uri: bubble.image }} style={{ width: 180, height: 135, borderRadius: 12 }} resizeMode="cover" resizeMethod="resize" />
          {uploading !== undefined && (
            <Text className="px-2 pt-1.5 font-body text-xs text-primary-foreground" style={[{ fontVariant: ['tabular-nums'] }, ink]}>
              {t.uploading(Math.round(uploading * 100))}
            </Text>
          )}
        </Pressable>
      )}
      {bubble.text ? (
        // Only text markup: drawn as text (core's simpleHtmlRuns; a web
        // view swapping in flickered).
        looksLikeHtml(bubble.text) && simpleHtmlRuns(bubble.text, { keepLines: true }) ? (
          <SimpleHtml
            runs={simpleHtmlRuns(bubble.text, { keepLines: true })!}
            className="font-body text-[14.5px] leading-[22px] text-primary-foreground"
            style={[{ ...textDirStyle(textDirection(runsText(simpleHtmlRuns(bubble.text, { keepLines: true })!))), paddingHorizontal: bubble.image ? 8 : 0, paddingBottom: bubble.image ? 4 : 0 }, ink]}
          />
        ) : looksLikeHtml(bubble.text) ? (
          // What they sent as written: an option they picked with its
          // maths or drawing (the web's UserText).
          <View style={{ paddingHorizontal: bubble.image ? 8 : 0, paddingBottom: bubble.image ? 4 : 0 }}>
            <HtmlView
              content={{ html: bubble.text, keepLines: true }}
              color={colors['primary-foreground']}
              fontSize={14.5}
              lineHeight={22}
              dir={htmlDirection(bubble.text)}
              fitWidth={textWidth}
              fallback={<Text className="font-body text-[14.5px] leading-[22px] text-primary-foreground" style={ink}>{plainText(bubble.text)}</Text>}
              loading={<Text className="font-body text-[14.5px] leading-[22px] text-primary-foreground" style={ink}>{plainText(bubble.text)}</Text>}
            />
          </View>
        ) : (
          <Text className="font-body text-[14.5px] leading-[22px] text-primary-foreground" style={[{ ...textDirStyle(textDirection(bubble.text)), paddingHorizontal: bubble.image ? 8 : 0, paddingBottom: bubble.image ? 4 : 0 }, ink]}>
            {inAppDirection(bubble.text)}
          </Text>
        )
      ) : (
        !bubble.image && (
          <View className="flex-row items-center gap-1.5">
            <MicIcon color={colors['primary-foreground']} size={14} />
            <Text className="font-body text-[14.5px] text-primary-foreground" style={ink}>{t.voiceQuestion}</Text>
          </View>
        )
      )}
    </Animated.View>
  );
}, (a, b) =>
  a.isNew === b.isNew && a.uploading === b.uploading && a.textWidth === b.textWidth && a.onImage === b.onImage &&
  a.bubble.key === b.bubble.key && a.bubble.text === b.bubble.text && a.bubble.image === b.bubble.image && a.bubble.voice === b.bubble.voice);

// An answer, memoised the same way: its steps (their lines, their boards),
// its options, whether they can still be answered, and the line being said.
const AnswerBubble = memo(function AnswerBubble({ bubble, isNew, answerable, liveStepKey, liveText, liveLineId, liveBoardLines, getProgress, replay, getReplayProgress, onPlay, onShowLive, tablet, onOpenStep, onChoose, boardWidth, boardBubbleWidth, textWidth, boardsRead, settled, nearKeys }: {
  // The boards stuck as the chat scrolled, as far as they got (by step): read here, its own steps only.
  boardsRead: ChatBoardsStore;
  // The conversation settled after opening: its boards' line effects animate (else drawn at once).
  settled: boolean;
  // Which answers are near the screen (its maths and boards made only then: HtmlView's `defer`, ChatBoard), read here.
  nearKeys: NearStore;
  bubble: Extract<Bubble, { kind: 'answer' }>;
  isNew: boolean;
  answerable: boolean;
  liveStepKey?: string;
  liveText?: string;
  // The line being said's id (the same live and saved; the saved text is what's spoken, not always the caption's).
  liveLineId?: string;
  // The live answer's board as it goes, for its step's board here.
  liveBoardLines?: BoardLines;
  getProgress: () => SpeechProgress | undefined;
  // A step of it playing here (core's chatReplayOf), and its progress.
  replay?: ChatReplay;
  getReplayProgress: () => SpeechProgress | undefined;
  onPlay: (feedKey: string) => void;
  onShowLive: () => void;
  tablet: boolean;
  // With a board, its width (a tablet's: the web's wide screens'); else across the chat (a phone).
  boardBubbleWidth?: number;
  onOpenStep: (key: string) => void;
  onChoose: (option: string) => void;
  boardWidth: number;
  textWidth: number;
}) {
  const t = COMPANION_COPY[getAppLang()];
  // (the kids' theme: the companion's answer one white bubble with the hairline)
  // (the kids' theme: the answer's outline in the border colour, light and dark alike: the web's; Sailor's card
  // hairline is off by night and the bubble lost its edge)
  const sailorAnswer = useSailorTheme(), pairsA = useSailorColors().pairs;
  // (The line being said, from its caption: without Arabic's marks too when they're hidden, as the rest.)
  const hideTashkeel = useHideTashkeel();
  // Which of its steps without a board of their own have one as far as it's read (one their lines switch to): each
  // step's board reads its own (StepBoard); read here, a line going under one, or a board reset as its step left the
  // view below, rendered the whole answer again (~35ms for a long one; 2026-11-26).
  const borrowing = bubble.steps.filter(step => !step.board).map(step => step.key);
  const readKeys = useSyncExternalStore(boardsRead.subscribe, () => borrowing.filter(key => boardsRead.get(key)).join('|'));
  // Its nearness, for its parts to read (AnswerNear).
  const nearContext = useMemo(() => ({ store: nearKeys, key: bubble.key }), [nearKeys, bubble.key]);
  // (dev: answer bubbles built)
  useAlive('answers');
  const colors = useThemeColors();
  // Its lines shown so far: one added while it shows rises in (the web's);
  // those there as it's made just show (the bubble itself may rise).
  const seenLines = useRef<Set<string> | undefined>(undefined);
  const lineKeys = bubble.steps.flatMap(step => step.lines.map(line => line.key));
  const newLine = (key: string) => !!seenLines.current && !seenLines.current.has(key);
  useEffect(() => {
    seenLines.current ??= new Set();
    for (const key of lineKeys) seenLines.current.add(key);
  });
  const boardHeight = Math.round((boardWidth * BOARD_DRAW_SIZE.height) / BOARD_DRAW_SIZE.width);
  return (
    <AnswerNear.Provider value={nearContext}>
    <Animated.View
      key={bubble.key}
      entering={isNew ? rise : undefined}
      // (Sailor too on the soft grey, no outline: 2026-12-01, the user's pick C2 — the web's)
      className={`overflow-hidden bg-surface-2 ${bubble.steps.some(s => s.board) ? (boardBubbleWidth ? 'self-end' : 'self-stretch') : 'max-w-[88%] self-end'}`}
      // A margin on the user's side, wide with a board too, so it reads
      // as the companion's (not the panel's whole width).
      // (its outline a border, inside the bubble: a shadow ring outside it was cut off at the list's trailing side)
      style={[ANSWER_SHAPE, { marginStart: 28 }, boardBubbleWidth && bubble.steps.some(s => s.board) ? { width: boardBubbleWidth } : null]}
    >
      {bubble.steps.map((step, i) => {
        const isLive = step.feedKey === liveStepKey;
        const replaying = !isLive && replay?.key === step.feedKey ? replay : undefined;
        // (whether it shows a board: its own, one playing here, or one its reading switched to)
        const board = !!(replaying?.board ?? step.board) || (!isLive && !replaying && readKeys.split('|').includes(step.key));
        return (
        <StepFrame
          key={step.key}
          stepKey={step.key}
          sticky={!!board}
          // (above its text on a tablet too, the web's: not beside it)
          tablet={false}
          lineCount={step.lines.length}
          bandColor={colors['surface-2']}
          // (Sailor: the line the grey a step darker, 10% of the text — the logic between steps shows; the web's)
          className={`gap-2 px-3 py-2 ${i > 0 ? 'border-t border-black/10' : ''}`}
          style={i > 0 && sailorAnswer ? { borderTopColor: mixColors(colors['surface-2'], colors.text, 0.1) } : undefined}
          band={board && (
            <StepBoard
              step={step}
              isLive={isLive}
              replaying={replaying}
              liveBoardLines={liveBoardLines}
              boardsRead={boardsRead}
              settled={settled}
              tablet={false}
              boardWidth={boardWidth}
              boardHeight={boardHeight}
              onOpenStep={onOpenStep}
              onShowLive={onShowLive}
              onPlay={onPlay}
            />
          )}
        >
          <StepLines className="gap-2">
          {step.lines.map((line, index) => {
            const text = looksLikeHtml(line.text) ? plainText(line.text) : line.text;
            // The line being said: the live answer's on its step, or a step
            // playing here (its own progress).
            const liveSaid = isLive && isSaidLine(line, { text: liveText, lineId: liveLineId });
            const said = liveSaid ? getProgress
              : replaying && line.text === replaying.caption ? getReplayProgress : undefined;
            // Each line on its own, in its own direction; the line being
            // said has its words marked as they're said.
            const dir = line.lang === 'en' ? 'ltr' : line.lang === 'ar' ? 'rtl' : textDirection(text);
            return (
              // A line added while it shows rises in (riseLine).
              <LineBox key={line.key} index={index} entering={newLine(line.key) ? riseLine : undefined}>
                {looksLikeHtml(line.text) && !said && simpleHtmlRuns(line.text) ? (
                  // Only text markup (no maths): drawn as text (core's
                  // simpleHtmlRuns; a web view swapping in flickered).
                  <SimpleHtml
                    runs={simpleHtmlRuns(line.text)!}
                    className={`font-body text-[14.5px] text-text ${sailorAnswer ? 'leading-6' : 'leading-[25px]'}`}
                    style={{ writingDirection: dir }}
                  />
                ) : looksLikeHtml(line.text) && !simpleHtmlRuns(line.text) ? (
                  // MathML in the line (√١٢٥ in a sentence): drawn as maths, fixed
                  // as the board's (it was stripped to its text); said live, whole,
                  // without the word being said (the web's CaptionWords).
                  <NearHtmlView
                    content={{ html: line.text }}
                    color={colors.text}
                    fontSize={14.5}
                    lineHeight={sailorAnswer ? 24 : 25}
                    dir={dir}
                    fitWidth={textWidth}
                    fallback={<Text className={`font-body text-[14.5px] text-text ${sailorAnswer ? 'leading-6' : 'leading-[25px]'}`} style={{ writingDirection: dir }}>{text}</Text>}
                    loading={<Text className={`font-body text-[14.5px] text-text ${sailorAnswer ? 'leading-6' : 'leading-[25px]'}`} style={{ writingDirection: dir }}>{text}</Text>}
                  />
                ) : said ? (
                  // (Said live: the caption's words, lit as they're said, as they were live.)
                  <CaptionWords text={liveSaid && liveText ? (hideTashkeel ? stripTashkeel(liveText) : liveText) : text} getProgress={said} className={`font-body text-[14.5px] text-text ${sailorAnswer ? 'leading-6' : 'leading-[25px]'}`} />
                ) : hasOverlinedDigits(text) ? (
                  // A repeating decimal in the text (٣,٨̅): as MathML, as the
                  // web's MathText (no font draws the mark over Arabic digits).
                  <NearHtmlView
                    content={{ text, rtl: dir === 'rtl' }}
                    color={colors.text}
                    fontSize={14.5}
                    lineHeight={sailorAnswer ? 24 : 25}
                    dir={dir}
                    fitWidth={textWidth}
                    fallback={<Text className={`font-body text-[14.5px] text-text ${sailorAnswer ? 'leading-6' : 'leading-[25px]'}`}>{text}</Text>}
                    loading={<Text className={`font-body text-[14.5px] text-text ${sailorAnswer ? 'leading-6' : 'leading-[25px]'}`}>{text}</Text>}
                  />
                ) : (
                  <Text className={`font-body text-[14.5px] text-text ${sailorAnswer ? 'leading-6' : 'leading-[25px]'}`} style={{ writingDirection: dir }}>
                    {text}
                  </Text>
                )}
              </LineBox>
            );
          })}
          </StepLines>
        </StepFrame>
        );
      })}
      {!!bubble.options?.length && (
        // Small chips in a wrapping row, each as wide as its text (the
        // web's, 2026-11-20, as Sailor's): the default theme's on the
        // surface with a firm hairline, Sailor's on the sea's tint while
        // they can answer, quiet once answered.
        <View className={`flex-row flex-wrap items-start gap-1.5 px-3 pb-2.5 pt-2 ${bubble.steps.length ? 'border-t border-border' : ''}`} style={bubble.steps.length && sailorAnswer ? { borderTopColor: mixColors(colors['surface-2'], colors.text, 0.1) } : undefined}>
          {bubble.options.map(option => {
            const text = looksLikeHtml(option) ? plainText(option) : option;
            const chip = sailorAnswer
              ? { backgroundColor: answerable ? pairsA['sea-tint'] : colors['surface-2'] }
              : undefined;
            const ink = sailorAnswer ? (answerable ? pairsA['sea-ink'] : colors['text-muted']) : colors.text;
            return (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityState={{ disabled: !answerable }}
                disabled={!answerable}
                hitSlop={4}
                // Sent as written, HTML and all (the web's).
                onPress={() => onChoose(option)}
                className={`${sailorAnswer ? 'min-h-8 justify-center rounded-full px-3 py-1' : 'rounded-xl border border-border-strong bg-surface px-2.5 py-[3px]'} ${answerable ? 'active:scale-[0.98]' : sailorAnswer ? '' : 'opacity-60'} ${answerable && !sailorAnswer ? 'active:bg-surface-3' : ''}`}
                style={chip}
              >
                {looksLikeHtml(option) && simpleHtmlRuns(option) ? (
                  // Only text markup: drawn as text (core's simpleHtmlRuns).
                  <SimpleHtml
                    runs={simpleHtmlRuns(option)!}
                    className={`${sailorAnswer ? 'font-body-semibold text-[13.5px]' : 'font-body-medium text-[13px]'} leading-5`}
                    style={{ color: ink, ...textDirStyle(textDirection(runsText(simpleHtmlRuns(option)!))) }}
                  />
                ) : looksLikeHtml(option) ? (
                  <HtmlView
                    content={{ html: option }}
                    color={ink}
                    fontSize={13}
                    lineHeight={20}
                    fontWeight={sailorAnswer ? 600 : 500}
                    dir={htmlDirection(option)}
                    // As wide as it says, up to the bubble's (less the chip's
                    // padding): a chip has no width of its own, and a web
                    // view left to fill it came out empty and tall.
                    fitWidth={textWidth - 26}
                    fallback={<Text className="font-body-medium text-[13px] leading-5" style={{ color: ink }}>{text}</Text>}
                    loading={<Text className="font-body-medium text-[13px] leading-5" style={{ color: ink }}>{text}</Text>}
                  />
                ) : (
                  <Text className={`${sailorAnswer ? 'font-body-semibold text-[13.5px]' : 'font-body-medium text-[13px]'} leading-5`} style={{ color: ink, ...textDirStyle(textDirection(text)) }}>
                    {inAppDirection(text)}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>
      )}
    </Animated.View>
    </AnswerNear.Provider>
  );
}, (a, b) =>
  a.isNew === b.isNew && a.answerable === b.answerable && a.liveStepKey === b.liveStepKey && a.liveText === b.liveText && a.liveLineId === b.liveLineId &&
  a.liveBoardLines === b.liveBoardLines && a.tablet === b.tablet && a.boardBubbleWidth === b.boardBubbleWidth && sameReplay(a.replay, b.replay) &&
  a.getReplayProgress === b.getReplayProgress && a.onPlay === b.onPlay && a.onShowLive === b.onShowLive &&
  a.boardWidth === b.boardWidth && a.textWidth === b.textWidth && a.settled === b.settled && a.nearKeys === b.nearKeys && a.getProgress === b.getProgress && a.onOpenStep === b.onOpenStep && a.onChoose === b.onChoose &&
  a.boardsRead === b.boardsRead &&
  sameAnswer(a.bubble, b.bubble));

// Whether a step playing here shows the same (its board, how far, its line).
const sameReplay = (a: ChatReplay | undefined, b: ChatReplay | undefined) =>
  a === b || (!!a && !!b && a.key === b.key && a.playing === b.playing && a.caption === b.caption && a.board === b.board && a.boardLines === b.boardLines);

// Whether an answer shows the same: its steps' keys, lines and boards, and
// its options (boards by reference: the feed keeps them while unchanged).
function sameAnswer(a: Extract<Bubble, { kind: 'answer' }>, b: Extract<Bubble, { kind: 'answer' }>): boolean {
  if (a.key !== b.key || a.steps.length !== b.steps.length) return false;
  for (let i = 0; i < a.steps.length; i++) {
    const x = a.steps[i];
    const y = b.steps[i];
    if (x.key !== y.key || x.feedKey !== y.feedKey || x.hasAudio !== y.hasAudio || x.board !== y.board || x.dir !== y.dir || x.lines.length !== y.lines.length) return false;
    for (let j = 0; j < x.lines.length; j++) if (x.lines[j].text !== y.lines[j].text || x.lines[j].lang !== y.lines[j].lang) return false;
  }
  return (a.options ?? []).join('\u0000') === (b.options ?? []).join('\u0000');
}

// A step's board in the chat (the board page's web view): made only once the
// list isn't scrolling (WebViewsWait), its white card alone till then, and
// kept once made.
// Its place is kept (the thumbnail's fixed box), with a placeholder in it until the board has drawn (the user,
// 2026-11-26: the chat shows at once, each board loading in its own place): a soft grey pulse, by the loading rule
// (CLAUDE.md, useLoadingPlaceholder) — waited for only once its web view is being made (not while the list scrolls,
// when it isn't made on purpose: the white card alone then), and only once that takes 300ms (the rule's upper end:
// a web view nearly always takes past 150ms, and every board pulsed as it was built), kept up a little, faded out.
// Made only near the screen (`near`, the chat's nearKeys: the user, 2026-11-26, a long chat with boards lagged: every
// board in the five screens the list keeps built had a web view), and not while the list scrolls; kept once made.
// A step's board in its answer (the web's): a tap opens it full size (the live step: back to the live answer);
// maximize says so, play plays the step here (its board revealed, its words lit) and pauses it. A phone: above the
// text; a tablet: at the end, the text beside it. It reads its own step's board as far as it's read (boardsRead):
// a line going under it renders it alone, not its whole answer (2026-11-26).
const StepBoard = memo(function StepBoard({ step, isLive, replaying, liveBoardLines, boardsRead, settled, tablet, boardWidth, boardHeight, onOpenStep, onShowLive, onPlay }: {
  step: ChatStep;
  isLive: boolean;
  replaying: ChatReplay | undefined;
  liveBoardLines?: BoardLines;
  boardsRead: ChatBoardsStore;
  settled: boolean;
  tablet: boolean;
  boardWidth: number;
  boardHeight: number;
  onOpenStep: (key: string) => void;
  onShowLive: () => void;
  onPlay: (feedKey: string) => void;
}) {
  const t = COMPANION_COPY[getAppLang()];
  const near = useAnswerNear();
  // Stuck and read down (not the live step, nor one playing here): as far as the reading got.
  const read = useSyncExternalStore(boardsRead.subscribe, () => (!isLive && !replaying ? boardsRead.get(step.key) : undefined));
  const board = replaying?.board ?? read?.board ?? step.board;
  const lines = isLive ? liveBoardLines : replaying ? replaying.boardLines : read ? read.lines : step.startLines;
  const openStep = () => (isLive ? onShowLive() : onOpenStep(step.feedKey));
  // Its picture where one says it (made on the server: docs/web-renderer.md; the user, 2026-11-26: a long chat's live
  // boards, 20–30 web views, made scrolling stutter): not read yet, its start; read past, its end. Live — the live
  // answer's, one playing here, one being read stuck at the top — or with no pictures, its board drawn as ever.
  const picture = step.images && !isLive && !replaying ? (!read ? step.images.start : read.ended ? step.images.end : undefined) : undefined;
  if (!board) return null;
  return (
    <Profiler id="board" onRender={logSlowRender}>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isLive ? t.backToLive : t.openFull}
      onPress={openStep}
      // (dev check, config/chatDiagnostics: BOARD_CLIP off, square and unclipped)
      className={`${BOARD_CLIP ? 'overflow-hidden rounded-[10px] ' : ''}border border-border bg-white active:scale-[0.99] ${tablet ? '' : 'self-center'}`}
      style={{ width: boardWidth, height: boardHeight }}
    >
      {picture ? (
        <Image source={{ uri: picture }} style={{ width: '100%', height: '100%' }} resizeMode="contain" resizeMethod="resize" accessibilityIgnoresInvertColors />
      ) : (
      <View pointerEvents="none">
        <ChatBoard
          near={near}
          board={board}
          dir={step.dir ?? getCurrentBookDirection() ?? 'rtl'}
          lines={lines}
          height={boardHeight - 2}
          unsupportedText={t.boardUnsupported}
          // (animated only as it's read — stuck with its lines going under it, or played live or here — once the
          // conversation has settled; else drawn at once: the board page takes a new source's state at once, its
          // effects not animated (the web's BoardView, `source`). At its end (read past, or come to from above), a
          // source of its own: drawn at once as it gets there, the user, 2026-11-26: old messages animated to their
          // end, and it cost)
          source={isLive || replaying ? step.key : read?.ended ? `${step.key}|end` : settled ? step.key : `${step.key}|${lines ? `${lines.activeIndex}:${lines.classNames.length}:${lines.effects?.length ?? 0}` : 'all'}`}
        />
      </View>
      )}
      <View className="absolute bottom-1.5 end-1.5 flex-row gap-2.5">
        {!isLive && step.hasAudio && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={replaying?.playing ? t.pause : t.play}
            accessibilityState={{ selected: !!replaying?.playing }}
            hitSlop={5}
            onPress={() => onPlay(step.feedKey)}
            className="size-7.5 items-center justify-center rounded-full active:scale-94"
            style={{ backgroundColor: 'rgba(20,22,30,0.62)' }}
          >
            {replaying?.playing ? <PauseIcon color="#FFFFFF" size={13} /> : <PlayIcon color="#FFFFFF" size={13} />}
          </Pressable>
        )}
        <View className="size-7.5 items-center justify-center rounded-full" style={{ backgroundColor: 'rgba(20,22,30,0.62)' }}>
          <MaximizeIcon color="#FFFFFF" />
        </View>
      </View>
    </Pressable>
    </Profiler>
  );
});

// The chat's boards made one a frame, in the order asked (ChatBoard); one no longer wanted taken off the queue.
const boardQueue: (() => void)[] = [];
let boardTicking = false;
function queueBoard(make: () => void): () => void {
  boardQueue.push(make);
  if (!boardTicking) {
    boardTicking = true;
    const tick = () => {
      boardQueue.shift()?.();
      if (boardQueue.length) requestAnimationFrame(tick);
      else boardTicking = false;
    };
    requestAnimationFrame(tick);
  }
  return () => {
    const at = boardQueue.indexOf(make);
    if (at >= 0) boardQueue.splice(at, 1);
  };
}

// Put away (WebViewsRest: the chat hidden a while), its web view down, its card keeping its place; made again when it
// shows.
// Made one a frame (boardQueue), not with its answer: an answer of a long chat has many, and made with it each was
// built at once (2026-11-26).
function ChatBoard({ near, ...props }: Parameters<typeof BoardView>[0] & { near: boolean }) {
  const wait = useWebViewsWait();
  const rest = useContext(WebViewsRest);
  const [made, setMade] = useState(false);
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    if (rest) {
      setMade(false);
      setDrawn(false);
      return;
    }
    // (dev check, config/chatDiagnostics: BOARD_WEBVIEWS off, never made)
    if (made || wait || !near || !BOARD_WEBVIEWS) return;
    return queueBoard(() => setMade(true));
  }, [wait, near, rest, made]);
  return (
    <View>
      {made && <BoardView {...props} onDrawn={() => setDrawn(true)} />}
      <BoardLoading loading={made && !drawn} />
    </View>
  );
}

function BoardLoading({ loading }: { loading: boolean }) {
  const phase = useLoadingPlaceholder(loading, { delayMs: 300 });
  const pulse = useSharedValue(1);
  // (dev: looping placeholders running)
  useAlive('pulses', phase !== 'hidden');
  const out = useSharedValue(1);
  useEffect(() => {
    if (phase === 'shown') {
      out.value = 1;
      pulse.value = withRepeat(withTiming(0.55, { duration: 700, easing: Easing.inOut(Easing.quad) }), -1, true);
    } else if (phase === 'leaving') {
      out.value = withTiming(0, { duration: 180 });
    } else {
      cancelAnimation(pulse);
    }
  }, [phase, pulse, out]);
  const style = useAnimatedStyle(() => ({ opacity: pulse.value * out.value }));
  if (phase === 'hidden') return null;
  return <Animated.View pointerEvents="none" className="absolute inset-2 rounded-md bg-surface-2" style={style} />;
}



// The chat's scroll (on the UI thread) and list, for its stuck boards, and
// where each tells how far it's got (ChatArea's reportBoard).
const ChatStick = createContext<{ offset: SharedValue<number>; measureTick: SharedValue<number>; moving: SharedValue<boolean>; topCut: SharedValue<number>; goingUp: SharedValue<boolean>; list: AnimatedRef<Component>; report: (key: string, at: number) => void } | undefined>(undefined);

// Each line's top and bottom in its step's text, for the board's line (StickyStep).
const LineLayout = createContext<(index: number, layout: { y: number; height: number }) => void>(() => {});
const useLineLayout = () => useContext(LineLayout);

// A step of an answer whose board (`band`) sticks at the chat's top while
// its text scrolls under it, leaving with the step's end (the web's
// position: sticky), moved on the UI thread with the scroll. A phone: the
// band spans the step in the bubble's colour, so the text going under it
// doesn't show round the board; a tablet: the board's column at the end,
// beside the text. It tells the chat the line its board is at (core's
// lineUnderBoard: the first line not gone under it), stuck, and when it's
// out of view below.
// A step: with a board, sticky (StickyStep); without, a plain view (the sticky machinery — its values, reactions and
// styles — made for every step made each answer slow to build: ~115ms for a long one; 2026-11-26). (A component of
// each kind: a step gaining a board, live, is made again as the other.)
function StepFrame(props: Parameters<typeof StickyStep>[0]) {
  return (
    <Profiler id="step" onRender={logSlowRender}>
      {props.band ? <StickyStep {...props} /> : <View className={props.className} style={props.style}>{props.children}</View>}
    </Profiler>
  );
}

function StickyStep({ stepKey, sticky, tablet, lineCount, bandColor, className, style, band, children }: {
  stepKey: string;
  sticky: boolean;
  tablet: boolean;
  lineCount: number;
  bandColor: string;
  className: string;
  // (Sailor's step line colour)
  style?: { borderTopColor: string };
  band: ReactNode;
  children: ReactNode;
}) {
  const stick = useContext(ChatStick);
  const stepRef = useAnimatedRef<Animated.View>();
  const bandTop = useSharedValue(0);
  const bandHeight = useSharedValue(0);
  const textTop = useSharedValue(0);
  const lineBoxes = useSharedValue<{ top: number; bottom: number }[]>([]);
  const boxes = useRef<{ top: number; bottom: number }[]>([]);
  const count = useRef(lineCount);
  count.current = lineCount;
  const onLineLayout = useCallback((index: number, layout: { y: number; height: number }) => {
    boxes.current[index] = { top: layout.y, bottom: layout.y + layout.height };
    lineBoxes.value = boxes.current.slice(0, count.current).filter(Boolean);
  }, [lineBoxes]);
  // (its board follows the scroll only near the screen: each built step's ran every frame)
  const near = useAnswerNear();
  // (dev check, config/chatDiagnostics: STICKY_BOARDS off, none stick)
  const on = !!stick && sticky && near && STICKY_BOARDS;
  // (dev: boards following the scroll)
  useAlive('sticky boards', on);
  const offset = stick?.offset;
  const list = stick?.list;
  const tick = stick?.measureTick;
  const moving = stick?.moving;
  const topCut = stick?.topCut;
  const goingUp = stick?.goingUp;
  // Where the step is, measured only while the list is still: its top on
  // the screen less the scroll then (the inverted list's content moves down
  // as its offset grows), and the chat's top and bottom. Each frame then
  // works from the scroll alone, in the frame it's at (a measure each frame
  // was a frame behind the scroll: the board shook).
  const anchor = useSharedValue<number | null>(null);
  const areaTop = useSharedValue(0);
  const areaBottom = useSharedValue(0);
  const stepHeight = useSharedValue(0);
  const remeasure = useCallback(() => {
    'worklet';
    if (!on || !offset || !list) return;
    // (never while the list moves: a frame behind it, the board shook; the list being still again asks once more)
    if (moving?.value && anchor.value !== null) return;
    const step = measure(stepRef);
    const area = measure(list);
    if (!step || !area) return;
    anchor.value = step.pageY - offset.value;
    // (what shows begins below what's above it, out of sight: topCut)
    areaTop.value = area.pageY + (topCut?.value ?? 0);
    areaBottom.value = area.pageY + area.height;
  }, [on, offset, list, moving, topCut, stepRef, anchor, areaTop, areaBottom]);
  useAnimatedReaction(() => tick?.value ?? 0, () => remeasure(), [remeasure]);
  // (coming near: where it is, once drawn; not measured while it wasn't)
  useEffect(() => {
    if (!on) return;
    const frame = requestAnimationFrame(() => runOnUI(remeasure)());
    return () => cancelAnimationFrame(frame);
  }, [on, remeasure]);
  // How far the band is moved down: to the chat's top, at most to the
  // step's end.
  // Stuck reading down (the user, 2026-11-26). Scrolling up to older messages, a board that wasn't stuck stays in its
  // place at its step's top (stuck there, the text came out from under it only once the step had gone by, no help to
  // reading); one that was stuck as the scrolling turned up stays stuck, as a sticky one does, until all its step's
  // lines have come out from under it and it's back at its place, then it's in place as the others (the user,
  // 2026-11-26: it dropped back at once as the scrolling turned — the finger easing off as it stopped often turns it —
  // the board leaving its lines behind it, confusing). As the direction turns otherwise, it eases between the two
  // (STICK_TURN_MS), then follows at once.
  const stuckAt = useDerivedValue(() => {
    if (!on || !offset || anchor.value === null) return 0;
    const top = anchor.value + offset.value;
    const most = Math.max(0, stepHeight.value - bandTop.value - bandHeight.value);
    return Math.min(Math.max(areaTop.value - top - bandTop.value, 0), most);
  });
  // (at its step's end: pushed out with it, not stuck at the top being read)
  const atStepEnd = useDerivedValue(() => stuckAt.value >= Math.max(0, stepHeight.value - bandTop.value - bandHeight.value) - 1);
  const shift = useSharedValue(0);
  const turning = useSharedValue(false);
  // (stuck as the scrolling turned up: stays stuck until it's back at its place)
  const held = useSharedValue(false);
  useAnimatedReaction(() => ({ at: stuckAt.value, up: !!goingUp?.value }), (now, before) => {
    // (held only if stuck at the top with lines under it: one already pushed to its step's end, leaving with it, isn't
    // being read — held, it came back down sticky as the scrolling turned up; 2026-11-26, the user)
    if (now.up && !before?.up) held.value = !turning.value && shift.value > 1 && !atStepEnd.value;
    if (now.up && held.value && now.at <= 0) held.value = false;
    const target = now.up && !held.value ? 0 : now.at;
    if (before && now.up !== before.up && Math.abs(target - shift.value) > 1) {
      turning.value = true;
      shift.value = withTiming(target, { duration: STICK_TURN_MS, easing: Easing.out(Easing.quad) }, done => {
        if (done) turning.value = false;
      });
    } else if (!turning.value) shift.value = target;
  });
  const report = stick?.report;
  useAnimatedReaction(() => {
    if (!on || !offset || anchor.value === null) return -1;
    const top = anchor.value + offset.value;
    // Out of view below: told only scrolling down, so it starts again just before it comes in (core's reset). Scrolling
    // up it waits (-4, not told): reset as each left, every board going by did the work for nothing (the user,
    // 2026-11-26: reset it before it shows, going down). Turning down, -4 becomes -2 and it's told then, still below.
    if (top + bandTop.value >= areaBottom.value) return goingUp?.value ? -4 : -2;
    // (its text wholly above the chat: read past, at its end — core's -3; else in view, not stuck)
    if (top + stepHeight.value <= areaTop.value) return -3;
    if (top >= areaTop.value - 1) return -1;
    const lines = lineBoxes.value;
    if (!lines.length) return -1;
    const at = textTop.value;
    return lineUnderBoard(lines.map(line => ({ top: at + line.top, bottom: at + line.bottom })), bandTop.value + shift.value + bandHeight.value);
  }, (at, before) => {
    // (scrolling up, nothing's being read: only its leaving the view, which resets or ends it, is told)
    if (at >= 0 && goingUp?.value) return;
    // (below while scrolling up: nothing told, not even a hop to JS)
    if (at === -4) return;
    if (report && at !== before) runOnJS(report)(stepKey, at);
  });
  const moved = useAnimatedStyle(() => ({ transform: [{ translateY: shift.value }] }));
  return (
    <Animated.View
      ref={stepRef}
      className={className}
      style={style}
      onLayout={event => {
        stepHeight.value = event.nativeEvent.layout.height;
        // Laid out (or out again): where it is now, once drawn.
        if (on) requestAnimationFrame(() => runOnUI(remeasure)());
      }}
    >
      {band && (
        <Animated.View
          onLayout={event => {
            bandTop.value = event.nativeEvent.layout.y;
            bandHeight.value = event.nativeEvent.layout.height;
          }}
          // A phone: across the step (its padding taken in), in the
          // bubble's colour, over the text; a tablet: the column at the end.
          className={tablet ? 'order-last ms-3' : '-mx-3 -mt-2 -mb-2 px-3 pb-2 pt-2'}
          style={[{ zIndex: 1 }, tablet ? null : { backgroundColor: bandColor }, moved]}
        >
          {band}
        </Animated.View>
      )}
      <LineLayout.Provider value={onLineLayout}>
        <View
          className={tablet && band ? 'flex-1' : undefined}
          onLayout={event => {
            textTop.value = event.nativeEvent.layout.y;
          }}
        >
          {children}
        </View>
      </LineLayout.Provider>
    </Animated.View>
  );
}

// A line of a step's text: tells its step where it ends (StickyStep).
function LineBox({ index, entering, children }: { index: number; entering?: typeof riseLine; children: ReactNode }) {
  const onLineLayout = useLineLayout();
  return (
    <Animated.View entering={entering} onLayout={event => onLineLayout(index, event.nativeEvent.layout)}>
      {children}
    </Animated.View>
  );
}

// A step's text, its lines laid out one under another (StickyStep reads
// where each ends).
function StepLines({ className, children }: { className: string; children: ReactNode }) {
  return <View className={className}>{children}</View>;
}

// A conversation loading (the web's .conv-skeleton; the shapes core's chatSkeleton): bubbles where the messages will
// be, at the bottom, the companion's at the trailing side and the user's at the leading side (H's), each pulsing a
// little after the one before; over the chat's area, fading in and out (useLoadingPlaceholder's phases).
// Only as many as fit, from the newest (the bottom) up, 12 clear of the head (the user, 2026-11-26: all five ran up
// to the conversation's tabs).
const SKELETON_GAP = 8, SKELETON_TOP = 12, SKELETON_BOTTOM = 12;
function ChatSkeleton({ leaving }: { leaving: boolean }) {
  const shown = useSharedValue(0);
  useEffect(() => {
    shown.value = withTiming(leaving ? 0 : 1, { duration: leaving ? 180 : 200 });
  }, [leaving, shown]);
  const fade = useAnimatedStyle(() => ({ opacity: shown.value }));
  const [room, setRoom] = useState(0);
  let used = SKELETON_TOP + SKELETON_BOTTOM;
  let first = CHAT_SKELETON.length;
  while (first > 0 && used + CHAT_SKELETON[first - 1].height + (first < CHAT_SKELETON.length ? SKELETON_GAP : 0) <= room) {
    used += CHAT_SKELETON[first - 1].height + (first < CHAT_SKELETON.length ? SKELETON_GAP : 0);
    first -= 1;
  }
  return (
    <Animated.View
      pointerEvents="none"
      className="absolute inset-0 justify-end overflow-hidden"
      style={[{ gap: SKELETON_GAP, paddingTop: SKELETON_TOP, paddingBottom: SKELETON_BOTTOM }, fade]}
      onLayout={e => setRoom(e.nativeEvent.layout.height)}
    >
      {CHAT_SKELETON.map((bubble, i) => (i >= first ? <SkeletonBubble key={i} index={i} {...bubble} /> : null))}
    </Animated.View>
  );
}

function SkeletonBubble({ index, side, width, height }: { index: number; side: 'tutor' | 'user'; width: `${number}%`; height: number }) {
  const pulse = useSharedValue(0.45);
  useAlive('pulses');
  useEffect(() => {
    const half = { duration: CHAT_SKELETON_PULSE.cycle / 2, easing: Easing.inOut(Easing.quad) };
    pulse.value = withDelay(index * CHAT_SKELETON_PULSE.stagger, withRepeat(withTiming(1, half), -1, true));
    return () => cancelAnimation(pulse);
  }, [index, pulse]);
  const style = useAnimatedStyle(() => ({ opacity: pulse.value }));
  const tutor = side === 'tutor';
  return (
    <Animated.View
      className={tutor ? 'self-end bg-surface-3' : 'self-start bg-surface-2'}
      style={[{ width, height }, tutor ? ANSWER_SHAPE : USER_SHAPE, style]}
    />
  );
}
