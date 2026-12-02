// Renders core's real 3D islands (the Sailor map's drawing, both apps') as one still picture: a plan's stops as islands
// down a portrait voyage, for the plan page's hybrid trial (2.5D: a picture behind 2D cards). Design tool, not the app.
import * as T from 'three';
import { subjectMapConfig } from '../../../packages/core/src/lib/sailorMap3d/demoRoute';
import { mapRoute, type MapSectionConfig } from '../../../packages/core/src/lib/sailorMap3d/mapConfig';
import { createIslandBuilder, prepareIsland } from '../../../packages/core/src/lib/sailorMap3d/islandBuilder';
import { makeSea } from '../../../packages/core/src/lib/sailorMap3d/sea';

const q = new URLSearchParams(location.search);
const W = +(q.get('w') ?? 780), H = +(q.get('h') ?? 2600);
const tiltDeg = +(q.get('tilt') ?? 30), dist = +(q.get('dist') ?? 150), fov = +(q.get('fov') ?? 30);

// five stops: done, done, on the way, a little, not started (their gems show it)
const base = subjectMapConfig('maths', 'ar');
const kinds = ['cove', 'crescent', 'teardrop', 'long', 'crescent'] as const;
const FILLS: ('full' | 'half' | 'none')[][] = [['full'], ['full'], ['full', 'half', 'none'], ['half', 'none', 'none', 'none'], ['none']];
const sections: MapSectionConfig[] = kinds.map((kind, i) => {
  const src = base[i % base.length];
  const sx = +(q.get('sx') ?? 10), step = +(q.get('step') ?? 30);
  return { name: src.name, kind, at: [i % 2 ? -sx : sx, i * step] as [number, number], mirror: (i % 2 ? -sx : sx) > 0, topics: src.topics.map((t) => ({ ...t, items: t.items.map((it, k) => ({ ...it, fill: FILLS[i][k % FILLS[i].length] })) })) };
});
const route = mapRoute(sections);
(window as any).__route = route.map((r) => ({ kind: r.kind, at: r.at, mirror: r.mirror }));

const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
document.body.appendChild(canvas);
const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.VSMShadowMap; renderer.shadowMap.autoUpdate = true;
const scene = new T.Scene(); scene.background = new T.Color('#218CD1');
scene.add(new T.HemisphereLight('#EAF6FF', '#6E9A62', 0.7));
const sun = new T.DirectionalLight('#FFF0D8', 0.6); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 90, bottom: -90, near: 1, far: 260 });
sun.shadow.bias = -0.0006; sun.shadow.radius = 12; sun.shadow.blurSamples = 20; scene.add(sun, sun.target);
const sea = makeSea(route); scene.add(sea.mesh);

const zs = route.map((r) => r.at[1]); const cz = (Math.min(...zs) + Math.max(...zs)) / 2 + +(q.get('dz') ?? 0);
const target = new T.Vector3(+(q.get('dx') ?? 0), 1, cz);
const camera = new T.PerspectiveCamera(fov, W / H, 0.1, 900);
const tilt = (tiltDeg * Math.PI) / 180;
camera.position.set(target.x, 1 + dist * Math.cos(tilt), target.z + dist * Math.sin(tilt)); camera.lookAt(target);
sun.position.set(target.x - 32, 46 + 60, target.z + 24); sun.target.position.copy(target);

let drawn = 0; (window as any).__st = () => ({ drawn, gl: !!renderer.getContext(), built: (window as any).__built });
const builder = createIslandBuilder({
  route, from: [target.x, target.z], reduce: true,
  place: (_i, d) => { scene.add(d.group); prepareIsland(renderer, scene, camera, d); drawn++; },
  onDone: () => { (window as any).__built = true; },
});
// build every island first (no drawing meanwhile: software GL is slow), then draw the picture a few times
const work = () => {
  for (let k = 0; k < 400 && !(window as any).__built; k++) builder.step();
  if (!(window as any).__built) { setTimeout(work, 0); return; }
  sea.update(4.2, camera.position, target, dist);
  for (let k = 0; k < 2; k++) renderer.render(scene, camera);
  // where each island's middle lands on the picture (px), for the 2D layer over it
  (window as any).__screen = route.map((r) => { const v = new T.Vector3(r.at[0], 1, r.at[1]).project(camera); return [Math.round((v.x + 1) / 2 * W), Math.round((1 - v.y) / 2 * H)]; });
  (window as any).__done = true;
};
setTimeout(work, 0);
