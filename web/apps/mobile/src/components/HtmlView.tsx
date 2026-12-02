import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ComponentType, type ReactNode } from 'react';
import { TurboModuleRegistry, View, useWindowDimensions } from 'react-native';
import { kvStorage } from '../lib/storage';
import Animated, { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { motion } from '../lib/motion';
import type { WebView as WebViewType, WebViewProps } from 'react-native-webview';
import { getAppLang } from '../lib/appLanguage';
import { arabicFontFaces, getArabicFonts } from '@edu-ai/core/lib/arabicFontChoice';
import { useAlive } from '../lib/jsStalls';
import { HTML_PAGE_HTML } from './htmlPage.generated';

// Only when the app was built with the web view (as the board's).
const WebView: ComponentType<WebViewProps & { ref?: React.Ref<WebViewType> }> | undefined = TurboModuleRegistry.get('RNCWebViewModule')
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('react-native-webview').WebView
  : undefined;

// A screen's slide in (the native stack's) and a little more.
const MOUNT_AFTER_MS = 400;

// The size each content was drawn at (by what decides it: not its colour), so one made again (a chat bubble
// scrolled away and back, the app opened again) starts at it: its plain text in that room, no jump as the drawing
// comes in. Kept on the device (the user, 2026-11-26: a conversation stable once visited); measured ahead too, by
// HtmlMeasurer (the chat's lines as a conversation opens). The oldest dropped past a couple of thousand.
type Size = { width: number; height: number };
// (v2: sizes kept before they waited to settle could be a passing one, 2026-11-26)
const SIZES_KEY = 'html-view-sizes-v2';
const SIZES_MAX = 2000;
const drawnSizes = new Map<string, Size>(((): [string, Size][] => {
  try {
    return JSON.parse(kvStorage.getItem(SIZES_KEY) ?? '[]');
  } catch {
    return [];
  }
})());
let saveTimer: ReturnType<typeof setTimeout> | undefined;
const sizeListeners = new Set<() => void>();
let sizesVersion = 0;
const rememberSize = (key: string, size: Size) => {
  const was = drawnSizes.get(key);
  if (was && was.width === size.width && was.height === size.height) return;
  drawnSizes.delete(key);
  if (drawnSizes.size >= SIZES_MAX) drawnSizes.delete(drawnSizes.keys().next().value!);
  drawnSizes.set(key, size);
  sizesVersion += 1;
  sizeListeners.forEach(listener => listener());
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      kvStorage.setItem(SIZES_KEY, JSON.stringify([...drawnSizes]));
    } catch {
      // (not kept: measured again next time)
    }
  }, 500);
};
const subscribeSizes = (listener: () => void) => {
  sizeListeners.add(listener);
  return () => sizeListeners.delete(listener);
};

// What the page is given to draw, and the key its size is kept by (its props less its colour: the same size in
// either theme).
export type HtmlInput = {
  content: HtmlContent;
  color: string;
  fontSize: number;
  lineHeight: number;
  fontWeight?: number;
  align?: 'start' | 'center';
  dir?: 'rtl' | 'ltr' | 'auto';
  maxLines?: number;
  fitWidth?: number;
};
function pageProps({ content, color, fontSize, lineHeight, fontWeight, align, dir, maxLines, fitWidth }: HtmlInput) {
  const arabicText = getAppLang() === 'ar' ? arabicFontFaces(getArabicFonts()).text : undefined;
  return {
    props: JSON.stringify({ content, color, fontSize, lineHeight, fontWeight, align, dir, maxLines, fitWidth, arabicText }),
    key: JSON.stringify({ content, fontSize, lineHeight, fontWeight, align, dir, maxLines, fitWidth, arabicText }),
  };
}

// Measured ahead, one at a time, in one hidden web view (HtmlMeasurer, mounted where they're shown: the chat).
const queue: { key: string; props: string }[] = [];
const queued = new Set<string>();
const queueListeners = new Set<() => void>();
export function measureHtml(input: HtmlInput): void {
  const { key, props } = pageProps(input);
  if (drawnSizes.has(key) || queued.has(key)) return;
  queued.add(key);
  queue.push({ key, props });
  queueListeners.forEach(listener => listener());
}
// Renders again as sizes come in (for a hold on what's waiting for them).
export function useHtmlSizesVersion(): number {
  return useSyncExternalStore(subscribeSizes, () => sizesVersion);
}
// Shown at the latest this long after it's sized, should its page's 'drawn'
// not come.
// How far past whole lines a drawing may measure and still be shown in whole lines (a share of a line): its fonts'
// empty space, not real height (see HtmlView's `shownOf`).
const SNAP_SLACK = 0.35;
// A size is taken once the page has told no new one for this long (after 'drawn'): it tells a few as late fonts come.
const SIZE_QUIET_MS = 150;
const DRAWN_AT_MOST_MS = 400;

// While a list of them scrolls (the chat), web views not made yet wait for it
// to stop: made on Android's UI thread, each one coming into view stuttered
// the scrolling. Once made, they stay.
// (a flag each web view subscribes to, not a value: changing as the list starts and stops, it rendered the whole chat
// again each time; 2026-11-26)
export type WaitFlag = { get: () => boolean; set: (on: boolean) => void; subscribe: (listener: () => void) => () => void };
export function createWaitFlag(): WaitFlag {
  let on = false;
  const listeners = new Set<() => void>();
  return {
    get: () => on,
    set: next => {
      if (next === on) return;
      on = next;
      listeners.forEach(listener => listener());
    },
    subscribe: listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
export const WebViewsWait = createContext<WaitFlag>(createWaitFlag());
export function useWebViewsWait(): boolean {
  const flag = useContext(WebViewsWait);
  return useSyncExternalStore(flag.subscribe, flag.get);
}

// While what holds them is put away a while (the chat behind the list, another tab, the panel closed), their web
// views are taken down, each keeping its room (its size), made again when it shows (the user, 2026-11-26: after a
// heavy conversation the app stayed heavy: they were all kept).
export const WebViewsRest = createContext(false);

export type HtmlContent = { html: string; keepLines?: boolean } | { text: string; rtl: boolean };

// HTML the phone can't draw itself (MathML, a drawing, overlined digits:
// core's looksLikeHtml / hasOverlinedDigits say when), drawn by the web's own
// code as the web shows it: its htmlPage in a see-through web view, in the
// app's font, sized to what it draws (hidden until then, so it doesn't jump).
// Plain text stays a Text. `fitWidth`: as wide as the content up to that (a
// chat bubble), else the width it's given. `fallback` without the web view.
export function HtmlView({
  content,
  color,
  fontSize,
  lineHeight,
  fontWeight,
  align,
  dir,
  maxLines,
  fitWidth,
  fallback,
  loading,
  defer = false,
}: {
  content: HtmlContent;
  color: string;
  fontSize: number;
  lineHeight: number;
  fontWeight?: number;
  align?: 'start' | 'center';
  dir?: 'rtl' | 'ltr' | 'auto';
  maxLines?: number;
  fitWidth?: number;
  fallback: ReactNode;
  // What shows until it has drawn (its plain text, say); else its room.
  loading?: ReactNode;
  // Not near the screen (the chat's lines out of view): with its size known, its web view waits — its plain text in
  // its room meanwhile — and is made once it isn't deferred, then kept (2026-11-26, the user's call: fewer web views,
  // each made on Android's UI thread). One with no size yet is made anyway, to measure itself.
  defer?: boolean;
}) {
  const view = useRef<WebViewType>(null);
  // Made once the screen's opening slide is over (MOUNT_AFTER_MS): a page of
  // formula tiles making their web views during it stuttered the slide.
  const [mounted, setMounted] = useState(false);
  const wait = useWebViewsWait();
  const rest = useContext(WebViewsRest);
  const [allowed, setAllowed] = useState(!defer);
  useEffect(() => {
    if (mounted || wait || !allowed || rest) return;
    const timer = setTimeout(() => setMounted(true), MOUNT_AFTER_MS);
    return () => clearTimeout(timer);
  }, [mounted, wait, allowed, rest]);
  const [ready, setReady] = useState(false);
  const { props, key } = pageProps({ content, color, fontSize, lineHeight, fontWeight, align, dir, maxLines, fitWidth });
  // Its size: the one it was drawn at before (drawnSizes), else measured.
  const [size, setSize] = useState<{ width: number; height: number } | undefined>(() => drawnSizes.get(key));
  // Measured ahead while it waited (HtmlMeasurer): at that size before its own web view has drawn.
  const known = useSyncExternalStore(subscribeSizes, () => drawnSizes.get(key));
  if (!size && known) setSize(known);
  // (made once near, or when it has no size to wait at; kept after)
  if (!allowed && (!defer || (!size && !known))) setAllowed(true);
  // Painted (the page's 'drawn': fonts in, two frames on): only then shown,
  // its plain text until (shown once sized, it could be blank for a frame:
  // the line flickered). A plain switch, not a fade: an animated opacity
  // round a web view can leave it blank on Android.
  const [drawn, setDrawn] = useState(false);
  // Its size as the page tells it, taken only once it's drawn (fonts in, painted): told straight away too, before its
  // fonts, it could come out larger, and the line eased up to that and back (2026-11-26, the user: the maths' easing
  // grew lines that didn't need it). After that, each new one at once (a new width).
  const pendingSize = useRef<Size | undefined>(undefined);
  const isDrawn = useRef(false);
  const applySize = () => {
    const next = pendingSize.current;
    if (!next) return;
    rememberSize(key, next);
    setSize(current => (current?.width === next.width && current.height === next.height ? current : next));
  };
  // (and only once it has stayed the same SIZE_QUIET_MS: the page tells new sizes a while after 'drawn', its maths'
  // own font coming late, and the line eased to each, growing then shrinking — the user, 2026-11-26)
  const quietTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const settleSize = () => {
    clearTimeout(quietTimer.current);
    quietTimer.current = setTimeout(applySize, SIZE_QUIET_MS);
  };
  useEffect(() => () => clearTimeout(quietTimer.current), []);
  const markDrawn = () => {
    if (isDrawn.current) return;
    isDrawn.current = true;
    settleSize();
    setDrawn(true);
  };
  // (shown at the latest a moment after it's sized or told its size, should the page's 'drawn' not come)
  const [told, setTold] = useState(false);
  useEffect(() => {
    if ((!size && !told) || drawn) return;
    const timer = setTimeout(markDrawn, DRAWN_AT_MOST_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, told, drawn]);
  useEffect(() => {
    if (ready) view.current?.injectJavaScript(`window.renderHtml && window.renderHtml(${props}); true;`);
  }, [ready, props]);

  // The room it's shown in: a size only a little over whole lines (MathML's tokens laid out by their fonts' full
  // ascent and descent, not the line's height: an Arabic face's tall metrics made a one-line formula a few pixels
  // taller than its line, the glyphs still within it) kept to whole lines, the drawing centred in it, the empty
  // space trimmed off top and bottom alike (2026-11-26, the user: maths almost the line's height shouldn't grow it).
  // Real height (a fraction, a root, another line) is past SNAP_SLACK of a line, kept.
  const shownOf = (measured: Size | undefined): Size | undefined => {
    if (!measured) return measured;
    const lines = Math.max(1, Math.round(measured.height / lineHeight));
    const over = measured.height - lines * lineHeight;
    return over > 0 && over <= lineHeight * SNAP_SLACK ? { width: measured.width, height: lines * lineHeight } : measured;
  };
  const shown = shownOf(size);
  const trim = size && shown ? (size.height - shown.height) / 2 : 0;
  // Its size eased from where it was to where it's going (2026-11-26, the user's call): its plain text's room
  // to the drawing's, the first time it's sized (none known ahead), and any change after (its fonts coming in); known
  // from the start, it simply starts there. Its plain text fades out over the drawing as that shows (the web view
  // itself switched on, not faded: see `drawn`). At once with reduced motion.
  const reduce = useReducedMotion();
  const laidOut = useRef<{ width: number; height: number } | undefined>(undefined);
  const boxH = useSharedValue(shownOf(size)?.height ?? 0);
  const boxW = useSharedValue(size?.width ?? 0);
  const sizedAt = useRef<{ width: number; height: number } | undefined>(shown);
  useLayoutEffect(() => {
    if (!shown || (sizedAt.current?.width === shown.width && sizedAt.current?.height === shown.height)) return;
    const from = sizedAt.current ?? laidOut.current;
    sizedAt.current = shown;
    if (!from || reduce) {
      boxH.value = shown.height;
      boxW.value = shown.width;
      return;
    }
    boxH.value = from.height;
    boxW.value = from.width;
    const ease = { duration: 220, easing: motion.enter };
    boxH.value = withTiming(shown.height, ease);
    boxW.value = withTiming(shown.width, ease);
  }, [shown?.width, shown?.height, reduce, boxH, boxW]);
  const sized = !!size;
  const fitting = !!fitWidth;
  const boxStyle = useAnimatedStyle(() => (sized ? { height: boxH.value, ...(fitting ? { width: boxW.value } : null) } : {}), [sized, fitting]);
  const [textGone, setTextGone] = useState(false);
  const textFade = useSharedValue(1);
  useEffect(() => {
    if (!drawn || !size || textGone) return;
    if (reduce) return setTextGone(true);
    textFade.value = withTiming(0, { duration: 150 }, finished => {
      if (finished) runOnJS(setTextGone)(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawn, sized]);
  const textStyle = useAnimatedStyle(() => ({ opacity: textFade.value }));
  // (dev: maths web views alive)
  useAlive('maths views', mounted && !!WebView);
  // Put away: its web view down, its plain text in its room again until it's made and drawn anew.
  useEffect(() => {
    if (!rest || !mounted) return;
    clearTimeout(quietTimer.current);
    isDrawn.current = false;
    textFade.value = 1;
    setMounted(false);
    setReady(false);
    setDrawn(false);
    setTextGone(false);
    setTold(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rest, mounted]);

  if (!WebView) return <>{fallback}</>;
  const placeholder = loading ?? <View style={{ height: lineHeight }} />;
  return (
    // Until it's drawn, its plain text shows (an option was an empty box
    // while its web view loaded), the web view drawing itself behind it,
    // almost unseen (wholly unseen, Android may not paint it); then it
    // shows. Sized, it's as tall as what it draws (its plain text
    // over that room, clipped, until then).
    <Animated.View
      pointerEvents="none"
      style={size ? [{ overflow: 'hidden' }, boxStyle] : undefined}
      onLayout={size ? undefined : e => {
        // (its box already there as it becomes sized: no frame at nothing before the ease starts)
        const { width: w, height: h } = e.nativeEvent.layout;
        laidOut.current = { width: w, height: h };
        boxH.value = h;
        boxW.value = w;
      }}
    >
      {!size && !drawn && placeholder}
      {mounted && (
        // (sized, at its size from the start while its box eases to it: a web view resized each frame is slow)
        <View style={[size ? { position: 'absolute', top: -trim, left: 0, width: fitWidth ? size.width : '100%', height: size.height } : { position: 'absolute', top: 0, left: 0, width: fitWidth ?? '100%', height: lineHeight }, { opacity: size && drawn ? 1 : 0.01 }]}>
          <WebView
            ref={view}
            originWhitelist={['*']}
            source={{ html: HTML_PAGE_HTML }}
            onMessage={e => {
              const data = e.nativeEvent.data;
              if (data === 'ready') setReady(true);
              else if (data === 'drawn') markDrawn();
              else if (data.startsWith('size:')) {
                const [width, height] = data.slice(5).split(',').map(Number);
                if (!height) return;
                pendingSize.current = { width, height };
                if (isDrawn.current) settleSize();
                else setTold(true);
              }
            }}
            scrollEnabled={false}
            style={{ backgroundColor: 'transparent' }}
            containerStyle={{ backgroundColor: 'transparent' }}
            javaScriptEnabled
            setSupportMultipleWindows={false}
            onShouldStartLoadWithRequest={request => request.url.startsWith('about:')}
          />
        </View>
      )}
      {size && !textGone ? <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }, textStyle]}>{placeholder}</Animated.View> : null}
    </Animated.View>
  );
}

// One hidden web view measuring what's queued (measureHtml), one at a time: its size once its fonts are in and it's
// drawn, kept (drawnSizes), so each is shown at its size from the start (no line growing as its maths comes in).
// Mounted where they're shown (the chat). As wide as the screen: a content is as wide as it is up to its fitWidth.
const MEASURE_AT_MOST_MS = 1500;
export function HtmlMeasurer() {
  return useContext(WebViewsRest) ? null : <Measurer />;
}

function Measurer() {
  const view = useRef<WebViewType>(null);
  useAlive('measurer');
  const { width } = useWindowDimensions();
  const [ready, setReady] = useState(false);
  const pending = useSyncExternalStore(
    listener => {
      queueListeners.add(listener);
      return () => queueListeners.delete(listener);
    },
    () => queue.length,
  );
  const job = useRef<{ key: string; props: string; size?: Size; drawn?: boolean; timer?: ReturnType<typeof setTimeout>; quiet?: ReturnType<typeof setTimeout> } | undefined>(undefined);
  const quiet = (current: NonNullable<typeof job.current>) => {
    clearTimeout(current.quiet);
    current.quiet = setTimeout(() => {
      if (job.current === current) finish();
    }, SIZE_QUIET_MS);
  };
  const [turn, setTurn] = useState(0);
  const finish = () => {
    const current = job.current;
    if (!current) return;
    clearTimeout(current.timer);
    clearTimeout(current.quiet);
    queued.delete(current.key);
    if (current.size?.height) rememberSize(current.key, current.size);
    job.current = undefined;
    setTurn(n => n + 1);
  };
  useEffect(() => {
    if (!ready || job.current || !queue.length) return;
    const next = queue.shift()!;
    // (drawn meanwhile by its own view)
    if (drawnSizes.has(next.key)) {
      queued.delete(next.key);
      setTurn(n => n + 1);
      return;
    }
    job.current = { key: next.key, props: next.props, timer: setTimeout(finish, MEASURE_AT_MOST_MS) };
    view.current?.injectJavaScript(`window.renderHtml && window.renderHtml(${next.props}); true;`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, pending, turn]);
  // (put away mid-measure: that one back at the queue's front, measured when it's back)
  useEffect(() => () => {
    const current = job.current;
    if (!current) return;
    clearTimeout(current.timer);
    clearTimeout(current.quiet);
    queue.unshift({ key: current.key, props: current.props });
    job.current = undefined;
  }, []);
  if (!WebView) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width, height: 40, opacity: 0.01 }}>
      <WebView
        ref={view}
        originWhitelist={['*']}
        source={{ html: HTML_PAGE_HTML }}
        onMessage={e => {
          const data = e.nativeEvent.data;
          if (data === 'ready') setReady(true);
          else if (data.startsWith('size:') && job.current) {
            const [w, h] = data.slice(5).split(',').map(Number);
            job.current.size = { width: w, height: h };
            if (job.current.drawn) quiet(job.current);
          } else if (data === 'drawn' && job.current) {
            // (its last size, once none has come for a moment: a few come as late fonts do)
            job.current.drawn = true;
            quiet(job.current);
          }
        }}
        scrollEnabled={false}
        style={{ backgroundColor: 'transparent' }}
        containerStyle={{ backgroundColor: 'transparent' }}
        javaScriptEnabled
        setSupportMultipleWindows={false}
        onShouldStartLoadWithRequest={request => request.url.startsWith('about:')}
      />
    </View>
  );
}
