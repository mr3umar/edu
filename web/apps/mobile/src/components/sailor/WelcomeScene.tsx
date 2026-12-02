import { memo, useEffect, useState, type ReactNode } from 'react';
import { useIsFocused } from 'expo-router';
import { I18nManager, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle, useFrameCallback, useReducedMotion, useSharedValue, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { SCENE_DAY, SCENE_HEIGHT, SCENE_NIGHT, sceneLayout, wavePath, type SceneLayout } from '@edu-ai/core/lib/sailorScene';
import { useAppScheme, useThemeColors } from '../../lib/theme';
import { Image } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { VIDEO_SCENE, videoSceneBox } from '@edu-ai/core/lib/sailorVideoScene';
import { N_FLICKER_LOOP, N_FLICKER_OPACITY, N_FLICKER_PULSE, N_GLINT_OPACITY, N_GLINT_SECONDS, N_GLOW_SCALE, N_GOLD, N_PLAN_HORIZON, N_SPARK_PATH, N_SPARK_SIZE, N_SUN, nFlickerOpacity, nFlickerSlots, nScene, nSkyTop, type NScene } from '@edu-ai/core/lib/sailorNScene';
import { Ellipse } from 'react-native-svg';
import { useAppStylePicked } from '../../lib/appStyle';
import { SAILOR_V2_ARCHIVE } from '../../lib/sailorV2Archive';

// «البحّار ٢»'s scene by day in style N (the user, 2026-11-29; core lib/sailorNScene works out every piece, as the web's
// NStyleScene): the sky a coded gradient; the sun's glow (Gemini's, drawn smaller) breathing, the solid disc on top; the
// sea's bands drifting; the reflection's lines stretching on a rhythm that runs toward the viewer; white flickers with a
// spark on core's timeline, drawn by six slots (each a native view showing its next flicker, not one view per flicker);
// the birds. One clock, native views moved and faded on the UI thread, the drawings still. One layer that lags a little
// while scrolling, the sky's top colour behind it; mirrored for left-to-right. Home: trimmed to look H's hero height
// with the page's own still, wavy edge over its foot. `plainSea` (the plan page): its shorter scene, the sun in the
// middle and smaller, plain sea under two far bands.
const N_GLOW_PNG = require('../../../assets/sailor-v2/n/glow.png');

export function nSceneOf(width: number, plainSea?: string) {
  return nScene(width, plainSea ? { plainSea } : { trim: true });
}

// `skyOnly`: only what's above the horizon (the sky, the sun, its glow, the birds), cut at the horizon: the plan page
// pins it over the islands so nothing ever draws over the sky (the web's sky copy).
function NStyleScene({ width, layout, t, scroll, plainSea, skyOnly = false }: { width: number; layout: SceneLayout; t: SharedValue<number>; scroll?: SharedValue<number>; plainSea?: string; skyOnly?: boolean }) {
  const colors = useThemeColors();
  const n = nSceneOf(width, plainSea);
  const H = skyOnly ? n.horizon : n.boxHeight, hz = n.horizon;
  const moved = useAnimatedStyle(() => ({ transform: [{ translateY: scroll ? Math.min(420, Math.max(0, scroll.value)) * 0.2 : 0 }] }));
  const breathe = useAnimatedStyle(() => { const k = ease(t.value / 6); return { opacity: 0.9 + 0.1 * k, transform: [{ scale: 1 + 0.045 * k }] }; });
  const slots = nFlickerSlots(n.flickers, 6);
  return (
    // (the sky's top colour behind it for home's scroll lag; none on the plan page, where it fades in over the still
    // scene: its opaque box showed for a frame over the dark waves, a flicker)
    <View style={{ height: H, backgroundColor: plainSea ? undefined : nSkyTop(width) }}>
      <Animated.View style={[{ height: H }, moved]}>
        <View style={{ position: 'absolute', inset: 0, transform: I18nManager.isRTL ? [] : [{ scaleX: -1 }] }}>
          <Svg width={width} height={hz + 2} style={{ position: 'absolute', left: 0, top: 0 }}>
            <Defs><LinearGradient id="nsky" x1="0" y1={n.sky.y1} x2="0" y2={n.sky.y2} gradientUnits="userSpaceOnUse">
              {n.sky.stops.map((stop, i) => <Stop key={i} offset={stop.offset} stopColor={stop.color} />)}
            </LinearGradient></Defs>
            <Rect width={width} height={hz + 2} fill="url(#nsky)" />
          </Svg>
          <View style={{ position: 'absolute', left: 0, top: 0, width, height: hz, overflow: 'hidden' }}>
            <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width, height: H, transformOrigin: [n.sun.x, hz, 0] }, breathe]}>
              <View style={{ position: 'absolute', left: 0, top: 0, width, height: H, transformOrigin: [n.sun.x, hz, 0], transform: [{ scale: N_GLOW_SCALE * n.sun.size }] }}>
                <Image source={N_GLOW_PNG} fadeDuration={0} style={{ position: 'absolute', left: n.glow.left, top: n.glow.top, width: n.glow.width, height: n.glow.height }} />
              </View>
            </Animated.View>
            <Svg width={width} height={hz} style={{ position: 'absolute', left: 0, top: 0 }}><Circle cx={n.sun.cx} cy={n.sun.cy} r={n.sun.r} fill={N_SUN.fill} /></Svg>
          </View>
          {!skyOnly && n.bands.map((b, i) => <NBand key={i} band={b} i={i} t={t} width={width} H={H} />)}
          {!skyOnly && n.glints.map((g, i) => <NGlint key={i} g={g} x={n.sun.x} t={t} />)}
          {!skyOnly && slots.map((list, i) => list.length > 0 && <NFlickerSlot key={i} list={list} t={t} />)}
        </View>
        <SceneBirds layout={layout} color={SCENE_DAY.birds!} t={t} sc={width / layout.units} />
      </Animated.View>
      {/* Home: the page's own slightly wavy top edge over the foot, standing still (outside the lagging layer). */}
      {!skyOnly && n.pageEdge && (
        <Svg width={width} height={H} style={{ position: 'absolute', left: 0, top: 0 }}><Path d={n.pageEdge.d} fill={colors.bg} /></Svg>
      )}
    </View>
  );
}


function NBand({ band, i, t, width, H }: { band: NScene['bands'][number]; i: number; t: SharedValue<number>; width: number; H: number }) {
  const drift = useAnimatedStyle(() => ({ transform: [{ translateX: -((t.value / band.seconds) % 1) * band.period }] }));
  const W = width + band.period * 2 + 8;
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: W, height: H }, drift]}>
      <Svg width={W} height={H} viewBox={`-4 0 ${W} ${H}`}>
        <Defs><LinearGradient id={`nb${i}`} x1="0" y1={band.top - 6} x2="0" y2={Math.min(H, band.top + 40)} gradientUnits="userSpaceOnUse"><Stop offset="0" stopColor={band.c1} /><Stop offset="1" stopColor={band.c2} /></LinearGradient></Defs>
        <Path d={band.d} fill={`url(#nb${i})`} />
      </Svg>
    </Animated.View>
  );
}

function NGlint({ g, x, t }: { g: NScene['glints'][number]; x: number; t: SharedValue<number> }) {
  const stretch = useAnimatedStyle(() => { const k = ease((t.value - g.delay) / N_GLINT_SECONDS); return { opacity: (0.78 + 0.22 * k) * N_GLINT_OPACITY, transform: [{ scaleX: 0.8 + 0.26 * k }] }; });
  return (
    <Animated.View style={[{ position: 'absolute', left: x - g.half, top: g.y - g.height / 2, width: 2 * g.half, height: g.height }, stretch]}>
      <Svg width={2 * g.half} height={g.height}>
        <Defs><LinearGradient id="ngl" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={N_GOLD.edge} stopOpacity="0" /><Stop offset="0.18" stopColor={N_GOLD.edge} stopOpacity="0.9" />
          <Stop offset="0.5" stopColor={N_GOLD.mid} /><Stop offset="0.82" stopColor={N_GOLD.edge} stopOpacity="0.9" />
          <Stop offset="1" stopColor={N_GOLD.edge} stopOpacity="0" />
        </LinearGradient></Defs>
        <Rect width={2 * g.half} height={g.height} rx={g.height / 2} fill="url(#ngl)" />
      </Svg>
    </Animated.View>
  );
}

// One slot: shows whichever of its flickers is lit now (moved there, scaled to its size, faded by its pulse).
const FLICK = 20;   // the drawing's half width (a flicker of r = 2 at scale 1)
function NFlickerSlot({ list, t }: { list: { start: number; x: number; y: number; r: number }[]; t: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const now = t.value % N_FLICKER_LOOP;
    for (const f of list) {
      let s = now - f.start;
      if (s < 0) s += N_FLICKER_LOOP;
      if (s < N_FLICKER_PULSE) return { opacity: nFlickerOpacity(s) * N_FLICKER_OPACITY, transform: [{ translateX: f.x - FLICK }, { translateY: f.y - FLICK }, { scale: f.r / 2 }] };
    }
    return { opacity: 0 };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: 2 * FLICK, height: 2 * FLICK }, style]}>
      <Svg width={2 * FLICK} height={2 * FLICK} viewBox={`${-FLICK} ${-FLICK} ${2 * FLICK} ${2 * FLICK}`}>
        <Defs><RadialGradient id="nfg"><Stop offset="0" stopColor="#FFFFFF" /><Stop offset="0.45" stopColor="#FFFFFF" stopOpacity="0.95" /><Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" /></RadialGradient></Defs>
        <Ellipse rx={10} ry={4} fill="url(#nfg)" fillOpacity={0.55} />
        <Ellipse rx={5.8} ry={1.5} fill="#FFFFFF" fillOpacity={0.7} />
        {/* its spark (core N_SPARK_PATH, N_SPARK_SIZE × r across; drawn at r = 2) */}
        <G transform={`translate(${-N_SPARK_SIZE} ${-N_SPARK_SIZE}) scale(${(2 * N_SPARK_SIZE) / 10})`}><Path d={N_SPARK_PATH} fill="#FFFFFF" /></G>
      </Svg>
    </Animated.View>
  );
}

// «البحّار ٢»'s scene by day (core's lib/sailorVideoScene; the web's PaintedScene): the painting's video loop, placed by
// core, one layer that lags a little behind the scroll, mirrored for left-to-right; no sound. Still (reduced motion, a
// preview) or until it plays, its first frame. By night the drawn night scene below. expo-video needs a development
// build with it (2026-11-28).
const HOME_LOOP = require('../../../assets/sailor/home-loop.mp4');
const HOME_POSTER = require('../../../assets/sailor/home-day.jpg');
// Core's VIDEO_SCENE.video null: the still only (painting D, while its video is made, 2026-11-29).

function PaintedScene({ width, moving, scroll }: { width: number; moving: boolean; scroll?: SharedValue<number> }) {
  const place = videoSceneBox(width);
  const focused = useIsFocused();
  const playing = moving && VIDEO_SCENE.video !== null;
  const player = useVideoPlayer(playing ? HOME_LOOP : null, p => { p.loop = true; p.muted = true; p.play(); });
  useEffect(() => {
    if (!playing) return;
    if (focused) player.play(); else player.pause();
  }, [player, playing, focused]);
  const moved = useAnimatedStyle(() => ({ transform: [{ translateY: scroll ? Math.min(420, Math.max(0, scroll.value)) * 0.2 : 0 }] }));
  const box = { position: 'absolute' as const, left: place.left, top: place.top, width: place.width, height: place.height };
  return (
    <View style={{ height: place.boxHeight }}>
      <Animated.View style={[{ position: 'absolute', inset: 0, transform: I18nManager.isRTL ? [] : [{ scaleX: -1 }] }, moved]}>
        <Image source={HOME_POSTER} style={box} resizeMode="cover" />
        {/* Android: drawn as a TextureView (expo-video's SurfaceView, the default, sits outside the view's moves and
            clipping: it stayed hidden under the still frame). */}
        {playing && <VideoView player={player} style={box} contentFit="cover" nativeControls={false} allowsPictureInPicture={false} surfaceType="textureView" />}
      </Animated.View>
    </View>
  );
}

// The kids' theme «البحّار»'s welcome scene (docs/kids-theme.md; the web's components/sailor/WelcomeScene): a sunrise
// sea by day, the night sea with the moon by night. What's drawn where and its colours are core's (lib/sailorScene: the
// phone's scale at any width, the sun clear of the profile picture, the boat never under the sun or behind the weekly
// card); this only draws it, as wide as its box. Alive, gently (one clock, transforms and opacity only): the waves
// drift, the boat sails a short way and back and rocks, its sails fill and ease, the sun's glow breathes, two birds
// cross the sky bobbing; by night the stars twinkle and the moon's path shimmers. Still with reduced motion, or `still`
// (a preview). `width`: draw for that width instead of measuring.

// `scroll`: the page's scroll (home's): the scene's layers lag behind it by depth (the sky most, the nearest wave hardly).
// `painted`: draw «البحّار ٢»'s whatever is picked (its card in the style picker). `pullResist`: home pulled down past its top (its scroll below 0, times this: how far the cards moved)
// past its top (px): the cards move down by as much and the scene stays still at the screen's top, the sea the weekly
// card covered showing (the user, 2026-11-28: "pulled down so the user can see the sea behind the weekly card"); below
// the scene the page's own background stays (no sea carried on); the scene stretches a little down from its top. It
// eases back on letting go.
// `plainSea`: the plan page's N scene (core nScene's plainSea).
export const WelcomeScene = memo(function WelcomeScene({ width, night, still = false, style, scroll, painted, pullResist, plainSea, skyOnly }: { width?: number; night?: boolean; still?: boolean; style?: ViewStyle; scroll?: SharedValue<number>; painted?: boolean; pullResist?: number; plainSea?: string; skyOnly?: boolean }) {
  const scheme = useAppScheme();
  const dark = night ?? scheme === 'dark';
  // Until its box is measured it draws for the window's width, not a guessed phone's (the user, 2026-11-25: choosing
  // «البحّار» left a blue strip down the leading side of home for about a second — the drawing was 390 wide on a wider
  // screen and the box's plain sky showed past its edge, on the right, which in Arabic is the leading side). Too wide
  // is clipped by the box; too narrow leaves it bare.
  const windowWidth = useWindowDimensions().width;
  const [measured, setMeasured] = useState(width ?? windowWidth);
  const w = width ?? measured;
  // Drawn a pixel past each side and clipped by its box: a box a fraction of a pixel wide is rounded to whole pixels on
  // screen while the drawing scales to the fraction, and a thin strip at one edge stayed bare.
  const drawW = w + 2;
  const layout = sceneLayout(drawW, I18nManager.isRTL);
  const reduce = useReducedMotion();
  const t = useSharedValue(0);
  const moving = !still && !reduce;
  // Its clock stops only while another screen is over home (it kept animating there for nothing); scrolled past, it
  // keeps running (the user, 2026-11-18: stopping it as it left the view made the scroll lag). Time adds up frame by
  // frame, so it carries on where it stopped.
  const focused = useIsFocused();
  const clock = useFrameCallback((f) => { t.value += (f.timeSincePreviousFrame ?? 0) / 1000; }, false);
  const running = moving && focused;
  useEffect(() => { clock.setActive(running); }, [clock, running]);
  const v2 = useAppStylePicked() === 'sailorV2';
  const sceneH = drawW * SCENE_HEIGHT / layout.units;
  // Pulled: the scene kept at the screen's top (the content it's in moved down by the pull), grown a little from its top
  // edge, keeping its proportions (the user, 2026-11-28: "a little stretch on the video", "preserve the aspect"): a
  // third of the pull, at most a fifth.
  const opened = useAnimatedStyle(() => {
    // (read from the scroll itself, not a derived value: that came a frame late, the scene first moving down with the
    // cards and back — a jump at a pull's start, 2026-11-28)
    const e = pullResist !== undefined && scroll ? Math.max(0, -scroll.value) * pullResist : 0;
    return { transformOrigin: 'top', transform: [{ scale: 1 + Math.min(0.2, (e / sceneH) / 3) }] };
  });
  if ((painted ?? v2) && !dark) {
    return (
      <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        onLayout={width === undefined ? (e) => setMeasured(e.nativeEvent.layout.width || windowWidth) : undefined}
        style={[{ direction: 'ltr', overflow: 'hidden', height: SAILOR_V2_ARCHIVE.hero === 'painted' && !plainSea ? videoSceneBox(w).boxHeight : skyOnly ? nSceneOf(w, plainSea).horizon : nSceneOf(w, plainSea).boxHeight }, style, opened]}>
        {SAILOR_V2_ARCHIVE.hero === 'painted' && !plainSea
          ? <PaintedScene width={w} moving={moving} scroll={moving ? scroll : undefined} />
          : <NStyleScene width={w} layout={sceneLayout(w, I18nManager.isRTL)} t={t} scroll={moving ? scroll : undefined} plainSea={plainSea} skyOnly={skyOnly} />}
      </Animated.View>
    );
  }
  return (
    <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      onLayout={width === undefined ? (e) => setMeasured(e.nativeEvent.layout.width || windowWidth) : undefined}
      // Laid out left to right whatever the app's direction: the scene's places are physical (core mirrors them for
      // Arabic), and in a right-to-left layout React Native swaps left and right (the waves' wide drawings were
      // anchored at the right, their ends showing as they drifted; the boat mirrored twice).
      style={[{ backgroundColor: (dark ? SCENE_NIGHT : SCENE_DAY).behind, height: sceneH, overflow: 'hidden', direction: 'ltr' }, style, opened]}>
      <View style={{ position: 'absolute', left: -1, top: 0, width: drawW, height: sceneH }}>
        <Scene layout={layout} dark={dark} t={t} width={drawW} scroll={moving ? scroll : undefined} />
      </View>
    </Animated.View>
  );
});

const AnimatedPath = Animated.createAnimatedComponent(Path);

// A bird's wings (`w` half a wing): up, a soft V; down, the tips below the body (the web's).
const wingsUp = (w: number) => `M${-2 * w} 0 q${w} ${-w} ${2 * w} ${0.4 * w} q${w} ${-w} ${2 * w} ${-0.4 * w}`;

// How far down the wings are (0 up, 1 down) on the web's beat: every 2.4s two beats (down at 12% and 37%, up at 25%
// and 50%), then a glide, wings up; eased between.
const wingBeat = (t: number) => {
  'worklet';
  const p = (((t / 2.4) % 1) + 1) % 1;
  if (p >= 0.5) return 0;
  const k = (p % 0.25) / 0.25;                       // one beat: down then up
  return k < 0.48 ? 0.5 - 0.5 * Math.cos((k / 0.48) * Math.PI) : 0.5 + 0.5 * Math.cos(((k - 0.48) / 0.52) * Math.PI);
};

const ease = (x: number) => { 'worklet'; return 0.5 - 0.5 * Math.cos(x * Math.PI * 2); };   // 0…1…0 over one period

function Scene({ layout, dark, t, width, scroll }: { layout: SceneLayout; dark: boolean; t: SharedValue<number>; width: number; scroll?: SharedValue<number> }) {
  const p = dark ? SCENE_NIGHT : SCENE_DAY, b = p.boat;
  const { units: U, sun, boat } = layout;
  // (Nothing in the scene redraws its svg each frame: what changes is a native view's place, scale or opacity. An
  // animated svg prop (the glow's r, a star's opacity) redrew the whole drawing it was in, the sky's too, on the CPU
  // each frame, and home's scroll lagged.)
  const glow = useAnimatedStyle(() => { const k = ease(t.value / 7); return { opacity: 1 - 0.15 * k, transform: [{ scale: 1 + 0.07 * k }] }; });
  // What moves (the boat, its sails, the birds, the waves' drift) moves as native views: an svg group's x / y /
  // rotation / scale set from the UI thread didn't move it on the phone (react-native-svg turns those into a matrix in
  // JS). Each piece is its own small drawing (`Piece`, in the scene's units), transformed natively.
  const sc = width / U;
  const sailing = useAnimatedStyle(() => ({ transform: [{ translateX: (-20 + 40 * ease(t.value / 36)) * sc }] }));
  const rocking = useAnimatedStyle(() => { const k = ease(t.value / 5); return { transform: [{ translateY: 2.5 * k * sc }, { rotate: `${-5 + 3 * k}deg` }] }; });
  const sail = useAnimatedStyle(() => ({ transform: [{ scaleX: 1 - 0.1 * ease(t.value / 5.6) }] }));
  const sailHi = useAnimatedStyle(() => ({ transform: [{ scaleX: 0.85 + 0.45 * ease(t.value / 3.8 + 0.3) }] }));
  const jib = useAnimatedStyle(() => ({ transform: [{ scaleX: 1 - 0.1 * ease(t.value / 5.6 + 0.4) }] }));
  // Scrolling, each depth lags behind the page (the web's .scene-far / .scene-layer --lag, its --home-scroll capped at
  // 420, in the drawing's units): each its own drawing on a native view moved by the scroll (an svg group's y set from
  // the UI thread didn't move it). The sky's drawing reaches 200 above, shown as it lags down.
  const H = width * SCENE_HEIGHT / U;
  const layer = { width, H, U, scroll };
  return (
    <>
      <Layer {...layer} lag={0.35} above={200} over={<>
        {/* By night the stars twinkle, each at its own pace; the sun's (moon's) glow breathes; then the sun itself. */}
        {dark && layout.stars.map((st, i) => <Star key={i} t={t} i={i} sc={sc} x={st.x} y={st.y} r={st.r} fill={st.gold ? p.starGold : p.star} />)}
        <Animated.View style={[{ position: 'absolute', left: (sun.x - 70) * sc, top: (sun.y - 70) * sc, width: 140 * sc, height: 140 * sc }, glow]}>
          <Svg width={140 * sc} height={140 * sc} viewBox="-70 -70 140 140">
            <Defs><RadialGradient id="glow"><Stop offset="0" stopColor={p.sunGlow} stopOpacity={p.sunGlowOpacity} /><Stop offset="1" stopColor={p.sunGlow} stopOpacity="0" /></RadialGradient></Defs>
            <Circle r={64} fill="url(#glow)" />
          </Svg>
        </Animated.View>
        <Piece sc={sc} box={[sun.x - 30, sun.y - 30, 60, 60]}>
          <G x={sun.x} y={sun.y}>
            <Circle r={27} fill={p.sun} />
            {p.sunHi && <Circle cx={-7} cy={-7} r={9} fill={p.sunHi} opacity={0.8} />}
            {p.craters && <><Circle cx={9} cy={-8} r={6} fill={p.craters} /><Circle cx={-8} cy={8} r={4.5} fill={p.craters} /><Circle cx={7} cy={13} r={2.6} fill={p.craters} /></>}
          </G>
        </Piece>
        {p.birds && layout.birds && <SceneBirds layout={layout} color={p.birds} t={t} sc={sc} />}
      </>}>
        <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={p.sky[0]} /><Stop offset="0.6" stopColor={p.sky[1]} /><Stop offset="1" stopColor={p.sky[2]} />
        </LinearGradient>
        </Defs>
      <Rect y={-200} width={U} height={SCENE_HEIGHT + 200} fill="url(#sky)" />
      </Layer>
      <Layer {...layer} lag={0.32}>
        <Defs>
        <LinearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={p.seaFar[0]} /><Stop offset="1" stopColor={p.seaFar[1]} />
        </LinearGradient>
        </Defs>
      <Rect x={0} y={146} width={U} height={154} fill="url(#sea)" />
      {layout.islands.map((island, i) => (
        <G key={i} x={island.x}>
          {island.kind === 'big' && <><Path d="M0 148 q14 -16 30 -10 q10 -12 22 -2 q10 0 14 12z" fill={p.islands.big} /><Path d="M0 148 h66" stroke={p.islands.sand} strokeWidth={3} /></>}
          {island.kind === 'small' && <Path d="M0 148 q8 -9 16 -5 q8 -4 12 5z" fill={p.islands.small} />}
          {island.kind === 'left' && <Path d="M0 148 q10 -8 20 -4 q8 -6 14 4z" fill={p.islands.left} />}
        </G>
      ))}
      </Layer>
      {layout.waves.map((wv, i) => (
        <Layer key={i} {...layer} lag={[0.28, 0.2, 0.12, 0.05][i] ?? 0}
          over={<Wave t={t} i={i} U={U} sc={sc} y={wv.y} segment={wv.segment} amplitude={wv.amplitude} fill={p.waves[i]} opacity={p.wavesOpacity[i]} />} />
      ))}
      <Layer {...layer} lag={0.24} over={p.reflection ? <>
        {([[158, 16, 0.5], [168, 22, 0.4], [182, 14, 0.35], [198, 20, 0.28], [216, 12, 0.22]] as const).map(([y, w, o]) => (
          <Shimmer key={y} t={t} sc={sc} y={y} x={sun.x} w={w} o={o} stroke={p.reflection!} />
        ))}
      </> : undefined} />
      {/* The boat rides the second wave, at its depth; it sails a short way and back (±20: never under the sun or the weekly card). */}
      <Layer {...layer} lag={0.2} over={
        // sailing a short way and back; rocking about its keel (23, 32); the sails filling about their masts
        <Animated.View style={[{ position: 'absolute', inset: 0 }, sailing]}>
          <Animated.View style={[{ position: 'absolute', left: (boat.x + BOAT[0]) * sc, top: (boat.y + BOAT[1]) * sc, width: BOAT[2] * sc, height: BOAT[3] * sc, transformOrigin: [(23 - BOAT[0]) * sc, (32 - BOAT[1]) * sc, 0] }, rocking]}>
            <Piece sc={sc} box={BOAT}><Path d="M18 -6 V30" stroke={b.mast} strokeWidth={2.4} /></Piece>
            <Piece sc={sc} box={BOAT} origin={[21, 12]} style={sail}><Path d="M21 -3 V27 H44 Q38 10 21 -3z" fill={b.sail} /></Piece>
            <Piece sc={sc} box={BOAT} origin={[21, 12]} style={sailHi}><Path d="M21 -3 V27 H31 Q29 10 21 -3z" fill={b.sailHi} /></Piece>
            <Piece sc={sc} box={BOAT} origin={[15, 14]} style={jib}><Path d="M15 2 V27 H2 Q6 14 15 2z" fill={b.jib} /></Piece>
            <Piece sc={sc} box={BOAT}><Path d="M0 28 H46 L39 40 H8z" fill={b.hull} /><Path d="M24 28 H46 L39 40 H24z" fill={b.hullSh} /></Piece>
          </Animated.View>
        </Animated.View>
      } />
    </>
  );
}

// «البحّار»'s two birds (shared by Sailor 2's style N scene): crossing the sky, bobbing (native views on the clock).
function SceneBirds({ layout, color, t, sc }: { layout: SceneLayout; color: string; t: SharedValue<number>; sc: number }) {
  const U = layout.units;
  const birdsX = layout.birds ? layout.birds.x : 0, from = -birdsX - 70, to = U - birdsX + 30, cross = Math.round(U / 9);
  const birds = useAnimatedStyle(() => ({ transform: [{ translateX: (from + (to - from) * ((t.value / cross) % 1)) * sc }] }));
  const bob = useAnimatedStyle(() => ({ transform: [{ translateY: -4 * ease(t.value / 3.6) * sc }] }));
  if (!layout.birds) return null;
  return (
    <Animated.View style={[{ position: 'absolute', inset: 0 }, birds]}>
      <Animated.View style={[{ position: 'absolute', inset: 0 }, bob]}>
        {[{ x: birdsX, y: layout.birds.y, w: 5, delay: 0 }, { x: birdsX + 34, y: layout.birds.y + 18, w: 4, delay: 0.45 }].map(bird => (
          <Bird key={bird.x} x={bird.x + 2 * bird.w} y={bird.y} w={bird.w} delay={bird.delay} color={color} t={t} sc={sc} />
        ))}
      </Animated.View>
    </Animated.View>
  );
}

// One bird flapping as the web's (the user, 2026-11-30): the wings' outline itself morphs, up to down and back, the bird
// never turns over. Each bird is its own small drawing, so animating its one path redraws only that, not the sky.
function Bird({ x, y, w, delay, color, t, sc }: { x: number; y: number; w: number; delay: number; color: string; t: SharedValue<number>; sc: number }) {
  const wing = useAnimatedProps(() => {
    const k = wingBeat(t.value - delay), m = (a: number, b: number) => a + (b - a) * k;
    // up: M -2w 0 q w -w 2w .4w q w -w 2w -.4w; down: M -2w .9w q w -.4w 2w -.5w q w .1w 2w .5w
    return { d: `M${-2 * w} ${m(0, 0.9 * w)} q${w} ${m(-w, -0.4 * w)} ${2 * w} ${m(0.4 * w, -0.5 * w)} q${w} ${m(-w, 0.1 * w)} ${2 * w} ${m(-0.4 * w, 0.5 * w)}` };
  });
  const box: [number, number, number, number] = [x - 2 * w - 2, y - w - 2, 4 * w + 4, 2 * w + 4];
  return (
    <Piece sc={sc} box={box}>
      <G transform={`translate(${x} ${y})`}>
        <AnimatedPath animatedProps={wing} d={wingsUp(w)} stroke={color} strokeWidth={1.6} fill="none" strokeLinecap="round" />
      </G>
    </Piece>
  );
}

// A star: a round native view, twinkling (fading and shrinking a little, each at its own pace).
function Star({ t, i, sc, x, y, r, fill }: { t: SharedValue<number>; i: number; sc: number; x: number; y: number; r: number; fill: string }) {
  const delay = (i * 0.73) % 4, dur = 2.4 + ((i * 1.37) % 2.6);
  const twinkle = useAnimatedStyle(() => { const k = ease((t.value + delay) / dur); return { opacity: 1 - 0.85 * k, transform: [{ scale: 1 - 0.4 * k }] }; });
  return <Animated.View style={[{ position: 'absolute', left: (x - r) * sc, top: (y - r) * sc, width: 2 * r * sc, height: 2 * r * sc, borderRadius: r * sc, backgroundColor: fill }, twinkle]} />;
}

function Wave({ t, i, U, sc, y, segment, amplitude, fill, opacity }: { t: SharedValue<number>; i: number; U: number; sc: number; y: number; segment: number; amplitude: number; fill: string; opacity: number }) {
  const dur = 14 + i * 4, dir = i % 2 ? -1 : 1;
  // drifts one crest a period, every other band the other way (a native view: see Scene)
  const drift = useAnimatedStyle(() => { const f = (t.value / dur) % 1; return { transform: [{ translateX: (-2 * segment + (dir > 0 ? f : 1 - f) * 2 * segment) * sc }] }; });
  const W = U + 4 * segment;
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: W * sc, height: SCENE_HEIGHT * sc }, drift]}>
      <Svg width={W * sc} height={SCENE_HEIGHT * sc} viewBox={`0 0 ${W} ${SCENE_HEIGHT}`}><Path d={wavePath(W, y, segment, amplitude)} fill={fill} opacity={opacity} /></Svg>
    </Animated.View>
  );
}

// A glint of the sun on the water: a short round-ended native line, fading in and out.
function Shimmer({ t, sc, y, x, w, o, stroke }: { t: SharedValue<number>; sc: number; y: number; x: number; w: number; o: number; stroke: string }) {
  const delay = (y % 7) * 0.4;
  const fade = useAnimatedStyle(() => ({ opacity: o * (1 - 0.75 * ease((t.value + delay) / 3.2)) }));
  return <Animated.View style={[{ position: 'absolute', left: (x - w - 1) * sc, top: (y - 1) * sc, width: (2 * w + 2) * sc, height: 2 * sc, borderRadius: sc, backgroundColor: stroke }, fade]} />;
}

// One depth of the scene: its own drawing over the whole scene (`above`: units more drawn above the top), moved down
// by the page's scroll times its lag.
function Layer({ width, H, U, scroll, lag, above = 0, children, over }: { width: number; H: number; U: number; scroll?: SharedValue<number>; lag: number; above?: number; children?: ReactNode; over?: ReactNode }) {
  const scale = width / U, extra = above * scale;
  const moved = useAnimatedStyle(() => ({ transform: [{ translateY: scroll ? Math.min(420, Math.max(0, scroll.value)) * lag * scale : 0 }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: -extra, width, height: H + extra }, moved]}>
      {children && <Svg width={width} height={H + extra} viewBox={`0 ${-above} ${U} ${SCENE_HEIGHT + above}`}>{children}</Svg>}
      {/* its moving pieces, placed in the scene's own frame (its top, not the drawing's above) */}
      {over && <View style={{ position: 'absolute', left: 0, top: extra, width, height: H }}>{over}</View>}
    </Animated.View>
  );
}

// The boat's box in its own units (mast top to keel, a little room each side).
const BOAT: [number, number, number, number] = [-4, -8, 54, 50];

// A small drawing of the scene's units `box` ([x, y, w, h]) at the scale `sc`, filling its parent (placed at the box,
// unless `place`d by the parent); `style` its native movement, about `origin` (units).
function Piece({ sc, box, origin, style, children }: { sc: number; box: [number, number, number, number]; origin?: [number, number]; style?: ReturnType<typeof useAnimatedStyle>; children: ReactNode }) {
  const [x, y, w, h] = box;
  const inBoat = box === BOAT;
  return (
    <Animated.View style={[{ position: 'absolute', left: inBoat ? 0 : x * sc, top: inBoat ? 0 : y * sc, width: w * sc, height: h * sc }, origin ? { transformOrigin: [(origin[0] - x) * sc, (origin[1] - y) * sc, 0] } : null, style]}>
      <Svg width={w * sc} height={h * sc} viewBox={`${x} ${y} ${w} ${h}`}>{children}</Svg>
    </Animated.View>
  );
}
