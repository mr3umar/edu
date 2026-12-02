import { memo, useEffect, useMemo, useState } from 'react';
import { useNavigation } from 'expo-router';
import { I18nManager, Pressable, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, cancelAnimation, useAnimatedStyle, useReducedMotion, withRepeat, withTiming, useSharedValue, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { AppLang } from '@edu-ai/core/lang';
import { PLAN_DEMO, demoDate, planDemoTotals, stopKind, type StopKind } from '@edu-ai/core/lib/planDemo';
import { PLAN_PATH_WORDS } from '@edu-ai/core/lib/planPathWords';
import { N_GLINT_OPACITY, N_GLOW_SCALE, N_GOLD, N_PLAN_HORIZON, N_SPARK_PATH, N_SUN, nScene, nSkyTop } from '@edu-ai/core/lib/sailorNScene';
import { N_SEA_BASE, N_SEA_WAVES_OPACITY, N_SHALLOWS, N_VOYAGE_SCROLL, N_VOYAGE_WIDTH as W, nIsleFade, nLabelFade, nSeaBands, nStickyHide, nVoyage, nVoyageScroll, type NSeaBand } from '@edu-ai/core/lib/sailorNVoyage';
import tokens from '@edu-ai/tokens/tokens.json';
import { GemIcon } from '../../learning/GemIcon';
import { PathHeader } from '../../plan/MilestonePath';
import { Star, Stars, StopDetails } from '../../plan/StopDetails';
import { BottomSheet } from '../../ui/bottom-sheet';
import { Text } from '../../ui/text';
import { useSailorColors } from '../../../lib/theme';
import { WelcomeScene } from '../WelcomeScene';
import { Badges, Ripple } from './IslandsVoyage';
import { N_ISLE_ASSETS } from './nIsles';
import { Image } from 'react-native';

// «البحّار ٢»'s plan page in style N on the phone (the web's NVoyage; the user, 2026-11-29): the plan's compact header,
// then the voyage on the sea: home's N scene (its plan variant: the sun in the middle, plain sea under two far bands)
// pinned at the top as the page scrolls, the whole sun kept in view; the sea's soft waves all the way down; an island
// per stop (the N set) in a zigzag with its shallows, the route (solid where sailed, dots ahead), its label above it
// («أنت هنا» on the current one, its ripples), the volcano's and the chest's glows, the finish island with its date,
// and the badges. As the page scrolls, each island sails up over the pinned scene's sea, shrinking a little and fading
// out by the horizon (its label first); the sky is drawn again over the islands (a still drawing) so nothing ever
// shows above the horizon; the waves are still on the phone; the route and shallows fade into a strip under the scene. Where everything goes and how it fades is core's
// (lib/sailorNVoyage); this only draws it, the scroll moving native views on the UI thread. Day only (N's night art is
// open). `viewTop`: the content's y at the top of the scroll view; `bottomRoom`: room under the badges (the deck's).
export function NVoyage({ lang, viewTop, bottomRoom }: { lang: AppLang; viewTop: SharedValue<number>; bottomRoom: number }) {
  const t = PLAN_PATH_WORDS[lang];
  const rtl = I18nManager.isRTL;
  const { width } = useWindowDimensions();
  const stops = PLAN_DEMO.stops.slice(0, 5);
  const totals = planDemoTotals(PLAN_DEMO.stops);
  const [opened, setOpened] = useState<number>();
  const current = stops.findIndex((_, i) => stopKind(stops, i) === 'current');
  const voyage = useMemo(() => nVoyage(stops.length, !rtl), [stops.length, rtl]);
  const hide = nStickyHide(width);
  const seaWidth = width + 260;
  const bands = useMemo(() => nSeaBands(seaWidth, voyage.sceneHeight, voyage.height + 600), [seaWidth, voyage]);
  const kindOf = (i: number): StopKind | 'finish' => (i < stops.length ? stopKind(stops, i) : 'finish');
  // The voyage's own pieces (the waves, the water, the islands, the labels, the sky over them) come after the screen has
  // slid in (the header and the scene first): built all at once they held the page's opening for over a second.
  // Then in small steps (built together they still held the thread for most of a second): the water, then the live
  // scene, then the islands one by one with their labels, nearest first.
  // Nothing is built or set moving while the screen slides (the user, 2026-11-29: the slide in and out stuttered): the
  // first step waits for the navigation's own end of the slide in (a timer as a fallback, in case the event doesn't
  // come), and leaving (the slide out starting) stops the waves and holds the steps.
  const navigation = useNavigation();
  const [arrived, setArrived] = useState(false);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    const fallback = setTimeout(() => setArrived(true), 700);
    const offEnd = navigation.addListener('transitionEnd' as never, ((e: { data?: { closing?: boolean } }) => { if (!e.data?.closing) setArrived(true); }) as never);
    const offStart = navigation.addListener('transitionStart' as never, ((e: { data?: { closing?: boolean } }) => { if (e.data?.closing) setLeaving(true); }) as never);
    const offBack = navigation.addListener('beforeRemove' as never, (() => setLeaving(true)) as never);
    return () => { clearTimeout(fallback); offEnd(); offStart(); offBack(); };
  }, [navigation]);
  const [stage, setStage] = useState(0);
  const last = voyage.isles.length + 2;
  useEffect(() => {
    if (!arrived || leaving || stage > last) return;
    // the waves set moving first (step 1), the live scene (2), then a pause with the sea alive before the islands and
    // their water come
    // (the user, 2026-11-29: the waves moving before the islands show), then a step every few frames
    const timer = setTimeout(() => setStage(k => k + 1), stage === 0 ? 16 : stage === 2 ? 600 : 90);
    return () => clearTimeout(timer);
  }, [arrived, leaving, stage, last]);
  const ready = stage >= 1;
  const [liveDrawn, setLiveDrawn] = useState(false);
  useEffect(() => {
    if (stage < 2 || liveDrawn) return;
    const timer = setTimeout(() => setLiveDrawn(true), 500);   // the live scene's drawings are up by then
    return () => clearTimeout(timer);
  }, [stage, liveDrawn]);
  const reduce = useReducedMotion();
  const sway = useSharedValue(0);
  useEffect(() => {
    if (!ready || reduce || leaving) return;
    sway.value = withRepeat(withTiming(1, { duration: 12000, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(sway);
  }, [ready, reduce, leaving, sway]);
  const wavePeriod = bands[0]?.period ?? 120;
  const drift = useAnimatedStyle(() => ({ transform: [{ translateX: -sway.value * wavePeriod }] }));
  const shown = (i: number) => stage >= 3 + i;
  const columnLeft = (width - W) / 2;

  // Where the sea starts in the content (the voyage's own place plus the sea's in it), and how tall it is.
  const rootY = useSharedValue(0), seaY = useSharedValue(0), seaH = useSharedValue(0);
  // The scene pinned: moved down by however far the page has scrolled past it (its top tucked away), until the end.
  const sceneHeight = voyage.sceneHeight;   // (worklets get numbers, not the whole layout: it was copied to the UI thread each time)
  const pin = useAnimatedStyle(() => {
    const top = rootY.value + seaY.value;
    return { transform: [{ translateY: Math.max(0, Math.min(viewTop.value - top - hide, seaH.value - sceneHeight)) }] };
  });
  const strip = useAnimatedStyle(() => ({ opacity: nVoyageScroll(rootY.value + seaY.value - viewTop.value, hide).strip }));

  const chip = { borderRadius: 16, backgroundColor: tokens.sailor.painted.chip, paddingHorizontal: 12, paddingTop: 6, paddingBottom: 8, boxShadow: tokens.sailor.painted['chip-shadow'] };
  const ink = tokens.sailor.painted.ink, muted = tokens.sailor.painted.muted, seaInk = useSailorColors().pairs['sea-ink'];
  return (
    <View onLayout={e => { rootY.value = e.nativeEvent.layout.y; }}>
      <View className="px-3.5 pb-2"><PathHeader lang={lang} sailor /></View>
      <View onLayout={e => { seaY.value = e.nativeEvent.layout.y; seaH.value = e.nativeEvent.layout.height; }}
        style={{ backgroundColor: N_SEA_BASE, overflow: 'hidden', paddingBottom: bottomRoom }}>
        {/* the sea's waves, all the way down, light */}
        {/* the waves from the first frame (one still drawing, cheap); their drift starts once the page is in: the whole
            drawing slides a wave length and back round, one native view (the user, 2026-11-29) */}
        {/* (laid out left to right: in Arabic React Native swaps left and right, the drawing was anchored at the right and
            slid away from the left edge as it drifted; the user, 2026-11-29) */}
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, direction: 'ltr' }}>
          <Animated.View style={[{ position: 'absolute', left: 0, top: 0, opacity: N_SEA_WAVES_OPACITY }, drift]}>
            <Waves bands={bands} width={seaWidth} height={voyage.height + 600} />
          </Animated.View>
        </View>
        {/* under the scene: the shallows, the ripples, the route, the glows; coming in with the islands, fading in as they
            rise (not before them: the glows showed on empty sea, the user 2026-11-29) */}
        {stage >= 3 && (
          <Animated.View entering={FadeIn.duration(600)} pointerEvents="none" style={{ position: 'absolute', left: columnLeft, top: 0, width: W, height: voyage.height, direction: 'ltr', zIndex: 1 }}>
            <Water voyage={voyage} current={current} kindOf={kindOf} />
          </Animated.View>
        )}
        {/* the room the voyage takes, then the badges */}
        <View style={{ height: voyage.height }} />
        <View className="px-4 pt-2"><Badges lang={lang} onPicture /></View>
        {/* the scene, pinned */}
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, zIndex: 10 }, pin]}>
          {/* the still scene from the first frame; the live one under it once the screen is in */}
          {/* (the live scene is built under the still one, with no fade, and the still one is taken away a moment later, once
              the live one has drawn: the two match, so the hand-over doesn't show; a fade over it flashed the dark band,
              the user 2026-11-29) */}
          {stage >= 2 && <View style={{ position: 'absolute', left: 0, right: 0, top: 0 }}><WelcomeScene painted night={false} plainSea={N_SEA_BASE} /></View>}
          {!liveDrawn && <View style={{ position: 'absolute', left: 0, right: 0, top: 0 }}><StillScene width={width} rtl={rtl} /></View>}
          <View style={{ height: voyage.sceneHeight }} />
          <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: voyage.sceneHeight, height: N_VOYAGE_SCROLL.fadeStrip }, strip]}>
            <Svg width="100%" height="100%"><Defs><LinearGradient id="nstrip" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={N_SEA_BASE} /><Stop offset="1" stopColor={N_SEA_BASE} stopOpacity={0} /></LinearGradient></Defs><Rect width="100%" height="100%" fill="url(#nstrip)" /></Svg>
          </Animated.View>
        </Animated.View>
        {/* over it: the islands and their labels, sailing off towards the horizon */}
        {stage >= 3 && <View pointerEvents="box-none" style={{ position: 'absolute', left: columnLeft, top: 0, width: W, height: voyage.height, direction: 'ltr', zIndex: 20 }}>
          {voyage.isles.map((isle, i) => shown(i) && (
            <SailingIsle key={i} isle={isle} sceneHeight={voyage.sceneHeight} horizon={voyage.horizon} hide={hide} rootY={rootY} seaY={seaY} viewTop={viewTop} kind={kindOf(i)}
              label={stops[i]?.name[lang]} onPress={i < stops.length ? () => setOpened(i) : undefined} />
          ))}
          {voyage.labels.map((at, i) => {
            if (!shown(i)) return null;
            const isle = voyage.isles[i];
            const finish = i === stops.length;
            const kind = kindOf(i);
            const words = finish ? (
              <View style={[chip, { direction: rtl ? 'rtl' : 'ltr' }]}>
                <Text className="font-body-semibold text-[15px]" style={{ color: ink }}>{t.finish}</Text>
                <Text className="font-body text-[13px]" style={{ color: muted }}>{t.finishWhen(demoDate(PLAN_DEMO.dueInDays, lang), PLAN_DEMO.dueInDays)}</Text>
              </View>
            ) : (
              <View style={[chip, { direction: rtl ? 'rtl' : 'ltr' }]}>
                <View className="flex-row items-center gap-2">
                  <Text className="font-body-semibold text-[15px]" style={{ color: kind === 'ahead' ? muted : ink }}>{stops[i].name[lang]}</Text>
                  <Stars stop={stops[i]} size={14} />
                </View>
                {kind === 'done' && <Text className="font-body text-[13px]" style={{ color: muted }}>{t.doneOn(demoDate(-(stops[i].doneDaysAgo ?? 0), lang))}</Text>}
                {kind === 'current' && <Text className="font-body-semibold text-[13px]" style={{ color: seaInk }}>{t.youAreHere}</Text>}
              </View>
            );
            // centred above its island (its foot at y); the finish's beside it, on the open side (x its inner edge)
            const place = finish
              ? { top: at.y - 40, height: 80, justifyContent: 'center' as const, ...(rtl ? { left: at.x, width: W - at.x, alignItems: 'flex-start' as const } : { left: 0, width: at.x, alignItems: 'flex-end' as const }) }
              : { top: at.y - 80, height: 80, left: at.x - 150, width: 300, justifyContent: 'flex-end' as const, alignItems: 'center' as const };
            return (
              <FadingLabel key={i} place={place} y={isle.y} h={isle.h} sceneHeight={voyage.sceneHeight} horizon={voyage.horizon} hide={hide} rootY={rootY} seaY={seaY} viewTop={viewTop} onPress={finish ? undefined : () => setOpened(i)}>
                {words}
              </FadingLabel>
            );
          })}
        </View>}
        {/* the sky again, over the islands (cut at the horizon): nothing draws above it; «رحلتك» on it */}
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, zIndex: 30 }, pin]}>
          <SkyCover width={width} rtl={rtl} hide={hide} />
          <View className="absolute inset-x-0 top-0 justify-between px-3.5 pb-2.5" style={{ height: voyage.horizon }}>
            <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1 px-0.5">
              <View className="flex-row items-center gap-1"><Star on size={16} /><Text className="font-body text-[13px]" style={{ color: muted, fontVariant: ['tabular-nums'] }}>{t.tasksOf(totals.tasksDone, totals.tasks)}</Text></View>
              <View className="flex-row items-center gap-1"><GemIcon size={16} /><Text className="font-body text-[13px]" style={{ color: muted, fontVariant: ['tabular-nums'] }}>{t.itemsOf(totals.learned, totals.items)}</Text></View>
            </View>
            <View className="items-start gap-1 px-0.5">
              <Text accessibilityRole="header" className="font-title text-[20px]" style={{ color: ink }}>{t.voyage}</Text>
              <Text className="font-body text-[13px]" style={{ color: muted }}>{t.anyOrder}</Text>
            </View>
          </View>
        </Animated.View>
      </View>
      {opened !== undefined && (
        <BottomSheet title={stops[opened].name[lang]} onClose={() => setOpened(undefined)}>
          {() => <StopDetails stops={stops} index={opened} lang={lang} sailor />}
        </BottomSheet>
      )}
    </View>
  );
}

type Voyage = ReturnType<typeof nVoyage>;
type Isle = Voyage['isles'][number];
type Scroll = { sceneHeight: number; horizon: number; hide: number; rootY: SharedValue<number>; seaY: SharedValue<number>; viewTop: SharedValue<number> };

// An island: shrinking onto its shore and fading as it sails up into the pinned scene (core nIsleFade); the current one
// bobs a little.
const SailingIsle = memo(function SailingIsle({ isle, sceneHeight, horizon, hide, rootY, seaY, viewTop, kind, label, onPress }: Scroll & { isle: Isle; kind: StopKind | 'finish'; label?: string; onPress?: () => void }) {
  const y = isle.y, h = isle.h;
  const fade = useAnimatedStyle(() => {
    const { scale, opacity } = nIsleFade(rootY.value + seaY.value + y - viewTop.value, h, sceneHeight, horizon, hide);
    return { opacity, transform: [{ translateY: (1 - scale) * h / 2 }, { scale }] };
  });
  const picture = <Image source={N_ISLE_ASSETS[isle.name]} fadeDuration={0} style={{ width: isle.w, height: isle.h, opacity: kind === 'ahead' ? 0.8 : 1 }} />;
  const box = { position: 'absolute' as const, left: isle.x, top: isle.y, width: isle.w, height: isle.h };
  // coming in: rising a little out of the sea as it fades in (the user, 2026-11-29), its scroll fade inside
  return (
    <Animated.View entering={ISLE_IN} style={box}>
    <Animated.View style={[{ width: isle.w, height: isle.h }, fade]}>
      {onPress
        ? <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} className="active:scale-97">{picture}</Pressable>
        : <View importantForAccessibility="no-hide-descendants">{picture}</View>}
    </Animated.View>
    </Animated.View>
  );
});
// one small bounce, then still (the user, 2026-11-29: a spring bobbed several times)
const ISLE_IN = FadeInDown.duration(560).easing(Easing.out(Easing.back(1.4)));

// A stop's label: goes earlier than its island (core nLabelFade), riding down with its shrinking top.
function FadingLabel({ place, y, h, sceneHeight, horizon, hide, rootY, seaY, viewTop, onPress, children }: Scroll & { place: object; y: number; h: number; onPress?: () => void; children: React.ReactNode }) {
  const fade = useAnimatedStyle(() => {
    const top = rootY.value + seaY.value + y - viewTop.value;
    const { scale } = nIsleFade(top, h, sceneHeight, horizon, hide);
    return { opacity: nLabelFade(top, h, sceneHeight, horizon, hide), transform: [{ translateY: (1 - scale) * h }, { scale }] };
  });
  return (
    <Animated.View entering={FadeIn.duration(360).delay(180)} pointerEvents="box-none" style={[{ position: 'absolute' }, place]}>
    <Animated.View pointerEvents="box-none" style={[{ flex: 1, justifyContent: (place as { justifyContent?: 'center' | 'flex-end' }).justifyContent, alignItems: (place as { alignItems?: 'center' | 'flex-start' | 'flex-end' }).alignItems }, fade]}>
      {onPress ? <Pressable accessible={false} onPress={onPress} className="active:scale-97">{children}</Pressable> : children}
    </Animated.View>
    </Animated.View>
  );
}

// Under the islands: each one's shallows, the current one's ripples, the route (white; sailed solid up to the current
// island, dots ahead) fading under the shallows, the volcano's and the chest's glows, the chest's sparkles.
function Water({ voyage, current, kindOf }: { voyage: Voyage; current: number; kindOf: (i: number) => StopKind | 'finish' }) {
  return (
    <>
      <Svg width={W} height={voyage.height} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Defs>
          <RadialGradient id="nshal"><Stop offset="0" stopColor={N_SHALLOWS.inner} stopOpacity={0.95} /><Stop offset="0.62" stopColor={N_SHALLOWS.outer} stopOpacity={0.75} /><Stop offset="1" stopColor={N_SHALLOWS.outer} stopOpacity={0} /></RadialGradient>
          <RadialGradient id="ngold"><Stop offset="0" stopColor={N_GOLD.mid} stopOpacity={0.95} /><Stop offset="0.45" stopColor={N_GOLD.edge} stopOpacity={0.55} /><Stop offset="1" stopColor={N_GOLD.edge} stopOpacity={0} /></RadialGradient>
        </Defs>
        {/* (no mask on the phone: an offscreen mask the voyage's size was costly to open; the shallows, drawn over the
            route, hide its ends) */}
        <G>
          {voyage.route.map((d, i) => {
            const sailed = current < 0 || i < current;
            return <Path key={i} d={d} fill="none" stroke="#FFFFFF" strokeOpacity={0.85} strokeWidth={sailed ? 3 : 4} strokeLinecap="round" strokeDasharray={sailed ? undefined : [0.1, 9]} />;
          })}
        </G>
        {voyage.isles.map(({ shallows: s }, i) => <Ellipse key={i} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} fill="url(#nshal)" opacity={kindOf(i) === 'ahead' ? 0.6 : 1} />)}
        {voyage.glows.map((g, i) => <Ellipse key={i} cx={g.cx} cy={g.cy} rx={g.r} ry={g.r} fill="url(#ngold)" />)}
        {voyage.sparkles.map((sp, i) => <G key={i} transform={`translate(${sp.x - sp.size / 2} ${sp.y - sp.size / 2}) scale(${sp.size / 10})`}><Path d={N_SPARK_PATH} fill={N_GOLD.mid} /></G>)}
      </Svg>
      {voyage.isles.map(({ shallows: s }, i) => kindOf(i) === 'current' && (
        <View key={i} style={{ position: 'absolute', left: 0, top: 0 }}>
          {[0, 1600].map(delay => <Ripple key={delay} delay={delay} cx={s.cx} cy={s.cy} rx={s.rx * 0.9} ry={s.ry * 0.9} />)}
        </View>
      ))}
    </>
  );
}

// The sea's waves, one still drawing (on the phone they don't drift: a drawing each, on a clock, cost too much while
// scrolling).
const Waves = memo(function Waves({ bands, width, height }: { bands: NSeaBand[]; width: number; height: number }) {
  return (
    <Svg width={width} height={height}>
      <Defs>{bands.map((band, i) => <LinearGradient key={i} id={`nw${i}`} x1="0" y1={band.top - 6} x2="0" y2={band.top + 40} gradientUnits="userSpaceOnUse"><Stop offset="0" stopColor={band.c1} /><Stop offset="1" stopColor={band.c2} /></LinearGradient>)}</Defs>
      {bands.map((band, i) => <Path key={i} d={band.d} fill={`url(#nw${i})`} />)}
    </Svg>
  );
});

// The sky over the islands, cut at the horizon: one still drawing of the scene's sky, sun and glow (core's same
// geometry), not a second live scene (its clock, its birds).
// `hide`: what tucks under the phone's fixed bar when pinned: drawn flat in the bar's colour (the sky's top), the sky's
// gradient starting under it with a short blend, so the edge under the bar matches it at rest and pinned (the user,
// 2026-11-29: scrolling, the colour under the bar changed).
const SkyCover = memo(function SkyCover({ width, rtl, hide }: { width: number; rtl: boolean; hide: number }) {
  const n = nScene(width, { plainSea: N_SEA_BASE });
  const hz = n.horizon;
  const top = nSkyTop(width, N_PLAN_HORIZON);
  return (
    <View style={{ width, height: hz, overflow: 'hidden', backgroundColor: nSkyTop(width, N_PLAN_HORIZON) }}>
      <View style={{ position: 'absolute', left: 0, top: 0, width, height: n.boxHeight, transform: rtl ? [] : [{ scaleX: -1 }] }}>
        <Svg width={width} height={hz + 2} style={{ position: 'absolute', left: 0, top: 0 }}>
          <Defs><LinearGradient id="nskyc" x1="0" y1={n.sky.y1} x2="0" y2={n.sky.y2} gradientUnits="userSpaceOnUse">{n.sky.stops.map((stop, i) => <Stop key={i} offset={stop.offset} stopColor={stop.color} />)}</LinearGradient></Defs>
          <Rect width={width} height={hz + 2} fill="url(#nskyc)" />
        </Svg>
        <View style={{ position: 'absolute', left: 0, top: 0, width, height: n.boxHeight, transformOrigin: [n.sun.x, hz, 0], transform: [{ scale: N_GLOW_SCALE * n.sun.size }] }}>
          <Image source={N_GLOW_PNG} fadeDuration={0} style={{ position: 'absolute', left: n.glow.left, top: n.glow.top, width: n.glow.width, height: n.glow.height }} />
        </View>
        <Svg width={width} height={hz} style={{ position: 'absolute', left: 0, top: 0 }}><Circle cx={n.sun.cx} cy={n.sun.cy} r={n.sun.r} fill={N_SUN.fill} /></Svg>
      </View>
      <Svg width={width} height={hide + 12} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Defs><LinearGradient id="nskytop" x1="0" y1="0" x2="0" y2={hide + 12} gradientUnits="userSpaceOnUse"><Stop offset="0" stopColor={top} /><Stop offset={hide / (hide + 12)} stopColor={top} /><Stop offset="1" stopColor={top} stopOpacity={0} /></LinearGradient></Defs>
        <Rect width={width} height={hide + 12} fill="url(#nskytop)" />
      </Svg>
    </View>
  );
});
const N_GLOW_PNG = require('../../../../assets/sailor-v2/n/glow.png');

// The scene still, from the first frame (the user, 2026-11-29: the dark blue waves and the reflection at once, without
// their motion): one drawing of its sea bands and gold lines (core's same geometry) under the sky cover, until the
// live scene fades in over it.
const StillScene = memo(function StillScene({ width, rtl }: { width: number; rtl: boolean }) {
  const n = nScene(width, { plainSea: N_SEA_BASE });
  const H = n.boxHeight;
  return (
    <View style={{ width, height: H, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: 0, top: 0, width, height: H, transform: rtl ? [] : [{ scaleX: -1 }] }}>
        <Svg width={width} height={H}>
          <Defs>
            {n.bands.map((b, i) => <LinearGradient key={i} id={`nsb${i}`} x1="0" y1={b.top - 6} x2="0" y2={Math.min(H, b.top + 40)} gradientUnits="userSpaceOnUse"><Stop offset="0" stopColor={b.c1} /><Stop offset="1" stopColor={b.c2} /></LinearGradient>)}
            <LinearGradient id="nsg" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={N_GOLD.edge} stopOpacity="0" /><Stop offset="0.18" stopColor={N_GOLD.edge} stopOpacity="0.9" />
              <Stop offset="0.5" stopColor={N_GOLD.mid} /><Stop offset="0.82" stopColor={N_GOLD.edge} stopOpacity="0.9" />
              <Stop offset="1" stopColor={N_GOLD.edge} stopOpacity="0" />
            </LinearGradient>
          </Defs>
          {n.bands.map((b, i) => <Path key={i} d={b.d} transform="translate(4 0)" fill={`url(#nsb${i})`} />)}
          {n.glints.map((g, i) => <Rect key={i} x={n.sun.x - g.half * 0.93} y={g.y - g.height / 2} width={2 * g.half * 0.93} height={g.height} rx={g.height / 2} fill="url(#nsg)" opacity={0.89 * N_GLINT_OPACITY} />)}
        </Svg>
      </View>
    </View>
  );
});
