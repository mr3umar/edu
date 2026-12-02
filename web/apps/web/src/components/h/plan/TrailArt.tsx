import type { ReactNode } from 'react';
import { TRAIL, type TrailLayout } from '@edu-ai/core/lib/planTrail';
import {
  TRAIL_COMPASS, TRAIL_GLINTS, TRAIL_GULLS, TRAIL_ISLETS, TRAIL_LIGHT, TRAIL_STRETCH, TRAIL_WAVES, TRAIL_WHALE,
  trailBlob as blob, trailCloudPath, trailClouds, trailCompassPoints, trailIslandShapes, trailSeaBands, trailShores, TRAIL_BAND_PAD, TRAIL_CLOUD_HEIGHT,
} from '@edu-ai/core/lib/trailShapes';
import { getAppLang } from '../../../lib/appLanguage';
import './PlanTrail.css';

// The plan trail's paper world, drawn from core's layout (docs/plan-trail.md;
// the canvas's PlanTrailSimple, its generator design/plan-trail/gen): the sea
// as bands of paper deepening as they go down, a few islets, waves, gulls, a
// compass, a lighthouse and a whale beside the route; sharp white shores at
// the top and the bottom; the islands (a shore on a surf edge, its land with
// a paper shadow, one object of its nature); the route's dots; a violet disc
// with a check on a finished island; the flag at the end. Colours are the
// trail's tokens (PlanTrail.css: light and dark). Decoration only
// (aria-hidden): the islands' buttons and labels are the trail's own.
//
// Still and alive apart: a browser repaints a whole <svg> when anything in
// it moves, its paper shadows and surf filters included, which is costly. So
// the still paper (with every filter) and what moves (waves, gulls, glints,
// the whale, the beam, the surf rings, the route's dots, the flag's cloth:
// no filters) are drawn as separate layers, each `alive` piece only in the
// moving ones (PlanTrail stacks them).

const { FULL } = TRAIL;

// The shapes are core's (lib/trailShapes: the phone draws the same).

// Surf lapping at a shore: two soft rings of foam behind it, rolling out from
// the sand and fading, one after the other (PlanTrail.css; out of step from
// island to island by `delay`). Plain outlines, no filter: cheap to move.
function Surf({ d, delay }: { d: string; delay: number }) {
  return (
    <>
      <path className="trail-surf" style={{ animationDelay: `${-delay}s` }} d={d} fill="none" stroke="var(--trail-foam)" strokeWidth="6" />
      <path className="trail-surf" style={{ animationDelay: `${-delay - 2.2}s` }} d={d} fill="none" stroke="var(--trail-foam)" strokeWidth="6" />
    </>
  );
}

export function TrailDefs() {
  return (
    <defs>
      <filter id="trail-paper" x="-20%" y="-20%" width="140%" height="160%" colorInterpolationFilters="sRGB">
        <feDropShadow dx="0" dy="3" stdDeviation="2.4" style={{ floodColor: 'var(--trail-shadow)' }} />
      </filter>
      <filter id="trail-paperS" x="-30%" y="-30%" width="160%" height="180%" colorInterpolationFilters="sRGB">
        <feDropShadow dx="0" dy="1.6" stdDeviation="1.2" style={{ floodColor: 'var(--trail-shadow)' }} floodOpacity="0.9" />
      </filter>
      {/* A surf edge under a shore: the shape grown 7, moved 4 down, in the foam colour. */}
      <filter id="trail-foam" x="-30%" y="-30%" width="160%" height="190%" colorInterpolationFilters="sRGB">
        <feMorphology in="SourceAlpha" operator="dilate" radius="7" result="d" />
        <feOffset in="d" dy="4" result="o" />
        <feFlood style={{ floodColor: 'var(--trail-foam)' }} />
        <feComposite in2="o" operator="in" result="w" />
        <feMerge><feMergeNode in="w" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </defs>
  );
}

// --- The sea -----------------------------------------------------------------------

// The sea's big bands, each its own small layer (an <svg> of its own, only
// its band's height) so the browser can sway it without repainting its paper
// shadow (kept apart for motion tried and dropped; cheap as still layers).
// Drawn a little wider than the world, so a sway never shows an edge. Under
// everything else; the deepest blue (sea-0) is the page under them.
export function SeaBands({ layout }: { layout: TrailLayout }) {
  const h = layout.height;
  const pad = TRAIL_BAND_PAD;
  return (
    <>
      {trailSeaBands(h).map(({ d, tone, top, bottom }) => (
        <svg
          key={top}
          aria-hidden="true"
          viewBox={`${-pad} ${top} ${FULL + 2 * pad} ${bottom - top}`}
          className="trail-band absolute"
          style={{
            left: `${(-pad / FULL) * 100}%`,
            width: `${((FULL + 2 * pad) / FULL) * 100}%`,
            top: `${(top / h) * 100}%`,
            height: `${((bottom - top) / h) * 100}%`,
          }}
        >
          <path d={d} fill={`var(--trail-sea-${tone})`} filter="url(#trail-paper)" opacity="0.9" />
        </svg>
      ))}
    </>
  );
}

// Alive (PlanTrail.css): each set of waves drifts to and fro, out of step with the others.
function Waves({ x, y }: { x: number; y: number }) {
  return (
    <g className="trail-wave" style={{ animationDelay: `${-((x + y) % 2.8)}s` }}>
      {[0, 1, 2].map(i => <path key={i} d={`M${x + i * 16} ${y + (i % 2) * 6} q4 -5 8 0 t8 0`} fill="none" stroke="var(--trail-wave)" strokeWidth="2" strokeLinecap="round" />)}
    </g>
  );
}

// A glint on the water, twinkling now and then.
function Glint({ x, y, delay }: { x: number; y: number; delay: number }) {
  return <path className="trail-glint" style={{ animationDelay: `${-delay}s` }} d={`M${x} ${y - 6} L${x + 1.6} ${y - 1.6} L${x + 6} ${y} L${x + 1.6} ${y + 1.6} L${x} ${y + 6} L${x - 1.6} ${y + 1.6} L${x - 6} ${y} L${x - 1.6} ${y - 1.6}Z`} fill="var(--trail-wave)" />;
}

// Gliding in a slow loop, its wings flapping now and then.
function Gull({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return <g className="trail-gull" style={{ animationDelay: `${-((x * 7 + y) % 11)}s` }}><path className="trail-wings" style={{ animationDelay: `${-((x + y * 3) % 5)}s` }} d={`M${x - 9 * s} ${y} q${4.5 * s} ${-6 * s} ${9 * s} 0 q${4.5 * s} ${-6 * s} ${9 * s} 0`} fill="none" stroke="var(--trail-gull)" strokeWidth="1.8" strokeLinecap="round" /></g>;
}

function Palm({ x, y, s = 1, flip = 1 }: { x: number; y: number; s?: number; flip?: number }) {
  const tx = x + 2 * s * flip;
  const ty = y - 30 * s;
  return (
    <>
      <path d={`M${x} ${y} Q${x + 4 * s * flip} ${y - 16 * s} ${tx} ${ty}`} fill="none" stroke="var(--trail-trunk)" strokeWidth={3.5 * s} strokeLinecap="round" />
      {[[-16, 6], [16, 6], [-10, -4], [10, -4], [0, -12]].map(([dx, dy], i) => (
        <path key={i} d={`M${tx} ${ty} Q${tx + dx * 0.5 * s} ${ty + dy * 0.5 * s - 8 * s} ${tx + dx * s} ${ty + dy * s}`} fill="none" stroke="var(--trail-leaf)" strokeWidth={4 * s} strokeLinecap="round" />
      ))}
    </>
  );
}

// A small island off the route, drawn as the stops are.
function Islet({ cx, cy, r, seed, palm = true }: { cx: number; cy: number; r: number; seed: number; palm?: boolean }) {
  // Off the route: a little faint, so the plan's own islands stand out.
  return (
    <g style={{ opacity: 'var(--trail-islet)' }}>
      <path d={blob(cx, cy, r, seed, 0.12, 0.62)} fill="var(--trail-shore-0)" filter="url(#trail-foam)" />
      <path d={blob(cx, cy - 3, r * 0.68, seed + 1, 0.14, 0.6)} fill="var(--trail-land-0)" filter="url(#trail-paper)" />
      {palm && <g filter="url(#trail-paperS)"><Palm x={cx + 8} y={cy - 4} s={0.9} /></g>}
    </g>
  );
}

function Compass({ x, y, north }: { x: number; y: number; north: string }) {
  const pts = (r1: number, r2: number, rot: number) => trailCompassPoints(x, y, r1, r2, rot);
  return (
    <g filter="url(#trail-paperS)">
      <circle cx={x} cy={y} r="40" fill="none" stroke="var(--trail-ink-soft)" strokeWidth="1.5" />
      <circle cx={x} cy={y} r="33" fill="none" stroke="var(--trail-ink-softer)" strokeWidth="1" strokeDasharray="2 4" />
      <polygon points={pts(36, 9, -90)} fill="var(--trail-ink-soft)" />
      <polygon points={pts(22, 6, -45)} fill="var(--trail-ink-softer)" />
      <text x={x} y={y - 46} textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--trail-ink-soft)" className="font-title">{north}</text>
    </g>
  );
}

function Lighthouse({ x, y }: { x: number; y: number }) {
  return (
    <g filter="url(#trail-paperS)">
      <path d={`M${x - 9} ${y} L${x - 6} ${y - 46} L${x + 6} ${y - 46} L${x + 9} ${y}Z`} fill="var(--trail-paper)" />
      <path d={`M${x - 8} ${y - 12} L${x + 8} ${y - 12} L${x + 7.4} ${y - 22} L${x - 7.4} ${y - 22}Z`} fill="var(--trail-red)" />
      <path d={`M${x - 6.8} ${y - 32} L${x + 6.8} ${y - 32} L${x + 6.2} ${y - 40} L${x - 6.2} ${y - 40}Z`} fill="var(--trail-red)" />
      <rect x={x - 7} y={y - 54} width="14" height="8" rx="2" fill="var(--trail-gold)" />
      <path d={`M${x - 9} ${y - 54} L${x} ${y - 62} L${x + 9} ${y - 54}Z`} fill="var(--trail-red)" />
    </g>
  );
}

// Its beam, pulsing (alive).
function Beam({ x, y }: { x: number; y: number }) {
  return <path className="trail-beam" d={`M${x + 8} ${y - 52} L${x + 70} ${y - 72} L${x + 70} ${y - 34}Z`} fill="var(--trail-beam)" />;
}

// Bobbing, its spout puffing (no paper shadow: it moves).
function Whale({ x, y }: { x: number; y: number }) {
  return (
    <g className="trail-whale">
      <path d={`M${x - 34} ${y} Q${x - 20} ${y - 26} ${x + 10} ${y - 22} Q${x + 34} ${y - 18} ${x + 36} ${y} Z`} fill="var(--trail-whale)" />
      <path d={`M${x + 34} ${y - 2} L${x + 50} ${y - 14} L${x + 46} ${y + 2} Z`} fill="var(--trail-whale)" />
      <circle cx={x - 18} cy={y - 10} r="2" fill="var(--trail-wave)" />
      <path className="trail-spout" d={`M${x - 6} ${y - 24} q-6 -14 -14 -16 M${x - 6} ${y - 24} q0 -16 0 -20 M${x - 6} ${y - 24} q6 -14 14 -16`} fill="none" stroke="var(--trail-spout)" strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

// The scenery of a 1500-high stretch of sea, repeated down the trail: the
// still part (compass, islets, the lighthouse) or the alive one (waves,
// glints, gulls, the whale, the beam, the islets' surf).
const ISLETS = TRAIL_ISLETS;
const LIGHT = TRAIL_LIGHT;
const GLINTS = TRAIL_GLINTS;

function Scenery({ h, north, alive }: { h: number; north: string; alive: boolean }) {
  const within = (y: number) => y < h;
  if (!alive) {
    return (
      <>
        {within(TRAIL_COMPASS.y) && <Compass x={TRAIL_COMPASS.x} y={TRAIL_COMPASS.y} north={north} />}
        {ISLETS.filter(([, cy]) => within(cy)).map(([cx, cy, r, s]) => <Islet key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} seed={s} />)}
        {within(LIGHT.y) && <><Islet cx={LIGHT.x} cy={LIGHT.y} r={46} seed={0.7} palm={false} /><g style={{ opacity: 'var(--trail-islet)' }}><Lighthouse x={LIGHT.x + 4} y={LIGHT.y} /></g></>}
      </>
    );
  }
  return (
    <>
      <g style={{ opacity: 'var(--trail-islet)' }}>
        {ISLETS.filter(([, cy]) => within(cy)).map(([cx, cy, r, s]) => <Surf key={`s${cx}-${cy}`} d={blob(cx, cy + 4, r + 4, s, 0.12, 0.62)} delay={(cx + cy) % 4.4} />)}
        {within(LIGHT.y) && <><Surf d={blob(LIGHT.x, LIGHT.y + 4, 50, 0.7, 0.12, 0.62)} delay={1.1} /><Beam x={LIGHT.x + 4} y={LIGHT.y} /></>}
      </g>
      {/* The whale swims slowly the way it faces, across the sea and back in
          from the far side, bobbing, at its own pace (scrolling doesn't speed it). */}
      {within(TRAIL_WHALE.y) && <g className="trail-swim"><Whale x={TRAIL_WHALE.x} y={TRAIL_WHALE.y} /></g>}
      {/* What drifts on the sea (waves, glints, gulls) moves a little slower
          than the trail as the page scrolls (parallax, PlanTrail.css); the
          islets' surf and the beam stay with their islets. */}
      <g className="trail-parallax" data-depth-y={240}>
      {/* The wave lines also slide sideways with the scroll, like a current. */}
      <g className="trail-current" data-depth-x={-120}>
      {TRAIL_WAVES.filter(([, y]) => within(y)).map(([x, y]) => <Waves key={`${x}-${y}`} x={x} y={y} />)}
      </g>
      {GLINTS.filter(([, y]) => within(y)).map(([x, y], i) => <Glint key={`g${x}-${y}`} x={x} y={y} delay={(i * 1.37) % 6} />)}
      {TRAIL_GULLS.filter(([, y]) => within(y)).map(([x, y, s]) => <Gull key={`${x}-${y}`} x={x} y={y} s={s} />)}
      </g>
    </>
  );
}

function Shores({ h, endY }: { h: number; endY: number }) {
  const { top, bottom } = trailShores(h, endY);
  return (
    <>
      <polygon points={top.step} fill="var(--trail-paper-step)" filter="url(#trail-paper)" />
      <polygon points={top.paper} fill="var(--trail-paper)" filter="url(#trail-paper)" />
      <polygon points={bottom.step} fill="var(--trail-paper-step)" filter="url(#trail-paper)" />
      <polygon points={bottom.paper} fill="var(--trail-paper)" filter="url(#trail-paper)" />
    </>
  );
}

// The world under the trail: still, the sea, its scenery and the two
// shores; alive, what moves on it.
export function TrailWorld({ layout, north, alive = false }: { layout: TrailLayout; north: string; alive?: boolean }) {
  const h = layout.height;
  // Scenery only on the open sea: nothing on the ending beach (from a little
  // above the bottom shore down).
  const sea = layout.end.y - 90;
  const scenery = (
    <>
      <Scenery h={sea} north={north} alive={alive} />
      {sea > TRAIL_STRETCH && <g transform={`translate(0 ${TRAIL_STRETCH})`}><Scenery h={sea - TRAIL_STRETCH} north={north} alive={alive} /></g>}
    </>
  );
  if (alive) return scenery;
  return (
    <>
      {scenery}
      <Shores h={h} endY={layout.end.y} />
    </>
  );
}

// --- The islands -------------------------------------------------------------------

function Pine({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <>
      <rect x={x - 2.5 * s} y={y} width={5 * s} height={10 * s} fill="var(--trail-pine-trunk)" />
      <path d={`M${x - 16 * s} ${y + 2} L${x} ${y - 22 * s} L${x + 16 * s} ${y + 2}Z`} fill="var(--trail-pine)" />
      <path d={`M${x - 12 * s} ${y - 10 * s} L${x} ${y - 32 * s} L${x + 12 * s} ${y - 10 * s}Z`} fill="var(--trail-pine)" />
    </>
  );
}

function Cactus({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <>
      <rect x={x - 4 * s} y={y - 26 * s} width={8 * s} height={26 * s} rx={4 * s} fill="var(--trail-cactus)" />
      <path d={`M${x - 4 * s} ${y - 14 * s} h-6 v-8`} fill="none" stroke="var(--trail-cactus)" strokeWidth={5 * s} strokeLinecap="round" />
      <path d={`M${x + 4 * s} ${y - 10 * s} h6 v-9`} fill="none" stroke="var(--trail-cactus)" strokeWidth={5 * s} strokeLinecap="round" />
    </>
  );
}

function Mushroom({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <>
      <rect x={x - 3 * s} y={y - 10 * s} width={6 * s} height={10 * s} rx="2" fill="var(--trail-stem)" />
      <path d={`M${x - 11 * s} ${y - 9 * s} Q${x} ${y - 26 * s} ${x + 11 * s} ${y - 9 * s}Z`} fill="var(--trail-cap)" />
      <circle cx={x - 4 * s} cy={y - 15 * s} r={2 * s} fill="var(--trail-dot)" />
      <circle cx={x + 4 * s} cy={y - 13 * s} r={1.6 * s} fill="var(--trail-dot)" />
    </>
  );
}

function Rocks({ x, y }: { x: number; y: number }) {
  return (
    <>
      <path d={`M${x - 14} ${y} L${x - 12} ${y - 20} L${x - 4} ${y - 30} L${x + 4} ${y - 24} L${x + 6} ${y}Z`} fill="var(--trail-rock-0)" />
      <path d={`M${x - 4} ${y - 30} L${x + 4} ${y - 24} L${x + 1} ${y - 12} L${x - 6} ${y - 18}Z`} fill="var(--trail-rock-1)" />
      <path d={`M${x + 2} ${y} Q${x + 2} ${y - 14} ${x + 13} ${y - 15} Q${x + 24} ${y - 14} ${x + 24} ${y}Z`} fill="var(--trail-rock-2)" />
      <ellipse cx={x - 20} cy={y - 3} rx="6" ry="4" fill="var(--trail-rock-3)" />
    </>
  );
}

function Igloo({ x, y }: { x: number; y: number }) {
  return (
    <>
      <path d={`M${x - 20} ${y} A20 20 0 0 1 ${x + 20} ${y}Z`} fill="var(--trail-snow)" stroke="var(--trail-snow-line)" strokeWidth="1.5" />
      <path d={`M${x - 6} ${y} A6 7 0 0 1 ${x + 6} ${y}Z`} fill="var(--trail-snow-door)" />
      <path d={`M${x - 17} ${y - 8} H${x + 17} M${x - 11} ${y - 15} H${x + 11}`} stroke="var(--trail-snow-line)" strokeWidth="1" />
    </>
  );
}

// How far out from the island's middle its object stands (of R), by nature:
// slim ones (palm, pine, cactus, mushroom) near the edge, wide ones (the
// rocks, the igloo: about 40 wide) further in, so they stay on the land.

// One object per nature, in the natures' order.
function NatureObject({ nature, x, y, flip }: { nature: number; x: number; y: number; flip: number }) {
  switch (nature) {
    case 0: return <Palm x={x} y={y + 6} s={1.15} flip={flip} />;
    case 1: return <Pine x={x} y={y + 4} s={1.15} />;
    case 2: return <Cactus x={x} y={y + 8} s={1.15} />;
    case 3: return <Mushroom x={x} y={y + 8} s={1.25} />;
    case 4: return <Rocks x={x} y={y + 8} />;
    default: return <Igloo x={x} y={y + 8} />;
  }
}

// An island: its shore on a surf edge, its land with a paper shadow, its
// object on the side away from its label, and a finished one's violet check.
export function TrailIslandArt({ x, y, index, nature, labelSide, done }: { x: number; y: number; index: number; nature: number; labelSide: 'left' | 'right'; done: boolean }) {
  const shape = trailIslandShapes(x, y, index, nature, labelSide);
  return (
    <g data-island={index} className="trail-island">
      <path d={shape.shore} fill={`var(--trail-shore-${nature})`} filter="url(#trail-foam)" />
      <path d={shape.land} fill={`var(--trail-land-${nature})`} filter="url(#trail-paper)" />
      <g filter="url(#trail-paperS)"><NatureObject nature={nature} x={shape.object.x} y={shape.object.y} flip={shape.flip} /></g>
      {done && (
        <>
          <g filter="url(#trail-paper)"><circle cx={x} cy={y + 2} r="24" fill="#7C5CFA" /></g>
          <path d={`M${x - 9} ${y + 2} l6 6 12 -13`} fill="none" stroke="#FFFFFF" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </g>
  );
}

// The islands' surf, lapping (alive; under the islands).
export function TrailSurf({ layout }: { layout: TrailLayout }) {
  return (
    <>
      {layout.islands.map((island, index) => {
        const shape = trailIslandShapes(island.x, island.y, index, island.nature, island.labelSide);
        return <Surf key={island.milestone.id} d={shape.surf} delay={shape.surfDelay} />;
      })}
    </>
  );
}

// The route's dots, flowing toward the flag (alive; under the islands).
export function TrailRouteLine({ layout }: { layout: TrailLayout }) {
  return <>{layout.routes.map((d, i) => <path key={i} className="trail-route" d={d} fill="none" stroke="var(--trail-route)" strokeWidth="3" strokeLinecap="round" strokeDasharray="1.5 9" />)}</>;
}

// The flag's cloth, rippling (alive; over its pole). It flies toward the
// leading side (the user, 2026-11-25): right in Arabic, left in English.
export function TrailFlag({ layout }: { layout: TrailLayout }) {
  const { end } = layout;
  const lead = getAppLang() === 'en' ? -1 : 1;
  return <path className="trail-flag" d={`M${end.x + 2 * lead} ${end.y - 96} L${end.x + 54 * lead} ${end.y - 80} L${end.x + 2 * lead} ${end.y - 64}Z`} fill="#7C5CFA" />;
}

// The route's ends: the start's dot on the top shore, the flag's pole and the end's dot (still).
export function TrailEnds({ layout }: { layout: TrailLayout }) {
  const { start, end } = layout;
  const dot = (x: number, y: number) => (
    <>
      <circle cx={x} cy={y} r="8" fill="var(--trail-paper)" filter="url(#trail-paperS)" />
      <circle cx={x} cy={y} r="3" fill="#7C5CFA" />
    </>
  );
  return (
    <>
      {dot(start.x, start.y)}
      <g filter="url(#trail-paperS)">
        <rect x={end.x - 2} y={end.y - 96} width="4" height="96" rx="2" fill="var(--trail-pole)" />
        <circle cx={end.x} cy={end.y - 98} r="4" fill="var(--trail-pole)" />
      </g>
      {dot(end.x, end.y)}
    </>
  );
}


// Clouds' shadows drifting over the sea and the islands: solid cut-out
// shapes (a flat-bottomed cloud with round puffs, crisp edged, the paper style) in a flat
// see-through shade, sliding slowly across, about one a screen, each at its
// own speed; moved as whole layers (PlanTrail.css, trail-cloud). Still (and
// fainter) for reduced motion.
// `sea`: where the open sea ends (the ending beach below it has no clouds).
export function CloudShadows({ height, sea }: { height: number; sea: number }) {
  const clouds: ReactNode[] = trailClouds(sea).map(({ y, k, widthShare, seconds, offset }) => (
      <svg
        key={y}
        aria-hidden="true"
        viewBox="0 0 400 200"
        preserveAspectRatio="none"
        className="trail-cloud absolute start-0"
        style={{
          top: `${(y / height) * 100}%`,
          width: `${widthShare * 100}%`,
          height: `${(TRAIL_CLOUD_HEIGHT / height) * 100}%`,
          animationDuration: `${seconds}s`,
          animationDelay: `${-offset}s`,
        }}
      >
        <path d={trailCloudPath(k)} fill="var(--trail-cloud)" />
      </svg>
  ));
  return <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">{clouds}</div>;
}
