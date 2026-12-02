import { tapWasTaken } from '../../lib/tapGuard';
import { requestGlare } from '@edu-ai/core/lib/partsGlare';
import { DECK_H, deckBottomOf } from '../../lib/deck';
import { Profiler, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, I18nManager, Image, useWindowDimensions, View } from 'react-native';
import { Text } from '../../components/ui/text';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PageM } from '@edu-ai/core/domain';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { clarifyPart, type PartAction } from '@edu-ai/core/api/books';
import { ApiError } from '@edu-ai/core/api/rest/apiError';
import { useOpenBook } from '@edu-ai/core/hooks/useOpenBook';
import { sectionAt, sectionLabel, sectionStarts, sortedSections } from '@edu-ai/core/lib/bookSections';
import { bookDirection, bookUi } from '@edu-ai/core/lib/bookDirection';
import { createMarksFollower } from '@edu-ai/core/lib/marksFollower';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { PageStrip, type PageStripHandle } from '../../components/reader/PageStrip';
import { PageScrubber, READER_HEADER_HEIGHT, ReaderHeader } from '../../components/reader/ReaderHeader';
import { READER_WORDS } from '@edu-ai/core/lib/readerWords';
import { useScreenLayout } from '../../lib/layout';
import { KnowledgeGemButton } from '../../components/reader/KnowledgeGemButton';
import { useTopicOpening, useTopicStart } from '@edu-ai/core/hooks/useTopicOpening';
import { useHiddenNavigationBar } from '../../hooks/useHiddenNavigationBar';
import { setReaderSheet, updateReaderSheetBook } from '../../lib/readerSheet';
import { fitPage, ReaderPage } from '../../components/reader/ReaderPage';
import type { StripBox } from '../../components/reader/PageStrip';
import { Notice } from '../../components/ui/notice';
import { useCompanionPick } from '../../companion/CompanionProvider';
import { getAppLang } from '../../lib/appLanguage';
import { requireConnection } from '../../lib/connection';
import { logSlowRender, markJs } from '../../lib/jsStalls';
import { useThemeColors, useAppScheme } from '../../lib/theme';
import { SIDE_COLUMN, SIDE_GAP } from '../../lib/layout';

const COPY = {
  ar: {
    page: (label: string, n: number) => `صفحة ${label} من ${n}`,
    noPages: 'لا توجد صفحات في هذا الكتاب بعد.',
    pageFailed: 'تعذّر تحميل الصفحة',
    retry: 'حاول مرة أخرى',
    back: 'رجوع',
    more: 'الأقسام والصفحات',
  },
  en: {
    page: (label: string, n: number) => `Page ${label} of ${n}`,
    noPages: 'This book has no pages yet.',
    pageFailed: 'Couldn’t load this page',
    retry: 'Try again',
    back: 'Back',
    more: 'Sections and pages',
  },
} as const;

// Pages to load ahead of and behind the one shown.
const PRELOAD_PAGES = 2;

// The reader (docs/reader.md; docs/mobile.md, Reader): the book's pages side
// by side (PageStrip), a swipe turning the page in the book's own direction
// (an Arabic book from right to left, an English one from left to right,
// whatever the app's language). `at`: the page to open at, as a position (0-based).
const HIDDEN_HEADER = { headerShown: false } as const;
// The spotlight's zoom (as the web's header button; when it zooms back out
// is core's marks follower).
const SPOTLIGHT_SCALE = 1.5;
// The header's zoom.
const ZOOM_SCALE = 1.6;

export default function BookReader() {
  const { uid, at, topic } = useLocalSearchParams<{ uid: string; at?: string; topic?: string }>();
  const colors = useThemeColors();
  const dark = useAppScheme() === 'dark';
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  // The book and its page (core's useOpenBook, the web's BookProvider's):
  // loaded, followed while it's processed, the companion told what's open,
  // and what the server can do here (turn the page: the strip scrolls to it;
  // a page's analysis running and done).
  const strip = useRef<PageStripHandle>(null);
  // `topic` (a topic's link: core's useTopicOpening, the web's `?topic=`):
  // opens at the first page one of its items is on, once the learner's items
  // are in (waiting for them a moment), the knowledge's docked sheet open.
  // Each time it comes (a topic picked with the reader open too): again.
  const [openedAtTopic] = useState(topic);
  const topicOpening = useTopicOpening(uid, openedAtTopic);
  const [topicStart, setTopicStart] = useState<{ uid: string; n: number }>();
  const [topicSeen, setTopicSeen] = useState<string | undefined>();
  if (topic !== topicSeen) {
    setTopicSeen(topic);
    if (topic) setTopicStart(was => ({ uid: topic, n: (was?.n ?? 0) + 1 }));
  }
  const open = useOpenBook(topicOpening.waiting ? undefined : uid, {
    startAt: at !== undefined ? Number(at) || 0 : topicOpening.startAt,
    goTo: target => strip.current?.goTo(target),
  });
  const { book, loading, reload, analyzingPages: analyzing, analysisRevisions } = open;
  // The reader's own words and its header's layout in the book's language
  // and direction, else the app's (core's bookUi; the web's). The companion
  // keeps the app's.
  const ui = bookUi(book, getAppLang());
  const lang = ui.lang;
  const t = COPY[lang];
  // The index sheet, if open, follows the book as it loads again.
  useEffect(() => {
    if (book) updateReaderSheetBook(book);
  }, [book]);
  const error = useMemo(() => (open.loadError ? new ApiError(open.loadError.code, open.loadError.description) : undefined), [open.loadError]);
  const spinner = useLoadingPlaceholder(loading) !== 'hidden';

  const bookPages = useMemo(() => (book?.pages ?? []) as PageM[], [book?.pages]);
  // The page shown; the strip, mounted once the book is in, starts there.
  const position = open.currentPageIndex ?? 0;
  const setPosition = open.setCurrentPageIndex;

  // The neighbours' images, fetched ahead.
  useEffect(() => {
    const list = (book?.pages ?? []) as PageM[];
    for (let i = position - PRELOAD_PAGES; i <= position + PRELOAD_PAGES; i++) {
      if (i !== position && list[i]?.imageUrl) void Image.prefetch(list[i].imageUrl).catch(() => {});
    }
  }, [book?.pages, position]);

  // The pages' height: the room left under the native header, measured.
  const [pageHeight, setPageHeight] = useState(0);
  const current = bookPages[position];
  const rtl = !!book && bookDirection(book) === 'rtl';


  // The companion's panel is docked here, opening on its bar: the pages fit
  // in the room above it (kept while it's collapsed, so they don't change
  // size); its area, opened, lies over them, and the page moves up for what
  // the companion points at (`cover`).
  // Only what the reader needs (useCompanionPick): with all of it, the
  // reader and its pages re-rendered with every change while an answer played.
  const setDocked = useCompanionPick(c => c.setDocked);
  const openPanel = useCompanionPick(c => c.openPanel);
  // The page's room at the bottom: the collapsed deck's (no bar alone since
  // 2026-11-20; the open sheet covers the page, moving it: areaCover).
  const deckRoom = deckBottomOf(insets.bottom) + DECK_H + 12;
  const areaCover = useCompanionPick(c => c.areaCover);
  // A tablet turned sideways: the companion is a column beside the page
  // (TabletReader; its panel's `side`), the page in the room left, with its
  // gaps (and the screen's own insets at the sides, its navigation bar).
  const side = useCompanionPick(c => c.panel.side);
  const startInset = I18nManager.isRTL ? insets.right : insets.left;
  const endInset = I18nManager.isRTL ? insets.left : insets.right;
  const sideRoom = side ? SIDE_COLUMN + SIDE_GAP * 2 + endInset : 0;
  const width = side ? windowWidth - sideRoom - startInset : windowWidth;
  useEffect(() => {
    setDocked(true);
    return () => setDocked(false);
  }, [setDocked]);

  // Turning the page from here (the sections sheet).
  const goTo = useRef((target: number) => {});
  goTo.current = target => {
    if (target >= 0 && target < bookPages.length) strip.current?.goTo(target);
  };

  // Its own header (ReaderHeader), not the native one, always shown.
  // Android's navigation bar out of the way while reading.
  useHiddenNavigationBar();
  const sections = useMemo(() => sortedSections(book), [book]);
  const starts = useMemo(() => sectionStarts(book, sections), [book, sections]);
  const section = sectionAt(sections, starts, position);
  const subtitle = current
    ? [section && sectionLabel(section, sections.indexOf(section), lang), t.page(String(current.index ?? position + 1), bookPages.length)].filter(Boolean).join(' · ')
    : undefined;
  const openSections = () => {
    if (!book) return;
    setReaderSheet({
      book,
      position,
      goTo: target => goTo.current(target),
      // Theme and zoom in the sheet where the header has no room for them.
      zoom: wide ? undefined : { zoomed: zoomed, toggle: toggleZoom },
    });
    router.push('/book/sections');
  };

  // Zoom (the web's header button): onto the open page's top, or back out
  // (a pinch may have changed it: asked as it's tapped).
  const [zoomed, setZoomed] = useState(false);
  const toggleZoom = () => {
    const now = !!strip.current?.isZoomed();
    if (now) strip.current?.zoomTo(undefined, 1);
    else {
      const { width: w, height: h } = pageSize(position);
      strip.current?.zoomTo({ x: -w / 2, y: -h / 2, width: w, height: h * 0.3 }, ZOOM_SCALE);
    }
    setZoomed(!now);
  };
  // Room in the header for the theme toggle and zoom (a tablet); else they're in ⋯.
  const wide = useScreenLayout().tablet;

  // The web's rules (docs/reader.md: Keeping the laser and spotlight in
  // view; Phone: zooming in on the spotlight), in what's visible: between
  // the top and the panel's open area, if it's open (`cover`). The
  // spotlight zooms the page onto its part, centred, and out again a while
  // after it's gone, if it was what zoomed it; zoomed by the user, a new part
  // is still centred (always, even in view). The laser's words are brought
  // into view only when they aren't (word to word, the page stays), zoomed
  // or not. The panel's area opening or closing does the same for the marks
  // showing; with none, the page goes back as the area closes.
  const lastMarks = useRef<{ spotlight?: StripBox; laser?: StripBox }>({});
  // What to do as they move and as the room changes (core's marks follower,
  // the web's); the strip moves the page. Shown: the spotlight's part, else
  // the laser's words.
  const follower = useMemo(
    () =>
      createMarksFollower(
        {
          zoomed: () => !!strip.current?.isZoomed(),
          zoomOnto: () => strip.current?.zoomTo(lastMarks.current.spotlight, SPOTLIGHT_SCALE),
          zoomBack: () => strip.current?.zoomTo(undefined, 1),
          // Moved only if they aren't wholly in view (core's rule).
          show: () => {
            const box = lastMarks.current.spotlight ?? lastMarks.current.laser;
            if (box) strip.current?.keepInView(box);
          },
        },
        { zoomOnSpotlight: () => true },
      ),
    [],
  );
  useEffect(() => () => follower.dispose(), [follower]);
  const onMarks = useMemo(
    () => (marks: { spotlight?: StripBox; laser?: StripBox }) => {
      lastMarks.current = marks;
      const s = marks.spotlight;
      follower.marks(s ? `${Math.round(s.x)}:${Math.round(s.y)}:${Math.round(s.width)}:${Math.round(s.height)}` : null);
    },
    [follower],
  );
  // The panel's area opened or closed (the strip has moved the page with it):
  // the marks kept in view in the new room.
  const onCover = useMemo(
    () => () => {
      // (The page itself has moved with the area already: the strip.)
      follower.roomChanged();
    },
    [follower],
  );

  // A part's menu: ask the companion, and show its answer in the panel.
  const ask = useMemo(
    () => (partId: string, action: PartAction) => {
      if (!requireConnection()) return false;
      void clarifyPart(partId, action);
      openPanel('chat');
      return true;
    },
    [openPanel],
  );

  // The strip's own (stable, so it renders again only when they change).
  const onSettle = useCallback(
    (target: number) => {
      markJs(`page settled (${target})`);
      setPosition(target);
    },
    [setPosition],
  );
  // Back where the reader was opened from; opened with nothing behind it,
  // the book's page (the web's). A swipe in from the screen's edge too.
  const onEdgeBack = useCallback(() => (router.canGoBack() ? router.back() : router.replace({ pathname: '/books/[uid]', params: { uid } })), [uid]);
  const onPageTap = useCallback(() => {}, []);
  // A finger let go of the page (not a part's or its menu's tap): the open
  // page's parts glare once it's still (core's partsGlare).
  const onPageRelease = useCallback(() => {
    if (!tapWasTaken()) requestGlare();
  }, []);
  // Pages without their size: their images' own, as they load (fitPage).
  const [naturals, setNaturals] = useState<Record<string, { w: number; h: number }>>({});
  const onNaturalSize = useCallback((pageUid: string, size: { w: number; h: number }) => {
    setNaturals(current => (current[pageUid]?.w === size.w && current[pageUid]?.h === size.h ? current : { ...current, [pageUid]: size }));
  }, []);
  const pageSize = useCallback((i: number) => fitPage(bookPages[i], width, pageHeight, naturals[bookPages[i]?.uid]), [bookPages, width, pageHeight, naturals]);
  const analyzingKey = analyzing.join(',');
  const renderPage = useCallback(
    (i: number, active: boolean) => (
      <Profiler id={`page ${i}`} onRender={logSlowRender}>
        <ReaderPage
          page={bookPages[i]}
          width={width}
          height={pageHeight}
          dark={dark}
          active={active}
          rtl={rtl}
          lang={lang}
          analyzing={analyzing.includes(i)}
          analysisRevision={analysisRevisions[i] ?? 0}
          onAsk={ask}
          onMarks={onMarks}
          failedText={t.pageFailed}
          natural={naturals[bookPages[i].uid]}
          onNaturalSize={onNaturalSize}
        />
      </Profiler>
    ),
    // `analyzing` by its content (a new array each time).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bookPages, width, pageHeight, dark, rtl, lang, analyzingKey, analysisRevisions, ask, onMarks, t.pageFailed, naturals, onNaturalSize],
  );

  return (
    <View className="flex-1 bg-bg">
      <Stack.Screen options={HIDDEN_HEADER} />

      {!!error && (
        <View className="flex-1 justify-center px-3.5">
          <Notice text={errorMessage(error, lang)} action={{ label: t.retry, onPress: reload }} />
        </View>
      )}
      {!!book && bookPages.length === 0 && (
        <View className="flex-1 justify-center px-3.5">
          <Notice text={t.noPages} />
        </View>
      )}

      {!!book && bookPages.length > 0 && (
        <>
          <View
            className="flex-1"
            style={side ? { marginTop: insets.top + READER_HEADER_HEIGHT, marginBottom: insets.bottom, marginStart: startInset, marginEnd: sideRoom } : { marginTop: insets.top + READER_HEADER_HEIGHT, marginBottom: deckRoom }}
            onLayout={e => setPageHeight(e.nativeEvent.layout.height)}
          >
          {pageHeight > 0 && (
            <Profiler id="page strip" onRender={logSlowRender}>
            <PageStrip
              ref={strip}
              key={uid}
              count={bookPages.length}
              width={width}
              height={pageHeight}
              rtl={rtl}
              cover={areaCover}
              onCover={onCover}
              start={position}
              onSettle={onSettle}
              onTap={onPageTap}
              onRelease={onPageRelease}
              onEdgeBack={onEdgeBack}
              pageSize={pageSize}
              renderPage={renderPage}
            />
            </Profiler>
          )}
          </View>
        </>
      )}


      <Profiler id="reader header" onRender={logSlowRender}>
      {topicStart && <TopicStart key={topicStart.n} bookUid={uid} topicUid={topicStart.uid} bookReady={!!book} turn={topicStart.n > 1 || !openedAtTopic} goTo={target => goTo.current(target)} />}
      <ReaderHeader
        dir={ui.dir}
        endRoom={sideRoom}
        // (Beside the page, the knowledge is the column's upper half.)
        gem={book && bookPages.length > 0 && !side ? <KnowledgeGemButton bookUid={uid} pageIndex={position} lang={lang} /> : undefined}
        scrubber={
          bookPages.length > 0 ? (
            <PageScrubber total={bookPages.length} index={position} rtl={rtl} label={READER_WORDS[lang].pageOf} onGo={target => goTo.current(target)} />
          ) : undefined
        }
        wide={wide}
        zoom={book && bookPages.length > 0 ? { zoomed, toggle: toggleZoom } : undefined}
        title={book?.title ?? ''}
        subtitle={subtitle}
        onBack={onEdgeBack}
        onMore={book && bookPages.length > 0 ? openSections : undefined}
        labels={{ ...t, ...READER_WORDS[lang] }}
      />
      </Profiler>

      {/* Over the pages, not above them: it stays its minimum time after
          the book arrives, and mustn't push the pages down meanwhile. */}
      {spinner && (
        <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
          <ActivityIndicator color={colors['text-muted']} />
        </View>
      )}
    </View>
  );
}

// Opened at a topic (core's useTopicStart): once the book and the learner's
// items are in, to the topic's first page (`turn` false: it opened there),
// and the knowledge's docked sheet opened. Keyed by each time it's picked.
function TopicStart(props: { bookUid: string; topicUid: string; bookReady: boolean; turn: boolean; goTo: (pageIndex: number) => void }) {
  useTopicStart(props);
  return null;
}
