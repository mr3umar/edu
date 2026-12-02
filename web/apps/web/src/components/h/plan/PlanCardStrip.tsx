import { useLayoutEffect, useRef, useState } from 'react';
import { SEA_BAND, bandEdge, planBands, type Nature, type PlanBand } from '@edu-ai/core/lib/sailorPlanLayers';
import { nightColor, nightColors } from '@edu-ai/core/lib/sailorNight';
import { cn } from '../../../lib/utils';
import { useAppStyle } from '../../../lib/appStyle';
import { NATURE_OBJECTS } from '../../sailor/natureObjects';
import { useScheme } from '../useScheme';
import './PlanTrail.css';

// The top of a plan's card (the canvas's PlanCardA2): a strip of the trail's
// paper sea, its route running straight from a start dot on the leading side
// toward the plan's island, which comes in from the trailing edge, only part
// of it showing, its flag on it. The route is the plan's progress: the part
// walked in dots of the status colour, the rest in the route's white dots, a
// marker where the learner has reached, the percentage on a pill above it.
// The route a gentle wave of small dots (2026-11-08: a little curly, thinner).
// Laid out to fit any card's width: the sea stretches, the island keeps its
// size at the trailing edge, the route and the marker go by percent.

const W_ISLAND = 70;
// Its land by nature (PlanTrail.css), chosen by the plan so each card has its own.
const NATURES = 6;

function blob(cx: number, cy: number, r: number, seed: number, k = 0.14, squash = 0.62): string {
  const pts: string[] = [];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * 2 * Math.PI;
    const rr = r * (1 + k * Math.sin(3 * a + seed) + k * 0.6 * Math.sin(5 * a + seed * 1.7));
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * squash * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join(' L')}Z`;
}

// A stable number from the plan's uid: its island's nature and outline.
function seedOf(uid: string): number {
  let h = 0;
  for (const ch of uid) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

// The route: a gentle wave, just WAVES of them along it whatever its width
// (A px up and down), drawn as small round dots (DOT across, every GAP), as
// the trail's route.
const A = 4;
const WAVES = 3;
// (1.6 since 2026-11-25, the user's call: smaller; it was 2.6.)
const DOT = 1.6;
// (5 since 2026-11-25, the user's call: closer; it was 7.)
const GAP = 5;
const MID = 12;
const waveY = (x: number, width: number) => MID + A * Math.sin((2 * Math.PI * WAVES * x) / Math.max(1, width));
// The wave from `from` to `to` (along the route, from its start), as a path
// in the box's own coordinates (mirrored right to left).
function wavePath(from: number, to: number, width: number, rtl: boolean): string {
  const pts: string[] = [];
  const steps = Math.max(2, Math.ceil((to - from) / 2));
  for (let i = 0; i <= steps; i++) {
    const x = from + ((to - from) * i) / steps;
    pts.push(`${(rtl ? width - x : x).toFixed(1)} ${waveY(x, width).toFixed(1)}`);
  }
  return `M${pts.join(' L')}`;
}

export function PlanCardStrip({ uid, percent, color, label, seaAt, nature: sailorNature, fill = false }: {
  uid: string;
  // The kids' theme: the card's nature in a list (core's planNatures, in turn).
  nature?: Nature;
  // The kids' theme's card (the user's choice, 2026-11-16): the pale picture
  // fills the whole card, the route near its foot, no percentage (the words
  // on the card say how far).
  fill?: boolean;
  // The kids' theme: where this card's sea band goes (core's planSeas, so
  // cards in a list differ); by the plan alone without it.
  seaAt?: number;
  // 0–100: how far along the route.
  percent: number;
  // The status colour (a CSS colour) for the walked dots and the marker.
  color: string;
  // The progress in words (screen readers).
  label: string;
}) {
  const seed = seedOf(uid);
  const nature = seed % NATURES;
  const s = (seed % 97) / 10;
  const p = Math.min(100, Math.max(0, percent));
  // The pill stays inside the route's ends.
  const pillAt = Math.min(92, Math.max(8, p));
  // The route's width (its wave is drawn to it) and direction.
  const route = useRef<HTMLDivElement>(null);
  const [{ width, rtl }, setBox] = useState({ width: 0, rtl: false });
  useLayoutEffect(() => {
    const el = route.current;
    if (!el) return;
    const measure = () => setBox({ width: el.clientWidth, rtl: getComputedStyle(el).direction === 'rtl' });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const walked = (p / 100) * width;
  const sailor = useAppStyle() === 'sailor';
  const dark = useScheme() === 'dark';
  return (
    <div className={cn('overflow-hidden', fill ? 'absolute inset-0' : 'relative h-24')} aria-hidden="true">
      {/* The kids' theme: the same strip, its picture a nature's bands (the
          route, the start and the marker as H's). */}
      {sailor ? <NatureBands uid={uid} seaAt={seaAt} nature={sailorNature} dark={dark} routeMid={fill ? -40 : 58} /> : <>
      {/* The sea: bands of paper, stretched to the card's width. */}
      <svg viewBox="0 0 248 96" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <rect width="248" height="96" fill="var(--trail-sea-0)" />
        <path d="M0 30 C50 20 90 40 140 30 S220 20 248 32 L248 96 L0 96Z" fill="var(--trail-sea-1)" />
        <path d="M0 74 C55 66 100 84 150 72 S220 66 248 76 L248 96 L0 96Z" fill="var(--trail-sea-2)" />
      </svg>
      {/* The island at the trailing edge, cut by it, its flag on it (drawn
          for right to left: mirrored in English). */}
      <svg viewBox={`0 0 ${W_ISLAND} 96`} className="absolute end-0 top-0 h-24 ltr:-scale-x-100" style={{ width: W_ISLAND }}>
        <path d={blob(4, 54, 48, 0.7 + s)} fill={`var(--trail-shore-${nature})`} />
        <path d={blob(0, 52, 36, 1.7 + s)} fill={`var(--trail-land-${nature})`} />
        <rect x="20" y="18" width="2.5" height="32" rx="1" fill="var(--trail-card-pole)" />
        <path d="M22.5 18 L41 24 L22.5 30Z" fill="#7C5CFA" />
      </svg>
      </>}
      {/* The route, from the start dot (leading side) onto the island's shore:
          a gentle wave of dots, the walked part in the status colour. */}
      <div ref={route} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p)} className={cn('absolute h-6 start-[22px] end-[34px]', fill ? 'bottom-7' : 'top-[46px]')}>
        {width > 0 && (
          <svg className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
            {/* The kids' theme's card (the boards): a solid white path walked, white dots ahead.
                H: the dots ahead in the card's route colour (light: a sea blue, as
                small white dots were lost on the pale sea; 2026-11-25, the user). */}
            {p > 0 && <path d={wavePath(0, walked, width, rtl)} fill="none" stroke={fill ? '#FFFFFF' : color} strokeWidth={fill ? 3.5 : DOT} strokeLinecap="round" strokeDasharray={fill ? undefined : `0 ${GAP}`} opacity={fill ? 0.95 : undefined} />}
            {p < 100 && <path d={wavePath(walked, width, width, rtl)} fill="none" stroke={fill ? '#FFFFFF' : 'var(--trail-card-route)'} strokeWidth={fill ? 2.2 : DOT} strokeLinecap="round" strokeDasharray={fill ? '1 7' : `0 ${GAP}`} />}
          </svg>
        )}
        {/* The start: a white dot, violet in the middle. */}
        <span className="absolute flex size-3 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--trail-paper)] start-0 ltr:-translate-x-1/2 rtl:translate-x-1/2" style={{ top: waveY(0, width) }}>
          <span className="size-[5px] rounded-full bg-[#7C5CFA]" />
        </span>
        {/* Where the learner has reached (none at the end: the island's). */}
        {p < 100 && (
          <span
            className={cn('absolute flex -translate-y-1/2 items-center justify-center rounded-full ltr:-translate-x-1/2 rtl:translate-x-1/2', fill ? 'size-5 bg-white shadow-[0_3px_6px_-2px_rgba(0,0,0,0.25)]' : 'size-[15px] bg-[var(--trail-paper)]')}
            style={{ insetInlineStart: `${p}%`, top: waveY(walked, width) }}
          >
            {/* The boards' pin: white, violet in the middle. */}
            <span className={cn('rounded-full', fill ? 'size-[11px]' : 'size-[9px]')} style={{ background: fill ? '#8E78FF' : color }} />
          </span>
        )}
        {/* The percentage above it (not on the kids' theme's card: its chips say it). */}
        {!fill && <span
          className={cn('absolute rounded-full bg-[var(--trail-paper)] px-2 py-0.5 font-title text-[13px] font-semibold tabular-nums text-text ltr:-translate-x-1/2 rtl:translate-x-1/2')}
          style={{ insetInlineStart: `${pillAt}%`, bottom: 24 - waveY((pillAt / 100) * width, width) + 11 }}
        >
          {Math.round(p)}%
        </span>}
      </div>
    </div>
  );
}

// The kids' theme «البحّار»'s picture (docs/kids-theme.md; the bands and
// their rules core's lib/sailorPlanLayers): a nature's bands from the start
// to the destination, wavy edges, one sea, an object on each land band, a
// soft light from the start, the flag at the destination (its pole in front
// of the cloth). By night, the night's colours (core's lib/sailorNight).
const H_STRIP = 96;
// `routeMid`: the route's middle from the top (negative: from the foot), where the flag stands.
function NatureBands({ uid, seaAt, nature, dark, routeMid }: { uid: string; seaAt?: number; nature?: Nature; dark: boolean; routeMid: number }) {
  const box = useRef<SVGSVGElement>(null);
  const [{ width, height, rtl }, setBox] = useState({ width: 330, height: H_STRIP, rtl: true });
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setBox({ width: r.width || 330, height: r.height || H_STRIP, rtl: getComputedStyle(el).direction === 'rtl' });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const bands = planBands(uid, seaAt, nature);
  // (The pale bands by night: less far toward the night, so they keep some colour.)
  const night = (c: string) => (dark ? nightColor(c, 0.32) : c);
  // From the start side: the right in Arabic.
  const X = (x: number) => (rtl ? width - x : x);
  const outline = (b: PlanBand, i: number) => {
    const a = bandEdge(b.from, i, width, height);
    const z = bandEdge(b.to, i + 1, width, height).reverse();
    if (i === bands.length - 1) z.forEach(pt => { pt[0] = width + 40; });
    return 'M' + [...a, ...z].map(([x, y]) => `${X(x).toFixed(1)} ${y.toFixed(1)}`).join(' L') + 'Z';
  };
  let land = 0;
  const id = `nb${uid.replace(/[^a-z0-9]/gi, '')}`;
  return (
    <svg ref={box} className="absolute inset-0 size-full" viewBox={`0 0 ${width} ${height}`}>
      <defs>
        <linearGradient id={id} x1={rtl ? 1 : 0} y1="0" x2={rtl ? 0 : 1} y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={dark ? 0.12 : 0.35} /><stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      {bands.map((b, i) => (
        <path key={i} d={outline(b, i)} fill={night(b.color)} stroke={b.kind === 'sea' ? night(SEA_BAND.shallow) : undefined} strokeWidth={b.kind === 'sea' ? 8 : undefined} />
      ))}
      <rect width={width} height={height} fill={`url(#${id})`} />
      {bands.map((b, i) => {
        if (b.kind !== 'land' || !b.object || i === bands.length - 1) return null;
        // (On the Sailor card the chips cover its top: every object on the foot row there.)
        const row = land++ % 2;
        const x = X(((b.from + b.to) / 2) * width + (row ? 6 : -6));
        return <g key={i} transform={`translate(${x.toFixed(1)} ${(height > 120 || height < 90 ? height * 0.93 : row ? height * 0.42 : height * 0.94).toFixed(1)}) scale(${height > 120 ? 0.8 : height < 90 ? 0.55 : 0.62})`} dangerouslySetInnerHTML={{ __html: dark ? nightColors(NATURE_OBJECTS[b.object], 0.3) : NATURE_OBJECTS[b.object] }} />;
      })}
      {/* The destination's flag, on the last land band (pole in front), its cloth flying back over the card (the user's call). */}
      <g transform={`translate(${X(width - 26).toFixed(1)} ${(routeMid < 0 ? height + routeMid : routeMid) + 4})`}>
        <ellipse cx="2" cy="1" rx="8" ry="2.4" fill="#000000" opacity="0.15" />
        <path d={rtl ? 'M0 -32 L20 -26 L0 -20z' : 'M0 -32 L-20 -26 L0 -20z'} fill={night('#8E78FF')} stroke="#FFFFFF" strokeWidth="2" strokeLinejoin="round" paintOrder="stroke" />
        <path d="M0 0 V-32" stroke={night('#7A4E29')} strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="0" cy="-33" r="2.2" fill="#FFC93D" />
      </g>
    </svg>
  );
}
