// The Sailor knowledge map in 3D (docs/sailor-3d-island.md): a subject's islands on the route, in one scene with one
// sun and one camera. One finger moves, two fingers pinch to zoom, move, and turn to rotate (three.js's OrbitControls on
// the scene's own canvas, plus the fingers' turn read here: OrbitControls has no twist); the tilt stays fixed. Tapping a
// topic (its name or its land) glides in to it; tapping a gem (or its name) tells the page (its item's sheet). On a
// trackpad: Safari's turn gesture rotates; elsewhere shift + scroll, or a right-drag. Every island stays drawn and
// animated. Topic names in the middle distances; an island's gems when zoomed in on it, their names closer still. The
// islands are built in core, the nearest first, a few steps a frame, and kept between visits (islandBuilder).
import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import type { MapIsland } from '@edu-ai/core/lib/sailorMap3d/demoRoute';
import type { DrawnIsland } from '@edu-ai/core/lib/sailorMap3d/drawIsland';
import { createIslandBuilder, prepareIsland } from '@edu-ai/core/lib/sailorMap3d/islandBuilder';
import { routeBounds } from '@edu-ai/core/lib/sailorMap3d/mapConfig';
import { MAP_TILT, MAP_TILT_MAX, MAP_TILT_MIN, nextTiltView } from '@edu-ai/core/lib/sailorMap3d/camera';
import { makeSea } from '@edu-ai/core/lib/sailorMap3d/sea';

const SEA = '#218CD1';
// The tilt: core's (the usual view, the top, a low view; both apps): ⌥/Alt + scroll and a right-drag tilt freely here.
const TILT = MAP_TILT, TILT_MIN = MAP_TILT_MIN, TILT_MAX = MAP_TILT_MAX;

export type MapControls = { zoomIn: () => void; zoomOut: () => void; north: () => void; tilt: () => void; focusTopic: (island: number, topic: number) => void; focusSection: (island: number) => void };
// Zoomed out past this (the camera's distance), sections' titles show over their islands instead of topics' names.
const SECTIONS_FROM = 100;

type Props = {
  route: MapIsland[];
  onReady?: () => void;                      // every island drawn
  onFail?: () => void;                       // no WebGL
  onGem?: (island: number, gem: number) => void;   // a gem tapped
  controlsRef?: React.MutableRefObject<MapControls | null>;
  needleRef?: React.RefObject<SVGSVGElement | null>;
  readoutRef?: React.RefObject<HTMLElement | null>;   // the Design lab's measures (development): tilt, zoom, turn
};

export function SailorMap3D({ route, onReady, onFail, onGem, controlsRef, needleRef, readoutRef }: Props) {
  const onGemRef = useRef(onGem);
  useEffect(() => { onGemRef.current = onGem; });
  const host = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const topicEls = useRef<(HTMLSpanElement | null)[][]>([]);
  const sectionEls = useRef<(HTMLSpanElement | null)[]>([]);
  const gemEls = useRef<(HTMLSpanElement | null)[][]>([]);
  const [drawn, setDrawn] = useState(0);

  useEffect(() => {
    const el = host.current, canvas = canvasRef.current; if (!el || !canvas) return;
    let renderer: T.WebGLRenderer;
    try { renderer = new T.WebGLRenderer({ canvas, antialias: true }); } catch { onFail?.(); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.VSMShadowMap; renderer.shadowMap.autoUpdate = false;
    const scene = new T.Scene(); scene.background = new T.Color(SEA);
    scene.add(new T.HemisphereLight('#EAF6FF', '#6E9A62', 0.7));
    const sun = new T.DirectionalLight('#FFF0D8', 0.6); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 140 });
    sun.shadow.bias = -0.0006; sun.shadow.radius = 12; sun.shadow.blurSamples = 20; scene.add(sun, sun.target);
    const sea = makeSea(route); scene.add(sea.mesh);   // the open sea (core's sailorMap3d/sea)
    const camera = new T.PerspectiveCamera(38, 1, 0.1, 600);
    const ctl = new OrbitControls(camera, canvas);
    Object.assign(ctl, { enableDamping: true, dampingFactor: 0.08, screenSpacePanning: false, minPolarAngle: TILT_MIN, maxPolarAngle: TILT_MAX, minDistance: 12, maxDistance: 230, zoomSpeed: 0.9 });
    ctl.touches = { ONE: T.TOUCH.PAN, TWO: T.TOUCH.DOLLY_PAN };
    ctl.mouseButtons = { LEFT: T.MOUSE.PAN, MIDDLE: T.MOUSE.DOLLY, RIGHT: T.MOUSE.ROTATE };
    // start over the first island
    const first = route[0]?.at ?? [0, 0];
    ctl.target.set(first[0] + 6, 1, first[1] + 8); const r0 = Math.hypot(56, 40) * 1.25; camera.position.set(ctl.target.x, 1 + r0 * Math.cos(TILT), ctl.target.z + r0 * Math.sin(TILT));   // (86 away, at the usual tilt)
    const resize = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix(); };
    resize(); const ro = new ResizeObserver(resize); ro.observe(el);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const bounds = routeBounds(route);
    const islands: (DrawnIsland | null)[] = route.map(() => null);
    let dead = false;

    // the islands, the nearest first, a few steps a frame so the page stays smooth; kept between visits; each made
    // ready for the screen as it's placed (core's islandBuilder, the phone's too)
    const builder = createIslandBuilder({
      route, from: [ctl.target.x, ctl.target.z], reduce,
      place: (i, d) => { islands[i] = d; scene.add(d.group); renderer.shadowMap.needsUpdate = true; prepareIsland(renderer, scene, camera, d); setDrawn((n) => n + 1); },
      onDone: () => onReady?.(),
    });
    const kit = builder.kit;

    // the buttons: zoom in, zoom out, back to north (smooth)
    let zoomTo: number | null = null, northTo = false, twist = 0, tiltTo: number | null = null;
    const tiltNow = () => { off.copy(camera.position).sub(ctl.target); return Math.acos(Math.min(1, Math.max(-1, off.y / off.length()))); };
    // gliding in to a tapped topic: the view's middle moves to it while the camera comes closer (gems and their names show)
    let fly: { from: T.Vector3; to: T.Vector3; d0: number; d1: number; t: number } | null = null;
    const focusAt = (p: T.Vector3) => { zoomTo = null; fly = { from: ctl.target.clone(), to: new T.Vector3(p.x, 1, p.z), d0: camera.position.distanceTo(ctl.target), d1: 22, t: 0 }; };
    const focusTopic = (i: number, k: number) => { const p = islands[i]?.topicGround[k]; if (p) focusAt(p); };
    if (controlsRef) controlsRef.current = {
      zoomIn: () => { fly = null; zoomTo = Math.max(ctl.minDistance, (zoomTo ?? camera.position.distanceTo(ctl.target)) / 1.45); },
      zoomOut: () => { fly = null; zoomTo = Math.min(ctl.maxDistance, (zoomTo ?? camera.position.distanceTo(ctl.target)) * 1.45); },
      north: () => { northTo = true; },
      // the next of the three views (from the one it's nearest)
      tilt: () => { tiltTo = nextTiltView(tiltTo ?? tiltNow()); },
      focusTopic,
      // a section's title tapped: in to its island, where its topics' names show
      focusSection: (i: number) => { const c = islands[i]?.centre; if (c) { zoomTo = null; fly = { from: ctl.target.clone(), to: new T.Vector3(c.x, 1, c.z), d0: camera.position.distanceTo(ctl.target), d1: 60, t: 0 }; } },
    };
    ctl.addEventListener('start', () => { fly = null; zoomTo = null; tiltTo = null; });
    // two fingers turning: the map turns with them; a tap (no move) on a topic's land glides in to it
    const touches = new Map<number, [number, number]>(); let angle: number | null = null, down: { x: number; y: number; at: number; moved: boolean } | null = null;
    const fingerAngle = () => { const [a, b] = Array.from(touches.values()); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') { touches.set(e.pointerId, [e.clientX, e.clientY]); angle = touches.size === 2 ? fingerAngle() : null; }
      down = touches.size > 1 ? null : { x: e.clientX, y: e.clientY, at: performance.now(), moved: false };
    };
    const onMove = (e: PointerEvent) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) down.moved = true;
      if (e.pointerType !== 'touch' || !touches.has(e.pointerId)) return;
      touches.set(e.pointerId, [e.clientX, e.clientY]);
      if (touches.size === 2 && angle !== null) { const a = fingerAngle(); twist += Math.atan2(Math.sin(a - angle), Math.cos(a - angle)); angle = a; }
    };
    const ray = new T.Raycaster(), ndc = new T.Vector2(), groundLevel = new T.Plane(new T.Vector3(0, 1, 0), -1), v2 = new T.Vector3();
    const onUp = (e: PointerEvent) => {
      touches.delete(e.pointerId); angle = touches.size === 2 ? fingerAngle() : null;
      if (!down || down.moved || performance.now() - down.at > 450 || touches.size) { down = null; return; }
      down = null;
      const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera);
      // a gem first (shown ones only), else the nearest topic to the tapped land
      let gemHit: { i: number; g: number; d: number } | null = null;
      islands.forEach((isl, i) => { if (!isl) return; const hit = ray.intersectObjects(isl.gemMeshes.filter((g) => g.visible), false)[0];
        if (hit && (!gemHit || hit.distance < gemHit.d)) gemHit = { i, g: hit.object.userData.gem as number, d: hit.distance }; });
      if (gemHit) { const h = gemHit as { i: number; g: number }; onGemRef.current?.(h.i, h.g); return; }
      // the tapped ground where the tap's ray meets the ground's level (as the phone's camera works it out), not a ray
      // against the land's ~200k triangles
      const hit = ray.ray.intersectPlane(groundLevel, v2); if (!hit) return;
      let best: { i: number; k: number; d: number } | null = null;
      islands.forEach((isl, i) => { if (!isl) return;
        isl.topicGround.forEach((p, k) => { if (route[i]?.topics[k]?.empty) return; const d = Math.hypot(hit.x - p.x, hit.z - p.z); if (d < 4.5 && (!best || d < best.d)) best = { i, k, d }; }); });
      if (best) { const b = best as { i: number; k: number }; focusTopic(b.i, b.k); }
    };
    type Gesture = Event & { rotation: number };
    let g0 = 0;
    const onGStart = (e: Event) => { e.preventDefault(); g0 = (e as Gesture).rotation || 0; };
    const onGChange = (e: Event) => { e.preventDefault(); if (touches.size) return;   // (on a touch screen the touches above already turn it)
      const r = (e as Gesture).rotation || 0; twist += (r - g0) * Math.PI / 180; g0 = r; fly = null; };
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      // ⌥/Alt + scroll: tilt (scrolling up, lower and more in perspective)
      if (e.altKey) { e.preventDefault(); e.stopImmediatePropagation(); tiltTo = Math.min(TILT_MAX, Math.max(TILT_MIN, (tiltTo ?? tiltNow()) - e.deltaY * 0.004)); fly = null; return; }
      if (!e.shiftKey) return; e.preventDefault(); e.stopImmediatePropagation(); twist += (e.deltaY || e.deltaX) * 0.004; fly = null;
    };
    canvas.addEventListener('gesturestart', onGStart); canvas.addEventListener('gesturechange', onGChange); canvas.addEventListener('gestureend', onGStart);
    canvas.addEventListener('wheel', onWheel, { capture: true, passive: false });
    canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onUp);

    const sectionTop = new T.Vector3();
    const clock = new T.Clock(), off = new T.Vector3(), frustum = new T.Frustum(), pm = new T.Matrix4(), sphere = new T.Sphere(new T.Vector3(), 26), v = new T.Vector3();
    const lastShadow = new T.Vector3(1e9, 0, 0);
    let frames = 0, fpsAt = performance.now(), frame = 0;
    const place = (lab: HTMLSpanElement | null, p: T.Vector3 | null) => {
      if (!lab) return;
      if (!p) { lab.style.visibility = 'hidden'; return; }
      v.copy(p).project(camera);
      if (v.z > 1 || Math.abs(v.x) > 1.2 || Math.abs(v.y) > 1.2) { lab.style.visibility = 'hidden'; return; }
      lab.style.visibility = 'visible';
      lab.style.transform = `translate(${(v.x * 0.5 + 0.5) * el.clientWidth}px, ${(-v.y * 0.5 + 0.5) * el.clientHeight}px) translate(-50%, -100%)`;
    };
    const loop = () => {
      if (dead) return;
      requestAnimationFrame(loop);
      builder.step();
      const t = clock.getElapsedTime();
      off.copy(camera.position).sub(ctl.target);
      if (zoomTo !== null) { const dd = off.length(), nd = dd + (zoomTo - dd) * 0.18; off.setLength(nd); if (Math.abs(zoomTo - nd) < 0.05) zoomTo = null; }
      if (twist) { const a = Math.atan2(off.x, off.z) + twist, r = Math.hypot(off.x, off.z); off.x = Math.sin(a) * r; off.z = Math.cos(a) * r; twist = 0; northTo = false; }
      if (fly) { const f = fly; f.t = Math.min(1, f.t + (reduce ? 1 : 1 / 50)); const e = 1 - Math.pow(1 - f.t, 3);
        ctl.target.lerpVectors(f.from, f.to, e); off.setLength(f.d0 + (f.d1 - f.d0) * e); if (f.t >= 1) fly = null; }
      if (tiltTo !== null) {   // gliding to the tilt asked for (at once with reduced motion)
        const r = off.length(), a = Math.atan2(off.x, off.z), phi = Math.acos(Math.min(1, Math.max(-1, off.y / r))), np = reduce ? tiltTo : phi + (tiltTo - phi) * 0.18;
        off.set(Math.sin(a) * r * Math.sin(np), r * Math.cos(np), Math.cos(a) * r * Math.sin(np)); if (Math.abs(tiltTo - np) < 0.002) tiltTo = null;
      }
      if (northTo) { const a = Math.atan2(off.x, off.z), r = Math.hypot(off.x, off.z), na = a * 0.82; off.x = Math.sin(na) * r; off.z = Math.cos(na) * r; if (Math.abs(na) < 0.002) northTo = false; }
      camera.position.copy(ctl.target).add(off);
      ctl.update();
      // keep the view over the route (its islands with room round them: core's routeBounds)
      const cx = Math.min(bounds.x1, Math.max(bounds.x0, ctl.target.x)), cz = Math.min(bounds.z1, Math.max(bounds.z0, ctl.target.z));
      if (cx !== ctl.target.x || cz !== ctl.target.z) { const dx = cx - ctl.target.x, dz = cz - ctl.target.z; ctl.target.x += dx; ctl.target.z += dz; camera.position.x += dx; camera.position.z += dz; }
      if (needleRef?.current) needleRef.current.style.transform = `rotate(${Math.atan2(off.x, off.z)}rad)`;
      const dist = camera.position.distanceTo(ctl.target);
      // shadows follow the view, redrawn when it has moved on or every few frames (only the turning gems change them)
      sun.target.position.copy(ctl.target); sun.position.copy(ctl.target).add(v.set(-32, 46, 24));
      frame++;
      if (lastShadow.distanceTo(ctl.target) > 6 || frame % 10 === 0) { renderer.shadowMap.needsUpdate = true; lastShadow.copy(ctl.target); }
      if (!reduce) { kit.time.value = t; kit.wind.value = t; }
      camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      islands.forEach((isl, i) => {
        const tl = topicEls.current[i] ?? [], gl = gemEls.current[i] ?? [], se = sectionEls.current[i] ?? null;
        if (!isl) { tl.forEach((x) => place(x, null)); gl.forEach((x) => place(x, null)); place(se, null); return; }
        // every island drawn and alive, in view or not (as the phone: freezing those out of view made moving to another
        // island stall); only the names are placed for the ones in view
        const nearIsland = Math.hypot(ctl.target.x - isl.centre.x, ctl.target.z - isl.centre.z) < 26;
        isl.update(t, dist, nearIsland);
        sphere.center.copy(isl.centre);
        if (!frustum.intersectsSphere(sphere)) { tl.forEach((x) => place(x, null)); gl.forEach((x) => place(x, null)); place(se, null); return; }
        // zoomed out (past 100): each section's title over its island; nearer, its topics' names (the user, 2026-11-20)
        sectionTop.copy(isl.centre).y += 7;
        place(se, dist >= SECTIONS_FROM && route[i]?.name ? sectionTop : null);
        tl.forEach((x, k) => place(x, dist >= 18 && dist < SECTIONS_FROM ? isl.topicAnchors[k] : null));
        gl.forEach((x, k) => place(x, dist < 24 && isl.gemAnchors[k].distanceTo(ctl.target) < 5.5 ? isl.gemAnchors[k] : null));
      });
      sea.update(t, camera.position, ctl.target, dist);
      // the Design lab's measures, about ten times a second: tilt from straight down, distance (the zoom), turn from north
      if (readoutRef?.current && frame % 6 === 0) {
        const r = off.length(), tilt = Math.acos(Math.min(1, Math.max(-1, off.y / r))) * 180 / Math.PI, turn = ((Math.atan2(off.x, off.z) * 180 / Math.PI) % 360 + 360) % 360;
        const put = (m: string, v: string) => { const el = readoutRef.current?.querySelector(`[data-m="${m}"]`); if (el) el.textContent = v; };
        put('tilt', `${tilt.toFixed(0)}°`); put('zoom', dist.toFixed(0)); put('turn', `${turn.toFixed(0)}°`);
      }
      renderer.render(scene, camera);
      frames++;
      const now = performance.now(); if (now - fpsAt > 5000) { console.info(`[perf] map3d ${Math.round(frames * 1000 / (now - fpsAt))} fps`); frames = 0; fpsAt = now; }
    };
    loop();

    return () => {
      dead = true; ro.disconnect(); ctl.dispose();
      canvas.removeEventListener('gesturestart', onGStart); canvas.removeEventListener('gesturechange', onGChange); canvas.removeEventListener('gestureend', onGStart); canvas.removeEventListener('wheel', onWheel, { capture: true });
      canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointercancel', onUp);
      islands.forEach((d) => d?.dispose());
      sea.dispose();
      renderer.dispose();
      if (controlsRef) controlsRef.current = null;
    };
    // the route is fixed for the page's life
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={host} className="absolute inset-0 overflow-hidden" style={{ background: SEA }}>
      <canvas ref={canvasRef} className="block size-full touch-none" style={{ cursor: 'grab' }} />
      <div className="pointer-events-none absolute inset-0" aria-hidden={drawn === 0}>
        {route.map((isl, i) => (
          <div key={i}>
            {!!isl.name && (
              <span ref={(n) => { sectionEls.current[i] = n; }} style={{ visibility: 'hidden' }} className="absolute left-0 top-0">
                <button type="button" onClick={() => controlsRef?.current?.focusSection(i)}
                  className="pointer-events-auto relative flex items-center gap-2 whitespace-nowrap rounded-2xl bg-white/95 py-2 pe-4 ps-2 text-[17px] font-bold text-[#12141C] shadow-[0_8px_18px_-8px_rgba(20,50,80,0.65)] transition-transform duration-100 active:scale-95">
                  <span className="flex size-7 items-center justify-center rounded-full bg-[#218CD1] text-[14px] text-white tabular-nums">{i + 1}</span>
                  {isl.name}
                </button>
              </span>
            )}
            {isl.topics.map((tp, k) => (
              <span key={k} ref={(n) => { (topicEls.current[i] ??= [])[k] = n; }} style={{ visibility: 'hidden' }} className="absolute left-0 top-0">
                {/* (a place left empty, the Design lab's test route: no name) */}
                {!tp.empty && <button type="button" onClick={() => controlsRef?.current?.focusTopic(i, k)}
                  className={'pointer-events-auto relative block whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-bold transition-transform duration-100 before:absolute before:-inset-x-1 before:-inset-y-2 before:content-[\'\'] active:scale-95 ' + (tp.started
                    ? 'bg-white/95 text-[#12141C] shadow-[0_6px_14px_-8px_rgba(20,50,80,0.6)]'
                    : 'bg-[#F4EAD3]/95 text-[#5A4630] shadow-[inset_0_0_0_1.5px_#8C6B48]')}>
                  {tp.name}
                  {tp.started && <span className="ms-1.5 text-[#5B3BD6]">◆ {tp.fills.filter((f) => f === 'full').length}</span>}
                </button>}
              </span>
            ))}
            {isl.topics.flatMap((tp) => tp.items).map((name, k) => (
              <span key={`g${k}`} ref={(n) => { (gemEls.current[i] ??= [])[k] = n; }} style={{ visibility: 'hidden' }} className="absolute left-0 top-0">
                <button type="button" onClick={() => onGemRef.current?.(i, k)}
                  className="pointer-events-auto relative block whitespace-nowrap rounded-[10px] bg-white px-2.5 py-1 text-xs font-semibold text-[#12141C] shadow-[0_6px_12px_-8px_rgba(20,50,80,0.6)] transition-transform duration-100 before:absolute before:-inset-x-1 before:-inset-y-3 before:content-[''] active:scale-95">
                  {name}
                </button>
              </span>
            ))}
          </div>
        ))}
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 70%, rgba(10,40,70,0.14) 100%)' }} />
    </div>
  );
}
