import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { Text } from '../ui/text';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeOut,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import type { PartAction } from '@edu-ai/core/api/books';
import type { AnalyzePageOutput } from '@edu-ai/core/domain';
import { partMenu } from '@edu-ai/core/lib/partActions';
import {
  GLARE_ON_PAGE_MS,
  GLARE_STILL_MS,
  GLARE_SWEEP_MS,
  glareSchedule,
  holdUntilAnswered,
  onGlareRequest,
  takeGlareRequest,
} from '@edu-ai/core/lib/partsGlare';
import {
  LIFT_DIM,
  LIFT_DROP_MS,
  LIFT_IN_MS,
  LIFT_SCALE,
  LIFT_SETTLE_MS,
  partCard,
  type PartLift as CorePartLift,
} from '@edu-ai/core/lib/partLift';
import tokens from '@edu-ai/tokens/tokens.json';
import { lightTick } from '../../lib/haptics';
import { mixColors, useThemeColors } from '../../lib/theme';
import { takeTap } from '../../lib/tapGuard';
import { SparkleIcon } from '../companion/icons';
import { useRowPress } from '../ui/row-press';
import { useCounterZoom } from './PageStrip';

export type PagePart = AnalyzePageOutput['parts'][number];
export type PartLift = CorePartLift<PagePart>;

// The menu's width, its gap from the part, and its height before it's shown
// (its padding and each item's), to choose its side.
const MENU_WIDTH = 168;
const MENU_GAP = 8;
const MENU_PADDING = 8;
const MENU_ITEM = 44;
// A press moving further than this (points) was the page being moved.
const TAP_SLOP = 12;
// Tap areas made a frame (a page of them made at once hitched it settling).
const AREAS_A_FRAME = 6;
// The glare's band: its share of the part's width, its lean, its strength
// (as the web's PageGlareLayer and its styles).
const BAND = 0.45;
const LEAN = 0.19;
// Stronger than the web's (0.06; 0.11 and 0.25 for the band's edge and
// core): on the phone's smaller page they hardly showed (2026-11-25).
const TINT_PEAK = 0.09;
const BAND_EDGE = 0.17;
const BAND_CORE = 0.38;
// The light scheme's accent in either scheme: the page is white in both,
// and the dark scheme's pale accent all but vanished on it.
const GLARE_ACCENT = tokens.color.light.accent;
const SWEEP_EASING = Easing.bezier(0.4, 0, 0.3, 1);
const LIFT_EASING = Easing.bezier(0.34, 1.36, 0.64, 1);
const SETTLE_EASING = Easing.bezier(0.2, 0, 0, 1);

// The page's parts in the "glare" look (the web's PagePartsGlare and
// PageGlareLayer; docs/reader.md): no markers. Every part glares, each its
// own sweep of light, all at once, when the page has stayed the open one a
// moment and when a finger lets go of the page (core's partsGlare). A tap on
// a part opens its menu by it, lined up with its starting edge (the right in
// Arabic), the part lifting off the page (PartLiftView, under the laser) with
// a light tick; picked, it stays raised while the companion answers.
// Mounted on the open page only. `scale`: screen points per page unit.
export function PartsGlare({
  parts,
  scale,
  pageWidth,
  box,
  rtl,
  lang,
  onAsk,
  setLift,
}: {
  // Every part with a box, biggest first (core's tappableParts).
  parts: PagePart[];
  scale: number;
  // The page's width in its own units (the card's paper and corners).
  pageWidth: number;
  box: { width: number; height: number };
  rtl: boolean;
  lang: 'ar' | 'en';
  // Asks the companion; false when it wasn't sent (offline).
  onAsk: (partId: string, action: PartAction) => boolean;
  setLift: React.Dispatch<React.SetStateAction<PartLift | undefined>>;
}) {
  // (a row's press, the platform's standard: components/ui/row-press)
  const rowPress = useRowPress();
  const colors = useThemeColors();
  const reduceMotion = useReducedMotion();
  const [glare, setGlare] = useState(0);
  const glaring = useRef(false);
  const progress = useSharedValue(0);
  const [open, setOpen] = useState<{ part: PagePart; tapY: number }>();
  const openRef = useRef(false);
  const releaseHold = useRef<() => void>(undefined);
  const pressedAt = useRef<{ x: number; y: number }>(undefined);

  const schedule = useMemo(() => glareSchedule(parts), [parts]);
  const hasParts = schedule.steps.length > 0;

  // One glare at a time, each to its end (one asked for meanwhile is
  // ignored), none while a part's menu is open.
  const ended = useCallback(() => {
    glaring.current = false;
    setGlare(0);
  }, []);
  const run = useCallback(() => {
    if (glaring.current || openRef.current || !hasParts) return;
    glaring.current = true;
    setGlare(n => n + 1);
    progress.value = 0;
    progress.value = withTiming(1, { duration: GLARE_SWEEP_MS, easing: SWEEP_EASING }, finished => {
      if (finished) runOnJS(ended)();
    });
  }, [hasParts, progress, ended]);
  const stopGlare = () => {
    cancelAnimation(progress);
    ended();
  };

  // The page has stayed the open one a moment (paging on through it doesn't
  // glare it), taking any glare a finger let go asked for (the swipe that
  // brought it here).
  useEffect(() => {
    if (!hasParts) return;
    const timer = setTimeout(() => {
      takeGlareRequest();
      run();
    }, GLARE_ON_PAGE_MS);
    return () => clearTimeout(timer);
  }, [hasParts, run]);

  // A finger let go on it (a tap, or a swipe that stayed on it): a glare
  // once it's still. (A swipe that leaves it unmounts this first; the page
  // it lands on takes the glare.)
  useEffect(() => {
    if (!hasParts) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const off = onGlareRequest(() => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (takeGlareRequest()) run();
      }, GLARE_STILL_MS);
    });
    return () => {
      off();
      clearTimeout(timer);
    };
  }, [hasParts, run]);

  // Leaving the page: the answer isn't followed any more.
  useEffect(() => () => releaseHold.current?.(), []);

  // Made a few at a time (see AREAS_A_FRAME).
  const [made, setMade] = useState(AREAS_A_FRAME);
  useEffect(() => {
    if (made >= parts.length) return;
    const frame = requestAnimationFrame(() => setMade(n => n + AREAS_A_FRAME));
    return () => cancelAnimationFrame(frame);
  }, [made, parts.length]);

  const openPart = (part: PagePart, tapY: number) => {
    stopGlare();
    releaseHold.current?.();
    releaseHold.current = undefined;
    openRef.current = true;
    setOpen({ part, tapY });
    setLift({ part, phase: 'menu' });
    lightTick();
  };
  // Closed without a pick: the part is let down.
  const close = () => {
    openRef.current = false;
    setOpen(undefined);
    setLift(l => (l?.phase === 'menu' ? { part: l.part, phase: 'leaving', was: 'menu' } : l));
  };
  const pick = (part: PagePart, action: PartAction) => {
    openRef.current = false;
    setOpen(undefined);
    if (!onAsk(String(part.id), action)) {
      setLift(l => (l ? { part: l.part, phase: 'leaving', was: 'menu' } : l));
      return;
    }
    setLift({ part, phase: 'held' });
    releaseHold.current = holdUntilAnswered(() => {
      releaseHold.current = undefined;
      setLift(l => (l?.phase === 'held' && l.part.id === part.id ? { part, phase: 'leaving', was: 'held' } : l));
    });
  };

  const card = (part: PagePart) => {
    const c = partCard(part, { w: pageWidth });
    return { left: c.x * scale, top: c.y * scale, width: c.width * scale, height: c.height * scale, radius: c.rx * scale };
  };

  // The menu by the lifted part: across, at its starting edge; down, under
  // it, or over it, or (a part taller than that leaves room for) at the tap.
  const menu = open && (() => {
    const c = card(open.part);
    const grownW = c.width * LIFT_SCALE;
    const grownH = c.height * LIFT_SCALE;
    const left = c.left - (grownW - c.width) / 2;
    const top = c.top - (grownH - c.height) / 2;
    const actions = partMenu(open.part.type, lang).actions;
    const height = MENU_PADDING + actions.length * MENU_ITEM;
    const x = Math.max(4, Math.min(box.width - MENU_WIDTH - 4, rtl ? left + grownW - MENU_WIDTH : left));
    const below = top + grownH + MENU_GAP;
    const above = top - MENU_GAP;
    const place: { top: number } | { bottom: number } =
      below + height <= box.height - 4 ? { top: below }
        : above - height >= 4 ? { bottom: box.height - above }
          : { top: Math.max(4, Math.min(box.height - height - 4, open.tapY + MENU_GAP)) };
    return { x, place, actions };
  })();

  const glareColors = useMemo(() => {
    const rgba = (hex: string, alpha: number) => {
      const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    };
    const edge = rgba(mixColors('#FFFFFF', GLARE_ACCENT, 0.65), BAND_EDGE);
    const core = rgba(mixColors('#FFFFFF', GLARE_ACCENT, 0.35), BAND_CORE);
    return {
      tint: GLARE_ACCENT,
      band: `linear-gradient(to right, transparent 0%, ${edge} 40%, ${core} 50%, ${edge} 60%, transparent 100%)`,
    };
  }, []);

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', inset: 0 }}>
      {glare > 0 && (
        <View key={glare} pointerEvents="none" style={{ position: 'absolute', inset: 0 }}>
          {schedule.steps.map(({ part }) => (
            <GlarePart key={part.id} frame={card(part)} rtl={rtl} progress={progress} colors={glareColors} band={!reduceMotion} />
          ))}
        </View>
      )}
      {/* Under the parts: a tap off them closes the menu (a tap on another
          part opens that one's). */}
      {open && <Pressable accessibilityLabel="close" onPressIn={takeTap} onPress={close} style={{ position: 'absolute', inset: 0 }} />}
      {parts.slice(0, made).map(part => (
        <PartArea
          key={part.id}
          frame={card(part)}
          label={partMenu(part.type, lang).name}
          // (Not marked as a control's tap, as the menu's are: a swipe
          // starting on a part still glares as it's let go; a tap's glare
          // is skipped by the menu it opens.)
          onPressIn={(x, y) => {
            pressedAt.current = { x, y };
          }}
          onPress={(x, y, locationY) => {
            const from = pressedAt.current;
            pressedAt.current = undefined;
            if (from && Math.hypot(x - from.x, y - from.y) > TAP_SLOP) return;
            openPart(part, card(part).top + locationY);
          }}
        />
      ))}
      {open && menu && (
        <PartMenu rtl={rtl} dir={lang === 'ar' ? 'rtl' : 'ltr'} left={menu.x} place={menu.place}>
          {menu.actions.map(item => (
            <Pressable
              key={item.action}
              accessibilityRole="button"
              onPressIn={takeTap}
              onPress={() => pick(open.part, item.action)}
              android_ripple={rowPress.android_ripple}
              className={`min-h-11 flex-row items-center gap-2.5 rounded-md px-3 ${rowPress.className}`}
              style={rowPress.style}
            >
              <SparkleIcon color={colors.accent} size={16} />
              <Text className="font-body-medium text-[14px] text-text">{item[lang]}</Text>
            </Pressable>
          ))}
        </PartMenu>
      )}
    </View>
  );
}

type Frame = { left: number; top: number; width: number; height: number; radius: number };

// A part's tap area: its box, invisible; nothing shows on it as it's
// pressed (the part lifts once it's a tap).
const PartArea = memo(function PartArea({ frame, label, onPressIn, onPress }: {
  frame: Frame;
  label: string;
  onPressIn: (x: number, y: number) => void;
  onPress: (x: number, y: number, locationY: number) => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPressIn={e => onPressIn(e.nativeEvent.pageX, e.nativeEvent.pageY)}
      onPress={e => onPress(e.nativeEvent.pageX, e.nativeEvent.pageY, e.nativeEvent.locationY)}
      style={{ position: 'absolute', left: frame.left, top: frame.top, width: frame.width, height: frame.height }}
    />
  );
});

// One part's glare: its rounded box clipping a faint tint that comes and goes and a leaning band of light that slides across
// it, the reading way (mirrored in Arabic). Moved on the UI thread.
function GlarePart({ frame, rtl, progress, colors, band }: {
  frame: Frame;
  rtl: boolean;
  progress: SharedValue<number>;
  colors: { tint: string; band: string };
  band: boolean;
}) {
  const bandWidth = frame.width * BAND;
  const lean = frame.height * LEAN;
  const tintStyle = useAnimatedStyle(() => ({ opacity: interpolate(progress.value, [0, 0.45, 1], [0, TINT_PEAK, 0]) }));
  const bandStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(progress.value, [0, 1], [-bandWidth - lean, frame.width + lean]) },
      { skewX: '-20deg' },
    ],
  }));
  return (
    <View
      style={{
        position: 'absolute',
        left: frame.left,
        top: frame.top,
        width: frame.width,
        height: frame.height,
        overflow: 'hidden',
        // Rounded (the web clips square to save work, its band fainter; the
        // phone's stronger band showed its square corners, 2026-11-25).
        borderRadius: frame.radius,
        transform: rtl ? [{ scaleX: -1 }] : undefined,
      }}
    >
      <Animated.View style={[{ position: 'absolute', inset: 0, backgroundColor: colors.tint }, tintStyle]} />
      {band && (
        <Animated.View
          style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, width: bandWidth, backgroundImage: colors.band }, bandStyle]}
        />
      )}
    </View>
  );
}

// The part's menu, at its size whatever the zoom, round its corner by the
// part (under it from its top, over it from its bottom), its options from
// their language's starting side.
function PartMenu({ rtl, dir, left, place, children }: {
  rtl: boolean;
  // Its options' own direction, their language's (the strip lays its pages
  // out left to right: in Arabic, they started on the left).
  dir: 'rtl' | 'ltr';
  left: number;
  place: { top: number } | { bottom: number };
  children: React.ReactNode;
}) {
  const fromTop = 'top' in place;
  const counter = useCounterZoom(`${fromTop ? 'top' : 'bottom'} ${rtl ? 'right' : 'left'}` as const);
  return (
    <Animated.View
      entering={FadeIn.duration(120)}
      exiting={FadeOut.duration(100)}
      pointerEvents="box-none"
      style={[{ position: 'absolute', width: MENU_WIDTH, left, ...place }, counter]}
    >
      {/* Its shadow drawn with the view (boxShadow), not Android's elevation
          (see PartMarkers). */}
      <View className="rounded-lg bg-surface p-1" style={{ direction: dir, boxShadow: '0 8px 16px rgba(18, 20, 28, 0.18)' }}>
        {children}
      </View>
    </Animated.View>
  );
}

// The lifted part (the web's PagePartLift), over the page's image and under
// the laser and the companion's writing: the page dimmed a touch round it and
// a copy of the page cut to it, a little bigger, casting a shadow (under its
// menu); picked, back at its own size, its shadow kept; let down, faded.
// Mounted while the page is the open one, its image ready (the first lift
// waited for it to be prepared). It lets touches through.
export function PartLiftView({ lift, imageUrl, scale, pageWidth, box, imageOpacity }: {
  lift: PartLift | undefined;
  imageUrl: string;
  scale: number;
  pageWidth: number;
  box: { width: number; height: number };
  imageOpacity: number;
}) {
  const dim = useSharedValue(0);
  const grow = useSharedValue(1);
  const shown = useSharedValue(0);
  // The last part lifted: where the card stays while it's let down.
  const [part, setPart] = useState<PagePart>();
  const phase = lift?.phase;
  const was = lift?.phase === 'leaving' ? lift.was : undefined;

  useEffect(() => {
    if (lift) setPart(lift.part);
  }, [lift]);

  useEffect(() => {
    if (phase === 'menu') {
      grow.value = 1;
      shown.value = withTiming(1, { duration: LIFT_IN_MS * 0.3 });
      grow.value = withTiming(LIFT_SCALE, { duration: LIFT_IN_MS, easing: LIFT_EASING });
      dim.value = withTiming(LIFT_DIM, { duration: LIFT_IN_MS * 0.8 });
    } else if (phase === 'held') {
      grow.value = withTiming(1, { duration: LIFT_SETTLE_MS, easing: SETTLE_EASING });
      dim.value = withTiming(0, { duration: LIFT_DROP_MS });
    } else if (phase === 'leaving') {
      if (was === 'menu') grow.value = withTiming(1, { duration: LIFT_DROP_MS, easing: SETTLE_EASING });
      shown.value = withTiming(0, { duration: LIFT_DROP_MS });
      dim.value = withTiming(0, { duration: LIFT_DROP_MS });
    }
  }, [phase, was, dim, grow, shown]);

  const dimStyle = useAnimatedStyle(() => ({ opacity: dim.value }));
  const cardStyle = useAnimatedStyle(() => ({ opacity: shown.value, transform: [{ scale: grow.value }] }));

  const c = part ? partCard(part, { w: pageWidth }) : undefined;
  const frame = c
    ? { left: c.x * scale, top: c.y * scale, width: c.width * scale, height: c.height * scale, radius: c.rx * scale }
    : { left: 0, top: 0, width: 1, height: 1, radius: 0 };

  return (
    <View pointerEvents="none" style={{ position: 'absolute', inset: 0 }}>
      <Animated.View style={[{ position: 'absolute', inset: 0, backgroundColor: '#000' }, dimStyle]} />
      <Animated.View
        style={[
          {
            position: 'absolute',
            left: frame.left,
            top: frame.top,
            width: frame.width,
            height: frame.height,
            borderRadius: frame.radius,
            backgroundColor: '#FFFFFF',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.18), 0 5px 12px rgba(0, 0, 0, 0.22)',
          },
          cardStyle,
        ]}
      >
        <View style={{ flex: 1, overflow: 'hidden', borderRadius: frame.radius }}>
          <Image
            source={{ uri: imageUrl }}
            accessibilityIgnoresInvertColors
            resizeMode="contain"
            resizeMethod="resize"
            fadeDuration={0}
            style={{ position: 'absolute', left: -frame.left, top: -frame.top, width: box.width, height: box.height, opacity: imageOpacity }}
          />
        </View>
      </Animated.View>
    </View>
  );
}
