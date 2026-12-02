import { useEffect, useId, useRef, useState } from 'react';
import { SCENE_DAY, SCENE_HEIGHT, SCENE_NIGHT, sceneLayout, wavePath, type SceneLayout } from '@edu-ai/core/lib/sailorScene';
import { SCENE_BOX, labScene } from '@edu-ai/core/lib/sailorSceneStyles';
import { VIDEO_SCENE, videoSceneBox } from '@edu-ai/core/lib/sailorVideoScene';
import { N_FLICKER_OPACITY, N_GLINT_OPACITY, N_GLOW_SCALE, N_SCENE, N_SUN, N_PLAN_HORIZON, nSkyTop, N_FLICKER_LOOP, N_SPARK_PATH, N_SPARK_SIZE, N_GLINT_SECONDS, N_GOLD, nScene } from '@edu-ai/core/lib/sailorNScene';
import { useScheme } from '../h/useScheme';
import { sceneStyle, sceneWay } from '../../lib/sceneStyle';
import { sailorV2Hero } from '../../lib/sailorV2Archive';
import { useAppStylePicked } from '../../lib/appStyle';
import { cn } from '../../lib/utils';

// The kids' theme «البحّار»'s welcome scene (docs/kids-theme.md): a sunrise
// sea by day, the night sea with the moon by night. What's drawn where and
// its colours are core's (lib/sailorScene: the phone's scale at any width,
// the sun clear of the profile picture, the boat never under the sun or
// behind the weekly card); this only draws it, as wide as its box.
// `width`: draw for that width instead of measuring (a preview).
// Alive, gently (minimal motion, CLAUDE.md; transforms and opacity only;
// still with reduced motion, styles.css): the waves drift, the boat rocks,
// the sun's glow breathes, the birds glide; by night the stars twinkle and
// the moon's path shimmers. `still`: no motion (a preview).
export function WelcomeScene({ className, width, night, still = false, painted, plainSea }: { className?: string; width?: number; night?: boolean; still?: boolean; painted?: boolean; plainSea?: string }) {
  const scheme = useScheme();
  const dark = night ?? scheme === 'dark';
  const box = useRef<HTMLDivElement>(null);
  // Until its box is measured it draws for the window's width, not a guessed phone's (the phone's: a narrower drawing
  // left the box's plain sky showing past its edge).
  const guess = typeof window === 'undefined' ? 390 : window.innerWidth;
  const [measured, setMeasured] = useState(width ?? guess);
  useEffect(() => {
    if (width !== undefined || !box.current) return;
    const element = box.current;
    const observer = new ResizeObserver(() => setMeasured(element.clientWidth || 390));
    observer.observe(element);
    return () => observer.disconnect();
  }, [width]);
  const rtl = typeof document !== 'undefined' && document.documentElement.dir !== 'ltr';
  const layout = sceneLayout(width ?? measured, rtl);
  // On trial (lib/sceneStyle; Design lab): another scene in its place, drawn by core and animated by the same
  // classes as this one (styles.css). It keeps its own 362 × 300 box and fills the width, cropping as it grows.
  const trial = sceneStyle.use() ?? 'current';
  const way = sceneWay.use() ?? 'sailor';
  // «البحّار ٢» / Sailor 2 (core's lib/appStyleChoice): by day style N (core lib/sailorNScene; the user, 2026-11-29:
  // Sailor 2's base is N; the painted video loop, lib/sailorVideoScene, before it), by night the drawn night scene below.
  // `painted`: draw Sailor 2's whatever is picked (its card in the style picker).
  // The painted hero stays as an archived option (lib/sailorV2Archive, Design lab).
  const v2 = useAppStylePicked() === 'sailorV2';
  const v2Hero = sailorV2Hero.use() ?? 'n';
  if ((painted ?? v2) && !dark) {
    return (
      // Behind it, the sky's own top colour (core nSkyTop): when the layer lags on a fast scroll, the gap at the top is sky,
      // not blue (the user, 2026-11-29).
      <div ref={box} aria-hidden className={cn(still ? undefined : 'welcome-scene-alive', className)} style={{ background: v2Hero === 'painted' ? SCENE_DAY.behind : nSkyTop(width ?? measured, plainSea ? N_PLAN_HORIZON : undefined) }}>
        {v2Hero === 'painted'
          ? <PaintedScene width={width ?? measured} rtl={rtl} moving={!still && !reducedMotion()} />
          : <NStyleScene width={width ?? measured} rtl={rtl} layout={layout} moving={!still && !reducedMotion()} plainSea={plainSea} />}
      </div>
    );
  }
  if (trial !== 'current') {
    return (
      <div ref={box} aria-hidden className={cn(still ? undefined : 'welcome-scene-alive', className)} style={{ background: (dark ? SCENE_NIGHT : SCENE_DAY).behind }}>
        <svg
          viewBox={`0 0 ${SCENE_BOX.width} ${SCENE_BOX.height}`}
          width="100%"
          preserveAspectRatio="xMidYMid slice"
          style={{ display: 'block', height: SCENE_HEIGHT }}
          dangerouslySetInnerHTML={{ __html: labScene(trial, way, dark) }}
        />
      </div>
    );
  }
  return (
    <div ref={box} aria-hidden className={cn(still ? undefined : 'welcome-scene-alive', className)} style={{ background: (dark ? SCENE_NIGHT : SCENE_DAY).behind }}>
      <Scene layout={layout} dark={dark} moving={!still && !reducedMotion()} />
    </div>
  );
}

// Sailor 2's scene in style N (core lib/sailorNScene works out every piece; this only draws them): the sky from the
// clean plate; the sun's glow (a picture) breathing, its disc crisp on top; the sea's seven bands drifting at their own
// pace, the far ones slower; the reflection as glints stretching on a rhythm that runs toward the viewer; small white
// flickers on its sides on core's timeline (never close together, never straight back); Sailor's two birds. One layer
// that lags a little while scrolling (styles.css .scene-layer); mirrored for left-to-right (the birds drawn for it).
// Transforms and opacity only; still with reduced motion or `moving` off.
// `plainSea`: the sea from the periwinkle band down in one colour (the plan page; core nScene).
function NStyleScene({ width, rtl, layout, moving, plainSea }: { width: number; rtl: boolean; layout: SceneLayout; moving: boolean; plainSea?: string }) {
  const n = nScene(width, plainSea ? { plainSea } : { trim: true });   // home: trimmed (the plan page: its plain sea)
  const id = useId().replace(/:/g, '');
  const H = n.boxHeight, hz = n.horizon;   // the sky and the sun in code; the glow Gemini's
  return (
    <div style={{ position: 'relative', height: H, overflow: 'hidden' }}>
      <div className="scene-layer" style={{ ['--lag' as string]: 0.2, position: 'absolute', inset: 0 }}>
        <div style={{ position: 'absolute', inset: 0, transform: rtl ? undefined : 'scaleX(-1)' }}>
          {/* The sky: a coded gradient (core nScene's sky, sampled from Gemini's plate), down to the horizon. */}
          <svg width={width} height={hz + 2} style={{ position: 'absolute', left: 0, top: 0 }} aria-hidden="true">
            <defs>
              <linearGradient id={`${id}sky`} x1="0" y1={n.sky.y1} x2="0" y2={n.sky.y2} gradientUnits="userSpaceOnUse">
                {n.sky.stops.map((stop, i) => <stop key={i} offset={stop.offset} stopColor={stop.color} />)}
              </linearGradient>
            </defs>
            <rect width={width} height={hz + 2} fill={`url(#${id}sky)`} />
          </svg>
          {/* The sun: its glow breathing over the sky, the disc steady on top; both end at the horizon. */}
          <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 0 ${H - hz}px 0)` }}>
            {/* The glow: Gemini's (baked), smaller round the sun so it glows less (the user, 2026-11-29), breathing; the
                disc one soft warm yellow (core N_SUN, N_GLOW_SCALE). */}
            <div className="n-breathe" style={{ position: 'absolute', inset: 0, transformOrigin: `${n.sun.x}px ${hz}px` }}>
              <div style={{ position: 'absolute', inset: 0, transform: `scale(${N_GLOW_SCALE * n.sun.size})`, transformOrigin: `${n.sun.x}px ${hz}px` }}>
                <img src={import.meta.env.BASE_URL + N_SCENE.glow} alt="" draggable={false} style={{ position: 'absolute', left: n.glow.left, top: n.glow.top, width: n.glow.width, height: n.glow.height, maxWidth: 'none', display: 'block' }} />
              </div>
            </div>
            <svg width={width} height={H} style={{ position: 'absolute', inset: 0 }}><circle cx={n.sun.cx} cy={n.sun.cy} r={n.sun.r} fill={N_SUN.fill} /></svg>
          </div>
          <svg width={width} height={H} viewBox={`0 0 ${width} ${H}`} style={{ position: 'absolute', inset: 0 }}>
            <defs>
              {n.bands.map((b, i) => (
                <linearGradient key={i} id={`${id}b${i}`} x1="0" y1={b.top - 6} x2="0" y2={Math.min(H, b.top + 40)} gradientUnits="userSpaceOnUse">
                  <stop offset="0" stopColor={b.c1} /><stop offset="1" stopColor={b.c2} />
                </linearGradient>
              ))}
              <linearGradient id={`${id}gl`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor={N_GOLD.edge} stopOpacity="0" /><stop offset="0.18" stopColor={N_GOLD.edge} stopOpacity="0.9" />
                <stop offset="0.5" stopColor={N_GOLD.mid} /><stop offset="0.82" stopColor={N_GOLD.edge} stopOpacity="0.9" />
                <stop offset="1" stopColor={N_GOLD.edge} stopOpacity="0" />
              </linearGradient>
              <radialGradient id={`${id}fg`}><stop offset="0" stopColor="#FFFFFF" /><stop offset="0.45" stopColor="#FFFFFF" stopOpacity="0.95" /><stop offset="1" stopColor="#FFFFFF" stopOpacity="0" /></radialGradient>
            </defs>
            {n.bands.map((b, i) => (
              <g key={i} className="n-drift" style={{ animationDuration: `${b.seconds}s`, ['--p' as string]: `${-b.period}px` }}><path d={b.d} fill={`url(#${id}b${i})`} /></g>
            ))}
            <g opacity={N_GLINT_OPACITY}>
            {n.glints.map((g, i) => (
              <g key={i} className="n-glint" style={{ animationDuration: `${N_GLINT_SECONDS}s`, animationDelay: `${g.delay}s`, transformOrigin: `${n.sun.x}px ${g.y}px` }}>
                <rect x={n.sun.x - g.half} y={g.y - g.height / 2} width={2 * g.half} height={g.height} rx={g.height / 2} fill={`url(#${id}gl)`} />
              </g>
            ))}
            </g>
            <g opacity={N_FLICKER_OPACITY}>
            {n.flickers.map((f, i) => (
              <g key={i} className="n-flicker" style={{ animationDuration: `${N_FLICKER_LOOP}s`, animationDelay: `${f.delay}s` }}>
                <ellipse cx={f.x} cy={f.y} rx={f.r * 5} ry={f.r * 2} fill={`url(#${id}fg)`} fillOpacity="0.55" />
                <ellipse cx={f.x} cy={f.y} rx={f.r * 2.9} ry={f.r * 0.75} fill="#FFFFFF" fillOpacity="0.7" />
                <path transform={`translate(${f.x - (f.r * N_SPARK_SIZE) / 2} ${f.y - (f.r * N_SPARK_SIZE) / 2}) scale(${(f.r * N_SPARK_SIZE) / 10})`} d={N_SPARK_PATH} fill="#FFFFFF" />
              </g>
            ))}
            </g>
          </svg>
        </div>
        <svg width="100%" viewBox={`0 0 ${layout.units} ${SCENE_HEIGHT}`} style={{ position: 'absolute', inset: 0, display: 'block' }}>
          <SceneBirds layout={layout} color={SCENE_DAY.birds!} moving={moving} />
        </svg>
        {/* Home: the page's own slightly wavy top edge over the scene's foot, standing still (outside the lagging layer,
            so it stays with the page). */}
        {n.pageEdge && <svg width={width} height={H} aria-hidden="true" style={{ position: 'absolute', inset: 0 }}><path d={n.pageEdge.d} fill="var(--color-bg)" /></svg>}
      </div>
    </div>
  );
}

// The painted scene: the video placed by core, one layer that lags a little while scrolling (styles.css .scene-layer),
// mirrored for left-to-right so the flag points to the leading side. Without motion (reduced motion, a preview) its
// first frame stands still; the same frame shows until the video plays, so there's never a blank box. No sound.
function PaintedScene({ width, rtl, moving }: { width: number; rtl: boolean; moving: boolean }) {
  const place = videoSceneBox(width);
  const base = import.meta.env.BASE_URL;
  const style = { position: 'absolute', left: place.left, top: place.top, width: place.width, height: place.height, maxWidth: 'none', objectFit: 'cover', display: 'block' } as const;
  return (
    <div style={{ position: 'relative', height: place.boxHeight, overflow: 'hidden' }}>
      <div className="scene-layer" style={{ ['--lag' as string]: 0.2, position: 'absolute', inset: 0 }}>
        <div style={{ position: 'absolute', inset: 0, transform: rtl ? undefined : 'scaleX(-1)' }}>
          {moving && VIDEO_SCENE.video
            ? <video src={base + VIDEO_SCENE.video} poster={base + VIDEO_SCENE.poster} autoPlay muted loop playsInline disablePictureInPicture preload="auto" style={style} />
            : <img src={base + VIDEO_SCENE.poster} alt="" style={style} />}
        </div>
      </div>
    </div>
  );
}

// A bird's wings (`w` half a wing): up, a soft V; down, the tips below the body.
function wings(w: number, pose: 'up' | 'down'): string {
  return pose === 'up'
    ? `M${-2 * w} 0 q${w} ${-w} ${2 * w} ${0.4 * w} q${w} ${-w} ${2 * w} ${-0.4 * w}`
    : `M${-2 * w} ${0.9 * w} q${w} ${-0.4 * w} ${2 * w} ${-0.5 * w} q${w} ${0.1 * w} ${2 * w} ${0.5 * w}`;
}

// The two birds of «البحّار»'s day scene (shared by Sailor 2's style N scene): crossing the sky slowly, each flapping
// (wings beating, a short glide) and rising and falling a little, out of step; in the scene's units.
function SceneBirds({ layout, color, moving }: { layout: SceneLayout; color: string; moving: boolean }) {
  if (!layout.birds) return null;
  const U = layout.units;
  return (
      <g className="scene-birds" style={{ ['--from' as string]: `${-layout.birds.x - 70}px`, ['--to' as string]: `${U - layout.birds.x + 30}px`, animationDuration: `${Math.round(U / 9)}s` }}>
        {[{ x: layout.birds.x, y: layout.birds.y, w: 5, delay: 0 }, { x: layout.birds.x + 34, y: layout.birds.y + 18, w: 4, delay: 0.45 }].map(bird => (
          <g key={bird.x} transform={`translate(${bird.x + 2 * bird.w} ${bird.y})`}>
            <g className="scene-bob" style={{ animationDelay: `${bird.delay * 3}s` }}>
              {/* The wings beat (up, down) a few times, then a glide, wings
                  up: the outline itself morphs, the bird never turns over. */}
              <path d={wings(bird.w, 'up')} stroke={color} strokeWidth="1.6" fill="none" strokeLinecap="round">
                {moving && (
                  <animate attributeName="d" dur="2.4s" begin={`${bird.delay}s`} repeatCount="indefinite" calcMode="spline"
                    keyTimes="0;0.12;0.25;0.37;0.5;1" keySplines="0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1"
                    values={[wings(bird.w, 'up'), wings(bird.w, 'down'), wings(bird.w, 'up'), wings(bird.w, 'down'), wings(bird.w, 'up'), wings(bird.w, 'up')].join(';')} />
                )}
              </path>
            </g>
          </g>
        ))}
      </g>
  );
}

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function Scene({ layout, dark, moving }: { layout: SceneLayout; dark: boolean; moving: boolean }) {
  const p = dark ? SCENE_NIGHT : SCENE_DAY;
  const id = useId().replace(/:/g, '');
  const { units: U, sun, boat } = layout;
  const b = p.boat;
  return (
    <svg width="100%" viewBox={`0 0 ${U} ${SCENE_HEIGHT}`} style={{ display: 'block' }}>
      <defs>
        <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.sky[0]} /><stop offset="0.6" stopColor={p.sky[1]} /><stop offset="1" stopColor={p.sky[2]} />
        </linearGradient>
        <radialGradient id={`${id}glow`}>
          <stop offset="0" stopColor={p.sunGlow} stopOpacity={p.sunGlowOpacity} /><stop offset="1" stopColor={p.sunGlow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}sea`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.seaFar[0]} /><stop offset="1" stopColor={p.seaFar[1]} />
        </linearGradient>
      </defs>
      {/* Scrolling, the sky (and what's in it) lags behind the sea: depth (styles.css, .scene-far / .scene-near). */}
      <g className="scene-far">
      <rect y="-200" width={U} height={SCENE_HEIGHT + 200} fill={`url(#${id}sky)`} />
      {/* By night the stars twinkle, each at its own pace. */}
      {dark && layout.stars.map((s, i) => (
        <circle key={i} className="scene-star" style={{ animationDelay: `${(i * 0.73) % 4}s`, animationDuration: `${2.4 + ((i * 1.37) % 2.6)}s` }} cx={s.x} cy={s.y} r={s.r} fill={s.gold ? p.starGold : p.star} />
      ))}
      <g transform={`translate(${sun.x} ${sun.y})`}>
        <circle className="scene-glow" r="64" fill={`url(#${id}glow)`} />
        <circle r="27" fill={p.sun} />
        {p.sunHi && <circle cx="-7" cy="-7" r="9" fill={p.sunHi} opacity="0.8" />}
        {p.craters && (
          <>
            <circle cx="9" cy="-8" r="6" fill={p.craters} /><circle cx="-8" cy="8" r="4.5" fill={p.craters} /><circle cx="7" cy="13" r="2.6" fill={p.craters} />
          </>
        )}
      </g>
      {p.birds && layout.birds && <SceneBirds layout={layout} color={p.birds} moving={moving} />}
      </g>
      <g className="scene-near">
      {/* Each band of the sea its own depth: the horizon lags most, the nearest
          wave hardly (styles.css .scene-layer, --lag). */}
      <g className="scene-layer" style={{ ['--lag' as string]: 0.32 }}>
      <rect x="0" y="146" width={U} height="154" fill={`url(#${id}sea)`} />
      {layout.islands.map((island, i) => (
        <g key={i} transform={`translate(${island.x} 0)`}>
          {island.kind === 'big' && (
            <>
              <path d="M0 148 q14 -16 30 -10 q10 -12 22 -2 q10 0 14 12z" fill={p.islands.big} />
              <path d="M0 148 h66" stroke={p.islands.sand} strokeWidth="3" />
            </>
          )}
          {island.kind === 'small' && <path d="M0 148 q8 -9 16 -5 q8 -4 12 5z" fill={p.islands.small} />}
          {island.kind === 'left' && <path d="M0 148 q10 -8 20 -4 q8 -6 14 4z" fill={p.islands.left} />}
        </g>
      ))}
      </g>
      {layout.waves.map((w, i) => (
        <g key={i} className="scene-layer" style={{ ['--lag' as string]: [0.28, 0.2, 0.12, 0.05][i] ?? 0 }}><g transform={`translate(${-2 * w.segment} 0)`}>
          <path className="scene-wave" style={{ ['--wave' as string]: `${2 * w.segment}px`, animationDuration: `${14 + i * 4}s`, animationDirection: i % 2 ? 'reverse' : 'normal' }}
            d={wavePath(U + 4 * w.segment, w.y, w.segment, w.amplitude)} fill={p.waves[i]} opacity={p.wavesOpacity[i]} />
        </g></g>
      ))}
      <g className="scene-layer" style={{ ['--lag' as string]: 0.24 }}>
      {p.reflection && [[158, 16, 0.5], [168, 22, 0.4], [182, 14, 0.35], [198, 20, 0.28], [216, 12, 0.22]].map(([y, w, o]) => (
        <path key={y} className="scene-shimmer" style={{ animationDelay: `${(y % 7) * 0.4}s` }} d={`M${sun.x - w} ${y} h${2 * w}`} stroke={p.reflection!} strokeWidth="2" strokeLinecap="round" opacity={o} />
      ))}
      </g>
      {/* The boat rides the second wave, at its depth. */}
      <g className="scene-layer" style={{ ['--lag' as string]: 0.2 }}><g transform={`translate(${boat.x} ${boat.y})`}><g className="scene-sailing"><g className="scene-boat">
        <path d="M18 -6 V30" stroke={b.mast} strokeWidth="2.4" />
        {/* The sails fill with the wind and ease, from the mast, out of step. */}
        <g className="scene-sail">
          <path d="M21 -3 V27 H44 Q38 10 21 -3z" fill={b.sail} />
          {/* Its lighter panel ripples on its own rhythm: the cloth in waves. */}
          <path className="scene-sail-hi" d="M21 -3 V27 H31 Q29 10 21 -3z" fill={b.sailHi} />
        </g>
        <path className="scene-jib" d="M15 2 V27 H2 Q6 14 15 2z" fill={b.jib} />
        <path d="M0 28 H46 L39 40 H8z" fill={b.hull} />
        <path d="M24 28 H46 L39 40 H24z" fill={b.hullSh} />
      </g>
        {/* No wake (the user's call, 2026-11-15): the boat rides the waves. */}
      </g></g></g>
      </g>
    </svg>
  );
}
