import { useEffect, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, G, Mask, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { AppLang } from '@edu-ai/core/lang';
import { PLAN_DEMO, demoDate, planDemoTotals, stopKind } from '@edu-ai/core/lib/planDemo';
import { PLAN_PATH_WORDS } from '@edu-ai/core/lib/planPathWords';
import { GemIcon } from '../../learning/GemIcon';
import { PathHeader } from '../../plan/MilestonePath';
import { Star, Stars, StopDetails } from '../../plan/StopDetails';
import { SailorIcon } from '../SailorIcon';
import { BottomSheet } from '../../ui/bottom-sheet';
import { Text } from '../../ui/text';
import { useSailorColors, useThemeColors } from '../../../lib/theme';

// «البحّار ٢»'s plan page on the phone (docs/plan-trail.md; the web's IslandsVoyage; the canvas's Sailor v2 "plan,
// islands A1–A4"): the header (PathHeader), «رحلتك» in any order with the tasks done and what's learned, then the
// voyage: a painted island per stop down the sea, the route from island to island (solid where sailed, dots ahead,
// 70% white, cut out under every island), each island's label beside it (its name and a star per task; a done one its
// date), the current island's ripples, the finish island with its date, and the voyage's badges. Islands ahead faded.
// A tap on an island (or its label) opens its details in a small-sheet (StopDetails, Sailor's stars). Core's sample
// plan (lib/planDemo). Drawn at a phone's width (390), centred on the sea on wider screens; laid out left to right
// (its places are physical; React Native swaps left and right in an Arabic app), its words in their own direction.
const W = 390;
const SIZE = 150;
const FINISH = 170;
const POS: [number, number][] = [[206, 20], [34, 230], [206, 440], [34, 650], [206, 860]];
const FINISH_POS: [number, number] = [24, 1070];
const HEIGHT = 1260;
const ISLES = ['tropical', 'forest', 'desert', 'snow', 'volcano'] as const;
const PICTURES = {
  tropical: require('../../../../assets/sailor-v2/tropical.png'),
  forest: require('../../../../assets/sailor-v2/forest.png'),
  desert: require('../../../../assets/sailor-v2/desert.png'),
  snow: require('../../../../assets/sailor-v2/snow.png'),
  volcano: require('../../../../assets/sailor-v2/volcano.png'),
  finish: require('../../../../assets/sailor-v2/finish.png'),
};
// Each island picture's land (left, bottom, right, as parts of the picture): the ripples and the route's cut-outs.
const LAND: Record<keyof typeof PICTURES, [number, number, number]> = {
  tropical: [0.079, 0.669, 0.807], forest: [0.06, 0.731, 0.914], desert: [0.055, 0.726, 0.905],
  snow: [0.152, 0.614, 0.84], volcano: [0.086, 0.705, 0.843], finish: [0.043, 0.771, 0.812],
};
type Placed = { x: number; y: number; size: number; name: keyof typeof PICTURES };

export function IslandsVoyage({ lang }: { lang: AppLang }) {
  const t = PLAN_PATH_WORDS[lang];
  const colors = useThemeColors();
  const water = useSailorColors().world.water;
  const stops = PLAN_DEMO.stops.slice(0, POS.length);
  const totals = planDemoTotals(PLAN_DEMO.stops);
  const [opened, setOpened] = useState<number>();
  const current = stops.findIndex((_, i) => stopKind(stops, i) === 'current');
  const placed: Placed[] = [...POS.slice(0, stops.length).map(([x, y], i) => ({ x, y, size: SIZE, name: ISLES[i % ISLES.length] })), { x: FINISH_POS[0], y: FINISH_POS[1], size: FINISH, name: 'finish' as const }];
  const points = placed.map(p => [p.x + p.size / 2, p.y + p.size * 0.6] as const);
  const rtl = lang === 'ar';
  const label = { borderRadius: 16, backgroundColor: colors.surface, paddingHorizontal: 12, paddingVertical: 6, boxShadow: `0 0 0 1px ${colors['card-ring']}, 0 6px 14px -8px rgba(20,60,90,0.45)` };
  return (
    <View className="gap-3">
      <View className="px-3.5">
        <PathHeader lang={lang} sailor />
        <View className="flex-row items-start justify-between gap-3 px-0.5 pt-5">
          <View className="gap-1">
            <Text accessibilityRole="header" className="font-title text-[20px] text-text">{t.voyage}</Text>
            <Text className="font-body text-[13px] text-text-faint">{t.anyOrder}</Text>
          </View>
          <View className="items-start gap-1">
            <View className="flex-row items-center gap-1"><Star on size={16} /><Text className="font-body text-[13px] text-text-faint">{t.tasksOf(totals.tasksDone, totals.tasks)}</Text></View>
            <View className="flex-row items-center gap-1"><GemIcon size={16} /><Text className="font-body text-[13px] text-text-faint">{t.itemsOf(totals.learned, totals.items)}</Text></View>
          </View>
        </View>
      </View>
      <View style={{ backgroundColor: water }}>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: HEIGHT, backgroundColor: '#FFFFFF', opacity: 0.28 }} />
        <View style={{ width: W, height: HEIGHT, alignSelf: 'center', direction: 'ltr' }}>
          <Route points={points} current={current} placed={placed} />
          {placed.map((p, i) => {
            const kind = i < stops.length ? stopKind(stops, i) : 'finish';
            const picture = (
              <>
                {kind === 'current' && <Ripples name={p.name} size={p.size} />}
                <Image source={PICTURES[p.name]} style={{ width: p.size, height: p.size, opacity: kind === 'ahead' ? 0.55 : 1 }} />
              </>
            );
            return i < stops.length ? (
              <Pressable key={i} accessibilityRole="button" accessibilityLabel={stops[i].name[lang]} onPress={() => setOpened(i)} className="active:scale-97" style={{ position: 'absolute', left: p.x, top: p.y, width: p.size, height: p.size }}>{picture}</Pressable>
            ) : (
              <View key={i} importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: p.x, top: p.y, width: p.size, height: p.size }}>{picture}</View>
            );
          })}
          {stops.map((stop, i) => {
            const [x, y] = POS[i];
            const kind = stopKind(stops, i);
            const onLeft = x + SIZE / 2 < W / 2;
            return (
              <Pressable key={i} accessible={false} onPress={() => setOpened(i)} style={{ position: 'absolute', top: y + SIZE * 0.52 - (kind === 'done' ? 26 : 16), ...(onLeft ? { left: x + SIZE - 6 } : { right: W - x - 6 }) }}>
                <View style={[label, { direction: rtl ? 'rtl' : 'ltr' }]}>
                  <View className="flex-row items-center gap-1.5">
                    <Text className={`font-body-semibold text-[13px] ${kind === 'ahead' ? 'text-text-muted' : 'text-text'}`}>{stop.name[lang]}</Text>
                    <Stars stop={stop} size={14} />
                  </View>
                  {kind === 'done' && <Text className="font-body text-[13px] text-text-muted">{t.doneOn(demoDate(-(stop.doneDaysAgo ?? 0), lang))}</Text>}
                </View>
              </Pressable>
            );
          })}
          <View style={[label, { position: 'absolute', left: FINISH_POS[0] + FINISH - 4, top: FINISH_POS[1] + 66, direction: rtl ? 'rtl' : 'ltr' }]}>
            <Text className="font-body-semibold text-[13px] text-text">{t.finish}</Text>
            <Text className="font-body text-[13px] text-text-muted">{t.finishWhen(demoDate(PLAN_DEMO.dueInDays, lang), PLAN_DEMO.dueInDays)}</Text>
          </View>
        </View>
        <View className="px-4 pb-6"><Badges lang={lang} /></View>
      </View>
      {opened !== undefined && (
        <BottomSheet title={stops[opened].name[lang]} onClose={() => setOpened(undefined)}>
          {() => <StopDetails stops={stops} index={opened} lang={lang} sailor />}
        </BottomSheet>
      )}
    </View>
  );
}

// The route: a curve from island to island (solid where sailed, small dots ahead), 70% white, cut out under every
// island so it never shows through their clear water or the faded ones.
function Route({ points, current, placed }: { points: (readonly [number, number])[]; current: number; placed: Placed[] }) {
  return (
    <Svg width={W} height={HEIGHT} style={{ position: 'absolute', left: 0, top: 0 }}>
      <Defs>
        <Mask id="voyageRoute" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={HEIGHT}>
          <Rect width={W} height={HEIGHT} fill="#FFFFFF" />
          {placed.map((p, i) => {
            const [l, b, r] = LAND[p.name];
            const rx = ((r - l) / 2 + 0.08) * p.size;
            return <Ellipse key={i} cx={p.x + ((l + r) / 2) * p.size} cy={p.y + (b - 0.16) * p.size} rx={rx} ry={rx * 0.62} fill="#000000" />;
          })}
        </Mask>
      </Defs>
      <G mask="url(#voyageRoute)">
        {points.slice(0, -1).map(([x0, y0], i) => {
          const [x1, y1] = points[i + 1];
          const my = (y0 + y1) / 2;
          const sailed = current < 0 || i < current;
          return <Path key={i} d={`M${x0} ${y0} C${x0} ${my} ${x1} ${my} ${x1} ${y1}`} fill="none" stroke="#FFFFFF" strokeOpacity={0.7} strokeWidth={sailed ? 2.5 : 3.5} strokeLinecap="round" strokeDasharray={sailed ? undefined : [0.1, 8]} />;
        })}
      </G>
    </Svg>
  );
}

// The current island: a soft light on the water under it and two thin ripples spreading round its shore, behind it
// (each ripple a native view growing and fading; still with reduced motion).
function Ripples({ name, size }: { name: keyof typeof PICTURES; size: number }) {
  const [l, b, r] = LAND[name];
  const cx = ((l + r) / 2) * size, rx = ((r - l) / 2 + 0.08) * size, ry = rx * 0.42, cy = (b - 0.13) * size;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: size, height: size }}>
      <Svg width={size} height={size} style={{ position: 'absolute', overflow: 'visible' }}>
        <Defs><RadialGradient id={`glow-${name}`}><Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.75} /><Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} /></RadialGradient></Defs>
        <Ellipse cx={cx} cy={cy} rx={rx * 1.25} ry={ry * 1.35} fill={`url(#glow-${name})`} />
      </Svg>
      {[0, 1600].map(delay => <Ripple key={delay} delay={delay} cx={cx} cy={cy} rx={rx} ry={ry} />)}
    </View>
  );
}

export function Ripple({ delay, cx, cy, rx, ry }: { delay: number; cx: number; cy: number; rx: number; ry: number }) {
  const reduce = useReducedMotion();
  const k = useSharedValue(0);
  useEffect(() => {
    if (!reduce) k.value = withDelay(delay, withRepeat(withTiming(1, { duration: 3200, easing: Easing.out(Easing.quad) }), -1, false));
  }, [k, delay, reduce]);
  const style = useAnimatedStyle(() => (reduce ? { opacity: 0.8 } : { opacity: 0.9 * (1 - k.value), transform: [{ scale: 0.82 + 0.4 * k.value }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: cx - rx - 2, top: cy - ry - 2, width: 2 * rx + 4, height: 2 * ry + 4 }, style]}>
      <Svg width={2 * rx + 4} height={2 * ry + 4}><Ellipse cx={rx + 2} cy={ry + 2} rx={rx} ry={ry} fill="none" stroke="#FFFFFF" strokeWidth={2} /></Svg>
    </Animated.View>
  );
}

// The voyage's badges (Sailor's own: a flat icon on a tinted disc, white-ringed, tilted; one still to win on
// surface-2, faint), full width as Sailor's badges box.
// `onPicture` (N's plan page, the box on the sea): white UI on a picture, the sticker shadow without the hairline.
export function Badges({ lang, onPicture = false }: { lang: AppLang; onPicture?: boolean }) {
  const t = PLAN_PATH_WORDS[lang];
  const colors = useThemeColors();
  const pairs = useSailorColors().pairs;
  const won = PLAN_DEMO.badges.filter(badge => badge.won).length;
  const look = {
    first: { icon: 'plans' as const, tint: colors['live-tint'], tilt: -6 },
    perfect: { icon: 'star' as const, tint: pairs['sand-tint'], tilt: 5 },
    halfway: { icon: 'plans' as const, tint: pairs['sea-tint'], tilt: 0 },
  };
  return (
    <View className="gap-3.5 rounded-[24px] bg-surface p-4" style={{ boxShadow: onPicture ? '0 6px 14px -8px rgba(20,60,90,0.45)' : `0 0 0 1px ${colors['card-ring']}, 0 6px 14px -8px rgba(20,60,90,0.45)` }}>
      <View className="flex-row items-baseline justify-between gap-2">
        <Text accessibilityRole="header" className="font-title text-[17px] text-text">{t.badges}</Text>
        <Text className="font-body text-[13px] text-text-faint">{t.badgesOf(won, PLAN_DEMO.badges.length)}</Text>
      </View>
      <View className="flex-row gap-1">
        {PLAN_DEMO.badges.map(badge => {
          const l = look[badge.key];
          return (
            <View key={badge.key} className="flex-1 items-center gap-2 pt-1">
              <View
                className="size-15 items-center justify-center rounded-full"
                style={badge.won
                  ? { backgroundColor: l.tint, transform: [{ rotate: `${l.tilt}deg` }], boxShadow: `0 0 0 4px ${colors.surface}, 0 6px 14px -8px rgba(20,60,90,0.45)` }
                  : { backgroundColor: colors['surface-2'] }}
              >
                <View style={{ opacity: badge.won ? 1 : 0.3 }}><SailorIcon name={l.icon} size={36} /></View>
              </View>
              <View className="items-center">
                <Text className={`font-body-semibold text-[13px] ${badge.won ? 'text-text' : 'text-text-faint'}`}>{badge.name[lang]}</Text>
                <Text className="font-body text-[13px] text-text-faint">{badge.line[lang]}</Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}
