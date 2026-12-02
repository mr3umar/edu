import { useEffect, useMemo, useRef, useState } from 'react';
import { I18nManager, Pressable, View } from 'react-native';
import { Text } from '../../ui/text';
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, type SharedValue } from 'react-native-reanimated';
import * as T from 'three';
import type { DrawnIsland } from '@edu-ai/core/lib/sailorMap3d/drawIsland';
import { createIslandBuilder, prepareIsland } from '@edu-ai/core/lib/sailorMap3d/islandBuilder';
import { routeBounds } from '@edu-ai/core/lib/sailorMap3d/mapConfig';
import { makeSea } from '@edu-ai/core/lib/sailorMap3d/sea';
import { MAP_FOV, MapCamera } from '@edu-ai/core/lib/sailorMap3d/camera';
import { SAILOR_MAP_WORDS, type MapIsland } from '@edu-ai/core/lib/sailorMap3d/demoRoute';
import { getAppLang } from '../../../lib/appLanguage';

// The Sailor knowledge map in 3D on the phone (docs/sailor-3d-island.md; the web's components/sailor/map3d): the
// same islands drawn by the same code (core's sailorMap3d/drawIsland, three.js in expo-gl's GLView). One finger moves,
// two fingers pinch to zoom and turn to rotate; the ground eases after the finger and stops where it stopped, as the
// mock's and the web's OrbitControls (core's MapCamera); a tap on a gem opens its item, on
// a topic's name or land glides in to it. Every island stays drawn and animated (each made ready once built). Topic names in
// the middle distances; an island's gems when zoomed in on it, their names closer still.
const SEA = '#218CD1';
export type MapControls = { zoomIn: () => void; zoomOut: () => void; north: () => void; tilt: () => void };
type Label = { key: string; x: number; y: number; text: string; kind: 'section' | 'topic' | 'topicOff' | 'gem'; island: number; index: number; count?: number };
// Zoomed out past this (the camera's distance), sections' titles show over their islands instead of topics' names (the web's).
const SECTIONS_FROM = 100;

export function SailorMap3D({ route, onReady, onGem, controlsRef, onYaw }: {
  route: MapIsland[];
  onReady?: () => void;
  onGem?: (island: number, gem: number) => void;
  controlsRef?: React.MutableRefObject<MapControls | null>;
  onYaw?: (yaw: number) => void;                    // the compass's needle
}) {
  const reduce = useReducedMotion();
  const size = useRef({ w: 1, h: 1 });
  const first = route[0]?.at ?? [0, 0];
  const cam = useRef(new MapCamera({ tx: first[0] + 6, tz: first[1] + 8, dist: 85, yaw: 0 }, routeBounds(route))).current;   // (moving within the route's islands)
  const islands = useRef<(DrawnIsland | null)[]>(route.map(() => null));
  const camera = useRef<T.PerspectiveCamera | null>(null);
  const [labels, setLabels] = useState<Label[]>([]);
  // Where each shown label is, every frame (screen px by its key): the labels move with the drawing on the UI thread;
  // which labels there are changes only about ten times a second (React).
  const spots = useSharedValue<Record<string, [number, number]>>({});
  const dead = useRef(false);
  // A failure while drawing stops the map and says so: in a release build an error thrown in the frame loop or a
  // timer would close the whole app.
  const [failed, setFailed] = useState(false);
  const fail = (where: string, error: unknown) => { console.error(`[map3d] ${where} failed`, error); dead.current = true; setFailed(true); };
  // (leaving: the islands' GPU copies freed with this screen's GL; the islands themselves are kept for the next visit)
  const seaRef = useRef<ReturnType<typeof makeSea> | null>(null);
  useEffect(() => () => { dead.current = true; islands.current.forEach(d => d?.dispose()); seaRef.current?.dispose(); }, []);
  useEffect(() => {
    if (controlsRef) controlsRef.current = { zoomIn: () => cam.zoomIn(), zoomOut: () => cam.zoomOut(), north: () => cam.north(), tilt: () => cam.tiltStep() };
    return () => { if (controlsRef) controlsRef.current = null; };
  }, [cam, controlsRef]);

  const onContextCreate = (gl: ExpoWebGLRenderingContext) => {
    try { start3d(gl); } catch (error) { fail('setup', error); }
  };
  const start3d = (gl: ExpoWebGLRenderingContext) => {
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    // three.js asks its canvas for a few things a browser's has
    const canvas = { width: w, height: h, style: {}, clientWidth: w, clientHeight: h, addEventListener: () => {}, removeEventListener: () => {}, getContext: () => gl } as unknown as HTMLCanvasElement;
    const renderer = new T.WebGLRenderer({ canvas, context: gl as unknown as WebGLRenderingContext, antialias: true });
    renderer.setPixelRatio(1); renderer.setSize(w, h, false);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
    const scene = new T.Scene(); scene.background = new T.Color(SEA);
    scene.add(new T.HemisphereLight('#EAF6FF', '#6E9A62', 0.7));
    const sun = new T.DirectionalLight('#FFF0D8', 0.6); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 140 });
    sun.shadow.bias = -0.0008; sun.shadow.radius = 3; scene.add(sun, sun.target);
    const sea = makeSea(route); scene.add(sea.mesh); seaRef.current = sea;   // the open sea (core's sailorMap3d/sea, the web's)
    const cameraObj = new T.PerspectiveCamera(MAP_FOV, w / Math.max(1, h), 0.1, 600); camera.current = cameraObj;
    // the islands, the nearest first, a few steps a frame; kept between visits (core's islandBuilder)
    let readyTold = false;
    const builder = createIslandBuilder({
      route, from: [cam.s.tx, cam.s.tz], reduce: !!reduce,
      place: (i, d) => { islands.current[i] = d; scene.add(d.group); renderer.shadowMap.needsUpdate = true; prepareIsland(renderer, scene, cameraObj, d); },
      onDone: () => { readyTold = true; onReady?.(); },
    });
    const kit = builder.kit;

    const frustum = new T.Frustum(), pm = new T.Matrix4(), sphere = new T.Sphere(new T.Vector3(), 26), v = new T.Vector3(), v2 = new T.Vector3();
    const lastShadow = new T.Vector3(1e9, 0, 0);
    let frame = 0, frames = 0, fpsAt = Date.now(), lastLabels = 0;
    const start = Date.now();
    let lastStep = start;
    const loop = () => {
      if (dead.current) return;
      requestAnimationFrame(loop);
      try { drawFrame(); } catch (error) { fail('frame', error); }
    };
    const drawFrame = () => {
      if (!readyTold) builder.step();
      const now0 = Date.now(), t = (now0 - start) / 1000;
      cam.step(!!reduce, now0 - lastStep); lastStep = now0;
      const { target, eye } = cam.pose();
      cameraObj.position.set(...eye); cameraObj.lookAt(target[0], target[1], target[2]); cameraObj.updateMatrixWorld();
      const dist = cam.s.dist;
      sea.update(t, cameraObj.position, { x: target[0], z: target[2] }, dist);
      sun.target.position.set(...target); sun.position.set(target[0] - 32, target[1] + 46, target[2] + 24);
      frame++;
      if (lastShadow.distanceTo(sun.target.position) > 6 || frame % 10 === 0) { renderer.shadowMap.needsUpdate = true; lastShadow.copy(sun.target.position); }
      if (!reduce) { kit.time.value = t; kit.wind.value = t; }
      frustum.setFromProjectionMatrix(pm.multiplyMatrices(cameraObj.projectionMatrix, cameraObj.matrixWorldInverse));
      const shown: Label[] = [];
      const project = (p: T.Vector3) => { v.copy(p).project(cameraObj); return v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1 ? null : { x: (v.x * 0.5 + 0.5) * size.current.w, y: (-v.y * 0.5 + 0.5) * size.current.h }; };
      const tA = Date.now();
      islands.current.forEach((isl, i) => {
        if (!isl) return;
        // Every island drawn and alive, in view or not (the user, 2026-11-18: freezing the ones out of view made
        // moving to another island lag); only the labels are worked out for the ones in view.
        const nearIsland = Math.hypot(target[0] - isl.centre.x, target[2] - isl.centre.z) < 26;
        isl.update(t, dist, nearIsland);
        sphere.center.copy(isl.centre);
        if (!frustum.intersectsSphere(sphere)) return;
        if (dist >= SECTIONS_FROM && route[i]?.name) { const p = project(v2.copy(isl.centre).setY(isl.centre.y + 7)); if (p) shown.push({ key: `s${i}`, ...p, text: route[i].name!, kind: 'section', island: i, index: i }); }
        if (dist >= 18 && dist < SECTIONS_FROM) isl.topicAnchors.forEach((a, k) => { const p = project(a); const tp = route[i].topics[k];
          if (p && tp && !tp.empty) shown.push({ key: `t${i}-${k}`, ...p, text: tp.name, kind: tp.started ? 'topic' : 'topicOff', island: i, index: k, count: tp.fills.filter(f => f === 'full').length }); });
        if (dist < 24) isl.gemAnchors.forEach((a, k) => { if (a.distanceTo(v.set(...target)) >= 5.5) return; const p = project(a);
          const name = route[i].topics.flatMap(tp => tp.items)[k]; if (p && name) shown.push({ key: `g${i}-${k}`, ...p, text: name, kind: 'gem', island: i, index: k }); });
      });
      const tB = Date.now(), shadowed = renderer.shadowMap.needsUpdate, programs = renderer.info.programs?.length ?? 0;
      renderer.render(scene, cameraObj);
      const tC = Date.now();
      gl.endFrameEXP();
      const tD = Date.now();
      // [perf] a slow frame says where its time went (a new shader compiled shows as more programs)
      if (tD - now0 > 150) console.warn(`[perf] map3d slow frame ${tD - now0} ms: camera ${tA - now0}, islands+labels ${tB - tA}, render ${tC - tB}${shadowed ? ' (with shadows)' : ''}, end frame ${tD - tC}; programs ${programs}→${renderer.info.programs?.length ?? 0}, draw calls ${renderer.info.render.calls}, triangles ${renderer.info.render.triangles}`);
      const at: Record<string, [number, number]> = {};
      for (const l of shown) at[l.key] = [l.x, l.y];
      spots.value = at;
      const now = Date.now();
      if (now - lastLabels > 90) { lastLabels = now; setLabels(shown); onYaw?.(cam.s.yaw); }
      frames++; if (now - fpsAt > 5000) { console.info(`[perf] map3d ${Math.round(frames * 1000 / (now - fpsAt))} fps`); frames = 0; fpsAt = now; }
    };
    loop();
  };

  // a tap: a gem (shown ones), else the nearest topic to the tapped land
  const tapAt = (x: number, y: number) => {
    const c = camera.current; if (!c) return;
    const ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2(x / size.current.w * 2 - 1, -(y / size.current.h) * 2 + 1), c);
    let gem: { i: number; g: number; d: number } | null = null;
    islands.current.forEach((isl, i) => { if (!isl || !isl.group.visible) return; const hit = ray.intersectObjects(isl.gemMeshes.filter(g => g.visible), false)[0];
      if (hit && (!gem || hit.distance < gem.d)) gem = { i, g: hit.object.userData.gem as number, d: hit.distance }; });
    if (gem) { const g = gem as { i: number; g: number }; onGem?.(g.i, g.g); return; }
    // The ground under the finger from the camera's own maths (core's MapCamera.groundAt), not a ray against the land's
    // ~200k triangles: that took seconds on the phone, and a quick swipe counted as a tap set it off while moving.
    const at = cam.groundAt(x, y, size.current.w, size.current.h); if (!at) return;
    let best: { p: T.Vector3; d: number } | null = null;
    islands.current.forEach((isl, i) => { if (!isl) return;
      isl.topicGround.forEach((p, k) => { if (route[i]?.topics[k]?.empty) return; const d = Math.hypot(at[0] - p.x, at[1] - p.z); if (d < 4.5 && (!best || d < best.d)) best = { p, d }; }); });
    if (best) { const b = best as { p: T.Vector3 }; cam.flyTo(b.p.x, b.p.z); }
  };
  const focusTopic = (i: number, k: number) => { const p = islands.current[i]?.topicGround[k]; if (p) cam.flyTo(p.x, p.z); };
  const focusSection = (i: number) => { const c = islands.current[i]?.centre; if (c) cam.flyTo(c.x, c.z, 60); };

  // As a map app (core's MapCamera): the ground touched stays under the finger and stops when it stops; let go while
  // moving, it glides on; any touch stops a glide. Two fingers move it, zoom about the point between them, turn about
  // it. Positions are the view's own (e.x / e.focalX…), the same as the drawing's.
  // Made once: the map re-renders ten times a second (its labels), and gestures made again mid-drag started over from
  // a fresh state (the finger's last place 0, 0: the map jumped). Their state lives in a ref.
  // (`last` null: the one-finger move starts again from where the finger is, after two fingers; `two`: two fingers
  // were down in this touch, so letting go doesn't glide)
  const g = useRef({ last: null as { x: number; y: number } | null, two: false, focal: null as { x: number; y: number } | null, scale: 1, rot: 0, mode: null as 'tilt' | 'move' | null, from: null as { x: number; y: number } | null }).current;
  const handlers = useRef({ tapAt, reduce: !!reduce });
  useEffect(() => { handlers.current = { tapAt, reduce: !!reduce }; });
  const gestures = useMemo(() => {
    const W = () => size.current.w, H = () => size.current.h;
    // (not limited to one finger: it keeps going through a pinch, moving only while one finger is down, so the finger
    // left after two moves the map on)
    const pan = Gesture.Pan().runOnJS(true)
      .onBegin(e => { cam.hold(); g.last = { x: e.x, y: e.y }; g.two = false; })
      .onUpdate(e => {
        if (e.numberOfPointers !== 1) { g.last = null; return; }
        if (g.last) cam.drag(g.last.x, g.last.y, e.x, e.y, W(), H());
        g.last = { x: e.x, y: e.y };
      })
      // (after two fingers in the same touch, letting go doesn't glide)
      .onEnd((e, done) => { if (done && !g.two && !handlers.current.reduce) cam.release(e.velocityX, e.velocityY, e.x, e.y, W(), H()); });
    const pinch = Gesture.Pinch().runOnJS(true)
      // (the point between the fingers taken from the first update: the start's may not have it yet)
      // (a finger lifting: the point between them jumps to the other finger; updates with fewer than two are left out,
      // and the one-finger move starts again from where the finger is)
      .onBegin(() => { cam.hold(); g.scale = 1; g.focal = null; g.mode = null; g.from = null; })
      .onStart(() => { g.two = true; g.last = null; })
      .onUpdate(e => {
        if (e.numberOfPointers < 2) { g.focal = null; g.last = null; return; }
        g.two = true; g.last = null;
        // Two fingers dragged up or down together (barely spread or turned): they tilt the map, the gesture's way
        // decided as it starts (the web's ⌥ + scroll; the user, 2026-11-20)
        if (!g.from) g.from = { x: e.focalX, y: e.focalY };
        if (!g.mode) {
          const dx = e.focalX - g.from.x, dy = e.focalY - g.from.y;
          if (Math.abs(e.scale - 1) > 0.06 || Math.hypot(dx, dy) > 16) g.mode = Math.abs(dy) > 16 && Math.abs(dy) > 2 * Math.abs(dx) && Math.abs(e.scale - 1) < 0.06 ? 'tilt' : 'move';
        }
        if (g.mode === 'tilt') { if (g.focal) cam.tiltBy((e.focalY - g.focal.y) / H()); g.scale = e.scale; g.focal = { x: e.focalX, y: e.focalY }; return; }
        if (g.focal) cam.drag(g.focal.x, g.focal.y, e.focalX, e.focalY, W(), H());
        cam.zoomAt(e.scale / g.scale, e.focalX, e.focalY, W(), H());
        g.scale = e.scale; g.focal = { x: e.focalX, y: e.focalY };
      });
    const rotation = Gesture.Rotation().runOnJS(true)
      .onBegin(() => { g.rot = 0; })
      .onUpdate(e => {
        if (e.numberOfPointers < 2 || g.mode === 'tilt') { g.rot = e.rotation; return; }
        cam.rotateAt(e.rotation - g.rot, e.anchorX, e.anchorY, W(), H()); g.rot = e.rotation;
      });
    // (a tap only if the finger stayed put: a quick swipe isn't one)
    const tap = Gesture.Tap().maxDuration(450).maxDistance(10).runOnJS(true).onEnd((e, ok) => { if (ok) handlers.current.tapAt(e.x, e.y); });
    return Gesture.Simultaneous(pan, pinch, rotation, tap);
  }, [cam, g]);

  if (failed) {
    return (
      <View className="flex-1 items-center justify-center px-8" style={{ backgroundColor: SEA }}>
        <Text className="text-center font-body-semibold text-base text-white">{SAILOR_MAP_WORDS[getAppLang()].noWebgl}</Text>
      </View>
    );
  }
  return (
    <View className="flex-1" style={{ backgroundColor: SEA }} onLayout={e => { size.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height }; }}>
      <GestureDetector gesture={gestures}>
        <GLView style={{ flex: 1 }} onContextCreate={onContextCreate} />
      </GestureDetector>
      {/* The labels' layer, laid out left to right whatever the app's direction: a label's point is the screen's own x,
          and React Native swaps left and right by the parent's direction (in Arabic the labels sat mirrored, moving
          against the map). Its own sides are all 0, so it isn't swapped itself. */}
      <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, direction: 'ltr' }}>
        {labels.map(l => (
          <MapLabel key={l.key} label={l} spots={spots} onGem={onGem} onTopic={focusTopic} onSection={focusSection} />
        ))}
      </View>
    </View>
  );
}

// A label over the map, placed each frame from `spots` (hidden once it's out of them, until React's list catches up):
// its foot's middle at the point.
function MapLabel({ label: l, spots, onGem, onTopic, onSection }: { label: Label; spots: SharedValue<Record<string, [number, number]>>; onGem?: (island: number, gem: number) => void; onTopic: (island: number, topic: number) => void; onSection: (island: number) => void }) {
  const place = useAnimatedStyle(() => {
    const p = spots.value[l.key];
    return p ? { opacity: 1, transform: [{ translateX: p[0] }, { translateY: p[1] }] } : { opacity: 0, transform: [{ translateX: l.x }, { translateY: l.y }] };
  });
  return (
    // (in the labels' left-to-right layer; its words in the app's direction)
    <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', left: 0, top: 0 }, place]}>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top: 0, transform: [{ translateX: '-50%' }, { translateY: '-100%' }] }}>
        <View pointerEvents="box-none" style={{ direction: I18nManager.isRTL ? 'rtl' : 'ltr' }}>
        {l.kind === 'section' ? (
          // a section's title: in to its island, where its topics' names show
          <Pressable accessibilityRole="button" hitSlop={8} onPress={() => onSection(l.island)} className="flex-row items-center gap-2 rounded-2xl bg-white py-2 pe-4 ps-2 active:scale-95">
            <View className="size-7 items-center justify-center rounded-full bg-[#218CD1]"><Text className="font-body-semibold text-[14px] text-white">{l.island + 1}</Text></View>
            <Text numberOfLines={1} className="font-body-semibold text-[17px] text-[#12141C]">{l.text}</Text>
          </Pressable>
        ) : l.kind === 'gem' ? (
          <Pressable accessibilityRole="button" hitSlop={8} onPress={() => onGem?.(l.island, l.index)} className="rounded-[10px] bg-white px-2.5 py-1 active:scale-95">
            <Text numberOfLines={1} className="font-body-semibold text-xs text-[#12141C]">{l.text}</Text>
          </Pressable>
        ) : (
          <Pressable accessibilityRole="button" hitSlop={8} onPress={() => onTopic(l.island, l.index)}
            className={`flex-row items-center rounded-full px-3 py-1.5 active:scale-95 ${l.kind === 'topic' ? 'bg-white' : 'bg-[#F4EAD3]'}`}
            style={l.kind === 'topicOff' ? { borderWidth: 1.5, borderColor: '#8C6B48' } : undefined}>
            <Text numberOfLines={1} className={`font-body-semibold text-sm ${l.kind === 'topic' ? 'text-[#12141C]' : 'text-[#5A4630]'}`}>{l.text}</Text>
            {l.kind === 'topic' && <Text className="ms-1.5 font-body-semibold text-sm text-[#5B3BD6]">◆ {l.count}</Text>}
          </Pressable>
        )}
        </View>
      </View>
    </Animated.View>
  );
}
