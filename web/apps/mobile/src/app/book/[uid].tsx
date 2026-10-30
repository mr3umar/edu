import { Profiler, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, I18nManager, Image, Text, useWindowDimensions, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PageM } from '@edu-ai/core/domain';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { clarifyPart, type PartAction } from '@edu-ai/core/api/books';
import { ApiError } from '@edu-ai/core/api/rest/apiError';
import { useOpenBook } from '@edu-ai/core/hooks/useOpenBook';
import { sectionAt, sectionLabel, sectionStarts, sortedSections } from '@edu-ai/core/lib/bookSections';
import { bookDirection } from '@edu-ai/core/lib/bookDirection';
import { createMarksFollower } from '@edu-ai/core/lib/marksFollower';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { PageStrip, type PageStripHandle } from '../../components/reader/PageStrip';
import { ReaderHeader } from '../../components/reader/ReaderHeader';
import { useAutoHide } from '../../hooks/useAutoHide';
import { useHiddenNavigationBar } from '../../hooks/useHiddenNavigationBar';
import { setReaderSheet, updateReaderSheetBook } from '../../lib/readerSheet';
import { tapWasTaken } from '../../lib/tapGuard';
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

export default function BookReader() {
  const { uid, at } = useLocalSearchParams<{ uid: string; at?: string }>();
  const lang = getAppLang();
  const t = COPY[lang];
  const colors = useThemeColors();
  const dark = useAppScheme() === 'dark';
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  // The book and its page (core's useOpenBook, the web's BookProvider's):
  // loaded, followed while it's processed, the companion told what's open,
  // and what the server can do here (turn the page: the strip scrolls to it;
  // a page's analysis running and done).
  const strip = useRef<PageStripHandle>(null);
  const open = useOpenBook(uid, {
    startAt: at !== undefined ? Number(at) || 0 : undefined,
    goTo: target => strip.current?.goTo(target),
  });
  const { book, loading, reload, analyzingPages: analyzing, analysisRevisions } = open;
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
  const panelHeight = useCompanionPick(c => c.panelHeight);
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

  // Its own header over the page (ReaderHeader), not the native one.
  const header = useAutoHide();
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
    setReaderSheet({ book, position, goTo: target => goTo.current(target) });
    router.push('/book/sections');
  };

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
          show: force => {
            const box = lastMarks.current.spotlight ?? lastMarks.current.laser;
            if (!box) return;
            if (force) strip.current?.centre(box);
            else strip.current?.keepInView(box);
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
      if (!requireConnection()) return;
      void clarifyPart(partId, action);
      openPanel('chat');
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
  const toggleHeader = header.toggle;
  // A swipe in from the screen's edge: Back (as the reader's back button).
  const onEdgeBack = useCallback(() => (router.canGoBack() ? router.back() : router.replace('/')), []);
  const onPageTap = useCallback(() => {
    if (!tapWasTaken()) toggleHeader();
  }, [toggleHeader]);
  const pageSize = useCallback((i: number) => fitPage(bookPages[i], width, pageHeight), [bookPages, width, pageHeight]);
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
        />
      </Profiler>
    ),
    // `analyzing` by its content (a new array each time).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bookPages, width, pageHeight, dark, rtl, lang, analyzingKey, analysisRevisions, ask, onMarks, t.pageFailed],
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
            style={side ? { marginTop: insets.top, marginBottom: insets.bottom, marginStart: startInset, marginEnd: sideRoom } : { marginTop: insets.top, marginBottom: panelHeight }}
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
      <ReaderHeader
        shown={header.shown || !book}
        endRoom={sideRoom}
        title={book?.title ?? ''}
        subtitle={subtitle}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        onMore={book && bookPages.length > 0 ? openSections : undefined}
        labels={t}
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
