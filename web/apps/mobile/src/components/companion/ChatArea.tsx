import { memo, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { PanelWidth, usePanelListScroll } from './panelScroll';
import { ActivityIndicator, FlatList, Image, Pressable, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { getCurrentBookDirection } from '@edu-ai/core/api/books';
import type { FeedBlock } from '@edu-ai/core/hooks/useConversationFeed';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import type { SpeechProgress } from '@edu-ai/core/lib/captionTiming';
import type { BoardData } from '@edu-ai/core/types/book';
import { useCompanion, type PendingMessage } from '../../companion/CompanionProvider';
import { getAppLang } from '../../lib/appLanguage';
import { requireConnection } from '../../lib/connection';
import { hasOverlinedDigits, looksLikeHtml } from '@edu-ai/core/lib/richText';
import { plainText } from '../../lib/itemLine';
import { HtmlView, WebViewsWait } from '../HtmlView';
import { motion } from '../../lib/motion';
import { useThemeColors } from '../../lib/theme';
import { Button } from '../ui/button';
import { BoardView } from './BoardView';
import { CaptionWords } from './CaptionWords';
import { COMPANION_COPY } from './copy';
import { ImageViewer } from './ImageViewer';
import { MicIcon, PlayIcon } from './icons';

// A step of an answer as the chat shows it: its lines (each in its own
// language), its board, and whether it opens in the step view (saved, with a
// board: the web's steps open from their board only).
type ChatStep = { key: string; lines: { text: string; lang?: 'ar' | 'en' }[]; board?: BoardData; dir?: 'rtl' | 'ltr'; playable: boolean };
type Bubble =
  | { kind: 'user'; key: string; text?: string; voice?: boolean; image?: string }
  | { kind: 'answer'; key: string; steps: ChatStep[]; options?: string[] };

// The chat's blocks from core's feed (the web's ConversationHistory's):
// the user's messages, and between them the companion's answers, all the
// steps between two of the user's messages in one bubble, the options an
// answer ended on at its end; then the user's messages not saved yet.
function bubblesOf(blocks: FeedBlock[], pending: PendingMessage[]): Bubble[] {
  const bubbles: Bubble[] = blocks.map((block): Bubble => {
    if (block.kind === 'user') {
      const { entry } = block;
      return { kind: 'user', key: entry.key, text: entry.text, voice: entry.source === 'audio', image: entry.image?.url };
    }
    return {
      kind: 'answer',
      key: block.key,
      steps: block.steps.map(step => ({
        key: step.key,
        lines: step.lines?.length ? step.lines : step.text ? [{ text: step.text, lang: step.lang }] : [],
        board: step.board,
        dir: step.lang === 'en' ? 'ltr' : 'rtl',
        // As the web's: a step opens (the step view) from its board only.
        playable: !!step.board,
      })),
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
// A bubble by what it says, so its saved copy replacing the live one (a new
// key) doesn't come in again.
const signature = (bubble: Bubble) =>
  bubble.kind === 'user' ? `u:${bubble.text ?? bubble.image ?? 'voice'}` : `a:${bubble.steps[0]?.lines[0]?.text ?? bubble.steps[0]?.key ?? ''}`;

// Its own corner small, at the bubble's side (the web's: the user's at its
// end, the companion's at its start, both at the bottom); the H mock's sides
// and colours.
const USER_SHAPE = { borderRadius: 16, borderBottomStartRadius: 4 };
const ANSWER_SHAPE = { borderRadius: 16, borderBottomEndRadius: 4 };

// The conversation (look H's HPanelConv, laid out as the web's
// ConversationHistory): the user's messages in ink at the start; between
// them the companion's answer at the end, one bubble for all its steps,
// each step a section of it (a hairline between them): its board first
// (60% of the bubble's width, 16:10, a tap opening the step) and its lines,
// each on its own, in its own direction; the options it ended on as its last
// section, each in full (the conversation's last ones answer it, earlier
// ones faded). The saved conversation, then what's live and not saved yet.
// A conversation opened shows once its height has been still this long.
const SETTLED_AFTER_MS = 120;
// After a drag or a coast, how long still before the list counts as stopped.
const SCROLL_STOPPED_MS = 150;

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
  const scroll = useRef<FlatList<Bubble>>(null);
  const { feed } = companion;
  const loading = feed.load.status === 'loading';
  const placeholder = useLoadingPlaceholder(loading) !== 'hidden';

  // Every step in order, for the step view (Previous, Next).
  const openStep = (key: string) => {
    const step = feed.steps.find(other => other.key === key);
    if (step) companion.openStep(step);
  };
  const allBubbles = bubblesOf(feed.blocks, companion.pending);
  const bubbles = allBubbles;
  const lastBubble = bubbles[bubbles.length - 1];
  // The images sent, for the viewer (oldest first).
  const images = allBubbles.flatMap(b => (b.kind === 'user' && b.image ? [{ key: b.key, url: b.image }] : []));
  const [viewer, setViewer] = useState<number>();
  const lastImageKey = images[images.length - 1]?.key;
  // A board's thumbnail: 60% of the bubble (the panel's width), 16:10.
  const boardWidth = Math.round((width - 34 - 28) * 0.6);
  // The widest a bubble's text gets (85% / 88% of the area, less its padding;
  // the companion's past its margin), for what's drawn as HTML.
  const userTextWidth = Math.round((width - 34) * 0.85) - 24;
  const answerTextWidth = Math.min(Math.round((width - 34) * 0.88), width - 34 - 28) - 24;
  // Stable, for the memoised bubbles (the latest of what they act on).
  const latest = useRef({ openStep, images, companion });
  latest.current = { openStep, images, companion };
  const onOpenStep = useCallback((key: string) => latest.current.openStep(key), []);
  const onImage = useCallback((key: string) => setViewer(latest.current.images.findIndex(image => image.key === key)), []);
  const onChoose = useCallback((option: string) => {
    if (requireConnection()) latest.current.companion.ask(option);
  }, []);

  // What's shown already: what's there as it opens just shows; what's added
  // while it shows rises in.
  const seen = useRef<Set<string> | undefined>(undefined);
  const firstShow = !seen.current && !placeholder && !loading;
  const isNew = (bubble: Bubble) => !!seen.current && !seen.current.has(signature(bubble));
  // Another conversation opened: it just shows too.
  // Another conversation opened (from the list): its messages hidden until
  // they're in and their height has stopped changing (each with maths or a
  // drawing measures itself a moment later, and the list kept going to its
  // end each time: the messages jumped up and down), then faded in once, at
  // its end (CLAUDE.md: content after a wait fades in once).
  const shown = useSharedValue(1);
  const settling = useRef(false);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const settleSoon = () => {
    if (!settling.current || feed.load.status !== 'ready') return;
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      settling.current = false;
      shown.value = withTiming(1, { duration: motion.quick, easing: motion.enter });
    }, SETTLED_AFTER_MS);
  };
  useEffect(() => () => clearTimeout(settleTimer.current), []);
  // In (its height may not change at all), and never hidden past a second.
  const loadStatus = feed.load.status;
  useEffect(() => {
    if (!settling.current || loadStatus !== 'ready') return;
    settleSoon();
    const cap = setTimeout(() => {
      if (!settling.current) return;
      settling.current = false;
      shown.value = withTiming(1, { duration: motion.quick, easing: motion.enter });
    }, 1000);
    return () => clearTimeout(cap);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadStatus, companion.conversationUid]);
  const fadeIn = useAnimatedStyle(() => ({ opacity: shown.value }));
  const shownUid = useRef(companion.conversationUid);
  if (shownUid.current !== companion.conversationUid) {
    // (Not one just started, which had nothing to show.)
    if (shownUid.current !== undefined) {
      settling.current = true;
      shown.value = 0;
    }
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
  const [scrolling, setScrolling] = useState(false);
  const stopTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const startScrolling = useCallback(() => {
    clearTimeout(stopTimer.current);
    setScrolling(true);
  }, []);
  const stopScrollingSoon = useCallback(() => {
    clearTimeout(stopTimer.current);
    stopTimer.current = setTimeout(() => setScrolling(false), SCROLL_STOPPED_MS);
  }, []);
  useEffect(() => () => clearTimeout(stopTimer.current), []);

  // Newest first, for the inverted list (its start at the bottom).
  const newestFirst = [...bubbles].reverse();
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
      <AnswerBubble
        bubble={bubble}
        isNew={isNew(bubble)}
        answerable={bubble === lastBubble}
        liveStepKey={bubble.steps.some(step => step.key === feed.playingKey) ? feed.playingKey : undefined}
        liveText={bubble.steps.some(step => step.key === feed.playingKey) ? companion.caption?.text : undefined}
        getProgress={companion.getSpeechProgress}
        onOpenStep={onOpenStep}
        onChoose={onChoose}
        boardWidth={boardWidth}
        textWidth={answerTextWidth}
      />
    );

  return (
    <View className="flex-1">
      {placeholder && (
        <View className="items-center py-6">
          <ActivityIndicator color={colors['text-muted']} />
        </View>
      )}
      {!placeholder && feed.load.status === 'error' && (
        <View className="items-center gap-3 py-4">
          <Text className="text-center font-body text-sm text-text-muted">{feed.load.message}</Text>
          <Button variant="tonal" onPress={feed.retry}>
            {t.tryAgain}
          </Button>
        </View>
      )}
      {!placeholder && feed.load.status === 'ready' && bubbles.length === 0 && <Text className="py-6 text-center font-body text-sm text-text-muted">{t.empty}</Text>}
      {/* Virtualised and inverted (a chat's): only the messages near what's
          in view are made, older ones as it's scrolled up (a conversation
          opened made all of its messages at once, its boards and maths:
          300–500ms in development); it starts at the newest, and a message
          coming in shows at the bottom by itself. */}
      <Animated.View style={fadeIn} className="flex-1">
        <WebViewsWait.Provider value={scrolling}>
        <FlatList
          {...listScroll}
          ref={scroll}
          inverted
          data={newestFirst}
          keyExtractor={bubble => bubble.key}
          renderItem={renderItem}
          initialNumToRender={8}
          maxToRenderPerBatch={6}
          windowSize={5}
          // Its web views (boards, maths) blank when clipped away on Android.
          removeClippedSubviews={false}
          // Inverted: its top padding is at the bottom.
          contentContainerStyle={{ gap: 8, paddingTop: 4, paddingBottom: 12 }}
          onContentSizeChange={(width, height) => {
            listScroll.onContentSizeChange(width, height);
            settleSoon();
          }}
          keyboardShouldPersistTaps="handled"
          onScrollBeginDrag={startScrolling}
          onScrollEndDrag={stopScrollingSoon}
          onMomentumScrollBegin={startScrolling}
          onMomentumScrollEnd={stopScrollingSoon}
        />
        </WebViewsWait.Provider>
      </Animated.View>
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
  const colors = useThemeColors();
  return (
    <Animated.View key={bubble.key} entering={isNew ? rise : undefined} className="max-w-[85%] gap-1.5 self-start bg-primary" style={[USER_SHAPE, { padding: bubble.image ? 4 : undefined, paddingHorizontal: bubble.image ? 4 : 12, paddingVertical: bubble.image ? 4 : 7 }]}>
      {!!bubble.image && (
        <Pressable accessibilityRole="imagebutton" accessibilityLabel={t.image} onPress={() => onImage(bubble.key)}>
          <Image source={{ uri: bubble.image }} style={{ width: 180, height: 135, borderRadius: 12 }} resizeMode="cover" resizeMethod="resize" />
          {uploading !== undefined && (
            <Text className="px-2 pt-1.5 font-body text-xs text-primary-foreground" style={{ fontVariant: ['tabular-nums'] }}>
              {t.uploading(Math.round(uploading * 100))}
            </Text>
          )}
        </Pressable>
      )}
      {bubble.text ? (
        looksLikeHtml(bubble.text) ? (
          // What they sent as written: an option they picked with its
          // maths or drawing (the web's UserText).
          <View style={{ paddingHorizontal: bubble.image ? 8 : 0, paddingBottom: bubble.image ? 4 : 0 }}>
            <HtmlView
              content={{ html: bubble.text, keepLines: true }}
              color={colors['primary-foreground']}
              fontSize={14.5}
              lineHeight={22}
              fitWidth={textWidth}
              fallback={<Text className="font-body text-[14.5px] leading-[22px] text-primary-foreground">{plainText(bubble.text)}</Text>}
              loading={<Text className="font-body text-[14.5px] leading-[22px] text-primary-foreground">{plainText(bubble.text)}</Text>}
            />
          </View>
        ) : (
          <Text className="font-body text-[14.5px] leading-[22px] text-primary-foreground" style={{ writingDirection: textDirection(bubble.text), paddingHorizontal: bubble.image ? 8 : 0, paddingBottom: bubble.image ? 4 : 0 }}>
            {bubble.text}
          </Text>
        )
      ) : (
        !bubble.image && (
          <View className="flex-row items-center gap-1.5">
            <MicIcon color={colors['primary-foreground']} size={14} />
            <Text className="font-body text-[14.5px] text-primary-foreground">{t.voiceQuestion}</Text>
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
const AnswerBubble = memo(function AnswerBubble({ bubble, isNew, answerable, liveStepKey, liveText, getProgress, onOpenStep, onChoose, boardWidth, textWidth }: {
  bubble: Extract<Bubble, { kind: 'answer' }>;
  isNew: boolean;
  answerable: boolean;
  liveStepKey?: string;
  liveText?: string;
  getProgress: () => SpeechProgress | undefined;
  onOpenStep: (key: string) => void;
  onChoose: (option: string) => void;
  boardWidth: number;
  textWidth: number;
}) {
  const t = COMPANION_COPY[getAppLang()];
  const colors = useThemeColors();
  return (
    <Animated.View
      key={bubble.key}
      entering={isNew ? rise : undefined}
      className={`overflow-hidden bg-surface-2 ${bubble.steps.some(s => s.board) ? 'self-stretch' : 'max-w-[88%] self-end'}`}
      // A margin on the user's side, wide with a board too, so it reads
      // as the companion's (not the panel's whole width).
      style={[ANSWER_SHAPE, { marginStart: 28 }]}
    >
      {bubble.steps.map((step, i) => (
        <Pressable
          key={step.key}
          accessibilityRole={step.playable ? 'button' : undefined}
          disabled={!step.playable}
          onPress={() => onOpenStep(step.key)}
          className={`gap-2 px-3 py-2 ${i > 0 ? 'border-t border-black/10' : ''} ${step.playable ? 'active:bg-black/5' : ''}`}
        >
          {/* The board first, at 60%, centred (the web's on a phone);
              a tap on it, or the section, opens the step. */}
          {!!step.board && (
            <View pointerEvents="none" className="self-center overflow-hidden rounded-[10px] border border-border bg-white" style={{ width: boardWidth, height: Math.round((boardWidth * 5) / 8) }}>
              <ChatBoard board={step.board} dir={step.dir ?? getCurrentBookDirection() ?? 'rtl'} height={Math.round((boardWidth * 5) / 8) - 2} unsupportedText={t.boardUnsupported} />
              <View className="absolute bottom-1.5 start-1.5 size-6.5 items-center justify-center rounded-full" style={{ backgroundColor: 'rgba(18,20,28,0.75)' }}>
                <PlayIcon color="#FFFFFF" />
              </View>
            </View>
          )}
          {step.lines.map((line, j) => {
            const text = looksLikeHtml(line.text) ? plainText(line.text) : line.text;
            // (The line the live answer is speaking, on its step: the feed's.)
            const live = step.key === liveStepKey && line.text === liveText;
            // Each line on its own, in its own direction; the line being
            // said has its words marked as they're said.
            const dir = line.lang === 'en' ? 'ltr' : line.lang === 'ar' ? 'rtl' : textDirection(text);
            return live ? (
              <CaptionWords key={j} text={text} getProgress={getProgress} className="font-body text-[14.5px] leading-6 text-text" />
            ) : hasOverlinedDigits(text) ? (
              // A repeating decimal in the text (٣,٨̅): as MathML, as the
              // web's MathText (no font draws the mark over Arabic digits).
              <HtmlView
                key={j}
                content={{ text, rtl: dir === 'rtl' }}
                color={colors.text}
                fontSize={14.5}
                lineHeight={24}
                dir={dir}
                fitWidth={textWidth}
                fallback={<Text className="font-body text-[14.5px] leading-6 text-text">{text}</Text>}
                loading={<Text className="font-body text-[14.5px] leading-6 text-text">{text}</Text>}
              />
            ) : (
              <Text key={j} className="font-body text-[14.5px] leading-6 text-text" style={{ writingDirection: dir }}>
                {text}
              </Text>
            );
          })}
        </Pressable>
      ))}
      {!!bubble.options?.length && (
        // Each a solid card on the bubble with a firm hairline edge (TabletReader's
        // options), in either theme; a press tints it.
        <View className={`gap-1.5 px-3 pb-2.5 pt-2 ${bubble.steps.length ? 'border-t border-border' : ''}`}>
          {bubble.options.map(option => {
            const text = looksLikeHtml(option) ? plainText(option) : option;
            return (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityState={{ disabled: !answerable }}
                disabled={!answerable}
                // Sent as written, HTML and all (the web's).
                onPress={() => onChoose(option)}
                className={`rounded-xl border border-border-strong bg-surface px-3 py-[9px] ${answerable ? 'active:scale-[0.98] active:bg-surface-3' : 'opacity-60'}`}
              >
                {looksLikeHtml(option) ? (
                  <HtmlView
                    content={{ html: option }}
                    color={colors.text}
                    fontSize={14.5}
                    lineHeight={22}
                    fontWeight={500}
                    fallback={<Text className="font-body-medium text-[14.5px] leading-[22px] text-text">{text}</Text>}
                    loading={<Text className="font-body-medium text-[14.5px] leading-[22px] text-text">{text}</Text>}
                  />
                ) : (
                  <Text className="font-body-medium text-[14.5px] leading-[22px] text-text" style={{ writingDirection: textDirection(text) }}>
                    {text}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>
      )}
    </Animated.View>
  );
}, (a, b) =>
  a.isNew === b.isNew && a.answerable === b.answerable && a.liveStepKey === b.liveStepKey && a.liveText === b.liveText &&
  a.boardWidth === b.boardWidth && a.textWidth === b.textWidth && a.getProgress === b.getProgress && a.onOpenStep === b.onOpenStep && a.onChoose === b.onChoose &&
  sameAnswer(a.bubble, b.bubble));

// Whether an answer shows the same: its steps' keys, lines and boards, and
// its options (boards by reference: the feed keeps them while unchanged).
function sameAnswer(a: Extract<Bubble, { kind: 'answer' }>, b: Extract<Bubble, { kind: 'answer' }>): boolean {
  if (a.key !== b.key || a.steps.length !== b.steps.length) return false;
  for (let i = 0; i < a.steps.length; i++) {
    const x = a.steps[i];
    const y = b.steps[i];
    if (x.key !== y.key || x.board !== y.board || x.dir !== y.dir || x.lines.length !== y.lines.length) return false;
    for (let j = 0; j < x.lines.length; j++) if (x.lines[j].text !== y.lines[j].text || x.lines[j].lang !== y.lines[j].lang) return false;
  }
  return (a.options ?? []).join('\u0000') === (b.options ?? []).join('\u0000');
}

// A step's board in the chat (the board page's web view): made only once the
// list isn't scrolling (WebViewsWait), its white card alone till then, and
// kept once made.
function ChatBoard(props: Parameters<typeof BoardView>[0]) {
  const wait = useContext(WebViewsWait);
  const [made, setMade] = useState(!wait);
  useEffect(() => {
    if (!wait) setMade(true);
  }, [wait]);
  return made ? <BoardView {...props} /> : null;
}
