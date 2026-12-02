import { useState } from 'react';
import { I18nManager, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { SvgXml } from 'react-native-svg';
import { NATURE_OBJECTS } from '@edu-ai/core/lib/natureObjects';
import { SEA_BAND, bandEdge, planBands, type Nature, type PlanBand } from '@edu-ai/core/lib/sailorPlanLayers';
import { nightColor, nightColors } from '@edu-ai/core/lib/sailorNight';
import { useAppScheme } from '../../lib/theme';

// The kids' theme «البحّار»'s plan picture (docs/kids-theme.md, Plan cards as nature bands; the web's PlanCardStrip
// `fill` with NatureBands): it fills its card. A nature's pale bands from the start (the leading side) to the
// destination, wavy edges, one sea, an object on each land band at the picture's foot, a soft light from the start,
// the flag at the destination (its pole in front, its cloth flying back over the card); near the foot, the plan's
// route: a solid white path walked, white dots ahead, a white pin with a violet middle, the start a white dot. By
// night, the night's colours (core's lib/sailorNight). The bands and their rules are core's (lib/sailorPlanLayers).
const A = 4, WAVES = 3, MID = 12, ROUTE_START = 22, ROUTE_END = 34, ROUTE_FOOT = 28;

export function PlanPicture({ uid, percent, seaAt, nature }: { uid: string; percent: number; seaAt?: number; nature?: Nature }) {
  const [{ width, height }, setBox] = useState({ width: 330, height: 150 });
  const dark = useAppScheme() === 'dark';
  const rtl = I18nManager.isRTL;
  const bands = planBands(uid, seaAt, nature);
  const night = (c: string) => (dark ? nightColor(c, 0.32) : c);
  const X = (x: number) => (rtl ? width - x : x);
  const outline = (b: PlanBand, i: number) => {
    const a = bandEdge(b.from, i, width, height);
    const z = bandEdge(b.to, i + 1, width, height).reverse();
    if (i === bands.length - 1) z.forEach(pt => { pt[0] = width + 40; });
    return 'M' + [...a, ...z].map(([x, y]) => `${X(x).toFixed(1)} ${y.toFixed(1)}`).join(' L') + 'Z';
  };
  // the route: a gentle wave from the start dot to near the destination, `ROUTE_FOOT` above the foot
  const rw = Math.max(1, width - ROUTE_START - ROUTE_END), top = height - ROUTE_FOOT - MID;
  const waveY = (x: number) => top + MID + A * Math.sin((2 * Math.PI * WAVES * x) / rw);
  const path = (from: number, to: number) => {
    const steps = Math.max(2, Math.ceil((to - from) / 2)), pts: string[] = [];
    for (let i = 0; i <= steps; i++) { const x = from + ((to - from) * i) / steps; pts.push(`${X(ROUTE_START + x).toFixed(1)} ${waveY(x).toFixed(1)}`); }
    return `M${pts.join(' L')}`;
  };
  const p = Math.min(100, Math.max(0, percent)), walked = (p / 100) * rw;
  let land = 0;
  return (
    // (left to right whatever the app's direction: the objects' places are already mirrored for Arabic, X())
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, direction: 'ltr' }}
      onLayout={e => setBox({ width: e.nativeEvent.layout.width || 330, height: e.nativeEvent.layout.height || 150 })}>
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id="light" x1={rtl ? 1 : 0} y1="0" x2={rtl ? 0 : 1} y2="0">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={dark ? 0.12 : 0.35} /><Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </LinearGradient>
        </Defs>
        {bands.map((b, i) => (
          <Path key={i} d={outline(b, i)} fill={night(b.color)} stroke={b.kind === 'sea' ? night(SEA_BAND.shallow) : undefined} strokeWidth={b.kind === 'sea' ? 8 : undefined} />
        ))}
        <Rect width={width} height={height} fill="url(#light)" />
        {/* the destination's flag, on the last land band */}
        <G x={X(width - 26)} y={height - ROUTE_FOOT - MID + MID + 4}>
          <Ellipse cx={2} cy={1} rx={8} ry={2.4} fill="#000000" opacity={0.15} />
          <Path d={rtl ? 'M0 -32 L20 -26 L0 -20z' : 'M0 -32 L-20 -26 L0 -20z'} fill={night('#8E78FF')} stroke="#FFFFFF" strokeWidth={2} strokeLinejoin="round" />
          <Path d="M0 0 V-32" stroke={night('#7A4E29')} strokeWidth={2.6} strokeLinecap="round" />
          <Circle cx={0} cy={-33} r={2.2} fill="#FFC93D" />
        </G>
        {/* the route: walked solid white, ahead white dots; the start a white dot, violet in the middle */}
        {p > 0 && <Path d={path(0, walked)} fill="none" stroke="#FFFFFF" strokeWidth={3.5} strokeLinecap="round" opacity={0.95} />}
        {p < 100 && <Path d={path(walked, rw)} fill="none" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" strokeDasharray="1 7" />}
        <Circle cx={X(ROUTE_START)} cy={waveY(0)} r={6} fill="#FFFFFF" /><Circle cx={X(ROUTE_START)} cy={waveY(0)} r={2.5} fill="#7C5CFA" />
        {p < 100 && <><Circle cx={X(ROUTE_START + walked)} cy={waveY(walked)} r={10} fill="#FFFFFF" /><Circle cx={X(ROUTE_START + walked)} cy={waveY(walked)} r={5.5} fill="#8E78FF" /></>}
      </Svg>
      {/* an object of the nature on each land band, at the picture's foot */}
      {bands.map((b, i) => {
        if (b.kind !== 'land' || !b.object || i === bands.length - 1) return null;
        const row = land++ % 2, x = X(((b.from + b.to) / 2) * width + (row ? 6 : -6)), k = height > 120 ? 0.8 : 0.62, y = height * 0.93;
        const svg = dark ? nightColors(NATURE_OBJECTS[b.object], 0.3) : NATURE_OBJECTS[b.object];
        return <SvgXml key={i} xml={`<svg viewBox="-20 -40 40 44" width="40" height="44">${svg}</svg>`} width={40 * k} height={44 * k}
          style={{ position: 'absolute', left: x - 20 * k, top: y - 40 * k }} />;
      })}
    </View>
  );
}
