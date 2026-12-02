import { pageSizeOf } from '@edu-ai/core/lib/pageSize';
import { pageKey } from '@edu-ai/core/lib/pageKey';
import { memo, Profiler, useEffect, useRef, useState } from 'react';
import { Animated, Image, Platform, View } from 'react-native';
import { Text } from '../ui/text';
import type { Box } from '@edu-ai/core/lib/laserMarks';
import type { StripBox } from './PageStrip';
import type { PageM } from '@edu-ai/core/domain';
import { usePageCompanion } from '@edu-ai/core/hooks/usePageCompanion';
import { tappableParts } from '@edu-ai/core/lib/partActions';
import { LIFT_DROP_MS } from '@edu-ai/core/lib/partLift';
import { LaserOverlay } from './LaserOverlay';
import { PartLiftView, PartsGlare, type PartLift } from './PartsGlare';
import { ScanOverlay } from './ScanOverlay';
import { SvgXml } from 'react-native-svg';
import type { PartAction } from '@edu-ai/core/api/books';
import { usePageAnalysis } from '@edu-ai/core/api/pageAnalysis';
import { logSlowRender } from '../../lib/jsStalls';

// One page of the book: its image fitted into the box (white, as book pages
// stay in dark mode too, dimmed a little; design-system.md), faded in once
// loaded (Android's image view fades by itself; iOS with an Animated value),
// on a plain card in its shape, which shows until then. Zoom is the strip's
// (PageStrip).
// A page's size on screen: as large as fits the box, in its own shape (a
// little in from the sides).
// Its shape: its own size, else its image's once loaded (`natural`; core's
// pageSizeOf, the web's), else a book page's usual 0.72 until then.
export function fitPage(page: PageM, width: number, height: number, natural?: { w: number; h: number }): { width: number; height: number } {
  const size = pageSizeOf(page, natural);
  const ratio = size ? size.w / size.h : 0.72;
  const fitted = Math.min(width - 16, height * ratio);
  return { width: fitted, height: fitted / ratio };
}

// `active`: the open page, which the companion points at.
export const ReaderPage = memo(function ReaderPage({
  page,
  width,
  height,
  dark,
  active,
  rtl,
  lang,
  analyzing = false,
  analysisRevision = 0,
  onAsk,
  onMarks,
  failedText,
  natural,
  onNaturalSize,
}: {
  page: PageM;
  width: number;
  height: number;
  dark: boolean;
  active: boolean;
  rtl: boolean;
  lang: 'ar' | 'en';
  // Being analysed now: the scan runs over it.
  analyzing?: boolean;
  // Bumped when its analysis has been redone, to load it again.
  analysisRevision?: number;
  // A part's menu asked the companion something (stable: the page is
  // memoised); false when it wasn't sent (offline).
  onAsk: (partId: string, action: PartAction) => boolean;
  // The open page: where the spotlight and the laser are (boxes from the
  // page's centre, in points), for the strip's zoom.
  onMarks?: (marks: { spotlight?: StripBox; laser?: StripBox }) => void;
  failedText: string;
  // Its image's own size, once loaded (for a page without its size), and
  // telling it as it loads.
  natural?: { w: number; h: number };
  onNaturalSize?: (uid: string, size: { w: number; h: number }) => void;
}) {
  const { width: pageWidth, height: pageHeight } = fitPage(page, width, height, natural);

  // What the companion points at and writes on it (core's, the web's).
  const companion = usePageCompanion({
    pageNumber: pageKey(page),
    pageUid: page.uid,
    analysisTaskUid: page.analysisTaskUid,
    analysisRevision,
    isActive: active,
  });
  const marks = {
    laser: companion.laserZones,
    spotlight: companion.spotlightZones,
    // Every part with a box, biggest first (core's tappableParts: tapped and
    // glaring, the web's "glare" look).
    parts: tappableParts(companion.pageAnalysis?.parts),
    writing: companion.teacherWritings[companion.teacherWritings.length - 1],
  };
  // Also while an analysis asked for here runs, before its event comes.
  const analysisState = usePageAnalysis(page.uid).status;
  const scanning = analyzing || analysisState === 'starting' || analysisState === 'running';
  const scale = page.width ? pageWidth / page.width : natural ? pageWidth / natural.w : 1;
  // Each one's bounding box, from the page's centre, in points.
  const toStrip = (boxes: Box[]): StripBox | undefined => {
    if (boxes.length === 0) return undefined;
    const left = Math.min(...boxes.map(b => b.x));
    const top = Math.min(...boxes.map(b => b.y));
    const right = Math.max(...boxes.map(b => b.x + b.width));
    const bottom = Math.max(...boxes.map(b => b.y + b.height));
    return { x: left * scale - pageWidth / 2, y: top * scale - pageHeight / 2, width: (right - left) * scale, height: (bottom - top) * scale };
  };
  const spotlightBox = toStrip(marks.spotlight);
  const laserBox = toStrip(marks.laser);
  const spotlightKey = spotlightBox ? `${spotlightBox.x}:${spotlightBox.y}:${spotlightBox.width}` : '';
  const laserKey = laserBox ? `${laserBox.x}:${laserBox.y}:${laserBox.width}:${laserBox.height}` : '';
  useEffect(() => {
    if (active) onMarks?.({ spotlight: spotlightBox, laser: laserBox });
    // The boxes by their keys (new objects every render).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, spotlightKey, laserKey, onMarks]);
  const [loaded, setLoaded] = useState(false);
  // The part lifted off the page (PartsGlare): gone once let down, and as
  // the page stops being the open one.
  const [lift, setLift] = useState<PartLift>();
  useEffect(() => {
    if (!active) setLift(undefined);
  }, [active]);
  useEffect(() => {
    if (lift?.phase !== 'leaving') return;
    const timer = setTimeout(() => setLift(l => (l?.phase === 'leaving' ? undefined : l)), LIFT_DROP_MS);
    return () => clearTimeout(timer);
  }, [lift]);
  const [failed, setFailed] = useState(false);
  const opacity = useRef(new Animated.Value(Platform.OS === 'ios' ? 0 : 1)).current;

  const content = (
    <View className="overflow-hidden rounded-sm bg-surface" style={{ width: pageWidth, height: pageHeight }}>
      {!failed && (
        <Animated.View style={{ width: pageWidth, height: pageHeight, opacity }}>
          <Image
            source={{ uri: page.imageUrl }}
            accessibilityIgnoresInvertColors
            style={{ width: pageWidth, height: pageHeight, backgroundColor: '#FFFFFF', opacity: dark ? 0.86 : 1 }}
            resizeMode="contain"
            // Decoded at the size it shows (Android), not the scan's full size:
            // a page decoding in full as it came into view hitched the swipe.
            resizeMethod="resize"
            fadeDuration={180}
            onLoad={event => {
              setLoaded(true);
              const source = event.nativeEvent.source;
              if (!(page.width && page.height) && source?.width > 2 && source?.height > 2) onNaturalSize?.(page.uid, { w: source.width, h: source.height });
              if (Platform.OS === 'ios') Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
            }}
            onLoadStart={() => __DEV__ && active && console.log('[reader] loading the open page', page.index, page.imageUrl)}
            onError={e => {
              // Shown in the Metro terminal: which address failed, and why.
              console.warn('[reader] page image failed', page.imageUrl, e.nativeEvent.error);
              setFailed(true);
            }}
          />
        </Animated.View>
      )}
      {loaded && active && !!page.width && marks.parts.length > 0 && (
        <PartLiftView lift={lift} imageUrl={page.imageUrl} scale={pageWidth / page.width} pageWidth={page.width} box={{ width: pageWidth, height: pageHeight }} imageOpacity={dark ? 0.86 : 1} />
      )}
      <Profiler id="laser" onRender={logSlowRender}>
      {loaded && !!page.width && <LaserOverlay laser={marks.laser} spotlight={marks.spotlight} scale={pageWidth / page.width} rtl={rtl} />}
      </Profiler>
      {loaded && !!marks.writing && <Writing writing={marks.writing} scale={scale} />}
      {loaded && scanning && <ScanOverlay height={pageHeight} />}
      {loaded && active && !scanning && !!page.width && marks.parts.length > 0 && (
        <Profiler id="parts" onRender={logSlowRender}>
          <PartsGlare parts={marks.parts} scale={pageWidth / page.width} pageWidth={page.width} rtl={rtl} box={{ width: pageWidth, height: pageHeight }} lang={lang} onAsk={onAsk} setLift={setLift} />
        </Profiler>
      )}
      {failed && (
        <View className="flex-1 items-center justify-center gap-1 p-6">
          <Text className="text-center font-body text-sm text-text-muted">{failedText}</Text>
          {__DEV__ && (
            <Text selectable className="text-center font-body text-11 text-text-faint">
              {page.imageUrl || '—'}
            </Text>
          )}
        </View>
      )}
    </View>
  );

  return <View style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>{content}</View>;
});

// What the companion wrote on the page ('writeOnBook', as the web's page
// writings): its SVG drawn where it says (page units), at its size.
function Writing({ writing, scale }: { writing: { innerHtml: string; x: number; y: number; width?: number; height?: number; viewBox: string }; scale: number }) {
  if (!writing.width || !writing.height) return null;
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${writing.viewBox || `0 0 ${writing.width} ${writing.height}`}">${writing.innerHtml}</svg>`;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: writing.x * scale, top: writing.y * scale, width: writing.width * scale, height: writing.height * scale }}>
      <SvgXml xml={xml} width="100%" height="100%" onError={err => console.warn('[reader] writing on the page', err)} />
    </View>
  );
}
