import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { I18nManager, Pressable, useWindowDimensions, View, type HostInstance } from 'react-native';
import { Text } from '../ui/text';
import Animated, { Easing, runOnJS, withDelay, withSequence, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { motion } from '../../lib/motion';
import Svg, { Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';
import type { SpeechProgress } from '@edu-ai/core/lib/captionTiming';
import { useCaptionWord } from '@edu-ai/core/hooks/useCaptionWord';
import { looksLikeHtml } from '@edu-ai/core/lib/richText';
import { lineDirection, textDirection } from '@edu-ai/core/lib/textDirection';
import { getAppLang } from '../../lib/appLanguage';
import { plainText } from '../../lib/itemLine';
import { subscribeScreenTaps } from '../../lib/screenTaps';
import { mixColors, useAppScheme, useSailorColors, useSailorTheme, useThemeColors } from '../../lib/theme';
import { HtmlView } from '../HtmlView';
import { COMPANION_COPY } from './copy';
import { CaptionsIcon, QuestionIcon } from './icons';
import { htmlDirection, inAppDirection } from './textDir';
import { textDirStyle } from '../../lib/textDir';

// The companion's bubble, right over its icon (the web's CompanionBubble,
// docs/tutor-panel.md, Options and captions): the answer's options, and
// captions while muted with the live board not showing (core's
// usePanelFlow: optionsInBubble, captionInBubble). Sized to what's in it, its
// middle over the icon's and its tail in its middle (kept inside the screen). Open when it comes; a tap anywhere outside it (lib/screenTaps) collapses
// it to a small tab ("اختر 3", or a captions icon), a tap on the tab opens it
// again (core's useCompanionBubble keeps which). Picking an option sends it.
// It's drawn over the screen (`StyleSheet.absoluteFill` of the panel's
// parent), placed by measuring the icon: inside the bar, Android wouldn't
// let it take taps outside the bar's bounds.

// The tail (8 x 7; drawn for the bubble going right of the icon, mirrored
// going left), as the web's.
const TAIL_FILL = 'M1 0 C1 3.4 0 6.6 -2.6 8.8 C-3.2 9.3 -2.9 9.9 -2.1 9.9 C2.6 9.8 8 6.8 11 0 Z';
const TAIL_EDGE = 'M1 0 C1 3.4 0 6.6 -2.6 8.8 C-3.2 9.3 -2.9 9.9 -2.1 9.9 C2.6 9.8 8 6.8 11 0';

// Captions: two lines at most, about half the panel wide; the part of the
// line with the word being said (pages of about two lines' worth).
const CAPTION_PAGE_CHARS = 56;

type Frame = { x: number; y: number; width: number; height: number };

// Its middle over the icon's middle, its tail in its middle (the user, 2026-11-20, both apps); kept inside the screen,
// 8 from its edges. Pushed in from an edge, its tail still points at the icon, kept clear of the rounded corners (the
// web's --tail-shift, 2026-12-01). In the overlay: its left, and its tail's tip.
function placeIn(layerWidth: number, middle: number, width: number) {
  const inset = 8;
  const left = Math.min(layerWidth - width - inset, Math.max(inset, middle - width / 2));
  const half = width / 2;
  const shift = width ? Math.max(-(half - 24), Math.min(half - 24, middle - (left + half))) : 0;
  return { left, tipX: left + half + shift };
}

// Coming in, it grows from its tail (from 0.5: from 0.85 its curve didn't show) with Back Out: one overshoot, then
// settling, every look (the user, 2026-12-01, to try on the phone; the web keeps its smooth grow, Elastic Out in Sailor, for now); the fade quick.
// Going away, quicker, back into its tail without a bounce (its own exit, `leaving`). Reduced motion: the fade alone.
const backOut = Easing.out(Easing.back(1.7));

export function CompanionBubble({
  options: optionsNow,
  caption: captionNow,
  getProgress,
  collapsed,
  onCollapse,
  onExpand,
  onPick,
  iconRef,
  iconShift,
  measureKey,
  hidden,
}: {
  options: string[] | undefined;
  caption: { text: string; lang?: 'ar' | 'en' } | undefined;
  getProgress: () => SpeechProgress | undefined;
  collapsed: boolean;
  onCollapse: () => void;
  onExpand: () => void;
  onPick: (option: string) => void;
  // The AI icon it speaks from, and what moves it (measured again then).
  iconRef: RefObject<HostInstance | null>;
  // How far the icon has moved, as it moves (the panel's, on the UI thread): followed between measures.
  iconShift: SharedValue<{ x: number; y: number }>;
  measureKey: unknown;
  hidden?: boolean;
}) {
  const t = COMPANION_COPY[getAppLang()];
  const colors = useThemeColors();
  const dark = useAppScheme() === 'dark';
  const window = useWindowDimensions();
  const overlay = useRef<HostInstance>(null);
  const box = useRef<HostInstance>(null);
  const [icon, setIcon] = useState<Frame & { shift: { x: number; y: number } }>();
  // The layer it's drawn in (where its bottom and sides are measured from):
  // not always the whole window (a bar's insets).
  const [layer, setLayer] = useState<{ width: number; height: number }>();
  // The open bubble's content's size and the tab's (both kept, measured): the one bubble takes the one in use's, and
  // changes between them folding (2026-12-01: one bubble changing size, not two).
  const [boxSize, setBoxSize] = useState({ width: 0, height: 0 });
  const [tabSize, setTabSize] = useState({ width: 0, height: 0 });
  const showsNow = !hidden && (!!optionsNow?.length || !!captionNow);
  // Going away, it stays with what it last showed while its exit plays, then goes (the web's kept content): removed
  // with an exit of its own (Reanimated's layout exit), its content went first and an empty white line shrank away
  // (Android, before 2026-12-01).
  const kept = useRef<{ options: typeof optionsNow; caption: typeof captionNow; open: boolean }>({ options: undefined, caption: undefined, open: false });
  if (showsNow) kept.current = { options: optionsNow, caption: captionNow, open: !collapsed };
  const [leaving, setLeaving] = useState(false);
  const [wasShown, setWasShown] = useState(showsNow);
  if (wasShown !== showsNow) {
    setWasShown(showsNow);
    setLeaving(!showsNow);
  }
  const shows = showsNow || leaving;
  const options = showsNow ? optionsNow : kept.current.options;
  const caption = showsNow ? captionNow : kept.current.caption;
  const open = showsNow ? !collapsed : kept.current.open;
  const gone = useSharedValue(0);
  // Its coming (0 to 1): started once it's measured and so really seen (a layout entrance played while it was still
  // clear, waiting for its sizes, and its overshoot went unseen, 2026-12-01).
  const appear = useSharedValue(0);
  const appearFade = useSharedValue(0);
  // The little pop ending a fold or an unfold (1 at rest).
  const pop = useSharedValue(1);
  const ready = boxSize.width > 0 && tabSize.width > 0;
  const started = useRef(false);
  const reduced = useReducedMotion();
  // Folding to its tab (a tap outside) and back: the bubble changes size from the one to the other, its content fading
  // across (2026-12-01: the user, one bubble, only its size changing). 0 open, 1 folded. A new bubble starts as it is.
  const folded = useSharedValue(open ? 0 : 1);
  const shownBefore = useRef(false);
  useEffect(() => {
    const target = open ? 0 : 1;
    if (!shownBefore.current || reduced) folded.value = target;
    // Both ways alike (the user, 2026-12-01): the size changes smoothly, then the whole bubble pops a little past its
    // size and settles, as its coming. (Back Out on the size itself overshot towards the tab folding: it squashed.)
    else {
      folded.value = withTiming(target, { duration: 260, easing: motion.enter });
      pop.value = withSequence(
        withDelay(160, withTiming(1.05, { duration: 110, easing: motion.enter })),
        withTiming(1, { duration: 200, easing: motion.move }),
      );
    }
    shownBefore.current = shows;
  }, [open, shows, folded, pop, reduced]);
  useEffect(() => {
    if (!shows) {
      started.current = false;
      appear.value = 0;
      appearFade.value = 0;
      return;
    }
    if (!ready || started.current) return;
    started.current = true;
    appear.value = 0;
    appear.value = reduced ? 1 : withTiming(1, { duration: 360, easing: backOut });
    appearFade.value = withTiming(1, { duration: 160, easing: motion.enter });
  }, [shows, ready, reduced, appear, appearFade]);
  const appearStyle = useAnimatedStyle(() => ({ opacity: appearFade.value, transform: [{ scale: (0.5 + 0.5 * appear.value) * pop.value }] }));
  // (The sizes of what it last showed go with it: the next one waits for its own.)
  useEffect(() => {
    if (shows) return;
    setBoxSize({ width: 0, height: 0 });
    setTabSize({ width: 0, height: 0 });
  }, [shows]);
  // Where the open bubble and the tab are (left, size, corners, the tail's tip, in the overlay), set each render.
  const geo = useSharedValue({ boxLeft: 0, boxW: 0, boxH: 0, boxR: 18, boxTip: 0, tabLeft: 0, tabW: 0, tabH: 0, tabR: 20, tabTip: 0 });
  const mix = (a: number, b: number, f: number) => {
    'worklet';
    return a + (b - a) * f;
  };
  // The bubble: from the open one's place and size to the tab's.
  const shellStyle = useAnimatedStyle(() => {
    const g = geo.value, f = folded.value;
    // Its shadow to nothing going away, ahead of the bubble's own fade (the user, 2026-12-01).
    const shade = Math.max(0, 1 - gone.value * 2.5);
    return {
      left: mix(g.boxLeft, g.tabLeft, f), width: mix(g.boxW, g.tabW, f), height: mix(g.boxH, g.tabH, f), borderRadius: mix(g.boxR, g.tabR, f),
      shadowOpacity: (dark ? 0.7 : 0.18) * shade, elevation: 8 * shade,
    };
  });
  const clipStyle = useAnimatedStyle(() => ({ borderRadius: mix(geo.value.boxR, geo.value.tabR, folded.value) }));
  // Each content where it is on screen, inside it (clipped as it changes), fading across: the open one's out first.
  // (Laid out over the screen, not inside the changing bubble: inside, it wrapped to the bubble's width as it changed,
  // was measured so and the bubble followed, its width moving while open, 2026-12-01.)
  // Folding, the open content goes in its first quarter (over the bubble, not clipped by it: kept longer, the bubble
  // seemed to narrow slowly behind it first, 2026-12-01); the tab's comes in over the last part, at its size.
  // Going away, the content fades over the first half of the shrink, the bubble itself only at the very end (see
  // `follow`; the user, 2026-12-01).
  const contentLeft = (g: number) => {
    'worklet';
    return Math.max(0, 1 - g / 0.5);
  };
  const boxContent = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - Math.max(0, folded.value) / 0.25) * contentLeft(gone.value) }));
  const tabContent = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, (folded.value - 0.6) / 0.4)) * contentLeft(gone.value) }));
  // The aurora: pinned to its foot under its tail, whatever its size as it changes (folding, going away), big enough
  // for the largest (drawn in numbers: a drawing sized in percentages kept one size, and a shrinking tall bubble
  // showed white, 2026-12-01).
  const auroraStyle = useAnimatedStyle(() => {
    const g = geo.value, f = folded.value;
    const w = 2 * Math.max(g.boxW, g.tabW);
    return { left: mix(g.boxTip, g.tabTip, f) - mix(g.boxLeft, g.tabLeft, f) - w / 2, width: w, height: Math.max(g.boxH, g.tabH) };
  });
  // Its tail (and the aurora rising over it): at the tip, from the open one's to the tab's.
  const tailStyle = useAnimatedStyle(() => {
    const g = geo.value, f = folded.value;
    return { left: mix(g.boxTip, g.tabTip, f) - mix(g.boxLeft, g.tabLeft, f) - 5.6 };
  });

  // Where the icon is, in the overlay (both measured in the window): again
  // whenever the panel moves (measureKey), and a moment later, once its
  // animation has settled.
  // The icon's movement since it was measured, followed frame by frame (no measuring, no render).
  const shiftAtMeasure = useSharedValue({ x: 0, y: 0 });
  // The icon's movement when it was measured, applied with the render that places the bubble there (not before it).
  useLayoutEffect(() => {
    if (icon) shiftAtMeasure.value = icon.shift;
  }, [icon, shiftAtMeasure]);
  const follow = useAnimatedStyle(() => ({
    // (Going away, faded only at the last moment, its last 30%, as it shrinks into its arrow's tip; under reduced
    // motion, a fade alone.)
    opacity: reduced ? 1 - gone.value : Math.min(1, (1 - gone.value) / 0.3),
    transform: [
      { translateX: iconShift.value.x - shiftAtMeasure.value.x },
      { translateY: iconShift.value.y - shiftAtMeasure.value.y },
      // (Its exit: back into its tail, quicker, no bounce.)
      { scale: reduced ? 1 : 1 - gone.value },
    ],
  }));
  useEffect(() => {
    if (!leaving) {
      gone.value = 0;
      return;
    }
    // Going: the whole of it, content and all, shrinks into its arrow's tip, to nothing, faded only at the last moment (the user,
    // 2026-12-01; before: it just vanished; shrunk first to its tab's shape it went where the tab is, not at the
    // arrow; faded, a small white bubble showed at the end, and its content faded first collapsed badly). Its shadow
    // still goes first.
    gone.value = withTiming(1, { duration: 260, easing: motion.exit }, done => {
      if (done) runOnJS(setLeaving)(false);
    });
  }, [leaving, gone]);
  useEffect(() => {
    if (!shows) return;
    const measure = () => {
      iconRef.current?.measureInWindow((x, y, width, height) => {
        // (Where it had moved to when measured: the place includes it. Taken with the place and set with it, once the
        // render with the new place is in, see below: set at once, the bubble jumped away for a frame or two as the
        // panel collapsed, then came back, 2026-12-01.)
        const shift = iconShift.value;
        overlay.current?.measureInWindow((ox, oy) => {
          if (width <= 0) return;
          setIcon({ x: x - ox, y: y - oy, width, height, shift });
        });
      });
    };
    measure();
    const later = setTimeout(measure, 400);
    return () => clearTimeout(later);
  }, [shows, measureKey, iconRef, iconShift, shiftAtMeasure, window.width, window.height]);

  // Open: a tap anywhere outside it collapses it (not a scroll).
  const tappable = showsNow && !collapsed;
  useEffect(() => {
    if (!tappable) return;
    return subscribeScreenTaps(tap => {
      box.current?.measureInWindow((x, y, width, height) => {
        if (tap.x < x || tap.x > x + width || tap.y < y || tap.y > y + height) onCollapse();
      });
    });
  }, [tappable, onCollapse]);

  const onLayer = (event: { nativeEvent: { layout: { width: number; height: number } } }) => {
    const { width, height } = event.nativeEvent.layout;
    setLayer(current => (current?.width === width && current.height === height ? current : { width, height }));
  };
  // The kids' theme (docs/kids-theme.md, The panel): plain white with the hairline (no teal-violet aura: the companion
  // has its own glow), rounder; the options as big tiles in the sea / sand / violet tints in turn.
  const sailor = useSailorTheme(), sc = useSailorColors().pairs;
  const tints = [{ bg: sc['sea-tint'], ink: sc['sea-ink'] }, { bg: sc['sand-tint'], ink: sc['sand-ink'] }, { bg: sc['violet-tint'], ink: sc['violet-ink'] }];
  useEffect(() => {
    if (!icon || !layer) return;
    const middle = icon.x + icon.width / 2;
    const box = placeIn(layer.width, middle, boxSize.width), tab = placeIn(layer.width, middle, tabSize.width);
    geo.value = {
      boxLeft: box.left, boxW: boxSize.width, boxH: boxSize.height, boxR: sailor ? 24 : 18, boxTip: box.tipX,
      tabLeft: tab.left, tabW: tabSize.width, tabH: tabSize.height, tabR: 20, tabTip: tab.tipX,
    };
  }, [icon, layer, boxSize, tabSize, sailor, geo]);

  // Nothing to show: the same two layers, empty. Kept (not swapped for a bare view) so the box or tab is what's
  // removed, its own exit run with its content: removed inside a layer going too, its content went at once and it
  // shrank as an empty white line (2026-12-01).
  if (!shows || !icon || !layer) return (
    <View ref={overlay} onLayout={onLayer} pointerEvents="none" style={{ position: 'absolute', inset: 0, direction: 'ltr' }}>
      <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', inset: 0 }, follow]} />
    </View>
  );

  // Towards the screen's middle, the tail's tip 2px past the bubble's
  // square corner, over the icon's middle (the web's numbers).
  // Its middle over the icon's middle, its tail in its middle (the user, 2026-11-20, both apps, over leaning towards the
  // screen's middle with its tail at a corner); kept inside the screen, 8 from its edges (its tail still its middle).
  // Unmeasured, hidden a frame.
  const middle = icon.x + icon.width / 2;
  // Pushed in from the screen's edge, its tail still points at the icon (kept clear of the rounded corners), the
  // aurora rising from over it (the web's --tail-shift, 2026-12-01); it grows from and shrinks to its tail's tip.
  // The box's and the tab's, each by its own width.
  const boxAt = placeIn(layer.width, middle, boxSize.width), tabAt = placeIn(layer.width, middle, tabSize.width);
  const bottom = layer.height - icon.y + 4;
  // Where it all shrinks to going away (and grows from coming): the tail of the one in use, in the screen.
  const tipOrigin = `${Math.round((open ? boxAt : tabAt).tipX)}px ${Math.round(layer.height - bottom + 6)}px`;
  // Its widest: about half the panel with captions alone, else up to 340.
  const maxWidth = !options?.length ? Math.min(250, layer.width - 80) : Math.min(340, layer.width - 48);
  // Never a sliver for a short line (a lone sign or word): a proper bubble (the web's, 2026-12-01).
  const minWidth = !options?.length ? Math.min(160, layer.width - 80) : undefined;
  const corner = {};   // (all its corners round)
  const edge = dark ? 'rgba(255,255,255,0.10)' : colors['card-ring'];
  // The bubble's colour where its tail comes out (the web's --bubble-tail, 2026-12-01): the aurora's teal at its
  // strongest there, over the violet (58% of it at the box's foot), over the surface.
  const tailColor = sailor ? colors.surface
    : mixColors(mixColors(colors.surface, '#A896FF', dark ? 0.087 : 0.174), '#60E1D2', dark ? 0.14 : 0.28);
  // (Its opacity and Android's elevation animated, in shellStyle.)
  const shadow = { shadowColor: '#12141C', shadowRadius: 12, shadowOffset: { width: 0, height: 8 } };
  const captionOnly = !options?.length;

  // The tail, at its tip (moved there as the bubble changes size; laid out left to right, as the overlay).
  const tail = (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: '100%', marginTop: -1, width: 11.2, height: 7 }, tailStyle]}>
      <Svg width={11.2} height={7} viewBox="-4 0 16 10">
        <Path d={TAIL_FILL} fill={tailColor} />
        <Path d={TAIL_EDGE} fill="none" stroke={edge} strokeWidth={1} strokeLinejoin="round" />
      </Svg>
    </Animated.View>
  );
  // The AI's aurora (design-system.md, reserved for it): teal from over its tail, violet beside it, over the surface;
  // half in dark. Over the whole bubble (a layer of its own centred on the tail left a white strip past its end,
  // 2026-12-01), rising from over the tail of the one in use.
  const k = dark ? 0.5 : 1;
  const auroraW = 2 * Math.max(boxSize.width, tabSize.width), auroraH = Math.max(boxSize.height, tabSize.height);
  // (Its violet as wide and tall as the bubble in use, rising from below its foot.)
  const inUse = open ? boxSize : tabSize;
  const aurora = (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', bottom: 0 }, auroraStyle]}>
      <Svg width={auroraW || 1} height={auroraH || 1}>
        <Defs>
          <RadialGradient id="bubbleTeal" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="rgb(96,225,210)" stopOpacity={0.28 * k} />
            <Stop offset="0.12" stopColor="rgb(96,225,210)" stopOpacity={0.28 * k} />
            <Stop offset="1" stopColor="rgb(96,225,210)" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="bubbleViolet" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="rgb(168,150,255)" stopOpacity={0.3 * k} />
            <Stop offset="1" stopColor="rgb(168,150,255)" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        {/* (Only once measured: a gradient of no size crashes Android, "ending radius must be > 0", 2026-12-01.) */}
        {auroraW > 0 && auroraH > 0 && <Ellipse cx={auroraW / 2} cy={auroraH} rx={240} ry={120} fill="url(#bubbleTeal)" />}
        {inUse.width > 0 && inUse.height > 0 && (
          <Ellipse cx={auroraW / 2} cy={auroraH + inUse.height * 0.25} rx={inUse.width * 0.8} ry={inUse.height * 0.85} fill="url(#bubbleViolet)" />
        )}
      </Svg>
    </Animated.View>
  );
  const contentDirection = { direction: I18nManager.isRTL ? 'rtl' as const : 'ltr' as const };

  return (
    // (laid out left to right: the icon's place is measured so; in a right-to-left layout React Native swaps left and
    // right. Its words keep the app's direction inside.)
    <View ref={overlay} onLayout={onLayer} pointerEvents="box-none" style={{ position: 'absolute', inset: 0, direction: 'ltr' }}>
      {/* (The icon's movement followed here, and its going away: see `follow`.) */}
      <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', inset: 0, transformOrigin: tipOrigin }, follow]}>
      {/* Coming: grows from the tail (a layout entrance; no layout exit: removed, its content went first and a white box
          squashed away, 2026-12-01; going, its own exit, see `leaving`). Hidden until both sizes are measured (on a view
          of its own: the same property set plainly and animated on one view, a render put the plain one back). */}
      <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', inset: 0, transformOrigin: tipOrigin }, appearStyle]}>
      <View pointerEvents="box-none" style={{ position: 'absolute', inset: 0 }}>
        {/* The one bubble: its surface, hairline and shadow, the size of the one in use (shellStyle). */}
        <Animated.View
          ref={box}
          pointerEvents="box-none"
          accessibilityRole="none"
          accessibilityLabel={open ? (captionOnly ? t.bubbleSaying : t.bubbleQuestion) : undefined}
          style={[{ position: 'absolute', bottom, borderWidth: 1, borderColor: edge, backgroundColor: colors.surface }, shadow, shellStyle]}
        >
          <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, overflow: 'hidden' }, clipStyle]}>
            {!sailor && aurora}
          </Animated.View>
          {tail}
        </Animated.View>
        {/* The open bubble's content, where it is on screen, over the bubble (measured, at its own width: its size is the
            bubble's open; measured first at the screen's start, with all the room). */}
        <Animated.View
          pointerEvents={open ? 'box-none' : 'none'}
          accessibilityElementsHidden={!open}
          importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            setBoxSize(current => (current.width === width + 2 && current.height === height + 2 ? current : { width: width + 2, height: height + 2 }));
          }}
          style={[{ position: 'absolute', bottom: bottom + 1, left: boxSize.width ? boxAt.left + 1 : 0, maxWidth: maxWidth - 2, minWidth: minWidth !== undefined ? minWidth - 2 : undefined, paddingHorizontal: captionOnly ? 13 : sailor ? 14 : 12, paddingTop: captionOnly ? 9 : sailor ? 12 : 10, paddingBottom: captionOnly ? 9 : sailor ? 14 : 12 }, contentDirection, boxContent]}
        >
          {caption && <BubbleCaption caption={caption} getProgress={getProgress} last={captionOnly} fitWidth={maxWidth - 26} />}
          {!!options?.length && !caption && (
            <Text className="mb-2 font-body-semibold text-[14px] text-text">{t.choose}</Text>
          )}
          {!!options?.length && (
            <View style={{ alignItems: sailor ? 'stretch' : 'flex-start', gap: sailor ? 8 : 4 }}>
              {options.map((option, oi) => (
                // (An HTML option's web view needs a width to fit to: the
                // bubble's, less its padding and the option's.)
                <BubbleOption key={option} option={option} onPick={onPick} fitWidth={maxWidth - 24 - 26} tint={sailor ? tints[oi % 3] : undefined} />
              ))}
            </View>
          )}
        </Animated.View>
        {/* The tab's content: a tap opens it again. */}
        <Animated.View
          pointerEvents={open ? 'none' : 'box-none'}
          accessibilityElementsHidden={open}
          importantForAccessibility={open ? 'no-hide-descendants' : 'auto'}
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            setTabSize(current => (current.width === width + 2 && current.height === height + 2 ? current : { width: width + 2, height: height + 2 }));
          }}
          style={[{ position: 'absolute', bottom: bottom + 1, left: tabSize.width ? tabAt.left + 1 : 0 }, tabContent]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={captionOnly ? t.bubbleShowCaptions : t.bubbleShowQuestion(options!.length)}
            onPress={onExpand}
            className="active:scale-97"
            style={[{ height: 38, flexDirection: 'row', alignItems: 'center', gap: 6, paddingStart: 11, paddingEnd: captionOnly ? 11 : 13 }, contentDirection]}
          >
            {captionOnly ? (
              <CaptionsIcon color={colors.accent} />
            ) : (
              <>
                <QuestionIcon color={colors.accent} size={18} />
                <Text className="font-body-semibold text-[14px] text-text">{t.bubbleTab}</Text>
                <View className="h-5 min-w-5 items-center justify-center rounded-full bg-accent-tint px-1.5">
                  <Text className="font-body-semibold text-12 text-accent" style={{ fontVariant: ['tabular-nums'] }}>{options!.length}</Text>
                </View>
              </>
            )}
          </Pressable>
        </Animated.View>
      </View>
      </Animated.View>
      </Animated.View>
    </View>
  );
}

// An option: flat as the panel's (surface, a stronger hairline, 16 corners,
// 40 tall, 17px text), as wide as what it says; its direction its first letter's, else
// the app's (a lone > mirrored as the board's).
function BubbleOption({ option, onPick, fitWidth, tint }: { option: string; onPick: (option: string) => void; fitWidth: number; tint?: { bg: string; ink: string } }) {
  const colors = useThemeColors();
  const ink = tint?.ink ?? colors.text;
  const html = looksLikeHtml(option);
  const text = html ? plainText(option) : option;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => onPick(option)}
      className={tint ? 'min-h-12 justify-center rounded-[18px] px-3.5 py-2 active:scale-97' : 'min-h-10 justify-center rounded-2xl border border-border-strong bg-surface px-3 py-[7px] active:scale-97 active:bg-surface-2'}
      style={tint ? { backgroundColor: tint.bg } : undefined}
    >
      {html ? (
        <HtmlView
          content={{ html: option }}
          color={ink}
          fontSize={17}
          lineHeight={25}
          dir={htmlDirection(option)}
          fitWidth={fitWidth}
          fallback={<Text className="font-body text-[17px] leading-[25px]" style={{ color: ink }}>{text}</Text>}
          loading={<Text className="font-body text-[17px] leading-[25px]" style={{ color: ink }}>{text}</Text>}
        />
      ) : (
        <Text className={`${tint ? "font-body-medium" : "font-body"} text-[17px] leading-[25px]`} style={{ ...textDirStyle(textDirection(text)), color: ink }}>
          {inAppDirection(text)}
        </Text>
      )}
    </Pressable>
  );
}

// The caption: the part of the line with the word being said (about two
// lines of it), the word on the accent's tint, what's to come faint (the
// web's, which scrolls its two lines instead). With MathML, whole, drawn as
// maths, without the word.
function BubbleCaption({ caption, getProgress, last, fitWidth }: { caption: { text: string; lang?: 'ar' | 'en' }; getProgress: () => SpeechProgress | undefined; last: boolean; fitWidth: number }) {
  const colors = useThemeColors();
  const { tokens, active } = useCaptionWord(caption.text, getProgress);
  const dir = lineDirection(caption.lang) === 'auto' ? textDirection(caption.text) : (lineDirection(caption.lang) as 'rtl' | 'ltr');
  if (looksLikeHtml(caption.text)) {
    return (
      <View style={{ marginBottom: last ? 0 : 8 }} accessibilityLiveRegion="polite">
        <HtmlView
          content={{ html: caption.text }}
          color={colors.text}
          fontSize={15}
          lineHeight={25}
          dir={htmlDirection(caption.text)}
          fitWidth={fitWidth}
          fallback={<Text className="font-body text-[15px] leading-[25px] text-text">{plainText(caption.text)}</Text>}
          loading={<Text className="font-body text-[15px] leading-[25px] text-text">{plainText(caption.text)}</Text>}
        />
      </View>
    );
  }
  // Pages of whole tokens, about two lines' worth each.
  const pages: number[] = [];
  let length = 0;
  tokens.forEach((token, i) => {
    if (i === 0 || length + token.text.length > CAPTION_PAGE_CHARS) {
      pages.push(i);
      length = 0;
    }
    length += token.text.length;
  });
  const at = Math.max(0, active);
  let page = 0;
  pages.forEach((start, i) => { if (start <= at) page = i; });
  const from = pages[page] ?? 0;
  const to = pages[page + 1] ?? tokens.length;
  return (
    <Text
      accessibilityLiveRegion="polite"
      numberOfLines={2}
      className="font-body text-[15px] leading-[25px]"
      style={{ writingDirection: dir, marginBottom: last ? 0 : 8 }}
    >
      {tokens.slice(from, to).map((token, j) => {
        const i = from + j;
        return (
          <Text key={i} className={i === active ? 'rounded-sm bg-accent-tint text-text' : active >= 0 && i > active ? 'text-text-muted' : 'text-text'}>
            {token.text}
          </Text>
        );
      })}
    </Text>
  );
}
