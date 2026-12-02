import { useEffect, useRef, useState, type ReactElement } from 'react';
import { GestureDetector, type Gesture } from 'react-native-gesture-handler';

type NativeGesture = ReturnType<typeof Gesture.Native>;
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { ActivityIndicator, Pressable, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { Text } from '../ui/text';
import { analyzePage, usePageAnalysis } from '@edu-ai/core/api/pageAnalysis';
import { getCurrentBookUid, getCurrentPage, getCurrentPageIndex, goToPageIndex } from '@edu-ai/core/api/books';
import { pageTopicGroups, type PageKnowledge } from '@edu-ai/core/api/knowledge';
import { topicPages } from '@edu-ai/core/api/bookDetails';
import { messageForCode } from '@edu-ai/core/api/rest/apiError';
import type { AppLang } from '@edu-ai/core/lang';
import { BOOK_WORDS } from '@edu-ai/core/lib/bookWords';
import { useItemsView } from '@edu-ai/core/lib/itemsView';
import { setKnowledgeCardOpen } from '@edu-ai/core/lib/knowledgeCard';
import { KNOWLEDGE_WORDS, SAILOR_ANALYSE_WORDS } from '@edu-ai/core/lib/knowledgeWords';
import { topicLabel, topicSummary } from '@edu-ai/core/lib/learningNames';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { useViewContext } from '@edu-ai/core/lib/viewContext';
import { getAppLang } from '../../lib/appLanguage';
import { useSailorColors, useSailorTheme, useThemeColors } from '../../lib/theme';
import { useSailorShadows } from '../../lib/sailor';
import { GemIcon } from '../learning/GemIcon';
import { ItemSummaryCard } from '../learning/ItemSummaryCard';
import { ItemTile } from '../learning/ItemTile';
import { Button } from '../ui/button';
import { COMPANION_COPY } from './copy';
import { BackIcon, CloseIcon, GridIcon, RowsIcon } from './icons';
import { textDirStyle } from '../../lib/textDir';

// The reader's knowledge (the web's docked sheet and the side column's
// upper half; docs/reader.md): its title, and on its line the detailed /
// brief toggle; under it where the page is (its sub-section, else section),
// or, an item open, Back and the item's topic; then the section's items
// under their topics (each topic's summary under its name, then its pages:
// the open one marked, the others turning the reader there), detailed (each
// item open, a card: the default) or brief (tiles, two across; a tile opens
// its item here, in place of the list). A page not analysed yet: the offer
// to analyse it. Laid out as the book reads, its text in the book's
// language. `active`: showing (its items loaded again as it opens).
export function KnowledgeContent({ knowledge, bookDir, active, bottomRoom = 0, fit = false, scrollGesture, scrollY, cardTone, onClose }: {
  knowledge: PageKnowledge | undefined;
  bookDir: 'rtl' | 'ltr' | undefined;
  active: boolean;
  // Room kept under its content (what lies over its bottom: the panel's icons).
  bottomRoom?: number;
  // As tall as its content, up to its container's most (the docked sheet);
  // else it fills its container (the side column's half).
  fit?: boolean;
  // The docked sheet's swipe to close from its content (CompanionPanel): the
  // list's scroll as a gesture it works beside, and how far it's scrolled
  // (a drag down closes only from the top).
  scrollGesture?: NativeGesture;
  scrollY?: SharedValue<number>;
  // The cards' fill on a tinted sheet (the docked sheet's, panel open).
  cardTone?: string;
  // Its × at its header's end (the docked sheet's).
  onClose?: () => void;
}) {
  const lang = getAppLang();
  const t = KNOWLEDGE_WORDS[lang];
  const colors = useThemeColors();
  // The items' language: the book's (by its direction), else the app's.
  const itemLang: AppLang = bookDir === 'ltr' ? 'en' : bookDir === 'rtl' ? 'ar' : lang;
  const [view, setView] = useItemsView();
  const inSection = !!knowledge?.sectionTitle;

  // A tile's item open on its own (Back in the head): the list's scroll kept
  // for the way back. Closed with another page, or in detailed.
  const pageIndex = getCurrentPageIndex();
  const at = `${getCurrentBookUid()}:${pageIndex}`;
  const [opened, setOpened] = useState<{ uid: string; at: string }>();
  const openItem = opened?.at === at && view === 'tiles' ? knowledge?.items.find(item => item.uid === opened.uid) : undefined;
  // What the learner's looking at (core's viewContext).
  useViewContext({ knowledgeItemUid: active ? openItem?.uid : undefined });
  const scroll = useRef<ScrollViewInstance>(null);
  const listY = useRef(0);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (openItem) scroll.current?.scrollTo({ y: 0, animated: false });
    else if (wasOpen.current) scroll.current?.scrollTo({ y: listY.current, animated: false });
    wasOpen.current = !!openItem;
  }, [openItem]);

  const refresh = knowledge?.refresh;
  useEffect(() => {
    if (active) refresh?.();
    // Only as it opens, not each time the data comes back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const words = BOOK_WORDS[lang];
  const next = view === 'summary' ? 'tiles' : 'summary';
  const openTopic = openItem?.topicUid ? knowledge?.topics.get(openItem.topicUid) : undefined;
  const headTitle = openTopic ? topicLabel(openTopic, itemLang) : knowledge?.placeTitle || t.onWhat(inSection);
  // Explained: the sheet steps aside for the answer (the panel shows it).
  const onExplained = () => setKnowledgeCardOpen(false);
  // (its content scrolled under its head: the line under it)
  const scrolled = useSharedValue(false);
  const headLine = useAnimatedStyle(() => ({ opacity: withTiming(scrolled.value ? 1 : 0, { duration: 150 }) }));

  return (
    <View style={fit ? { flexShrink: 1 } : { flex: 1 }}>
      {/* Docked, close under its grabber strip (12 above read as a wide gap); beside the page, its own room. Docked,
          compact (2026-11-26, the user's call: it took room): the title 15, its buttons 32 (their touch 40). */}
      <View className={`flex-row items-center gap-2 pe-3 ps-[18px] ${fit ? 'pb-1' : 'pt-3'}`}>
        <Text accessibilityRole="header" className={`flex-1 font-title text-text ${fit ? 'text-[15px] leading-6' : 'text-[18px] leading-7'}`}>
          {t.title(inSection)}
        </Text>
        {!openItem && knowledge && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={next === 'tiles' ? words.viewTiles : words.viewSummary}
            onPress={() => setView(next)}
            hitSlop={fit ? 4 : undefined}
            className={`${fit ? 'size-8' : 'size-10'} items-center justify-center rounded-full active:scale-97`}
          >
            {next === 'tiles' ? <GridIcon color={colors.text} /> : <RowsIcon color={colors.text} />}
          </Pressable>
        )}
        {onClose && (
          // (A sheet's own ×, the web's: a round on the surface's second tone,
          // the icon muted; on the tint, the cards' fill.)
          <Pressable accessibilityRole="button" accessibilityLabel={t.close} onPress={onClose} hitSlop={fit ? 4 : 2} className={`${fit ? 'size-8' : 'size-10'} items-center justify-center rounded-full bg-surface-2 active:scale-97`} style={cardTone ? { backgroundColor: cardTone } : undefined}>
            <CloseIcon color={colors['text-muted']} />
          </Pressable>
        )}
      </View>
      {/* An item open: Back and its topic's name. (The section's name under
          the title is gone, the user's call, 2026-11-14; the web's too.) */}
      {knowledge && openItem && (
        <View className={`${fit ? 'min-h-8' : 'min-h-9'} flex-row items-center gap-1 px-[18px]`}>
          {openItem && (
            <Pressable accessibilityRole="button" accessibilityLabel={t.back} onPress={() => setOpened(undefined)} hitSlop={fit ? 6 : 4} className={`-ms-2 ${fit ? 'size-8' : 'size-9'} items-center justify-center rounded-full active:scale-97`}>
              <BackIcon color={colors.text} rtl={lang === 'ar'} size={18} />
            </Pressable>
          )}
          <Text numberOfLines={1} className="flex-1 font-body-semibold text-[14px] text-text" style={textDirStyle(textDirection(headTitle))}>
            {headTitle}
          </Text>
        </View>
      )}
      {/* The line under its head, only while its content is scrolled under it (2026-11-26, the user: as the panel's
          lists'; H's and Sailor's alike). */}
      <Animated.View pointerEvents="none" className="h-px bg-surface-3" style={headLine} />
      <MaybeDetector gesture={scrollGesture}>
      <ScrollView
        ref={scroll}
        style={fit ? { flexGrow: 0, flexShrink: 1 } : { flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 4, paddingBottom: 20 + bottomRoom }}
        // (No bounce at the top while a drag down there moves the sheet.)
        bounces={!scrollGesture}
        onScroll={event => {
          const y = event.nativeEvent.contentOffset.y;
          if (scrollY) scrollY.value = y;
          scrolled.value = y > 1;
          if (!openItem) listY.current = y;
        }}
        scrollEventThrottle={scrollGesture ? 16 : 64}
      >
        {!knowledge ? (
          <Empty />
        ) : openItem ? (
          <View style={{ direction: bookDir }}>
            <ItemSummaryCard item={openItem} lang={itemLang} onExplained={onExplained} tone={cardTone} />
          </View>
        ) : (
          pageTopicGroups(knowledge.items, knowledge.topics, knowledge.topicOrder).map((group, g) => {
            const summary = topicSummary(group.topic, itemLang);
            const pages = topicPages(group.items, knowledge.pageLabel ?? (index => String(index + 1)));
            return (
              <View key={group.topic?.uid ?? ''} className={g > 0 ? 'mt-2 border-t border-surface-3 pt-4' : ''} style={{ direction: bookDir }}>
                <Text className="mb-1 font-body-semibold text-12 tracking-wide text-text-muted">{topicLabel(group.topic, itemLang)}</Text>
                {!!summary && (
                  <Text className="mb-2.5 mt-0.5 font-body text-[15.5px] text-text" style={{ lineHeight: 27, ...textDirStyle(textDirection(summary)) }}>
                    {summary}
                  </Text>
                )}
                {pages.length > 0 && (
                  <View className="mb-2 flex-row flex-wrap gap-1.5">
                    {pages.map(page =>
                      page.pageIndex === pageIndex ? (
                        <View key={page.pageIndex} accessibilityRole="text" className="h-7 justify-center rounded-full bg-primary px-2.5">
                          <Text className="font-body-semibold text-12h text-primary-foreground" style={{ fontVariant: ['tabular-nums'] }}>
                            {t.page(page.label)} · {t.here}
                          </Text>
                        </View>
                      ) : (
                        <Pressable
                          key={page.pageIndex}
                          accessibilityRole="button"
                          accessibilityLabel={t.goToPage(page.label)}
                          onPress={() => goToPageIndex(page.pageIndex)}
                          className="h-7 justify-center rounded-full bg-surface-2 px-2.5 active:scale-97"
                        >
                          <Text className="font-body-semibold text-12h text-text" style={{ fontVariant: ['tabular-nums'] }}>
                            {t.page(page.label)}
                          </Text>
                        </Pressable>
                      ),
                    )}
                  </View>
                )}
                {view === 'summary' ? (
                  <View className="gap-3 pb-1 pt-1.5">
                    {group.items.map(item => (
                      <ItemSummaryCard key={item.uid} item={item} lang={itemLang} onExplained={onExplained} tone={cardTone} />
                    ))}
                  </View>
                ) : (
                  // Two across, the tiles of a row as tall as the tallest.
                  <View className="flex-row flex-wrap justify-between gap-y-2 pb-1 pt-1.5">
                    {group.items.map(item => (
                      <View key={item.uid} style={{ width: '48.8%' }}>
                        <ItemTile item={item} lang={itemLang} onOpen={() => setOpened({ uid: item.uid, at })} tone={cardTone} />
                      </View>
                    ))}
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>
      </MaybeDetector>
    </View>
  );
}

// No items: a page not analysed yet offers to analyse it (docs/knowledge.md,
// Analyse a page: core's pageAnalysis), its progress shown as it runs (a
// spinner, without flicker); a failure or LOCKED with Try again. Else, what
// goes here.
function Empty() {
  const lang = getAppLang();
  const t = COMPANION_COPY[lang];
  const colors = useThemeColors();
  const page = getCurrentPage();
  const state = usePageAnalysis(page?.uid);
  const working = state.status === 'starting' || state.status === 'running';
  const spinner = useLoadingPlaceholder(working) !== 'hidden';
  const sailor = useSailorTheme(), shadows = useSailorShadows();
  if (!page || (page.analysisTaskUid && state.status === 'idle')) {
    return <Text className="px-2 py-6 text-center font-body text-sm text-text-muted">{t.knowledgeEmpty}</Text>;
  }
  const text = working || spinner
    ? t.analyzing
    : state.status === 'completed'
      ? t.finding
      : state.status === 'failed'
        ? t.analysisFailed
        : state.status === 'locked'
          ? messageForCode('LOCKED', lang)
          : state.status === 'error'
            ? messageForCode(state.code, lang, state.description)
            : t.notAnalysed;
  const again = state.status === 'failed' || state.status === 'locked' || state.status === 'error';
  const start = () => {
    const bookUid = getCurrentBookUid();
    const pageIndex = getCurrentPageIndex();
    if (bookUid && pageIndex !== undefined) void analyzePage({ pageUid: page.uid, pageIndex, bookUid });
  };
  if (sailor) {
    // The kids' theme (the canvas's "Sailor · docked sheet"; the web's): the empty gem on a white raised tile, what it
    // is in two lines, the button; while it works, the sea's bar going in place of the spinner.
    const busy = working || spinner;
    const w = SAILOR_ANALYSE_WORDS[lang];
    const [title, line]: [string, string | undefined] = busy ? w.working : state.status === 'idle' ? w.idle : [text, undefined];
    return (
      <View className="items-center gap-2.5 px-4 pb-5 pt-3" accessibilityLiveRegion="polite">
        <View className="size-[72px] items-center justify-center rounded-[22px] bg-surface" style={{ boxShadow: shadows.float }}>
          <GemIcon size={36} fill="empty" ink={colors['text-faint'] ?? colors['text-muted']} />
        </View>
        <Text className="text-center font-body-semibold text-[17px] text-text">{title}</Text>
        {line && <Text className="text-center font-body text-[15px] text-text-muted">{line}</Text>}
        {!busy && state.status !== 'completed' && (
          <Pressable accessibilityRole="button" onPress={start} className="mt-1 h-12 items-center justify-center rounded-[18px] bg-primary px-5 active:scale-97">
            <Text className="font-body-semibold text-[16px] text-primary-foreground">{again ? t.tryAgain : t.analyze}</Text>
          </Pressable>
        )}
        {(busy || state.status === 'completed') && <SeaBar />}
      </View>
    );
  }
  return (
    <View className="items-center gap-3 px-4 py-6" accessibilityLiveRegion="polite">
      {spinner && <ActivityIndicator color={colors['text-muted']} />}
      <Text className="text-center font-body text-sm leading-6 text-text-muted">{text}</Text>
      {!working && !spinner && state.status !== 'completed' && (
        <Button variant="tonal" onPress={start}>
          {again ? t.tryAgain : t.analyze}
        </Button>
      )}
    </View>
  );
}

// The kids' theme's analysing bar: the sea's colour sliding across a white track (still with reduced motion).
function SeaBar() {
  const reduced = useReducedMotion();
  const sea = useSailorColors().world.sea;
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);
  useEffect(() => {
    if (reduced || !width) return;
    x.value = 0;
    x.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.ease) }), -1);
    return () => cancelAnimation(x);
  }, [reduced, width, x]);
  const go = useAnimatedStyle(() => ({ transform: [{ translateX: (x.value * 1.4 - 0.4) * width }] }));
  return (
    <View className="mt-1 h-2 w-[220px] max-w-full overflow-hidden rounded-full bg-surface" style={{ direction: 'ltr' }} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      <Animated.View className="h-2 rounded-full" style={[{ width: '40%', backgroundColor: sea }, reduced ? null : go]} />
    </View>
  );
}

// Its list in a gesture detector when one's given (the docked sheet's).
function MaybeDetector({ gesture, children }: { gesture?: NativeGesture; children: ReactElement }) {
  return gesture ? <GestureDetector gesture={gesture}>{children}</GestureDetector> : children;
}
