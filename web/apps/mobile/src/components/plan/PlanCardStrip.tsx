import { useState } from 'react';
import { I18nManager, View } from 'react-native';
import { Text } from '../ui/text';
import Svg, { Path, Rect } from 'react-native-svg';
import { useTrailColors } from '../../lib/theme';

// The top of a plan's card (the web's PlanCardStrip, the canvas's
// PlanCardA2): a strip of the trail's paper sea, its route running from a
// start dot on the leading side toward the plan's island, which comes in from
// the trailing edge, part of it showing, its flag on it. The route is the
// plan's progress: the walked part in dots of the status colour, the rest in
// the card's route colour (light: a sea blue, the web's), a marker where the learner has reached, the
// percentage on a pill above it. The route a gentle wave of small dots. The
// sea stretches to the card's width; the island keeps its size.

const W_ISLAND = 70;
const NATURES = 6;
const A = 4;
const WAVES = 3;
// Smaller and closer (2026-11-25, the user's call, the web's; they were 2.6 every 7).
const DOT = 1.6;
const GAP = 5;
const MID = 12;
const VIOLET = '#7C5CFA';

function blob(cx: number, cy: number, r: number, seed: number, k = 0.14, squash = 0.62): string {
  const pts: string[] = [];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * 2 * Math.PI;
    const rr = r * (1 + k * Math.sin(3 * a + seed) + k * 0.6 * Math.sin(5 * a + seed * 1.7));
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * squash * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join(' L')}Z`;
}
function seedOf(uid: string): number {
  let h = 0;
  for (const ch of uid) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}
const waveY = (x: number, width: number) => MID + A * Math.sin((2 * Math.PI * WAVES * x) / Math.max(1, width));
function wavePath(from: number, to: number, width: number, rtl: boolean): string {
  const pts: string[] = [];
  const steps = Math.max(2, Math.ceil((to - from) / 2));
  for (let i = 0; i <= steps; i++) {
    const x = from + ((to - from) * i) / steps;
    pts.push(`${(rtl ? width - x : x).toFixed(1)} ${waveY(x, width).toFixed(1)}`);
  }
  return `M${pts.join(' L')}`;
}

export function PlanCardStrip({ uid, percent, color, label }: { uid: string; percent: number; color: string; label: string }) {
  const c = useTrailColors();
  const rtl = I18nManager.isRTL;
  const seed = seedOf(uid);
  const nature = seed % NATURES;
  const s = (seed % 97) / 10;
  const p = Math.min(100, Math.max(0, percent));
  const pillAt = Math.min(92, Math.max(8, p));
  const [width, setWidth] = useState(0);
  const walked = (p / 100) * width;
  // A point along the route (from its start), in the box's own x.
  const at = (x: number) => (rtl ? width - x : x);
  const shore = c[`shore-${nature}` as keyof typeof c];
  const land = c[`land-${nature}` as keyof typeof c];
  const [pillWidth, setPillWidth] = useState(0);
  return (
    <View className="h-24 overflow-hidden" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Svg width="100%" height="100%" viewBox="0 0 248 96" preserveAspectRatio="none" style={{ position: 'absolute' }}>
        <Rect width={248} height={96} fill={c['sea-0']} />
        <Path d="M0 30 C50 20 90 40 140 30 S220 20 248 32 L248 96 L0 96Z" fill={c['sea-1']} />
        <Path d="M0 74 C55 66 100 84 150 72 S220 66 248 76 L248 96 L0 96Z" fill={c['sea-2']} />
      </Svg>
      {/* The island at the trailing edge, cut by it, its flag on it (drawn
          for right to left: mirrored in English). */}
      <Svg width={W_ISLAND} height={96} viewBox={`0 0 ${W_ISLAND} 96`} style={{ position: 'absolute', top: 0, end: 0, transform: rtl ? undefined : [{ scaleX: -1 }] }}>
        <Path d={blob(4, 54, 48, 0.7 + s)} fill={shore} />
        <Path d={blob(0, 52, 36, 1.7 + s)} fill={land} />
        <Rect x={20} y={18} width={2.5} height={32} rx={1} fill={c['card-pole']} />
        <Path d="M22.5 18 L41 24 L22.5 30Z" fill={VIOLET} />
      </Svg>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={label}
        accessibilityValue={{ min: 0, max: 100, now: Math.round(p) }}
        className="absolute h-6"
        style={{ top: 46, start: 22, end: 34 }}
        onLayout={e => setWidth(e.nativeEvent.layout.width)}
      >
        {/* Its marks placed in physical px, mirrored here for right to left
            (`at`): laid out left to right, so the app's own flip in Arabic
            doesn't mirror them back. */}
        {width > 0 && (
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, width, direction: 'ltr' }}>
            <Svg width={width} height={24} style={{ position: 'absolute', overflow: 'visible' }}>
              {p > 0 && <Path d={wavePath(0, walked, width, rtl)} fill="none" stroke={color} strokeWidth={DOT} strokeLinecap="round" strokeDasharray={`0 ${GAP}`} />}
              {p < 100 && <Path d={wavePath(walked, width, width, rtl)} fill="none" stroke={c['card-route']} strokeWidth={DOT} strokeLinecap="round" strokeDasharray={`0 ${GAP}`} />}
            </Svg>
            {/* The start: a white dot, violet in the middle. */}
            <View className="absolute size-3 items-center justify-center rounded-full" style={{ backgroundColor: c.paper, left: at(0) - 6, top: waveY(0, width) - 6 }}>
              <View className="rounded-full" style={{ width: 5, height: 5, backgroundColor: VIOLET }} />
            </View>
            {/* Where the learner has reached (none at the end: the island's). */}
            {p < 100 && (
              <View className="absolute items-center justify-center rounded-full" style={{ width: 15, height: 15, backgroundColor: c.paper, left: at(walked) - 7.5, top: waveY(walked, width) - 7.5 }}>
                <View className="rounded-full" style={{ width: 9, height: 9, backgroundColor: color }} />
              </View>
            )}
            {/* The percentage above it. */}
            <View
              onLayout={e => setPillWidth(e.nativeEvent.layout.width)}
              className="absolute rounded-full px-2 py-0.5"
              style={{ backgroundColor: c.paper, left: at((pillAt / 100) * width) - pillWidth / 2, bottom: 24 - waveY((pillAt / 100) * width, width) + 11, opacity: pillWidth ? 1 : 0 }}
            >
              <Text className="font-title text-[13px] text-text" style={{ fontVariant: ['tabular-nums'] }}>{Math.round(p)}%</Text>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}
