"""Sailor · 3D island, v2 (the user, 2026-11-18: why not a better 3D world → a better sample, on its own canvas page).
One island in real 3D with the techniques stylized 3D maps use: a height-map terrain shaped from our island outline
(a beach, rock cliffs where it's steep, a grassy top with soft hills), colour by height and slope, soft "toon" light in
a few bands, soft shadows, moving water lighter in the shallows with foam at the shore, a river carved into the top
falling over the cliff, many swaying trees (instanced), coastal rocks, the main trail round the rim, and one topic's
footpath of stepping stones with its gems. Labels are the board's own markup placed over the scene each frame.
three.js 0.147 (UMD + OrbitControls) is an asset uploaded to the canvas. Built for the web first; the same scene
(glTF assets + map data from core) is meant to carry over to Filament on the phone.
Usage: python3 gen_3d_island_board.py <canvas root>"""
import json, sys
ROOT = sys.argv[1]
P = f'{ROOT}/project'
THREE_URL = '/_blob/ce78503b87b5e14e4a69b88f8c89366c'
W, H = 834, 1194
TOP = 112

TOPICS = [('الكسور', 18, True), ('الهندسة', 22, True), ('الجبر', 14, True), ('الإحصاء', 12, True), ('الأعداد', 10, True), ('الاحتمالات', 0, False)]
ITEMS_OF = [
    [('البسط والمقام', 'full'), ('الكسر', 'full'), ('قانون التكافؤ', 'half'), ('تبسيط الكسر', 'full'), ('إيجاد كسر مكافئ', 'half'), ('مقارنة كسرين', 'none')],
    [('الضلع والزاوية', 'full'), ('المضلّع', 'full'), ('محيط المستطيل', 'full'), ('مجموع زوايا المثلث', 'full'), ('رسم مثلث', 'half')],
    [('المتغيّر', 'full'), ('المعادلة', 'full'), ('خاصية التوزيع', 'half'), ('ترتيب العمليات', 'half'), ('حل معادلة بسيطة', 'none')],
    [('المتوسط', 'full'), ('البيانات', 'full'), ('المتوسط الحسابي', 'half'), ('المنوال', 'none')],
    [('العدد الأولي', 'full'), ('القيمة المكانية', 'half'), ('قابلية القسمة على 3', 'none'), ('تقريب الأعداد', 'none')],
    [('الحدث', 'none'), ('الاحتمال', 'none'), ('احتمال حدث', 'none')]]
ITEMS = [it for its in ITEMS_OF for it in its]

labels = ''.join(f'<span class="tl3" data-i="{i}" style="position: absolute; left: 0; top: 0; transform: translate(-9999px, 0); padding: 6px 12px; border-radius: 999px; font-size: 14px; font-weight: 700; white-space: nowrap; pointer-events: none; '
                 + ('background: rgba(255,255,255,0.95); color: #12141C; box-shadow: 0 6px 14px -8px rgba(20,50,80,0.6)' if on else 'background: rgba(244,234,211,0.95); color: #5A4630; box-shadow: inset 0 0 0 1.5px #8C6B48')
                 + f'">{n}' + (f'<span style="color: #5B3BD6; margin-inline-start: 6px">◆ {c}</span>' if on else '') + '</span>' for i, (n, c, on) in enumerate(TOPICS))
labels += ''.join(f'<span class="il3" data-i="{i}" style="position: absolute; left: 0; top: 0; transform: translate(-9999px, 0); padding: 4px 9px; border-radius: 10px; font-size: 12px; font-weight: 600; '
                  f'white-space: nowrap; pointer-events: none; background: #FFFFFF; color: #12141C; box-shadow: 0 6px 12px -8px rgba(20,50,80,0.6)">{n}</span>' for i, (n, _f) in enumerate(ITEMS))

JS = r'''
class Component extends DCLogic {
  componentDidMount() { try { this.init(); } catch (e) { const el = document.querySelector('.s3err'); if (el) el.textContent = 'تعذّر تشغيل المشهد: ' + e.message; } }
  componentWillUnmount() { this.dead = true; if (this.renderer) this.renderer.dispose(); }
  init() {
    const T = window.THREE;
    if (!T) throw new Error('three.js');
    const host = document.querySelector('.s3d');
    const canvas = host.querySelector('canvas');
    const renderer = new T.WebGLRenderer({ canvas, antialias: true });
    this.renderer = renderer;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.VSMShadowMap;   // (softer shadows: the user, 2026-11-18)
    const scene = new T.Scene();
    const SKY = new T.Color('#9ED8F2');
    scene.background = SKY; scene.fog = new T.Fog(SKY, 70, 150);
    const camera = new T.PerspectiveCamera(38, host.clientWidth / host.clientHeight, 0.1, 400);
    const controls = new T.OrbitControls(camera, canvas);
    controls.enableDamping = true; controls.minDistance = 8; controls.maxDistance = 95; controls.maxPolarAngle = Math.PI * 0.43; controls.enablePan = false;

    // ── light: a warm sun from the top left, a sky fill, soft shadows; toon light in three bands ──
    scene.add(new T.HemisphereLight('#EAF6FF', '#6E9A62', 0.7));   // (more sky light: lighter shadows)
    const sun = new T.DirectionalLight('#FFF0D8', 0.6); sun.position.set(-32, 46, 24); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 140 }); sun.shadow.bias = -0.0006; sun.shadow.radius = 12; sun.shadow.blurSamples = 20;
    scene.add(sun);
    const ramp = new Uint8Array([110, 110, 110, 255, 185, 185, 185, 255, 245, 245, 245, 255]);
    const toonMap = new T.DataTexture(ramp, 3, 1, T.RGBAFormat); toonMap.minFilter = toonMap.magFilter = T.NearestFilter; toonMap.needsUpdate = true;
    const toon = (opts) => new T.MeshToonMaterial(Object.assign({ gradientMap: toonMap }, opts));
    // the land, cliff and mountain: smooth light (the user, 2026-11-18: the three light steps showed the triangles) —
    // the same soft curve, blended instead of stepped
    const rampS = new Uint8Array([178, 178, 178, 255, 196, 196, 196, 255, 220, 220, 220, 255, 240, 240, 240, 255, 250, 250, 250, 255]);   // (a gentle floor: slopes facing away from the sun read as dark holes at 118, the user's screenshot 2026-11-18)
    const smoothMap = new T.DataTexture(rampS, 5, 1, T.RGBAFormat); smoothMap.minFilter = smoothMap.magFilter = T.LinearFilter; smoothMap.needsUpdate = true;
    const soft = (opts) => new T.MeshToonMaterial(Object.assign({ gradientMap: smoothMap }, opts));

    // ── noise ──
    const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
    const vnoise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
    const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1, y * 2.1) * 0.28 + vnoise(x * 4.3, y * 4.3) * 0.17;

    // ── the island's outline (a cove coast with a pointed cape, as on the catalogue) ──
    const g = (x, w) => Math.exp(-(x / w) * (x / w));
    const ad = (a, b) => ((a - b + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    const shapeR = (t) => {
      let r = 1 + 0.05 * Math.cos(2 * t + 0.7) + 0.04 * Math.cos(3 * t + 1.2) + 0.03 * Math.sin(5 * t + 1.6);
      for (const c of [0.6, 2.2, 3.7]) r -= 0.26 * g(ad(t, c), 0.12);
      r += 0.5 * Math.exp(-Math.abs(ad(t, 4.9)) / 0.11);
      return r;
    };
    const R = 17;
    // ── the river (from a spring on the top down to the cliff), carved in ──
    // (the user, 2026-11-18: a mountain on the cliff's high edge; the river the other way, its fall near الإحصاء)
    const PK = [6.6, -9.2], MH = 8.0, MW = 3.3;                               // the mountain
    const riverPts = [[10.1, -3.7], [10.5, -2.4], [10.3, -0.4], [9.8, 1.6], [9.0, 3.4], [7.6, 6.6], [5.6, 9.4], [3.2, 12.0], [1.4, 14.6], [0.2, 17.2]];   // (from the mountain's foot: the user, 2026-11-18)
    { // its last stretch: from the fall's foot straight out across the beach to the nearest open shore (no cliff there),
      // into the sea (the user, 2026-11-18: the river ends in the beach; no hairpin, no dry bed past the water)
      const from = [9.0, 3.4]; let best = null, bd = 1e9;
      for (let k = 0; k < 720; k++) { const t = k / 720 * Math.PI * 2; if (Math.abs(ad(t, Math.atan2(-12.4, 9.3))) < Math.PI / 3 + 0.4) continue;   /* (no cliff there; cliffAmt is defined below) */
        const r = R * shapeR(t), cx = Math.cos(t) * r, cz = Math.sin(t) * r, d = (cx - from[0]) ** 2 + (cz - from[1]) ** 2; if (d < bd) { bd = d; best = [cx, cz]; } }
      const [cx, cz] = best, L = Math.hypot(cx - from[0], cz - from[1]), nx = -(cz - from[1]) / L, nz = (cx - from[0]) / L;
      riverPts.splice(6, riverPts.length - 6, [from[0] + (cx - from[0]) * 0.45 + nx * 0.5, from[1] + (cz - from[1]) * 0.45 + nz * 0.5], [cx * 0.98, cz * 0.98], [cx * 1.08, cz * 1.08], [cx * 1.2, cz * 1.2]); }
    const FALL = [9.75, 2.15], FALL_DIR = (() => { const dx = 9.0 - 9.8, dz = 3.4 - 1.6, L = Math.hypot(dx, dz); return [dx / L, dz / L]; })();
    const riverCurve = new T.CatmullRomCurve3(riverPts.map(([x, z]) => new T.Vector3(x, 0, z)));
    const riverSamples = riverCurve.getSpacedPoints(120);
    const nearRiver = (x, z) => { let m = 1e9, k = 0; for (let i = 0; i < riverSamples.length; i++) { const p = riverSamples[i]; const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) { m = d; k = i; } } return [Math.sqrt(m), k]; };
    const distRiver = (x, z) => nearRiver(x, z)[0];
    const TOPY = 3.4;
    const TOPIC_XZ = [[1, 2], [5.5, -5], [-7, 4.5], [7.5, 5.5], [-1.5, 9.5], [-8.5, -6]];
    // a cliff on about a third of the coast (the user, 2026-11-18): the outer side, where the river goes over; it fades
    // into gentle slopes at both ends; the rest rolls down to the beach
    const CLIFF_AT = Math.atan2(-12.4, 9.3), CLIFF_HALF = Math.PI / 3, CLIFF_FADE = 0.38;
    const cliffAmt = (t) => { const d = Math.abs(ad(t, CLIFF_AT)); if (d <= CLIFF_HALF) return 1; if (d >= CLIFF_HALF + CLIFF_FADE) return 0;
      const q = 1 - (d - CLIFF_HALF) / CLIFF_FADE; return q * q * (3 - 2 * q); };
    // the land tilts (the user, 2026-11-18): full height along the cliff, sloping down across the island to just above
    // the sea on the far side
    const CX = Math.cos(CLIFF_AT), CZ = Math.sin(CLIFF_AT);
    const tilt = (x, z) => { const u = (x * CX + z * CZ) / R; const q = Math.min(1, Math.max(0, (u + 0.75) / 1.45)); return 0.1 + 0.9 * q * q * (3 - 2 * q); };
    const sm0 = (a, b, v) => { const q = Math.min(1, Math.max(0, (v - a) / (b - a))); return q * q * (3 - 2 * q); };
    const landH = (x, z) => {
      const t = Math.atan2(z, x), s = Math.hypot(x, z) / (R * shapeR(t));
      const sm = (a, b, v) => { const q = Math.min(1, Math.max(0, (v - a) / (b - a))); return q * q * (3 - 2 * q); };
      // sea floor → beach → cliff → top
      let h = -2.4 + 2.3 * sm(1.25, 1.03, s);                       // the shelf rising to the beach
      h += 0.45 * sm(1.03, 0.95, s);                                 // the beach
      const ca = cliffAmt(t);
      const slope = sm(0.98, 0.6, s);                                            // the gentle way down
      const step = sm(0.905, 0.865, s);                                          // the cliff (a short ramp under the wall, wider than a grid cell, so no stripes)
      h += (TOPY - 0.4) * tilt(x, z) * (ca * step + (1 - ca) * slope);
      h += 1.6 * tilt(x, z) * (fbm(x * 0.09 + 3, z * 0.09 + 7) - 0.45) * sm(0.88, 0.6, s);   // soft hills on the top (lower land, gentler)
      // the mountain on the cliff's high edge: a rocky peak, its slopes a little uneven
      const dm = Math.hypot(x - PK[0], z - PK[1]);
      h += MH * Math.exp(-Math.pow(dm / MW, 1.55)) * (0.88 + 0.24 * fbm(x * 0.6, z * 0.6)) * sm(0.97, 0.8, s);
      // a rock ledge across the river by الإحصاء: the land upstream of it a step higher, so the river falls over it
      const dW = Math.hypot(x - FALL[0], z - FALL[1]), along = (x - FALL[0]) * FALL_DIR[0] + (z - FALL[1]) * FALL_DIR[1];
      h += 1.35 * sm(0.28, -0.28, along) * sm(4.6, 3.0, dW);
      return h;
    };
    // the river's level along its course (the user, 2026-11-18: a river can't climb): never higher than any point upstream
    const PROF = []; riverSamples.forEach((p, i) => { const g = landH(p.x, p.z) - 0.35; PROF.push(i ? Math.max(0.06, Math.min(PROF[i - 1] - 0.012, g)) : g); });   // (never below the sea: no trench at its mouth)
    const height = (x, z) => {
      let h = landH(x, z);
      const [dr, k] = nearRiver(x, z);
      const w = sm0(1.8, 0.55, dr);
      if (w > 0) { const target = Math.max(-0.06, PROF[k] - 0.18); if (target < h) h += (target - h) * w; }     // its bed, cut to its level
      return h;
    };
    // ── terrain mesh: colour by height and slope (wet sand, sand, rock with strata, two greens) ──
    const N = 320, SIZE = 64;     // (finer, so the cliffs aren't saw-toothed)
    const geo = new T.PlaneGeometry(SIZE, SIZE, N, N); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const hmap = new Float32Array((N + 1) * (N + 1));
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); const h = height(x, z); pos.setY(i, h); hmap[i] = h; }
    geo.computeVertexNormals();
    const nrm = geo.attributes.normal, cols = [];
    const C = (h) => new T.Color(h);
    const sand = C('#F1D9A2'), wet = C('#D8B97E'), rock = C('#9A6A44'), rockL = C('#B78456'), rockD = C('#7C5234'), grass = C('#7CC266'), grassD = C('#5FA857'), grassL = C('#9AD57C');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), ny = nrm.getY(i);
      let c;
      if (y < -0.05) c = wet.clone().lerp(C('#C9A86E'), Math.min(1, -y / 2));
      else if (y < 0.5) c = sand.clone().lerp(wet, Math.max(0, 0.35 - y) * 2);
      else {
        // the ground: grass, blending smoothly into rock as it steepens (no hard switch, no stripes on the grid: the
        // user's screenshot, 2026-11-18, showed comb-like lines where bands flipped from one point to the next)
        const n = fbm(x * 0.18, z * 0.18); let g = grass.clone().lerp(n > 0.55 ? grassL : grassD, Math.abs(n - 0.5) * 1.6);
        if (y > 0.55) {   // its topic's area (the user, 2026-11-18: topics on the land)
          let d1 = 1e9, d2 = 1e9, k1 = 0; TOPIC_XZ.forEach(([tx, tz], k) => { const dd = Math.hypot(x - tx, z - tz); if (dd < d1) { d2 = d1; d1 = dd; k1 = k; } else if (dd < d2) d2 = dd; });
          g.offsetHSL(k1 % 2 ? 0.012 : -0.008, 0, k1 % 3 === 0 ? 0.03 : (k1 % 3 === 1 ? -0.015 : 0.0));
          if (d2 - d1 < 0.3) g.lerp(C('#4C8F45'), 0.45 * (1 - (d2 - d1) / 0.3));
          if (k1 === 5) g.lerp(C('#E9DDBE'), 0.35);   // not started: a paler, uncharted look
        }
        if (distRiver(x, z) < 1.3) g.lerp(sand, 0.55);
        // rock: soft sandstone, its tone drifting slowly with height (blended, never banded per point)
        const v = y * 0.9 + fbm(x * 0.12, z * 0.12) * 0.8;
        let rk = C('#C99464').lerp(C('#B17A4C'), 0.5 + 0.5 * Math.sin(v * 2.0)).lerp(C('#8E6E58'), Math.min(1, Math.max(0, (TOPY + 2 - y) / 8)) * 0.3);
        const nearPeak = Math.hypot(x - PK[0], z - PK[1]) < MW * 1.4;
        if (nearPeak) {   // the mountain: grey rock, a little snow at its top
          rk = C('#8E8A84').lerp(C('#B5B0A8'), fbm(x * 0.5, z * 0.5));
          if (y > TOPY + MH - 1.2) rk.lerp(C('#FFFFFF'), Math.min(1, (y - (TOPY + MH - 1.2)) / 0.6) * 0.9);
        }
        // slope measured over a wide span (~4 grid cells), not the vertex normal: the normal flips from cell to cell on a
        // steep bank, so the grass/rock edge followed the triangles as a sawtooth (the user's screenshot, 2026-11-18)
        const dW = 0.7, gx = (height(x + dW, z) - height(x - dW, z)) / (2 * dW), gz = (height(x, z + dW) - height(x, z - dW)) / (2 * dW);
        const nyW = 1 / Math.sqrt(1 + gx * gx + gz * gz);
        const steep = Math.min(1, Math.max(0, (0.9 - nyW) / 0.4));          // 0 flat … 1 steep (a wide, soft edge)
        let rockShare = steep * steep * (3 - 2 * steep);
        if (nearPeak && y > TOPY + 1.0) rockShare = Math.max(rockShare, Math.min(1, (y - TOPY - 1.0) / 1.2));
        c = g.lerp(rk, rockShare);
      }
      cols.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    const land = new T.Mesh(geo, soft({ vertexColors: true }));
    // ── the cliff: a wall along the coast (smooth, not grid steps), rocky ledges, level bands of rock ──
    {
      // where the river cuts through: no wall there (its gorge)
      let tr = null; for (const p of riverSamples) { const tt = Math.atan2(p.z, p.x); const ss = Math.hypot(p.x, p.z) / (R * shapeR(tt)); if (ss > 0.9) { tr = tt; break; } }
      const M = 720, ROWS = 24, wp = [], wc = [], wi = [];
      const cols4 = [rock, rockL, rockD, rockL];
      for (let i = 0; i <= M; i++) {
        const t = i / M * Math.PI * 2;
        for (let r = 0; r <= ROWS; r++) {
          const f = r / ROWS;                                    // 0 at the top, 1 at the foot
          const ca = cliffAmt(t), sl = (() => { const v = Math.min(1, Math.max(0, (0.885 - 0.98) / (0.6 - 0.98))); return v * v * (3 - 2 * v); })();
          const ex = Math.cos(t) * R * shapeR(t) * 0.885, ez = Math.sin(t) * R * shapeR(t) * 0.885, tl = tilt(ex, ez);
          const yTop = 0.42 + (TOPY - 0.4) * tl * (ca + (1 - ca) * sl), yBot = 0.42 + (TOPY - 0.4) * tl * (1 - ca) * sl;
          const y = yTop * (1 - f) + yBot * f;
          // wavy sandstone (the user, 2026-11-18: option 2, the softest): one smooth wall, no bumps; only its colour flows
          // in gently curving stripes that blend into each other, warmer at the top, cooler at the foot
          const rr = R * shapeR(t) * (0.885 + 0.045 * f);
          wp.push(Math.cos(t) * rr, y, Math.sin(t) * rr);
          const wave = 0.3 * Math.sin(t * 4 + 0.8) + 0.14 * Math.sin(t * 9 + 2.1) + 0.06 * Math.sin(t * 17);
          const v = (y - wave) / (0.55 + 0.12 * Math.sin(t * 3)), k0 = Math.floor(v), fr = v - k0, sm2 = fr * fr * (3 - 2 * fr);
          const stripes = [C('#D2A06C'), C('#BE8655'), C('#D9AE7C'), C('#B17A4C'), C('#C99464')];
          const pick = (k) => stripes[((k % stripes.length) + stripes.length) % stripes.length];
          const c = pick(k0).clone().lerp(pick(k0 + 1), sm2).lerp(C('#8E6E58'), f * 0.4);
          if (r === 0) c.lerp(C('#DDB384'), 0.35);
          wc.push(c.r, c.g, c.b);
        }
        if (i) for (let r = 0; r < ROWS; r++) {
          const a = (i - 1) * (ROWS + 1) + r, b = i * (ROWS + 1) + r;
          const tm = (i - 0.5) / M * Math.PI * 2;
          if (tr !== null && Math.abs(ad(tm, tr)) < 2.3 / (R * 0.9)) continue;   // the gorge
          if (cliffAmt(tm) < 0.02) continue;                                       // no cliff here
          wi.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
      const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wp, 3)); wg.setAttribute('color', new T.Float32BufferAttribute(wc, 3)); wg.setIndex(wi); wg.computeVertexNormals();
      const wall = new T.Mesh(wg, soft({ vertexColors: true, side: T.DoubleSide })); wall.castShadow = true; wall.receiveShadow = true; scene.add(wall);
      // the grass lip (the user's screenshot, 2026-11-18: a jagged edge): a smooth band of turf over the top edge, rounding
      // over it a little, so the terrain's stepped edge is hidden under it
      const LR = [[0.84, 0.0, 0], [0.87, 0.03, 0], [0.884, 0.02, 1], [0.893, -0.12, 2]], lp = [], lc = [], li = [];
      const lipCols = [grass.clone().lerp(grassD, 0.2), grass.clone().lerp(grassD, 0.35), grassD.clone().lerp(C('#3F7F3A'), 0.4)];
      for (let i = 0; i <= M; i++) { const t = i / M * Math.PI * 2; const rr = R * shapeR(t);
        for (const [k, dy, ci] of LR) { const x = Math.cos(t) * rr * k, z = Math.sin(t) * rr * k;
          const base = k <= 0.84 ? height(x, z) : Math.max(height(Math.cos(t) * rr * 0.84, Math.sin(t) * rr * 0.84), 0.5); /* level with the top, over the step */ lp.push(x, base + dy + 0.03, z); const c = lipCols[ci]; lc.push(c.r, c.g, c.b); }
        if (i) { const tm = (i - 0.5) / M * Math.PI * 2; if (tr !== null && Math.abs(ad(tm, tr)) < 2.3 / (R * 0.9)) continue; if (cliffAmt(tm) < 0.05) continue;
          for (let r = 0; r < LR.length - 1; r++) { const a = (i - 1) * LR.length + r, b = i * LR.length + r; li.push(a, a + 1, b, b, a + 1, b + 1); } } }
      const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); lg.setAttribute('color', new T.Float32BufferAttribute(lc, 3)); lg.setIndex(li); lg.computeVertexNormals();
      const lipM = new T.Mesh(lg, soft({ vertexColors: true, side: T.DoubleSide })); lipM.receiveShadow = true; scene.add(lipM);
    }
    land.receiveShadow = true; land.castShadow = true; scene.add(land);

    // ── water: lighter in the shallows, foam where it meets the land, gently moving ──
    const htex = new T.DataTexture(hmap, N + 1, N + 1, T.RedFormat, T.FloatType); htex.needsUpdate = true; htex.magFilter = T.LinearFilter;
    const waterU = { time: { value: 0 }, hmap: { value: htex }, size: { value: SIZE } };
    const water = new T.Mesh(new T.PlaneGeometry(260, 260, 1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({
      uniforms: waterU, transparent: true, fog: false,
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float time; uniform sampler2D hmap; uniform float size; varying vec3 vW;
        float h(vec2 p){ vec2 uv = p / size + 0.5; /* (no flip: the grid's first row is at -z; flipped, the water vanished in places by the beaches: the user's screenshots, 2026-11-18) */ if (uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) return -3.0; return texture2D(hmap, uv).r; }
        void main(){
          float d = h(vW.xz);
          float depth = clamp(-d / 2.4, 0., 1.);
          vec3 shallow = vec3(0.56, 0.87, 0.93), deep = vec3(0.13, 0.55, 0.82);
          vec3 col = mix(shallow, deep, smoothstep(0.05, 0.95, depth));
          float far = smoothstep(35., 170., length(vW.xz)); col = mix(col, vec3(0.86, 0.94, 0.97), far * 0.92);   /* (a soft haze to the horizon) */
          float ripple = sin(vW.x * 0.35 + vW.z * 0.21 + time * 0.9) + sin(vW.x * -0.17 + vW.z * 0.42 - time * 0.7) + sin((vW.x + vW.z) * 0.9 + time * 1.4) * 0.4;
          col += 0.012 * ripple;
          float edge = 1.0 - smoothstep(0.0, 0.12, depth);
          float band = 0.5 + 0.5 * sin(depth * 60. - time * 2.0 + sin(vW.x * 0.6) * 1.5);
          float foam = edge * smoothstep(0.7, 0.98, band) * 0.7 + (1.0 - smoothstep(0.0, 0.025, depth)) * 0.8;
          col = mix(col, vec3(1.0), clamp(foam, 0., 1.) * 0.75);
          gl_FragColor = vec4(col, d > 0.02 ? 0.0 : 1.0);
        }`
    }));
    water.position.y = 0.0; scene.add(water);
    // the river's water and the waterfall
    const ribbon = (curve, wFn, y, mat, segs) => {
      const pts = curve.getSpacedPoints(segs), p = [], idx = [];
      pts.forEach((q, i) => { const tg = curve.getTangentAt(i / segs); const n = new T.Vector3(-tg.z, 0, tg.x).normalize(); const w = wFn(i / segs);
        const yy = y === null ? height(q.x, q.z) + 0.06 : y;
        p.push(q.x + n.x * w, yy, q.z + n.z * w, q.x - n.x * w, yy, q.z - n.z * w); if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i); });
      const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(p, 3)); gg.setIndex(idx); gg.computeVertexNormals();
      const m = new T.Mesh(gg, mat); m.receiveShadow = true; return m;
    };
    const riverMat = new T.ShaderMaterial({ uniforms: Object.assign({ topy: { value: TOPY } }, waterU), side: T.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: 'attribute float steep; varying float vSteep; varying vec3 vW; varying vec2 vUv; void main(){ vUv = uv; vSteep = steep; vec4 w = modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform float time; uniform float topy; varying float vSteep; varying vec3 vW; varying vec2 vUv;
        void main(){
          float across = abs(vUv.x - 0.5) * 2.0;                 // 0 middle, 1 banks
          float fall = vSteep;
          float beach = 1.0 - smoothstep(0.25, 0.7, vW.y);
          // the top: a calm river, lighter at its banks, slow ripples along it
          vec3 deep = vec3(0.20, 0.60, 0.86), light = vec3(0.55, 0.85, 0.96);
          float flow = 0.5 + 0.5 * sin(vUv.y * 90.0 - time * 3.0 + sin(vUv.x * 9.0) * 1.2);
          vec3 c = mix(deep, light, smoothstep(0.35, 1.0, across));
          c = mix(c, vec3(0.86, 0.96, 1.0), smoothstep(0.82, 1.0, flow) * 0.55 * (1.0 - across));
          // down the cliff: white water streaking down
          float streak = fract(vUv.x * 7.0 + sin(vUv.x * 31.0) * 0.2) ;
          float drop = fract(vW.y * 1.4 + time * 2.4 + streak * 0.6);
          vec3 cf = mix(vec3(0.70, 0.90, 0.98), vec3(1.0), smoothstep(0.4, 0.95, drop));
          c = mix(c, cf, fall);
          // over the beach: a shallow foaming stream
          vec3 cb = mix(vec3(0.62, 0.88, 0.96), vec3(1.0), smoothstep(0.7, 1.0, 0.5 + 0.5 * sin(vUv.y * 140.0 - time * 4.0)) * 0.6);
          c = mix(c, cb, beach * (1.0 - fall));
          gl_FragColor = vec4(c, 1.0);
        }` });
    // the course, ended where it reaches the sea (past the fall and the beach)
    let rpts = riverCurve.getSpacedPoints(260); { let seen = false, cut = rpts.length;
      for (let i = 0; i < rpts.length; i++) { const q = rpts[i], tq = Math.atan2(q.z, q.x); if (Math.hypot(q.x, q.z) > R * shapeR(tq) * 1.0 && landH(q.x, q.z) < -0.2) { cut = i + 1; break; } }   // (on across the beach, ending in the sea itself)
      rpts = rpts.slice(0, Math.min(cut, rpts.length)); }
    const NR = rpts.length - 1, rp = [], ruv = [], ridx = [];
    rpts.forEach((q, i) => { const tg = riverCurve.getTangentAt(Math.min(1, i / 260)); const nx = -tg.z, nz = tg.x, nl = Math.hypot(nx, nz) || 1;
      const sq = Math.hypot(q.x, q.z) / (R * shapeR(Math.atan2(q.z, q.x))); const w = 0.55 + (i / 260) * 0.45 + Math.max(0, sq - 0.9) * 1.6;   // (opens out where it meets the sea)
      const lvl = PROF[Math.min(PROF.length - 1, Math.round(i / 260 * (PROF.length - 1)))] + 0.08;
      for (const sd of [1, -1]) { const x = q.x + nx / nl * w * sd, z = q.z + nz / nl * w * sd; rp.push(x, Math.max(lvl, 0.05), z); ruv.push(sd > 0 ? 0 : 1, i / 260); }
      if (i) ridx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i); });
    // how steep each stretch is (its fall)
    const rst = []; rpts.forEach((q, i) => { const a = rpts[Math.max(0, i - 2)], b = rpts[Math.min(rpts.length - 1, i + 2)];
      const lv = (q) => PROF[Math.min(PROF.length - 1, Math.round(rpts.indexOf(q) / 260 * (PROF.length - 1)))];
      const dh = lv(a) - lv(b), ds = Math.hypot(b.x - a.x, b.z - a.z) || 1; const st = Math.min(1, Math.max(0, (dh / ds - 1.0) / 0.6)); rst.push(st, st); });
    const rg = new T.BufferGeometry(); rg.setAttribute('steep', new T.Float32BufferAttribute(rst, 1)); rg.setAttribute('position', new T.Float32BufferAttribute(rp, 3)); rg.setAttribute('uv', new T.Float32BufferAttribute(ruv, 2)); rg.setIndex(ridx); rg.computeVertexNormals();
    const rm = new T.Mesh(rg, riverMat); rm.renderOrder = 2; scene.add(rm);
    // a churning pool where the fall lands: white foam rings
    // the pool at the foot of the ledge's fall (by الإحصاء)
    let foot = rpts[0]; { let bi = 0, bd = 1e9; rpts.forEach((q, i) => { const d = (q.x - FALL[0]) ** 2 + (q.z - FALL[1]) ** 2; if (d < bd) { bd = d; bi = i; } }); foot = rpts[Math.min(rpts.length - 1, bi + 6)]; }
    const poolMat = new T.ShaderMaterial({ uniforms: waterU, transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float time; varying vec2 vUv; void main(){ vec2 p = vUv - 0.5; float r = length(p) * 2.0; float ring = 0.5 + 0.5 * sin(r * 22.0 - time * 4.0); float a = (1.0 - smoothstep(0.55, 1.0, r)) * (0.45 + 0.5 * smoothstep(0.6, 1.0, ring)); gl_FragColor = vec4(1.0, 1.0, 1.0, a); }' });
    const pool = new T.Mesh(new T.CircleGeometry(1.5, 32), poolMat); pool.rotation.x = -Math.PI / 2; pool.position.set(foot.x, height(foot.x, foot.z) + 0.12, foot.z); pool.renderOrder = 3; scene.add(pool);
    // mist at the top of the fall
    let lip = rpts[0]; for (const q of rpts) { if (height(q.x, q.z) < TOPY - 0.9) { lip = q; break; } }
    const mist = new T.Mesh(new T.SphereGeometry(0.9, 12, 8), new T.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.35, depthWrite: false }));
    mist.scale.set(1.4, 0.6, 1.4); mist.position.set(foot.x, height(foot.x, foot.z) + 0.5, foot.z); scene.add(mist);
    // ── the main trail round the rim ──
    const rimPts = []; for (let i = 0; i <= 140; i++) { const t = -0.6 - i / 140 * 5.0; const r = R * shapeR(t) * 0.8; rimPts.push(new T.Vector3(Math.cos(t) * r, 0, Math.sin(t) * r)); }
    const rim = new T.CatmullRomCurve3(rimPts);
    scene.add(ribbon(rim, () => 0.62, null, toon({ color: '#8A6536' }), 320));
    const trailTop = ribbon(rim, () => 0.46, null, toon({ color: '#E1BE84' }), 320); trailTop.position.y = 0.012; scene.add(trailTop);

    // ── topics: where they are; «الكسور»'s footpath of stepping stones and its gems ──
    const topicPos = TOPIC_XZ.map(([x, z]) => new T.Vector3(x, height(x, z), z));
    // every topic's footpath: off the main trail at its nearest point, curving in to its place; its gems along it
    const fills_of = ''' + json.dumps([[f for _n, f in its] for its in ITEMS_OF]) + r''';
    const fps = topicPos.map((tp, k) => {
      let best = 0, bd = 1e9; for (let i = 0; i <= 200; i++) { const q = rim.getPointAt(i / 200); const dd = (q.x - tp.x) ** 2 + (q.z - tp.z) ** 2; if (dd < bd) { bd = dd; best = i / 200; } }
      const st = rim.getPointAt(best); const dx = tp.x - st.x, dz = tp.z - st.z, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L, sg = k % 2 ? 1 : -1;
      return new T.CatmullRomCurve3([st, new T.Vector3(st.x + dx * 0.35 + nx * 1.1 * sg, 0, st.z + dz * 0.35 + nz * 1.1 * sg),
        new T.Vector3(st.x + dx * 0.7 - nx * 0.8 * sg, 0, st.z + dz * 0.7 - nz * 0.8 * sg), new T.Vector3(tp.x + dx / L * 1.2, 0, tp.z + dz / L * 1.2)]);
    });
    const fp = fps[0];
    const stoneGeo = new T.DodecahedronGeometry(0.2, 0); stoneGeo.scale(1, 0.32, 0.8);
    const M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), Sx = new T.Vector3();
    const stones = new T.InstancedMesh(stoneGeo, toon({ color: '#D9D1BE' }), 400), stonesOff = new T.InstancedMesh(stoneGeo, toon({ color: '#E9DDBE', transparent: true, opacity: 0.6 }), 80);
    stones.count = 0; stonesOff.count = 0;
    fps.forEach((curve, k) => { const L = curve.getLength(), n = Math.floor(L / 0.36); const im = k === 5 ? stonesOff : stones;
      for (let i = 1; i <= n; i++) { const q = curve.getPointAt(i / n); const y = height(q.x, q.z) + 0.05; Q.setFromEuler(new T.Euler(0, hash(i + k * 50, 3) * 6, 0)); const s2 = 0.85 + hash(i + k * 50, 5) * 0.4;
        M.compose(V.set(q.x + (hash(i + k * 50, 1) - 0.5) * 0.16, y, q.z + (hash(i + k * 50, 2) - 0.5) * 0.16), Q, Sx.set(s2, 1, s2)); im.setMatrixAt(im.count++, M); } });
    [stones, stonesOff].forEach((m) => { m.receiveShadow = true; m.instanceMatrix.needsUpdate = true; scene.add(m); });
    // the gem (the user, 2026-11-18: enhance it, more shine): a cut stone — a flat table on top, a crown of facets, a
    // pointed pavilion below — with glossy light, facets in light and dark tones, a soft glow and a twinkling sparkle
    const gemGeo = (() => { const n = 8, top = 0.42, gird = 0.1, bot = -0.66, rt = 0.27, rg = 0.5, P = [], Cc = [];
      const ring = (r, y, off) => Array.from({ length: n }, (_, i) => { const a = (i + off) / n * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
      const T0 = ring(rt, top, 0.5), G = ring(rg, gird, 0), tri = (p, q, r, shade) => { P.push(...p, ...q, ...r); for (let k = 0; k < 3; k++) Cc.push(shade); };
      for (let i = 0; i < n; i++) { const j = (i + 1) % n;
        tri([0, top, 0], T0[j], T0[i], 1.0);                                   // the table
        tri(T0[i], T0[j], G[j], i % 2 ? 0.92 : 0.78); tri(T0[i], G[j], G[i], i % 2 ? 0.85 : 0.7);   // the crown
        tri(G[i], G[j], [0, bot, 0], i % 2 ? 0.55 : 0.42); }                  // the pavilion
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
      g.setAttribute('shade', new T.Float32BufferAttribute(Cc, 1)); return g; })();
    const facetTone = (base, light) => { const c = C(base), l = C(light), sh = gemGeo.getAttribute('shade'), col = [];
      for (let i = 0; i < sh.count; i++) { const v = sh.getX(i); const k = c.clone().lerp(l, Math.max(0, v - 0.5) * 1.6).multiplyScalar(0.75 + v * 0.35); col.push(k.r, k.g, k.b); } return col; };
    const gemGeoOf = {}; [['full', '#6A46EE', '#C9B8FF'], ['half', '#9077F5', '#D9CEFF']].forEach(([k, b, l]) => { const g = gemGeo.clone(); g.setAttribute('color', new T.Float32BufferAttribute(facetTone(b, l), 3)); gemGeoOf[k] = g; });
    gemGeoOf.none = gemGeo;
    const gemMats = { full: new T.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 140, specular: '#FFFFFF', emissive: '#3A1F9A', emissiveIntensity: 0.45 }),
      half: new T.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 140, specular: '#FFFFFF', emissive: '#4A36A8', emissiveIntensity: 0.2, transparent: true, opacity: 0.8 }),
      none: new T.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.4 }) };
    const padGeo = new T.CylinderGeometry(0.46, 0.52, 0.1, 10), padMat = toon({ color: '#CFC6B2' }), edgeG = new T.EdgesGeometry(gemGeo), edgeM = new T.LineBasicMaterial({ color: '#8E84B8' });
    const spriteTex = (draw) => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); draw(g); const tx = new T.CanvasTexture(cv); return tx; };
    const sparkTex = spriteTex((g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(32, 0); g.quadraticCurveTo(35, 29, 64, 32); g.quadraticCurveTo(35, 35, 32, 64); g.quadraticCurveTo(29, 35, 0, 32); g.quadraticCurveTo(29, 29, 32, 0); g.fill(); });
    const glowTex = spriteTex((g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(190,170,255,0.9)'); gr.addColorStop(0.5, 'rgba(160,130,255,0.3)'); gr.addColorStop(1, 'rgba(160,130,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
    const sparks = [];
    const gems = [], gemPos = [];
    fills_of.forEach((fills, k) => fills.forEach((f, i) => {
      const q = fps[k].getPointAt(0.3 + 0.68 * (fills.length === 1 ? 0.5 : i / (fills.length - 1))); const y = height(q.x, q.z);
      const gm = new T.Mesh(gemGeoOf[f], gemMats[f]); gm.scale.setScalar(0.8);   /* (30% smaller: the user, 2026-11-18) */ gm.position.set(q.x, y + 0.8, q.z); gm.castShadow = true; scene.add(gm);
      if (f !== 'none') { const glow = new T.Sprite(new T.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: f === 'full' ? 0.32 : 0.14 }));
        glow.scale.setScalar(1.9); gm.add(glow);
        const sp = new T.Sprite(new T.SpriteMaterial({ map: sparkTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); sp.position.set(0.18, 0.36, 0.2); gm.add(sp); sparks.push([sp, gems.length, f === 'full' ? 1 : 0.6]); }
      if (f === 'none') gm.add(new T.LineSegments(edgeG, edgeM));
      const pad = new T.Mesh(padGeo, padMat); pad.position.set(q.x, y + 0.05, q.z); pad.receiveShadow = true; scene.add(pad);
      gems.push(gm); gemPos.push(new T.Vector3(q.x, y + 1.5, q.z)); }));

    // a lighthouse as a landmark (the hut removed: the user, 2026-11-18)
    const hut = { position: new T.Vector3(1e4, 0, 1e4) };
    const lh = new T.Group(); [[0.5, 0.42, 1.0, '#FFFFFF'], [0.42, 0.36, 1.0, '#E0533D'], [0.36, 0.3, 0.8, '#FFFFFF']].forEach(([a, b, h, c], k) => {
      const m = new T.Mesh(new T.CylinderGeometry(b, a, h, 12), toon({ color: c })); m.position.y = [0.5, 1.5, 2.4][k]; lh.add(m); });
    const lamp = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 0.4, 8), toon({ color: '#FFD66B', emissive: '#FFB020', emissiveIntensity: 0.6 })); lamp.position.y = 3.0; lh.add(lamp);
    const capt = Math.PI * 1.56; lh.position.set(Math.cos(capt) * R * shapeR(capt) * 0.74, 0, Math.sin(capt) * R * shapeR(capt) * 0.74); lh.position.y = height(lh.position.x, lh.position.z);
    lh.traverse((o) => { o.castShadow = true; }); scene.add(lh);

    // ── plants (the user, 2026-11-18: better plants): round trees of several clumps, tiered pines, curved palms with
    //    drooping fronds near the shore, bushes with berries at the forests' edges, flower patches in clearings;
    //    each a little different in colour and size, all swaying in the wind ──
    const wind = { value: 0 };
    const sway = (mat, amp) => { mat.onBeforeCompile = (sh) => { sh.uniforms.wind = wind;
      sh.vertexShader = 'uniform float wind;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 ip = instanceMatrix * vec4(0.,0.,0.,1.); float k = max(0., position.y); transformed.x += sin(wind*1.5 + ip.x*0.7 + ip.z*0.5) * ' + amp + ' * k; transformed.z += cos(wind*1.2 + ip.z*0.6) * ' + (amp * 0.7) + ' * k;'); }; return mat; };
    const inst = (geo, mat, n) => { const m = new T.InstancedMesh(geo, mat, n); m.count = 0; m.castShadow = true; m.receiveShadow = true; scene.add(m); return m; };
    const put = (m, x, y, z, sx, sy, sz, ry, col, rx = 0, rz = 0) => { if (m.count >= m.instanceMatrix.count) return;
      M.compose(V.set(x, y, z), Q.setFromEuler(new T.Euler(rx, ry, rz)), Sx.set(sx, sy, sz)); m.setMatrixAt(m.count, M); if (col) m.setColorAt(m.count, col); m.count++; };
    const clumpG = new T.IcosahedronGeometry(0.5, 1);
    const coneG = new T.ConeGeometry(0.62, 0.9, 8); coneG.translate(0, 0.45, 0);
    const trunkG = new T.CylinderGeometry(0.08, 0.13, 1, 6); trunkG.translate(0, 0.5, 0);
    const segG = new T.CylinderGeometry(0.07, 0.09, 0.42, 6); segG.translate(0, 0.21, 0);
    const frondG = (() => {   // a frond along +x: a tapering blade, folded in a shallow V, arching up then drooping
      const L = 1.35, n = 10, pp = [], ii = [];
      for (let k = 0; k <= n; k++) { const u = k / n, x = u * L, y = Math.sin(u * Math.PI * 0.75) * 0.32 - u * u * 0.75, w = 0.2 * Math.pow(1 - u, 0.6) + 0.015;
        pp.push(x, y - w * 0.35, w, x, y + 0.02, 0, x, y - w * 0.35, -w); if (k) { const a = (k - 1) * 3, b = k * 3; ii.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2); } }
      const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(pp, 3)); gg.setIndex(ii); gg.computeVertexNormals(); return gg; })();
    const nutG = new T.SphereGeometry(0.075, 6, 5);
    const flowerG = new T.SphereGeometry(0.06, 5, 4);
    const leafMat = sway(toon({ color: '#FFFFFF' }), 0.05), pineMat = sway(toon({ color: '#FFFFFF' }), 0.04);
    const palmMat = toon({ color: '#FFFFFF', side: T.DoubleSide });
    palmMat.onBeforeCompile = (sh) => { sh.uniforms.wind = wind;   // (palm leaves wave gently: the user, 2026-11-18) — each frond bobs and flutters, most at its tip
      sh.vertexShader = 'uniform float wind;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 ip = instanceMatrix * vec4(0.,0.,0.,1.); vec4 iq = instanceMatrix * vec4(1.,0.,0.,1.); float ph = ip.x * 0.9 + ip.z * 0.7 + (iq.x - ip.x) * 3.0 + (iq.z - ip.z) * 2.0; float u = clamp(position.x / 1.35, 0., 1.); transformed.y += (sin(wind * 1.6 + ph) * 0.11 + sin(wind * 3.1 + ph * 1.7) * 0.03) * u * u; transformed.z += sin(wind * 2.2 + ph * 1.3) * 0.07 * u;'); };
    const clumps = inst(clumpG, leafMat, 2600), cones = inst(coneG, pineMat, 1500), trunks = inst(trunkG, toon({ color: '#7A4E29' }), 1600);
    const segs = inst(segG, toon({ color: '#9A6A3A' }), 900), fronds = inst(frondG, palmMat, 1100), nuts = inst(nutG, toon({ color: '#6E4A22' }), 400);
    const bushes = inst(clumpG, sway(toon({ color: '#FFFFFF' }), 0.03), 900), berries = inst(nutG, toon({ color: '#E35D6A' }), 600), flowers = inst(flowerG, toon({ color: '#FFFFFF' }), 1600);
    const greens = ['#4FAE5E', '#5DB866', '#3F9A52', '#6BC070', '#47A35A'].map((h) => new T.Color(h));
    const pines = ['#2F8A57', '#2A7D4F', '#348F5C'].map((h) => new T.Color(h));
    const fronds_c = ['#3E9E4F', '#4BAA58', '#358C45'].map((h) => new T.Color(h));
    const flower_c = ['#FFFFFF', '#FFD66B', '#F38BA0', '#B9A6FF'].map((h) => new T.Color(h));
    const tint = (c, i) => c.clone().offsetHSL((hash(i, 31) - 0.5) * 0.02, 0, (hash(i, 32) - 0.5) * 0.08);
    const near = (x, z, curve, n, r) => { for (let i = 0; i <= n; i++) { const p = curve.getPointAt(i / n); if ((p.x - x) ** 2 + (p.z - z) ** 2 < r * r) return true; } return false; };
    const free = (x, z, pad, beach) => {
      const t = Math.atan2(z, x), s = Math.hypot(x, z) / (R * shapeR(t));
      if (s > (beach ? 1.0 : (cliffAmt(t) > 0.5 ? 0.87 : 0.95))) return null;
      if (Math.hypot(x - PK[0], z - PK[1]) < MW * 1.55) return null;   // (no trees on the mountain)
      if (distRiver(x, z) < 1.7 + pad) return null;
      if (topicPos.some((p, k) => (p.x - x) ** 2 + (p.z - z) ** 2 < (k === 0 ? 20 : 6))) return null;
      if (near(x, z, rim, 70, 1.0 + pad) || fps.some((c) => near(x, z, c, 24, 1.5 + pad))) return null;
      if ((x - hut.position.x) ** 2 + (z - hut.position.z) ** 2 < 4) return null;
      return s;
    };
    const roundTree = (i, x, y, z, sc) => {
      put(trunks, x, y, z, sc, sc * 1.05, sc, 0);
      const n = 3 + (i % 2);
      for (let k = 0; k < n; k++) { const a = k / n * 6.283 + hash(i, 40 + k); const off = k === 0 ? 0 : 0.32;
        const cs = (k === 0 ? 1.15 : 0.85 + hash(i, 50 + k) * 0.2) * sc;
        put(clumps, x + Math.cos(a) * off * sc, y + (1.35 + (k === 0 ? 0.25 : 0) + hash(i, 60 + k) * 0.15) * sc, z + Math.sin(a) * off * sc, cs, cs * 0.92, cs, a, tint(greens[(i + k) % greens.length], i * 7 + k)); }
    };
    const pineTree = (i, x, y, z, sc) => {
      put(trunks, x, y, z, sc * 0.8, sc * 0.6, sc * 0.8, 0);
      for (let k = 0; k < 3; k++) { const w = (1.0 - k * 0.24) * sc; put(cones, x, y + (0.45 + k * 0.42) * sc, z, w, w * 1.05, w, hash(i, k), tint(pines[(i + k) % 3], i * 5 + k)); }
    };
    const palmTree = (i, x, y, z, sc) => {
      const lean = (hash(i, 70) - 0.5) * 0.5, dir = hash(i, 71) * 6.283; let px = x, py = y, pz = z;
      for (let k = 0; k < 6; k++) { const bend = lean * (k / 6); put(segs, px, py, pz, sc, sc, sc, dir, null, bend * Math.cos(dir), bend * Math.sin(dir));
        px += Math.sin(bend) * Math.cos(dir) * 0.42 * sc; pz += Math.sin(bend) * Math.sin(dir) * 0.42 * sc; py += Math.cos(bend) * 0.42 * sc; }
      for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + hash(i, 72) + (hash(i, 73 + k) - 0.5) * 0.3;
        put(fronds, px, py, pz, sc * (0.85 + hash(i, 74 + k) * 0.3), sc, sc, a, tint(fronds_c[k % 3], i * 9 + k), 0, (hash(i, 80 + k) - 0.3) * 0.35); }
      for (let k = 0; k < 3; k++) put(nuts, px + Math.cos(k * 2.1) * 0.08 * sc, py - 0.06 * sc, pz + Math.sin(k * 2.1) * 0.08 * sc, sc, sc, sc, 0);
    };
    const bush = (i, x, y, z, sc) => {
      for (let k = 0; k < 3; k++) { const a = k * 2.1 + hash(i, 90); put(bushes, x + Math.cos(a) * 0.22 * sc, y + 0.22 * sc, z + Math.sin(a) * 0.22 * sc, 0.55 * sc, 0.45 * sc, 0.55 * sc, a, tint(greens[(i + k + 2) % greens.length], i * 3 + k)); }
      for (let k = 0; k < 3; k++) { const a = k * 2.3 + hash(i, 91); put(berries, x + Math.cos(a) * 0.38 * sc, y + (0.3 + hash(i, 92 + k) * 0.15) * sc, z + Math.sin(a) * 0.38 * sc, sc, sc, sc, 0); }
    };
    // beach grass: low tufts of sandy green on the sand, between the palms (the user, 2026-11-18: bare holes on the beaches)
    const tuft = (i, x, y, z, sc) => { const col = C(['#A8C46E', '#93B562', '#B9CC7A'][i % 3]);
      for (let k = 0; k < 2; k++) { const a = k * 2.6 + hash(i, 95); put(bushes, x + Math.cos(a) * 0.14 * sc, y + 0.08 * sc, z + Math.sin(a) * 0.14 * sc, 0.4 * sc, 0.24 * sc, 0.4 * sc, a, col); } };
    const patch = (i, x, y, z) => { const col = flower_c[i % flower_c.length];
      for (let k = 0; k < 9; k++) { const a = hash(i, 100 + k) * 6.283, r = Math.sqrt(hash(i, 110 + k)) * 0.7; const yy = height(x + Math.cos(a) * r, z + Math.sin(a) * r);
        put(flowers, x + Math.cos(a) * r, yy + 0.07, z + Math.sin(a) * r, 1, 1, 1, 0, k % 3 ? col : flower_c[(i + 1) % flower_c.length]); } };
    // every plant its own room (the user, 2026-11-18: trees grew into each other): a new one only where its crown fits,
    // by its size; a grid of what's taken keeps the check quick
    const room = new Map(), CELL = 1.5;
    const key = (gx, gz) => gx + ',' + gz;
    const fits = (x, z, r) => { const gx = Math.floor(x / CELL), gz = Math.floor(z / CELL);
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const L = room.get(key(gx + a, gz + b)); if (!L) continue;
        for (const [px, pz, pr] of L) if ((px - x) ** 2 + (pz - z) ** 2 < (pr + r) ** 2) return false; } return true; };
    const take = (x, z, r) => { const k = key(Math.floor(x / CELL), Math.floor(z / CELL)); if (!room.has(k)) room.set(k, []); room.get(k).push([x, z, r]); };
    for (let i = 0; i < 9000; i++) {
      const x = (hash(i, 11) - 0.5) * 2 * R * 1.1, z = (hash(i, 12) - 0.5) * 2 * R * 1.1;
      const yb = height(x, z); const onBeach = yb > 0.14 && yb < 0.48;   /* the sand only (the user, 2026-11-18: palms on the sand area only) */   // near sea level: the palms' place (down to the lower sand, no bare holes)
      const sIs = free(x, z, 0, onBeach); if (sIs === null) continue;
      const y = height(x, z), dense = fbm(x * 0.15 + 9, z * 0.15 + 2), sc = 0.55 + hash(i, 14) * 0.4;
      const h13 = hash(i, 13);
      let kind = null, r = 0;
      if (onBeach) { const grove = fbm(x * 0.3 + 4, z * 0.3 + 7);   // palms in loose groves, tufts of grass between
        if (h13 < 0.25 + grove * 0.35) { kind = 'palm'; r = 0.95 * sc * 0.58; } else if (h13 < 0.8) { kind = 'tuft'; r = 0.32; } }   // (palms only on the low beach land: the user, 2026-11-18)
      else if (sIs > 0.9) { }
      else if (dense > 0.64) { if (h13 < 0.55) { kind = 'pine'; r = 0.5 * sc; } }
      else if (dense > 0.47) { if (h13 < 0.38) { kind = 'pine'; r = 0.5 * sc; } else if (h13 < 0.52) { kind = 'bush'; r = 0.45 * sc; } }   // (no round trees: the user, 2026-11-18)
      else if (dense > 0.42) { if (h13 < 0.3) { kind = 'bush'; r = 0.45 * sc; } }
      else if (h13 < 0.035) { kind = 'flowers'; r = 0.6; }
      if (!kind || !fits(x, z, r)) continue;
      take(x, z, r);
      if (kind === 'tuft') tuft(i, x, y, z, sc + 0.3);
      else if (kind === 'palm') palmTree(i, x, y, z, sc * 0.58);   // (smaller palms, then 20% smaller again: the user, 2026-11-18)
      else if (kind === 'pine') pineTree(i, x, y, z, sc);
      else if (kind === 'round') roundTree(i, x, y, z, sc);
      else if (kind === 'bush') bush(i, x, y, z, kind === 'bush' && dense > 0.47 ? sc * 0.9 : sc);
      else patch(i, x, y, z);
    }
    function palms_ok(x, z) { return true; }
    [clumps, cones, trunks, segs, fronds, nuts, bushes, berries, flowers].forEach((m) => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
    // the river's source hidden in a small grove (the user, 2026-11-18): pines in an arc round its upstream end, a few bushes
    { const a = riverPts[0], b = riverPts[1], dl = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / dl, dz = (b[1] - a[1]) / dl;
      const spots = [[-0.9, 0], [-0.7, 1.0], [-0.7, -1.0], [0.1, 1.35], [0.1, -1.35], [-1.7, 0.6], [-1.7, -0.6], [0.9, 1.5], [0.9, -1.5]];
      spots.forEach(([u, v], k) => { const x = a[0] + dx * u - dz * v, z = a[1] + dz * u + dx * v, y = height(x, z);
        if (k < 7) pineTree(9000 + k, x, y, z, 0.78 + hash(k, 77) * 0.25); else bush(9000 + k, x, y, z, 0.9); take(x, z, 0.45); }); }
    // rocks in the shallows
    const rockI = new T.InstancedMesh(new T.DodecahedronGeometry(0.5, 0), toon({ color: '#A7B0BC' }), 40); let rc = 0;
    for (let i = 0; i < 400 && rc < 40; i++) { const t = hash(i, 21) * 6.283, r = R * shapeR(t) * (1.12 + hash(i, 22) * 0.18);
      const x = Math.cos(t) * r, z = Math.sin(t) * r; const s = 0.4 + hash(i, 23) * 0.9;
      if (landH(x, z) > -0.25 || distRiver(x, z) < 3) continue;   // only in the water, never on the sand (the user's screenshot, 2026-11-18)
      M.compose(V.set(x, -0.1, z), Q.setFromEuler(new T.Euler(hash(i, 24), hash(i, 25) * 6, 0)), Sx.set(s, s * 0.7, s)); rockI.setMatrixAt(rc++, M); }
    rockI.count = rc; rockI.castShadow = false; scene.add(rockI);
    // ── cameras for the three distances; labels follow the distance ──
    const views = { river: [new T.Vector3(19, 9, -6), new T.Vector3(10, 1.8, -13.5)], far: [new T.Vector3(0, 62, 52), new T.Vector3(0, 1, 0)], mid: [new T.Vector3(10, 26, 26), new T.Vector3(1, 3, 1)], near: [new T.Vector3(8.5, 15, 13), new T.Vector3(1.5, 3.5, 2)] };
    camera.position.copy(views.far[0]); controls.target.copy(views.far[1]);
    this.fly = null;
    this.go = (k) => { this.fly = { from: camera.position.clone(), to: views[k][0], tf: controls.target.clone(), tt: views[k][1], t: 0 };
      document.querySelectorAll('.d3b').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k))); };
    const tls = Array.from(document.querySelectorAll('.tl3')), ils = Array.from(document.querySelectorAll('.il3'));
    const place = (el, p, show) => { if (!show) { el.style.transform = 'translate(-9999px,0)'; return; }
      const v = p.clone().project(camera); if (v.z > 1) { el.style.transform = 'translate(-9999px,0)'; return; }
      const x = (v.x * 0.5 + 0.5) * host.clientWidth, y = (-v.y * 0.5 + 0.5) * host.clientHeight; el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`; };
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clock = new T.Clock();
    // ── life (the user, 2026-11-18: birds or something): gulls gliding in wide circles, now and then a few wing beats;
    //    butterflies fluttering low over the land ──
    const gullWing = (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.16, 0, 0, 0.14, 0.95, 0.05, -0.02, 0, 0, 0.14, 0.95, 0.05, -0.02, 0.55, 0.04, 0.12], 3)); g.computeVertexNormals(); return g; })();
    const gullMat = new T.MeshLambertMaterial({ color: '#FFFFFF', side: T.DoubleSide }), tipMat = new T.MeshLambertMaterial({ color: '#5F6B78', side: T.DoubleSide });
    const gulls = Array.from({ length: 7 }, (_, k) => { const g = new T.Group();
      const body = new T.Mesh(new T.SphereGeometry(0.12, 8, 6), gullMat); body.scale.set(1, 0.8, 2.4); g.add(body);
      const L = new T.Group(), Rr = new T.Group(); const wl = new T.Mesh(gullWing, gullMat), wr = new T.Mesh(gullWing, gullMat); wr.scale.x = -1; L.add(wl); Rr.add(wr);
      const tl = new T.Mesh(new T.ConeGeometry(0.05, 0.3, 4), tipMat); tl.rotation.z = -Math.PI / 2; tl.position.set(0.95, 0.05, 0); L.add(tl);
      const tr2 = tl.clone(); tr2.position.x = -0.95; tr2.rotation.z = Math.PI / 2; Rr.add(tr2); g.add(L, Rr);
      g.scale.setScalar(0.9 + hash(k, 300) * 0.5); scene.add(g);
      return { g, L, Rr, r: 9 + hash(k, 301) * 16, h: 7 + hash(k, 302) * 6, sp: (0.12 + hash(k, 303) * 0.1) * (k % 3 ? 1 : -1), a0: hash(k, 304) * 6.28, cx: (hash(k, 305) - 0.5) * 10, cz: (hash(k, 306) - 0.5) * 10 }; });
    const bWing = new T.CircleGeometry(0.11, 6); bWing.translate(0.1, 0, 0);
    const bCols = ['#FFD45A', '#FF8FB1', '#FFFFFF', '#8FD3FF'];
    const flies = Array.from({ length: 10 }, (_, k) => { const g = new T.Group(); const m = new T.MeshLambertMaterial({ side: T.DoubleSide, color: bCols[k % 4] });
      const L = new T.Mesh(bWing, m), Rr = new T.Mesh(bWing, m); Rr.scale.x = -1; L.rotation.x = Rr.rotation.x = -Math.PI / 2; const LG = new T.Group(), RG = new T.Group(); LG.add(L); RG.add(Rr); g.add(LG, RG);
      const tt = hash(k, 310) * 6.28, rr = R * (0.25 + hash(k, 311) * 0.5); const x = Math.cos(tt) * rr, z = Math.sin(tt) * rr; scene.add(g);
      return { g, L: LG, Rr: RG, x, z, y: height(x, z) + 0.6, ph: hash(k, 312) * 6.28 }; });
    // ── the far horizon set apart (the user, 2026-11-18): a sky that deepens overhead, a soft haze where sea meets sky,
    //    soft clouds low on the horizon, a gentle vignette round the view ──
    const HAZE = new T.Color('#DCEFF8');
    const skyDome = new T.Mesh(new T.SphereGeometry(300, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 top = vec3(0.38, 0.70, 0.93), mid = vec3(0.62, 0.85, 0.97), haze = vec3(0.86, 0.94, 0.97); vec3 c = mix(haze, mid, smoothstep(0.0, 0.12, h)); c = mix(c, top, smoothstep(0.12, 0.6, h)); gl_FragColor = vec4(c, 1.); }' }));
    skyDome.renderOrder = -1; scene.add(skyDome); scene.background = null; scene.fog = new T.Fog(HAZE, 60, 175);
    const cloudTex = spriteTex((g) => { [[22, 38, 16], [36, 32, 19], [48, 39, 13], [30, 42, 13]].forEach(([x, y, r]) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill(); }); });
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + hash(k, 320) * 0.3, rr = 150 + hash(k, 321) * 40;
      const c = new T.Sprite(new T.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false, opacity: 0.75 })); c.position.set(Math.cos(a) * rr, 6 + hash(k, 322) * 12, Math.sin(a) * rr); c.scale.set(40 + hash(k, 323) * 30, 18 + hash(k, 324) * 8, 1); scene.add(c); }
    const tick = () => {
      if (this.dead) return;
      requestAnimationFrame(tick);
      const dt = clock.getDelta(), t = clock.elapsedTime, d0 = camera.position.distanceTo(controls.target);
      if (!reduce) { waterU.time.value = t; wind.value = t; }
      const tm = reduce ? 0 : t;
      gulls.forEach((b, k) => { const a = b.a0 + tm * b.sp, x = b.cx + Math.cos(a) * b.r, z = b.cz + Math.sin(a) * b.r, y = b.h + Math.sin(tm * 0.5 + k) * 0.6;
        b.g.position.set(x, y, z); b.g.rotation.set(0, -a + (b.sp > 0 ? 0 : Math.PI), (b.sp > 0 ? 0.25 : -0.25));
        const beat = Math.sin(tm * 0.6 + k * 1.7) > 0.85 ? Math.sin(tm * 9) * 0.55 : Math.sin(tm * 1.3 + k) * 0.08 + 0.12;   /* glide, then a few beats */
        b.L.rotation.z = beat; b.Rr.rotation.z = -beat; });
      flies.forEach((f) => { const p = tm * 0.7 + f.ph; f.g.position.set(f.x + Math.sin(p) * 0.9 + Math.sin(p * 2.3) * 0.3, f.y + Math.sin(p * 3.1) * 0.18, f.z + Math.cos(p * 0.8) * 0.9);
        f.g.rotation.y = p; const fl = Math.sin(tm * 18 + f.ph) * 0.9; f.L.rotation.y = fl; f.Rr.rotation.y = -fl; f.g.visible = d0 < 40; });
      if (this.fly) { const f = this.fly; f.t = Math.min(1, f.t + (reduce ? 1 : dt / 1.1)); const e = 1 - Math.pow(1 - f.t, 3);
        camera.position.lerpVectors(f.from, f.to, e); controls.target.lerpVectors(f.tf, f.tt, e); if (f.t >= 1) this.fly = null; }
      controls.update();
      const d = camera.position.distanceTo(controls.target);
      gems.forEach((gm, i) => { gm.visible = d < 52; if (!reduce) { gm.rotation.y = t * 0.8 + i; gm.position.y = gemPos[i].y - 0.85 + Math.sin(t * 2 + i) * 0.07; } });
      sparks.forEach(([sp, gi, k]) => { const tw = reduce ? 0.6 : Math.pow(Math.max(0, Math.sin(t * 1.7 + gi * 2.3)), 6); sp.scale.setScalar((0.15 + tw * 0.75) * k); sp.material.opacity = 0.25 + tw * 0.75; });   // (a twinkle now and then)
      tls.forEach((el, i) => place(el, topicPos[i].clone().add(new T.Vector3(0, 2.2, 0)), d >= 18));
      ils.forEach((el, i) => place(el, gemPos[i], d < 24 && gemPos[i].distanceTo(controls.target) < 5.5));
      renderer.render(scene, camera);
    };
    tick();
  }
  renderVals() {
    return { far: () => this.go && this.go('far'), mid: () => this.go && this.go('mid'), near: () => this.go && this.go('near') };
  }
}
'''

html = f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>البحّار – الجزيرة ثلاثية الأبعاد</title>
<script src="./support.js"></script>
<script src="{THREE_URL}"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;600;700&amp;display=swap">
<style>
body{{margin:0}}
.d3b {{ min-height: 44px; padding: 0 16px; border: 0; border-radius: 999px; background: transparent; color: #12141C; font: 600 14px 'Readex Pro', system-ui, sans-serif; cursor: pointer; }}
.d3b[aria-pressed="true"] {{ background: #263048; color: #FFFFFF; }}
.d3b:active {{ transform: scale(0.97); }}
.d3b:focus-visible {{ outline: none; filter: brightness(0.92); }}
.s3d canvas {{ display: block; width: 100%; height: 100%; touch-action: none; }}
</style>
</helmet>
<div dir="rtl" style="position: relative; width: {W}px; height: {H}px; overflow: hidden; font-family: 'Readex Pro', system-ui, sans-serif; background: #9ED8F2">
  <div style="position: absolute; top: 0; left: 0; right: 0; height: {TOP}px; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 24px; background: rgba(255,255,255,0.92); z-index: 3">
    <span style="display: flex; flex-direction: column; gap: 2px">
      <span style="font-size: 13px; color: #4F5468">الرياضيات · الوحدة 1 · تجربة ثلاثية الأبعاد</span>
      <span style="font-size: 22px; font-weight: 700; color: #12141C">الأعداد والهندسة</span>
    </span>
    <span role="group" aria-label="المسافة" style="display: flex; gap: 4px; padding: 4px; border-radius: 999px; background: #EEF1F6">
      <button type="button" class="d3b" data-k="far" aria-pressed="true" onClick="{{{{ far }}}}">بعيد</button>
      <button type="button" class="d3b" data-k="mid" aria-pressed="false" onClick="{{{{ mid }}}}">متوسط</button>
      <button type="button" class="d3b" data-k="near" aria-pressed="false" onClick="{{{{ near }}}}">قريب</button>
    </span>
  </div>
  <div class="s3d" style="position: absolute; left: 0; right: 0; top: {TOP}px; bottom: 0">
    <canvas aria-label="جزيرة الوحدة الأولى بالأبعاد الثلاثة: اسحب للتدوير وقرّب بإصبعين"></canvas>
    <div style="position: absolute; inset: 0; pointer-events: none; background: radial-gradient(ellipse at 50% 55%, rgba(0,0,0,0) 62%, rgba(20,60,90,0.16) 100%)"></div>
    <div style="position: absolute; inset: 0; pointer-events: none">{labels}</div>
    <span class="s3err" style="position: absolute; left: 16px; right: 16px; bottom: 16px; text-align: center; color: #12141C; font-size: 14px"></span>
  </div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{W},"height":{H}}}}}'>
{JS}
</script>
</body>
</html>
'''
name = 'Sailor3DIsland.dc.html'
open(f'{P}/{name}', 'w').write(html)
print('ok', len(html))
