import { memo, useMemo } from 'react';
import { I18nManager, Platform } from 'react-native';
import { Canvas, Group, matchFont, Picture, Skia, createPicture, PaintStyle, StrokeCap, StrokeJoin, useClock, type SkCanvas, type SkFont, type SkPath } from '@shopify/react-native-skia';
import { Easing, useAnimatedReaction, useDerivedValue, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { TRAIL, type TrailLayout } from '@edu-ai/core/lib/planTrail';
import {
  TRAIL_CLOUD_HEIGHT, TRAIL_COMPASS, TRAIL_GLINTS, TRAIL_GULLS, TRAIL_ISLETS, TRAIL_LIGHT, TRAIL_WHALE,
  trailBlob, trailCloudPath, trailClouds, trailCompassPoints, trailIslandShapes, trailSeaBands, trailShores, trailStretches,
} from '@edu-ai/core/lib/trailShapes';
import { useTrailColors, type TrailColors } from '../../lib/theme';

// The plan trail's paper world, drawn with Skia (docs/plan-trail.md) the way
// a game draws its scene: one canvas the size of the view, behind the
// page's scroll, its camera following the scroll on the UI thread
// (`scrollY`, `trailTop`: where the trail starts in the page); the still
// paper recorded once as a picture (the sea's bands, the scenery, the
// shores), each island its own small picture (it lifts: `lifted`), and what
// moves drawn over them each frame from Skia's clock (the route's dots
// flowing, the surf lapping, glints twinkling, gulls gliding, the beam, the
// whale, the flag, the clouds' shadows: the web's motion; still for reduced
// motion), as one picture a frame of only what's in view. No JavaScript runs
// per frame or as it scrolls, and nothing is a view. The shapes
// are core's (lib/trailShapes, trailLayout), the web's TrailArt's too. Its
// labels and taps are the page's (PlanTrail), native over it.

const { FULL, R } = TRAIL;
const VIOLET = '#7C5CFA';
const SHADOW = 3;
const SHADOW_S = 1.6;
// What's on the sea rises this much slower than the trail as the page scrolls (world units).
const DRIFT = 240;

// --- Drawing helpers (recording a picture) ---------------------------------------------

const pathOf = (d: string) => Skia.Path.MakeFromSVGString(d) ?? Skia.Path.Make();
const polygonPath = (points: string) => pathOf(`M${points.trim().split(/\s+/).join(' L')}Z`);
function fill(canvas: SkCanvas, d: string | ReturnType<typeof pathOf>, color: string, dy = 0, alpha = 1) {
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setColor(Skia.Color(color));
  if (alpha < 1) paint.setAlphaf(paint.getAlphaf() * alpha);
  const path = typeof d === 'string' ? pathOf(d) : d;
  if (dy) {
    canvas.save();
    canvas.translate(0, dy);
    canvas.drawPath(path, paint);
    canvas.restore();
  } else canvas.drawPath(path, paint);
}
function stroke(canvas: SkCanvas, d: string, color: string, width: number, opts: { dy?: number; alpha?: number; round?: boolean } = {}) {
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setStyle(PaintStyle.Stroke);
  paint.setColor(Skia.Color(color));
  if (opts.alpha !== undefined) paint.setAlphaf(paint.getAlphaf() * opts.alpha);
  paint.setStrokeWidth(width);
  if (opts.round !== false) {
    paint.setStrokeCap(StrokeCap.Round);
    paint.setStrokeJoin(StrokeJoin.Round);
  }
  if (opts.dy) {
    canvas.save();
    canvas.translate(0, opts.dy);
    canvas.drawPath(pathOf(d), paint);
    canvas.restore();
  } else canvas.drawPath(pathOf(d), paint);
}
// A piece of paper: its shadow (its shape in the shadow colour, offset down), then itself.
function paper(canvas: SkCanvas, c: TrailColors, draw: (tint?: string) => void, dy = SHADOW) {
  canvas.save();
  canvas.translate(0, dy);
  draw(c.shadow);
  canvas.restore();
  draw(undefined);
}
// A shore on its surf edge: the shape grown and moved down a little in the foam colour, under it.
function shore(canvas: SkCanvas, d: string, color: string, foam: string) {
  fill(canvas, d, foam, 4);
  stroke(canvas, d, foam, 14, { dy: 4 });
  fill(canvas, d, color);
}
const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y} h${w} v${h} h${-w}Z`;
const roundRect = (x: number, y: number, w: number, h: number, r: number) => {
  const rr = Math.min(r, w / 2, h / 2);
  return `M${x + rr} ${y} H${x + w - rr} A${rr} ${rr} 0 0 1 ${x + w} ${y + rr} V${y + h - rr} A${rr} ${rr} 0 0 1 ${x + w - rr} ${y + h} H${x + rr} A${rr} ${rr} 0 0 1 ${x} ${y + h - rr} V${y + rr} A${rr} ${rr} 0 0 1 ${x + rr} ${y}Z`;
};
const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy} A${r} ${r} 0 1 1 ${cx + r} ${cy} A${r} ${r} 0 1 1 ${cx - r} ${cy}Z`;
const ellipse = (cx: number, cy: number, rx: number, ry: number) => `M${cx - rx} ${cy} A${rx} ${ry} 0 1 1 ${cx + rx} ${cy} A${rx} ${ry} 0 1 1 ${cx - rx} ${cy}Z`;

// --- The pieces --------------------------------------------------------------------------

function palm(canvas: SkCanvas, c: TrailColors, x: number, y: number, s: number, flip: number, tint?: string) {
  const tx = x + 2 * s * flip;
  const ty = y - 30 * s;
  stroke(canvas, `M${x} ${y} Q${x + 4 * s * flip} ${y - 16 * s} ${tx} ${ty}`, tint ?? c.trunk, 3.5 * s);
  const leaves = [[-16, 6], [16, 6], [-10, -4], [10, -4], [0, -12]].map(([dx, dy]) => `M${tx} ${ty} Q${tx + dx * 0.5 * s} ${ty + dy * 0.5 * s - 8 * s} ${tx + dx * s} ${ty + dy * s}`).join(' ');
  stroke(canvas, leaves, tint ?? c.leaf, 4 * s);
}

// An island's object, by its nature (the web's NatureObject).
function natureObject(canvas: SkCanvas, c: TrailColors, nature: number, x: number, y: number, flip: number, tint?: string) {
  switch (nature) {
    case 0:
      return palm(canvas, c, x, y + 6, 1.15, flip, tint);
    case 1: {
      const s = 1.15;
      const yy = y + 4;
      fill(canvas, rect(x - 2.5 * s, yy, 5 * s, 10 * s), tint ?? c['pine-trunk']);
      fill(canvas, `M${x - 16 * s} ${yy + 2} L${x} ${yy - 22 * s} L${x + 16 * s} ${yy + 2}Z M${x - 12 * s} ${yy - 10 * s} L${x} ${yy - 32 * s} L${x + 12 * s} ${yy - 10 * s}Z`, tint ?? c.pine);
      return;
    }
    case 2: {
      const s = 1.15;
      const yy = y + 8;
      const color = tint ?? c.cactus;
      fill(canvas, roundRect(x - 4 * s, yy - 26 * s, 8 * s, 26 * s, 4 * s), color);
      stroke(canvas, `M${x - 4 * s} ${yy - 14 * s} h-6 v-8 M${x + 4 * s} ${yy - 10 * s} h6 v-9`, color, 5 * s);
      return;
    }
    case 3: {
      const s = 1.25;
      const yy = y + 8;
      fill(canvas, roundRect(x - 3 * s, yy - 10 * s, 6 * s, 10 * s, 2), tint ?? c.stem);
      fill(canvas, `M${x - 11 * s} ${yy - 9 * s} Q${x} ${yy - 26 * s} ${x + 11 * s} ${yy - 9 * s}Z`, tint ?? c.cap);
      if (!tint) fill(canvas, `${circle(x - 4 * s, yy - 15 * s, 2 * s)} ${circle(x + 4 * s, yy - 13 * s, 1.6 * s)}`, c.dot);
      return;
    }
    case 4: {
      const yy = y + 8;
      fill(canvas, `M${x - 14} ${yy} L${x - 12} ${yy - 20} L${x - 4} ${yy - 30} L${x + 4} ${yy - 24} L${x + 6} ${yy}Z`, tint ?? c['rock-0']);
      fill(canvas, `M${x - 4} ${yy - 30} L${x + 4} ${yy - 24} L${x + 1} ${yy - 12} L${x - 6} ${yy - 18}Z`, tint ?? c['rock-1']);
      fill(canvas, `M${x + 2} ${yy} Q${x + 2} ${yy - 14} ${x + 13} ${yy - 15} Q${x + 24} ${yy - 14} ${x + 24} ${yy}Z`, tint ?? c['rock-2']);
      fill(canvas, ellipse(x - 20, yy - 3, 6, 4), tint ?? c['rock-3']);
      return;
    }
    default: {
      const yy = y + 8;
      const dome = `M${x - 20} ${yy} A20 20 0 0 1 ${x + 20} ${yy}Z`;
      fill(canvas, dome, tint ?? c.snow);
      stroke(canvas, dome, tint ?? c['snow-line'], 1.5);
      if (!tint) {
        fill(canvas, `M${x - 6} ${yy} A6 7 0 0 1 ${x + 6} ${yy}Z`, c['snow-door']);
        stroke(canvas, `M${x - 17} ${yy - 8} H${x + 17} M${x - 11} ${yy - 15} H${x + 11}`, c['snow-line'], 1, { round: false });
      }
    }
  }
}

// The still paper: the sea (its deepest blue, its bands), the scenery of every
// stretch of open sea (compass, islets, the lighthouse), the white shores, the
// route's ends and the flag's pole.
function drawStill(canvas: SkCanvas, layout: TrailLayout, c: TrailColors, font: SkFont, north: string) {
  const h = layout.height;
  fill(canvas, rect(-40, 0, FULL + 80, h), c['sea-0']);
  for (const band of trailSeaBands(h)) fill(canvas, band.d, c[`sea-${band.tone}`], 0, 0.9);
  const sea = layout.end.y - 90;
  for (const top of trailStretches(sea)) {
    const within = (y: number) => top + y < sea;
    if (within(TRAIL_COMPASS.y)) {
      const x = TRAIL_COMPASS.x;
      const y = top + TRAIL_COMPASS.y;
      stroke(canvas, circle(x, y, 40), c['ink-soft'], 1.5);
      fill(canvas, polygonPath(trailCompassPoints(x, y, 36, 9, -90)), c['ink-soft']);
      fill(canvas, polygonPath(trailCompassPoints(x, y, 22, 6, -45)), c['ink-softer']);
      const paint = Skia.Paint();
      paint.setColor(Skia.Color(c['ink-soft']));
      const w = font.measureText(north).width;
      canvas.drawText(north, x - w / 2, y - 46, paint, font);
    }
    // Each islet a little faint: its own layer, bounded to it (an unbounded
    // layer is a whole-screen buffer every frame the picture's drawn).
    const islet = (cx: number, cy: number, r: number, seed: number, extra?: () => void) => {
      canvas.saveLayer(layerAlpha(Number(c.islet)), Skia.XYWHRect(cx - r - 20, cy - r - 80, 2 * r + 40, 2 * r + 110));
      shore(canvas, trailBlob(cx, cy, r, seed, 0.12, 0.62), c['shore-0'], c.foam);
      const land = trailBlob(cx, cy - 3, r * 0.68, seed + 1, 0.14, 0.6);
      paper(canvas, c, tint => fill(canvas, land, tint ?? c['land-0']));
      if (extra) extra();
      else paper(canvas, c, tint => palm(canvas, c, cx + 8, cy - 4, 0.9, 1, tint), SHADOW_S);
      canvas.restore();
    };
    for (const [cx, cy, r, seed] of TRAIL_ISLETS) if (within(cy)) islet(cx, top + cy, r, seed);
    if (within(TRAIL_LIGHT.y)) {
      const x = TRAIL_LIGHT.x;
      const y = top + TRAIL_LIGHT.y;
      const lx = x + 4;
      islet(x, y, 46, 0.7, () =>
        paper(canvas, c, tint => {
          fill(canvas, `M${lx - 9} ${y} L${lx - 6} ${y - 46} L${lx + 6} ${y - 46} L${lx + 9} ${y}Z`, tint ?? c.paper);
          fill(canvas, `M${lx - 8} ${y - 12} L${lx + 8} ${y - 12} L${lx + 7.4} ${y - 22} L${lx - 7.4} ${y - 22}Z M${lx - 6.8} ${y - 32} L${lx + 6.8} ${y - 32} L${lx + 6.2} ${y - 40} L${lx - 6.2} ${y - 40}Z M${lx - 9} ${y - 54} L${lx} ${y - 62} L${lx + 9} ${y - 54}Z`, tint ?? c.red);
          fill(canvas, roundRect(lx - 7, y - 54, 14, 8, 2), tint ?? c.gold);
        }, SHADOW_S),
      );
    }
  }
  // The shores (top and bottom): a paper step under the paper.
  const shores = trailShores(h, layout.end.y);
  paper(canvas, c, tint => fill(canvas, polygonPath(shores.top.step), tint ?? c['paper-step']));
  paper(canvas, c, tint => fill(canvas, polygonPath(shores.top.paper), tint ?? c.paper));
  fill(canvas, polygonPath(shores.bottom.step), c['paper-step']);
  fill(canvas, polygonPath(shores.bottom.paper), c.paper);
  // The route's ends (a white dot, violet in it) and the flag's pole.
  const { start, end } = layout;
  for (const p of [start, end]) {
    paper(canvas, c, tint => fill(canvas, circle(p.x, p.y, 8), tint ?? c.paper), SHADOW_S);
  }
  paper(canvas, c, tint => fill(canvas, `${roundRect(end.x - 2, end.y - 96, 4, 96, 2)} ${circle(end.x, end.y - 98, 4)}`, tint ?? c.pole), SHADOW_S);
  for (const p of [start, end]) fill(canvas, circle(p.x, p.y, 3), VIOLET);
}

// A layer's paint at an alpha (the islets a little faint).
function layerAlpha(alpha: number) {
  const paint = Skia.Paint();
  paint.setAlphaf(alpha);
  return paint;
}

// An island: its shore on its surf edge, its land with its paper shadow, its
// object (away from its label), a finished one's violet check.
function drawIsland(canvas: SkCanvas, c: TrailColors, x: number, y: number, index: number, nature: number, labelSide: 'left' | 'right', done: boolean) {
  const shape = trailIslandShapes(x, y, index, nature, labelSide);
  shore(canvas, shape.shore, c[`shore-${nature}` as keyof TrailColors], c.foam);
  paper(canvas, c, tint => fill(canvas, shape.land, tint ?? c[`land-${nature}` as keyof TrailColors]));
  paper(canvas, c, tint => natureObject(canvas, c, nature, shape.object.x, shape.object.y, shape.flip, tint), SHADOW_S);
  if (done) {
    paper(canvas, c, tint => fill(canvas, circle(x, y + 2, 24), tint ?? VIOLET));
    stroke(canvas, `M${x - 9} ${y + 2} l6 6 12 -13`, '#FFFFFF', 3.6);
  }
}

// --- The canvas ---------------------------------------------------------------------------

type Span = { top: number; bottom: number };
type Ring = Span & { path: SkPath; delay: number };

export const TrailCanvas = memo(function TrailCanvas({ layout, width, left, viewHeight, lang, scrollY, trailTop, lifted, progress }: {
  layout: TrailLayout;
  // The trail's drawn width, and its left edge in the page.
  width: number;
  left: number;
  // The visible height (the canvas's own).
  viewHeight: number;
  lang: 'ar' | 'en';
  scrollY: SharedValue<number>;
  trailTop: SharedValue<number>;
  lifted: SharedValue<number>;
  progress: SharedValue<number>;
}) {
  const c = useTrailColors();
  const reduced = useReducedMotion();
  const scale = width / layout.width;
  const north = lang === 'ar' ? 'ش' : 'N';
  const sea = layout.end.y - 90;
  const font = useMemo(() => matchFont({ fontFamily: Platform.select({ ios: 'Helvetica', default: 'sans-serif' }), fontSize: 13, fontWeight: '600' }), []);
  const bounds = { x: -40, y: 0, width: FULL + 80, height: layout.height };
  const still = useMemo(() => createPicture(canvas => drawStill(canvas, layout, c, font, north), bounds), [layout, c, font, north]); // eslint-disable-line react-hooks/exhaustive-deps
  const islands = useMemo(
    () => layout.islands.map((island, i) => createPicture(canvas => drawIsland(canvas, c, island.x, island.y, i, island.nature, island.labelSide, island.milestone.done), bounds)),
    [layout, c], // eslint-disable-line react-hooks/exhaustive-deps
  );

  // What moves, its shapes made once (paths, where each is, its timing);
  // drawn below from the clock.
  const scene = useMemo(() => {
    const faint: Ring[] = [];
    const beams: (Span & { path: SkPath })[] = [];
    const glints: { path: SkPath; y: number; delay: number }[] = [];
    const gulls: { path: SkPath; y: number; delay: number }[] = [];
    const whales: number[] = [];
    for (const top of trailStretches(sea)) {
      const within = (y: number) => top + y < sea;
      for (const [cx, cy, r, s] of TRAIL_ISLETS) {
        if (within(cy)) faint.push({ path: pathOf(trailBlob(cx, top + cy + 4, r + 4, s, 0.12, 0.62)), delay: (cx + cy) % 4.4, top: top + cy - r - 20, bottom: top + cy + r + 30 });
      }
      if (within(TRAIL_LIGHT.y)) {
        const lx = TRAIL_LIGHT.x + 4;
        const ly = top + TRAIL_LIGHT.y;
        faint.push({ path: pathOf(trailBlob(TRAIL_LIGHT.x, ly + 4, 50, 0.7, 0.12, 0.62)), delay: 1.1, top: ly - 70, bottom: ly + 80 });
        beams.push({ path: pathOf(`M${lx + 8} ${ly - 52} L${lx + 70} ${ly - 72} L${lx + 70} ${ly - 34}Z`), top: ly - 72, bottom: ly - 34 });
      }
      TRAIL_GLINTS.forEach(([x, y], i) => {
        if (within(y)) {
          const gy = top + y;
          glints.push({ path: pathOf(`M${x} ${gy - 6} L${x + 1.6} ${gy - 1.6} L${x + 6} ${gy} L${x + 1.6} ${gy + 1.6} L${x} ${gy + 6} L${x - 1.6} ${gy + 1.6} L${x - 6} ${gy} L${x - 1.6} ${gy - 1.6}Z`), y: gy, delay: (i * 1.37) % 6 });
        }
      });
      for (const [x, y, s] of TRAIL_GULLS) {
        if (!within(y)) continue;
        const gy = top + y;
        gulls.push({ path: pathOf(`M${x - 9 * s} ${gy} q${4.5 * s} ${-6 * s} ${9 * s} 0 q${4.5 * s} ${-6 * s} ${9 * s} 0`), y: gy, delay: (x * 7 + gy) % 11 });
      }
      if (within(TRAIL_WHALE.y)) whales.push(top + TRAIL_WHALE.y);
    }
    const routes = layout.routes.map(d => {
      const path = pathOf(d);
      const b = path.computeTightBounds();
      return { path, top: b.y - 4, bottom: b.y + b.height + 4 };
    });
    const surfs: Ring[] = layout.islands.map((island, i) => {
      const shape = trailIslandShapes(island.x, island.y, i, island.nature, island.labelSide);
      return { path: pathOf(shape.surf), delay: shape.surfDelay, top: island.y - 110, bottom: island.y + 130 };
    });
    const clouds = trailClouds(sea).map(cloud => ({ ...cloud, path: pathOf(trailCloudPath(cloud.k)), w: FULL * cloud.widthShare }));
    return {
      faint, beams, glints, gulls, whales, routes, surfs, clouds,
      whaleBody: pathOf('M-34 0 Q-20 -26 10 -22 Q34 -18 36 0 Z M34 -2 L50 -14 L46 2 Z'),
      whaleEye: pathOf(circle(-18, -10, 2)),
    };
  }, [layout, sea]);
  const tones = useMemo(() => {
    const t = (color: string) => Skia.Color(color);
    return { foam: t(c.foam), beam: t(c.beam), wave: t(c.wave), gull: t(c.gull), whale: t(c.whale), route: t(c.route), cloud: t(c.cloud), violet: t(VIOLET), islet: Number(c.islet) };
  }, [c]);

  // The camera: the trail where it is on the screen (its top in the page less the scroll), at its scale.
  const camera = useDerivedValue(() => [{ translateY: trailTop.value - scrollY.value }, { scale }]);
  // Skia's clock (ms), still for reduced motion.
  const ticking = useClock();
  const { end } = layout;
  const world = layout.height;

  // Everything that moves, drawn as one picture each frame on the UI thread
  // (no JavaScript, no views or nodes per piece), only what's in the view
  // (in world units, a little room either side): under the islands, what's
  // on the sea (drifting a little slower than the trail as it scrolls: the
  // islets' surf, the beam, glints, gulls), the whales, the route's dots
  // flowing toward the flag, the islands' surf lapping; over them, the flag's
  // cloth rippling and the clouds' shadows.
  const below = useDerivedValue(() => {
    const ms = reduced ? 0 : ticking.value;
    const from = (scrollY.value - trailTop.value) / scale - 80;
    const to = from + viewHeight / scale + 160;
    const seen = (s: Span) => s.bottom >= from && s.top <= to;
    const ring = (delay: number, lag: number) => {
      const p = phaseOf(ms, 4.4, delay + lag);
      return p < 0.2 ? p / 0.2 : 1 - (p - 0.2) / 0.8;
    };
    return createPicture(canvas => {
      const paint = Skia.Paint();
      paint.setAntiAlias(true);
      const tone = (color: Float32Array, alpha: number) => {
        paint.setColor(color);
        paint.setAlphaf(color[3] * alpha);
      };
      const strokeOf = (w: number) => {
        paint.setStyle(PaintStyle.Stroke);
        paint.setStrokeWidth(w);
        paint.setStrokeCap(StrokeCap.Round);
        paint.setStrokeJoin(StrokeJoin.Round);
      };
      // The islets' surf and the lighthouse's beam, with the islets (still
      // paper: they don't drift, or the surf slid off its shore as it scrolled).
      strokeOf(6);
      for (const r of scene.faint) {
        if (!seen(r)) continue;
        tone(tones.foam, ring(r.delay, 0) * tones.islet);
        canvas.drawPath(r.path, paint);
        tone(tones.foam, ring(r.delay, 2.2) * tones.islet);
        canvas.drawPath(r.path, paint);
      }
      paint.setStyle(PaintStyle.Fill);
      const beam = 0.45 + 0.55 * Math.sin(Math.PI * phaseOf(ms, 3.6));
      for (const b of scene.beams) {
        if (!seen(b)) continue;
        tone(tones.beam, beam * tones.islet);
        canvas.drawPath(b.path, paint);
      }
      // On the open sea, drifting (glints, gulls).
      const drift = progress.value * DRIFT;
      canvas.save();
      canvas.translate(0, drift);
      strokeOf(1.8);
      for (const g of scene.gulls) {
        if (g.y + drift < from || g.y + drift > to) continue;
        const a = phaseOf(ms, 11, g.delay) * 2 * Math.PI;
        tone(tones.gull, 1);
        canvas.save();
        canvas.translate(13 - 13 * Math.cos(a), -5 * Math.sin(a) + 3 * Math.sin(2 * a));
        canvas.drawPath(g.path, paint);
        canvas.restore();
      }
      paint.setStyle(PaintStyle.Fill);
      for (const g of scene.glints) {
        if (g.y + drift < from || g.y + drift > to) continue;
        const p = phaseOf(ms, 6, g.delay);
        if (p < 0.7 || p >= 0.9) continue;
        tone(tones.wave, p < 0.8 ? ((p - 0.7) / 0.1) * 0.9 : 0.9 * (1 - (p - 0.8) / 0.1));
        canvas.drawPath(g.path, paint);
      }
      canvas.restore();
      // The whales, swimming the way they face across the sea and back in from the far side, bobbing.
      for (const y of scene.whales) {
        if (y + 30 < from || y - 40 > to) continue;
        canvas.save();
        canvas.translate(TRAIL_WHALE.x + 320 - 1560 * phaseOf(ms, 90), y + 3 * Math.sin(2 * Math.PI * phaseOf(ms, 5.5)));
        tone(tones.whale, 1);
        canvas.drawPath(scene.whaleBody, paint);
        tone(tones.wave, 1);
        canvas.drawPath(scene.whaleEye, paint);
        canvas.restore();
      }
      // The route's dots.
      strokeOf(3);
      tone(tones.route, 1);
      // (Toward the flag: the phase falling, as the web's dashoffset 0 → -10.5.)
      paint.setPathEffect(Skia.PathEffect.MakeDash([1.5, 9], 10.5 * (1 - phaseOf(ms, 2.6))));
      for (const r of scene.routes) if (seen(r)) canvas.drawPath(r.path, paint);
      paint.setPathEffect(null);
      // The islands' surf.
      strokeOf(6);
      for (const r of scene.surfs) {
        if (!seen(r)) continue;
        tone(tones.foam, ring(r.delay, 0));
        canvas.drawPath(r.path, paint);
        tone(tones.foam, ring(r.delay, 2.2));
        canvas.drawPath(r.path, paint);
      }
    }, Skia.XYWHRect(-40, 0, FULL + 80, world));
  });
  const above = useDerivedValue(() => {
    const ms = reduced ? 0 : ticking.value;
    const from = (scrollY.value - trailTop.value) / scale - 80;
    const to = from + viewHeight / scale + 160;
    return createPicture(canvas => {
      const paint = Skia.Paint();
      paint.setAntiAlias(true);
      if (end.y >= from && end.y - 100 <= to) {
        const w = Math.sin(Math.PI * phaseOf(ms, 2.8));
        // It flies toward the leading side (the user, 2026-11-25, the web's): right in Arabic, left in English.
        const lead = I18nManager.isRTL ? 1 : -1;
        const flag = Skia.PathBuilder.Make()
          .moveTo(end.x + 2 * lead, end.y - 96)
          .lineTo((end.x + 54 * lead) - 3 * w * lead, end.y - 80 + 4 * w)
          .lineTo(end.x + 2 * lead, end.y - 64)
          .close()
          .build();
        paint.setColor(tones.violet);
        canvas.drawPath(flag, paint);
      }
      paint.setColor(tones.cloud);
      for (const cl of scene.clouds) {
        if (cl.y + TRAIL_CLOUD_HEIGHT < from || cl.y > to) continue;
        canvas.save();
        canvas.translate((-1.1 + 4 * phaseOf(ms, cl.seconds, cl.offset)) * cl.w, cl.y);
        canvas.scale(cl.w / 400, TRAIL_CLOUD_HEIGHT / 200);
        canvas.drawPath(cl.path, paint);
        canvas.restore();
      }
    }, Skia.XYWHRect(-40, 0, FULL + 80, world));
  });

  return (
    <Canvas style={{ position: 'absolute', left, top: 0, width, height: viewHeight }} pointerEvents="none">
      <Group transform={camera}>
        <Picture picture={still} />
        <Picture picture={below} />
        {/* Each island lifting while it's the one in the middle (or under a finger). */}
        {layout.islands.map((island, i) => (
          <Island key={island.milestone.id} picture={islands[i]} x={island.x} y={island.y} index={i} lifted={lifted} />
        ))}
        <Picture picture={above} />
      </Group>
    </Canvas>
  );
});

// A clock's phase (0–1) over a period of `seconds`, shifted by `delay` seconds.
const phaseOf = (ms: number, seconds: number, delay = 0) => {
  'worklet';
  return (((ms / 1000 + delay) % seconds) + seconds) % seconds / seconds;
};

// An island, lifting a little (and growing a touch) while it's the lifted
// one, easing there and back (the web's 320 ms, its enter ease), on the UI thread.
function Island({ picture, x, y, index, lifted }: { picture: ReturnType<typeof createPicture>; x: number; y: number; index: number; lifted: SharedValue<number> }) {
  const reduced = useReducedMotion();
  const t = useSharedValue(0);
  useAnimatedReaction(
    () => lifted.value === index,
    (up, was) => {
      if (up !== was) t.value = withTiming(up ? 1 : 0, { duration: reduced ? 0 : 320, easing: Easing.bezier(0.2, 0, 0, 1) });
    },
  );
  const transform = useDerivedValue(() => [{ translateX: x }, { translateY: y - 9 * t.value }, { scale: 1 + 0.06 * t.value }, { translateX: -x }, { translateY: -y }]);
  return (
    <Group transform={transform}>
      <Picture picture={picture} />
    </Group>
  );
}

