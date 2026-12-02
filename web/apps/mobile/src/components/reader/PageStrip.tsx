import { createContext, forwardRef, memo, useContext, useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import { motion } from '../../lib/motion';
import Animated, { Easing, runOnJS, runOnUI, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

// The book's pages side by side, moved by the reader's own gestures (not a
// sideways scroll view: on Android, one inside a right-to-left app scrolled
// to empty space, the pages off screen):
// - a swipe follows the finger; let go, it coasts on as a scroll does and
//   lands on the nearest whole page: free scroll, as the web's strip (a
//   decision, docs/reader.md: not one page a swipe). The pages turn the
//   book's way: an Arabic book's next page is on the left.
// - pinch zooms the open page (to 3×) round the fingers, a double tap in to
//   2× there (or back out); zoomed, a drag moves round the page, and pulled
//   well past its edge it turns to the next page.
// - the panel's open area lies over the strip's bottom (`cover`): the page
//   can then go up as far as it hides the page (its bottom meeting the
//   area's top, as the web's room under the panel), zoomed or not.
// - `zoomTo` (the spotlight) zooms onto a box, `centre` puts one in the
//   middle of what's visible, `keepInView` (the laser) brings one there only
//   if it isn't (the web's keeping the laser and spotlight in view; not
//   while a finger is on the page); the cover changing moves the page with it.
// Only the pages near the one landed on are drawn (three each side), moving
// with it once a swipe is let go, not while the finger drags.

// Pages drawn on each side of where the strip is.
const DRAWN = 3;
// A coast's length per its speed, as a native scroll's slowing down (a
// decay of 0.998 a millisecond goes half its speed per second).
const COAST_S = 0.5;
const SETTLE_MS = 260;
// The longest a coast lasts (1.1s felt slow to settle).
const MAX_COAST_MS = 700;
const MAX_SCALE = 3;
const DOUBLE_TAP_SCALE = 2;
const ZOOM_MS = 320;
// Zoomed, how far past the page's edge (a share of the screen) a drag must
// pull to turn the page (as the web's ZOOMED_SWITCH_SHARE).
const ZOOMED_SWITCH_SHARE = 0.25;
// A swipe starting this close to the screen's side edge is Back (Android's
// back gesture zone), once it has come this far in.
const EDGE_BACK = 24;
const EDGE_BACK_DISTANCE = 56;

// A page's zoom, for what's drawn on it at a fixed size whatever the zoom
// (its part markers and their menu, as the web's): the page's slot gives its
// index, the open one's scale.
const PageZoom = createContext<{ index: number; settled: SharedValue<number>; scale: SharedValue<number> } | undefined>(undefined);

// A style undoing the page's zoom round `origin` (a corner or the centre of
// the view it's on), so the view keeps its size on screen.
export function useCounterZoom(origin: 'center' | 'top left' | 'top right' | 'bottom left' | 'bottom right' = 'center') {
  const zoom = useContext(PageZoom);
  return useAnimatedStyle(() => {
    const s = zoom && zoom.settled.value === zoom.index ? zoom.scale.value : 1;
    return { transform: [{ scale: 1 / Math.max(1, s) }], transformOrigin: origin };
  });
}

// A box on the open page, in the strip's points from the page's centre.
export type StripBox = { x: number; y: number; width: number; height: number };

export type PageStripHandle = {
  goTo: (position: number) => void;
  // Zoomed to `scale` with the box centred (`scale` 1: back out).
  zoomTo: (box: StripBox | undefined, scale: number) => void;
  // Moved so the box is in the middle of what's visible (over the cover).
  centre: (box: StripBox) => void;
  // Moved so the box shows (centred if it doesn't), at any zoom.
  keepInView: (box: StripBox) => void;
  isZoomed: () => boolean;
};

// Memoised: it renders again only when what it's given changes (the reader
// updating for its header or the panel didn't need it to).
export const PageStrip = memo(forwardRef<
  PageStripHandle,
  {
    count: number;
    width: number;
    height: number;
    // The open page's size on screen (unzoomed), for how far it can move.
    pageSize: (position: number) => { width: number; height: number };
    // The book reads right to left.
    rtl: boolean;
    // How much of the strip's bottom the panel's open area covers (the
    // panel sets it as its area starts to move; the page follows on the UI
    // thread, in the same frame).
    cover: SharedValue<number>;
    // Told after the cover changed (the reader keeps its marks in view);
    // `opening`: it grew.
    onCover?: (opening: boolean) => void;
    start: number;
    onSettle: (position: number) => void;
    // A tap on the page (not a swipe): the reader shows or hides its header.
    onTap?: () => void;
    // A finger let go of the strip (a tap, a swipe, a drag): the parts glare
    // (core's requestGlare).
    onRelease?: () => void;
    // A swipe in from the screen's side edge (EDGE_BACK): Back, not a page
    // turn (the reader hides Android's navigation bar, and with its buttons
    // there's no back gesture of the system's).
    onEdgeBack?: () => void;
    // A page, and whether it's the one landed on (so the reader's function
    // stays the same from page to page).
    renderPage: (position: number, active: boolean) => ReactNode;
  }
>(function PageStrip({ count, width, height, pageSize, rtl, cover, onCover, start, onSettle, onTap, onRelease, onEdgeBack, renderPage }, ref) {
  // The screen's width, for its edges (the strip can be narrower: the side column).
  const screenWidth = useWindowDimensions().width;
  // The drag began at a side edge, unzoomed: it's Back's.
  const fromEdge = useSharedValue(false);
  // Where the strip is, in pages (fractional while moving).
  const offset = useSharedValue(start);
  const from = useSharedValue(start);
  // The open page's zoom: scale round its centre, then moved by (tx, ty).
  const scale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  // Where each gesture started from: the pinch's and the drag's apart (a
  // shared one let the drag's stale start move the page as a pinch ended).
  // The pinch's start: the zoom then, and the page's point under the
  // fingers (in page points from its centre, unzoomed), held under them.
  const pinchStart = useSharedValue({ scale: 1, tx: 0, ty: 0, px: 0, py: 0, anchored: false });
  const dragStart = useSharedValue({ scale: 1, tx: 0, ty: 0 });
  const pullX = useSharedValue(0);
  // A pinch under way, and whether one happened during this drag: the drag
  // then starts over from where the pinch left the page (with its old start,
  // it pulled the page back as the pinch ended), and doesn't flick to
  // another page as the fingers lift.
  const pinching = useSharedValue(false);
  // A finger on the page: no glide then (the user is moving it).
  const touching = useSharedValue(false);
  // The panel area's timing, for the marks' move that follows the cover changing.
  const roomTiming = useRef<{ duration: number; easing: typeof motion.enter } | undefined>(undefined);
  const rebase = useSharedValue(false);
  const pinchedInDrag = useSharedValue(false);
  const settled = useSharedValue(start);
  // The open page's size, for the zoom's bounds (set from JS as it settles).
  const pageW = useSharedValue(pageSize(start).width);
  const pageH = useSharedValue(pageSize(start).height);
  // The page nearest where the strip is, for what's drawn.
  const [near, setNear] = useState(start);
  // Which follow the page landed on (or to land on, from a swipe's release),
  // not the one passing under the finger: new pages were made (their images,
  // their overlays) in the middle of a drag, at each page it crossed.
  useAnimatedReaction(
    () => settled.value,
    (now, before) => {
      if (now !== before) runOnJS(setNear)(now);
    },
  );
  // Screen direction of "forward": the finger moves this way to go on.
  const forward = rtl ? 1 : -1;

  const settle = (target: number) => {
    const size = pageSize(target);
    runOnUI((w: number, h: number) => {
      'worklet';
      pageW.value = w;
      pageH.value = h;
      // The page just opened, where it sits for the cover.
      if (scale.value <= 1.01) ty.value = restY();
    })(size.width, size.height);
    onSettle(target);
  };

  // How far the page can move each way: zoomed, round itself within the
  // strip; and up, past that, as far as the cover hides it (its bottom up to
  // the cover's top), zoomed or not.
  const bounds = (s: number) => {
    'worklet';
    const overY = (s * pageH.value - height) / 2;
    return {
      x: Math.max(0, (s * pageW.value - width) / 2),
      down: Math.max(0, overY),
      up: Math.min(-Math.max(0, overY), height / 2 - cover.value - (s * pageH.value) / 2),
    };
  };
  const clampZoom = (s: number, x: number, y: number) => {
    'worklet';
    const b = bounds(s);
    return { x: Math.max(-b.x, Math.min(b.x, x)), y: Math.max(b.up, Math.min(b.down, y)) };
  };
  // Where the strip goes for the box to be in the middle of what's visible
  // (between the strip's top and the cover), at scale `s`: centred across;
  // a box taller than that, from its top.
  const centredOn = (box: StripBox, s: number) => {
    'worklet';
    const top = -height / 2;
    const bottom = height / 2 - cover.value;
    const y = box.height * s > bottom - top - 16 ? top + 8 - box.y * s : (top + bottom) / 2 - (box.y + box.height / 2) * s;
    return { x: -(box.x + box.width / 2) * s, y };
  };
  // Unzoomed, where the page sits for the cover: centred in the strip, it has
  // empty space above it (the web's page is at the top, so it has none); a
  // cover over its bottom takes it up into that space, as far as the cover
  // hides it, never past the strip's top.
  const restY = () => {
    'worklet';
    const emptyAbove = Math.max(0, (height - pageH.value) / 2);
    const hidden = Math.max(0, pageH.value / 2 - (height / 2 - cover.value));
    return -Math.min(emptyAbove, hidden);
  };
  const inView = (box: StripBox) => {
    'worklet';
    const s = scale.value;
    return (
      box.x * s + tx.value >= -width / 2 &&
      (box.x + box.width) * s + tx.value <= width / 2 &&
      box.y * s + ty.value >= -height / 2 &&
      (box.y + box.height) * s + ty.value <= height / 2 - cover.value
    );
  };
  // (Its default in the body: a worklet doesn't capture a constant used as
  // a default parameter, and it failed on the UI thread.)
  const animateZoom = (s: number, x: number, y: number, duration?: number, easing?: typeof motion.enter) => {
    'worklet';
    const c = clampZoom(s, x, y);
    const timing = { duration: duration ?? ZOOM_MS, easing: easing ?? Easing.out(Easing.cubic) };
    scale.value = withTiming(s, timing);
    tx.value = withTiming(c.x, timing);
    ty.value = withTiming(c.y, timing);
  };
  const turnTo = (target: number, duration: number) => {
    'worklet';
    const clamped = Math.max(0, Math.min(count - 1, target));
    if (clamped !== settled.value) {
      settled.value = clamped;
      scale.value = 1;
      tx.value = 0;
      // Straight to where it sits for the cover (not the middle, then up).
      ty.value = restY();
    }
    offset.value = withTiming(clamped, { duration, easing: Easing.out(Easing.quad) });
    // From a gesture (the UI thread) or from JavaScript (goTo).
    if ((globalThis as { _WORKLET?: boolean })._WORKLET) runOnJS(settle)(clamped);
    else settle(clamped);
  };

  // The cover changing (the panel's area starting to open or close): the
  // page to its place for it, on the UI thread in the same frame, with the
  // area's own timing and curve (CompanionPanel) so they move as one
  // (unzoomed: up into the empty space above it, as far as the cover hides
  // it, back to the middle as it goes; zoomed, within its new room). Then
  // the reader keeps its marks in view, with the same timing (roomTiming).
  const openTiming = useMemo(() => ({ duration: motion.emphasized, easing: motion.enter }), []);
  const closeTiming = useMemo(() => ({ duration: motion.standard - 20, easing: motion.exit }), []);
  const coverChanged = (opening: boolean) => {
    roomTiming.current = opening ? openTiming : closeTiming;
    setTimeout(() => {
      roomTiming.current = undefined;
    }, 0);
    onCover?.(opening);
  };
  useAnimatedReaction(
    () => cover.value,
    (now, before) => {
      if (before === null || now === before) return;
      const opening = now > before;
      const timing = opening ? openTiming : closeTiming;
      if (!touching.value) {
        if (scale.value <= 1.01) animateZoom(1, 0, restY(), timing.duration, timing.easing);
        else animateZoom(scale.value, tx.value, ty.value, timing.duration, timing.easing);
      }
      runOnJS(coverChanged)(opening);
    },
  );

  useImperativeHandle(ref, () => ({
    goTo: target => turnTo(target, SETTLE_MS),
    // On the UI thread, in order with the cover and the page's size (see
    // the cover's effect).
    zoomTo: (box, s) =>
      runOnUI(() => {
        'worklet';
        if (!box || s <= 1) return animateZoom(1, 0, restY());
        const c = centredOn(box, s);
        animateZoom(s, c.x, c.y);
      })(),
    centre: box => {
      const { duration, easing } = roomTiming.current ?? {};
      runOnUI(() => {
        'worklet';
        if (touching.value) return;
        const c = centredOn(box, scale.value);
        animateZoom(scale.value, c.x, c.y, duration, easing);
      })();
    },
    keepInView: box => {
      const { duration, easing } = roomTiming.current ?? {};
      runOnUI(() => {
        'worklet';
        if (touching.value || inView(box)) return;
        const c = centredOn(box, scale.value);
        animateZoom(scale.value, c.x, c.y, duration, easing);
      })();
    },
    isZoomed: () => scale.value > 1.01,
  }));

  const pinch = usePinchGesture({
    onBegin: () => {
      'worklet';
      touching.value = true;
      pinchStart.value = { scale: scale.value, tx: tx.value, ty: ty.value, px: 0, py: 0, anchored: false };
    },
    onActivate: () => {
      'worklet';
      pinching.value = true;
      pinchedInDrag.value = true;
    },
    onUpdate: event => {
      'worklet';
      // A finger lifting: its last update has the focal point jumped to the
      // other finger (the page shifted after the pinch).
      if (event.numberOfPointers < 2) return;
      const start = pinchStart.value;
      const s = Math.max(1, Math.min(MAX_SCALE, start.scale * event.scale));
      const fx = event.focalX - width / 2;
      const fy = event.focalY - height / 2;
      // The page's point under the fingers as the pinch began stays under
      // them, wherever they go: so the fingers moving together drag the page
      // while it zooms (as a photo is pinched), both at once.
      if (!start.anchored) {
        pinchStart.value = { ...start, px: (fx - start.tx) / start.scale, py: (fy - start.ty) / start.scale, anchored: true };
      }
      const { px, py } = pinchStart.value;
      const c = clampZoom(s, fx - s * px, fy - s * py);
      scale.value = s;
      tx.value = c.x;
      ty.value = c.y;
    },
    onFinalize: () => {
      'worklet';
      pinching.value = false;
      rebase.value = true;
      touching.value = false;
    },
    onDeactivate: () => {
      'worklet';
      // Back out if barely zoomed; else settled where it is, within its edges.
      if (scale.value < 1.05) animateZoom(1, 0, restY());
      else animateZoom(scale.value, tx.value, ty.value);
    },
  });

  const released = () => onRelease?.();
  const pan = usePanGesture({
    activeOffsetX: [-12, 12],
    activeOffsetY: [-12, 12],
    // One finger: two are the pinch's (both moving the page fought).
    maxPointers: 1,
    onBegin: event => {
      'worklet';
      fromEdge.value = !!onEdgeBack && scale.value <= 1.01 && (event.absoluteX < EDGE_BACK || event.absoluteX > screenWidth - EDGE_BACK);
      from.value = offset.value;
      dragStart.value = { scale: scale.value, tx: tx.value, ty: ty.value };
      pullX.value = 0;
      // The drag starts from where the page is when it begins to move (its
      // first update), not where it was at the touch: a page still landing
      // went on until then, and the drag pulled it back to the touch's place
      // for a moment before going on (a flicker swiping again soon).
      rebase.value = true;
      pinchedInDrag.value = false;
      touching.value = true;
    },
    onFinalize: () => {
      'worklet';
      touching.value = false;
      // (The one finger's gesture: a tap, or a swipe, ends here too.)
      runOnJS(released)();
    },
    onUpdate: event => {
      'worklet';
      // The pinch moves the page meanwhile; after it, the drag goes on from
      // there (as if it had started where the page is now).
      if (pinching.value || event.numberOfPointers > 1) {
        rebase.value = true;
        return;
      }
      // From the edge: the page stays (Back is decided as it's let go).
      if (fromEdge.value) return;
      if (rebase.value) {
        rebase.value = false;
        dragStart.value = { scale: scale.value, tx: tx.value - event.translationX, ty: ty.value - event.translationY };
        from.value = offset.value - (event.translationX * forward) / width;
        pullX.value = 0;
      }
      if (scale.value > 1.01) {
        // Zoomed: round the page; past its side edge, the pull is kept.
        const wanted = dragStart.value.tx + event.translationX;
        const c = clampZoom(scale.value, wanted, dragStart.value.ty + event.translationY);
        tx.value = c.x;
        ty.value = c.y;
        pullX.value = wanted - c.x;
        return;
      }
      if (Math.abs(event.translationY) > Math.abs(event.translationX) * 1.5) return;
      const next = from.value + (event.translationX * forward) / width;
      // A little give past the first and last pages.
      offset.value = next < 0 ? next / 3 : next > count - 1 ? count - 1 + (next - (count - 1)) / 3 : next;
    },
    onDeactivate: event => {
      'worklet';
      // From the edge, inwards and mostly sideways, far enough or flicked: Back.
      // Not when cancelled (with gesture navigation, the system's own back
      // took the swipe: once is enough).
      if (fromEdge.value) {
        fromEdge.value = false;
        if (event.canceled) return;
        const inwards = event.absoluteX - event.translationX < screenWidth / 2 ? event.translationX : -event.translationX;
        if (Math.abs(event.translationX) > Math.abs(event.translationY) && (inwards > EDGE_BACK_DISTANCE || (inwards > 16 && Math.abs(event.velocityX) > 600)) && onEdgeBack) {
          runOnJS(onEdgeBack)();
        }
        return;
      }
      // A pinch in this drag: the fingers lifting don't turn the page.
      if (pinchedInDrag.value) {
        pullX.value = 0;
        if (scale.value <= 1.01) turnTo(settled.value, SETTLE_MS);
        return;
      }
      if (scale.value > 1.01) {
        // Pulled far enough past the edge: the next (or previous) page.
        if (Math.abs(pullX.value) > width * ZOOMED_SWITCH_SHARE) turnTo(settled.value + Math.sign(pullX.value) * forward, SETTLE_MS);
        pullX.value = 0;
        return;
      }
      // Pages a second, and where a scroll at that speed would come to rest.
      const speed = (event.velocityX * forward) / width;
      const target = Math.round(offset.value + speed * COAST_S);
      const distance = Math.abs(Math.max(0, Math.min(count - 1, target)) - offset.value);
      // Easing out from about the finger's speed: a quadratic ease starts at
      // twice its average speed, so the coast lasts twice distance / speed.
      const coast = Math.abs(speed) > 0.2 ? (2 * distance * 1000) / Math.abs(speed) : SETTLE_MS;
      turnTo(target, Math.max(SETTLE_MS, Math.min(MAX_COAST_MS, coast)));
    },
  });

  const tapped = () => onTap?.();
  const tap = useTapGesture({
    maxDuration: 400,
    onActivate: () => {
      'worklet';
      runOnJS(tapped)();
    },
  });
  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: event => {
      'worklet';
      if (scale.value > 1.01) return animateZoom(1, 0, restY());
      const fx = event.x - width / 2;
      const fy = event.y - height / 2;
      animateZoom(DOUBLE_TAP_SCALE, fx - DOUBLE_TAP_SCALE * fx, fy - DOUBLE_TAP_SCALE * fy);
    },
  });
  // Pinch and drag together; a drag wins over the taps, a double tap over
  // a single one.
  const gesture = useExclusiveGestures(useSimultaneousGestures(pinch, pan), doubleTap, tap);

  // The same object each time (the slots are memoised).
  const zoom = useMemo(() => ({ scale, tx, ty }), [scale, tx, ty]);
  const drawn: number[] = [];
  for (let i = near - DRAWN; i <= near + DRAWN; i++) if (i >= 0 && i < count) drawn.push(i);

  return (
    <GestureDetector gesture={gesture}>
      <View style={{ width, height, overflow: 'hidden', direction: 'ltr' }}>
        {drawn.map(i => (
          <Slot key={i} index={i} active={i === near} renderPage={renderPage} offset={offset} settled={settled} zoom={zoom} width={width} height={height} forward={forward} />
        ))}
      </View>
    </GestureDetector>
  );
}));

// One page's place: `forward` screens away per page from the open one; the
// open one (`settled`) with its zoom. As the strip passes a page, the pages
// already drawn don't render again (ReaderPage is memoised).
// Memoised: a page landed on renders only it and the one left again, not
// every page drawn.
const Slot = memo(function Slot({
  index,
  active,
  renderPage,
  offset,
  settled,
  zoom,
  width,
  height,
  forward,
}: {
  index: number;
  active: boolean;
  renderPage: (position: number, active: boolean) => ReactNode;
  offset: SharedValue<number>;
  settled: SharedValue<number>;
  zoom: { scale: SharedValue<number>; tx: SharedValue<number>; ty: SharedValue<number> };
  width: number;
  height: number;
  forward: number;
}) {
  const style = useAnimatedStyle(() => {
    const open = settled.value === index;
    return {
      transform: [
        { translateX: -(index - offset.value) * width * forward + (open ? zoom.tx.value : 0) },
        { translateY: open ? zoom.ty.value : 0 },
        { scale: open ? zoom.scale.value : 1 },
      ],
    };
  });
  const pageZoom = useMemo(() => ({ index, settled, scale: zoom.scale }), [index, settled, zoom.scale]);
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width, height }, style]}>
      <PageZoom.Provider value={pageZoom}>{renderPage(index, active)}</PageZoom.Provider>
    </Animated.View>
  );
});
