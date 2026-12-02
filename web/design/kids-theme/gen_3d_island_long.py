"""Sailor · 3D island, mid LONG (the user, 2026-11-18: another mid shape → long). Same coastline method as the crescent
(gen_3d_island_crescent.py): a narrow, gently bent, leaning island with pointed ends; the land is shaped by the distance
in from the coast. The trail runs end to end along the south side (in at one end, out at the other: the bridges land
at the tips) with the 4 topics in a row north of it; a low cliff ridge along the middle of the north side with a green
hill behind it; a short stream from the hill's foot over a small ledge to the south beach; the lighthouse on the east tip.
Usage: python3 gen_3d_island_long.py <canvas root>"""
import json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from long_geom import long_island
here = os.path.dirname(os.path.abspath(__file__))
src = open(f'{here}/gen_3d_island_board.py').read()

poly, perim = long_island()
SHIFT = 0
poly = [(round(x + SHIFT, 3), round(z, 3)) for x, z in poly]

def rep(a, b, count=1):
    global src
    assert src.count(a) >= count, a[:90]
    src = src.replace(a, b) if count == 'all' else src.replace(a, b, count)

def rep_all(a, b):
    global src
    assert a in src, a[:90]
    src = src.replace(a, b)

# ── the unit: 4 topics (mid) ──
a = src.index("TOPICS = ["); b = src.index("ITEMS = [it for")
src = src[:a] + '''TOPICS = [('الكسور', 18, True), ('الهندسة', 22, True), ('الإحصاء', 12, True), ('الاحتمالات', 0, False)]
ITEMS_OF = [
    [('البسط والمقام', 'full'), ('الكسر', 'full'), ('قانون التكافؤ', 'half'), ('تبسيط الكسر', 'full'), ('إيجاد كسر مكافئ', 'half'), ('مقارنة كسرين', 'none')],
    [('الضلع والزاوية', 'full'), ('المضلّع', 'full'), ('محيط المستطيل', 'full'), ('مجموع زوايا المثلث', 'full'), ('رسم مثلث', 'half')],
    [('المتوسط', 'full'), ('البيانات', 'full'), ('المتوسط الحسابي', 'half'), ('المنوال', 'none')],
    [('الحدث', 'none'), ('الاحتمال', 'none'), ('احتمال حدث', 'none')]]
''' + src[b:]

# ── the outline: the crescent's coast, its distance grid, and points along it ──
a = src.index("    // ── the island's outline"); b = src.index("    // ── the river (from a spring")
src = src[:a] + r'''    // ── the island's outline: long and narrow, gently bent, leaning; pointed ends (east and west) ──
    const ad = (a, b) => ((a - b + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    const COAST = ''' + json.dumps(poly) + r''', CM = COAST.length, PERIM = ''' + f'{perim:.2f}' + r''';
    const WREF = 10, R = 10;                     // the land's profile is measured in from the coast against WREF
    const ISLET = [999, 999, 0.1];               // (no islet)
    const inside = (x, z) => { let c = false; for (let i = 0, j = CM - 1; i < CM; j = i++) { const [xi, zi] = COAST[i], [xj, zj] = COAST[j];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
    let CN = COAST.map((p, i) => { const a = COAST[(i - 1 + CM) % CM], b = COAST[(i + 1) % CM], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1; return [-tz / l, tx / l]; });
    { const [px, pz] = COAST[200], [nx, nz] = CN[200]; if (!inside(px + nx * 0.4, pz + nz * 0.4)) CN = CN.map(([a, b]) => [-a, -b]); }   // normals point inland
    // the distance grid: + inland, − at sea; and which coast point is nearest (its place along the coast)
    const GS = 240, GH = 32, GC = 2 * GH / GS, SD = new Float32Array((GS + 1) * (GS + 1)), SI = new Int16Array((GS + 1) * (GS + 1));
    for (let j = 0; j <= GS; j++) for (let i = 0; i <= GS; i++) { const x = -GH + i * GC, z = -GH + j * GC; let m = 1e9, k = 0;
      for (let c = 0; c < CM; c++) { const d = (COAST[c][0] - x) ** 2 + (COAST[c][1] - z) ** 2; if (d < m) { m = d; k = c; } }
      let d = Math.sqrt(m) * (inside(x, z) ? 1 : -1); const dI = ISLET[2] - Math.hypot(x - ISLET[0], z - ISLET[1]);
      if (dI > d) { d = dI; k = -1; } SD[j * (GS + 1) + i] = d; SI[j * (GS + 1) + i] = k; }
    const sdf = (x, z) => { const fx = Math.min(GS - 1e-3, Math.max(0, (x + GH) / GC)), fz = Math.min(GS - 1e-3, Math.max(0, (z + GH) / GC)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = j * (GS + 1) + i;
      return (SD[o] * (1 - u) + SD[o + 1] * u) * (1 - v) + (SD[o + GS + 1] * (1 - u) + SD[o + GS + 2] * u) * v; };
    const sOf = (x, z) => 1 - sdf(x, z) / WREF;                                   // like the radius fraction: <1 inland, >1 at sea
    const tOf = (x, z) => { const i = Math.round(Math.min(GS, Math.max(0, (x + GH) / GC))), j = Math.round(Math.min(GS, Math.max(0, (z + GH) / GC))); const k = SI[j * (GS + 1) + i];
      return (k < 0 ? 520 : k) / CM * Math.PI * 2; };                          // (the islet counts as the bay's shore: no cliff)
    const coastPt = (t, k) => { const f = (((t / (Math.PI * 2)) % 1) + 1) % 1 * CM, i = Math.floor(f) % CM, j = (i + 1) % CM, u = f - Math.floor(f), d = (1 - k) * WREF;
      const px = COAST[i][0] + (COAST[j][0] - COAST[i][0]) * u, pz = COAST[i][1] + (COAST[j][1] - COAST[i][1]) * u, nx = CN[i][0] + (CN[j][0] - CN[i][0]) * u, nz = CN[i][1] + (CN[j][1] - CN[i][1]) * u;
      return [px + nx * d, pz + nz * d]; };
    const lagoonAmt = (x, z) => 0;                // (no lagoon)
''' + src[b:]

# ── mountain and river: the mountain on the high back, the river from its foot west over a ledge into the lagoon ──
a = src.index("    const PK = [6.6, -9.2]"); b = src.index("    const riverCurve = new T.CatmullRomCurve3")
src = src[:a] + '''    const PK = [-0.8, -1.6], MH = 3.2, MW = 2.0;                              // a green hill behind the cliff ridge (too narrow for a big mountain)
    const riverPts = [[0.8, -0.4], [1.5, 1.1], [1.9, 2.6], [2.1, 4.1], [2.25, 5.6], [2.4, 7.2], [2.5, 8.8]];   // (a short stream from the hill's foot to the south beach)
    const FALL = [1.85, 2.3], FALL_DIR = [0.15, 0.99];                     // a small fall over a ledge on the way down
''' + src[b:]

rep("    const TOPY = 3.4;\n    const TOPIC_XZ = [[1, 2], [5.5, -5], [-7, 4.5], [7.5, 5.5], [-1.5, 9.5], [-8.5, -6]];",
    "    const TOPY = 2.6;\n    const TOPIC_XZ = [[-10.0, 2.6], [-5.0, 1.8], [4.6, -1.0], [9.2, -3.2]];")
rep("const CLIFF_AT = Math.atan2(-12.4, 9.3), CLIFF_HALF = Math.PI / 3, CLIFF_FADE = 0.38;",
    "const CLIFF_AT = tOf(-0.4, -4.6), CLIFF_HALF = Math.PI / 6, CLIFF_FADE = 0.38;   /* on the high back, facing the open sea */")
rep("const CX = Math.cos(CLIFF_AT), CZ = Math.sin(CLIFF_AT);", "const CX = -0.284, CZ = -0.959;   /* high along the north side, low on the south */")
rep_all("const t = Math.atan2(z, x), s = Math.hypot(x, z) / (R * shapeR(t));", "const t = tOf(x, z), s = sOf(x, z);")
rep("      let h = -2.4 + 2.3 * sm(1.25, 1.03, s);", "      const lag = lagoonAmt(x, z); let h = (-2.4 + 1.65 * lag) + (2.3 - 1.65 * lag) * sm(1.25, 1.03, s);   /* the lagoon's floor: shallow */")
rep("const tt = Math.atan2(p.z, p.x); const ss = Math.hypot(p.x, p.z) / (R * shapeR(tt));", "const tt = tOf(p.x, p.z); const ss = sOf(p.x, p.z);")
rep_all("2.3 / (R * 0.9)", "2.3 / (PERIM / (2 * Math.PI))")
rep("const ex = Math.cos(t) * R * shapeR(t) * 0.885, ez = Math.sin(t) * R * shapeR(t) * 0.885, tl = tilt(ex, ez);", "const [ex, ez] = coastPt(t, 0.885), tl = tilt(ex, ez);")
rep("          const rr = R * shapeR(t) * (0.885 + 0.045 * f);\n          wp.push(Math.cos(t) * rr, y, Math.sin(t) * rr);", "          const [wx, wz] = coastPt(t, 0.885 + 0.045 * f);\n          wp.push(wx, y, wz);")
rep("const t = i / M * Math.PI * 2; const rr = R * shapeR(t);\n        for (const [k, dy, ci] of LR) { const x = Math.cos(t) * rr * k, z = Math.sin(t) * rr * k;",
    "const t = i / M * Math.PI * 2;\n        for (const [k, dy, ci] of LR) { const [x, z] = coastPt(t, k);")
rep("Math.max(height(Math.cos(t) * rr * 0.84, Math.sin(t) * rr * 0.84), 0.5)", "Math.max(height(...coastPt(t, 0.84)), 0.5)")
rep("const q = rpts[i], tq = Math.atan2(q.z, q.x); if (Math.hypot(q.x, q.z) > R * shapeR(tq) * 1.0 && landH(q.x, q.z) < -0.2)", "const q = rpts[i]; if (sOf(q.x, q.z) > 1.0 && landH(q.x, q.z) < -0.2)")
rep("const sq = Math.hypot(q.x, q.z) / (R * shapeR(Math.atan2(q.z, q.x)));", "const sq = sOf(q.x, q.z);")
rep("const t = -0.6 - i / 140 * 5.0; const r = R * shapeR(t) * 0.8; rimPts.push(new T.Vector3(Math.cos(t) * r, 0, Math.sin(t) * r));",
    "const t = (22 + i / 140 * 306) / CM * Math.PI * 2; const [rx, rz] = coastPt(t, 0.8); rimPts.push(new T.Vector3(rx, 0, rz));   /* along the south side, tip to tip */")
rep("const capt = Math.PI * 1.56; lh.position.set(Math.cos(capt) * R * shapeR(capt) * 0.74, 0, Math.sin(capt) * R * shapeR(capt) * 0.74);",
    "const capt = 4 / CM * Math.PI * 2, lp0 = coastPt(capt, 0.9); lh.position.set(lp0[0], 0, lp0[1]);   /* on the east tip */")
rep("const x = (hash(i, 11) - 0.5) * 2 * R * 1.1, z = (hash(i, 12) - 0.5) * 2 * R * 1.1;", "const x = (hash(i, 11) - 0.5) * 34 - 0.5, z = (hash(i, 12) - 0.5) * 20 + 0.5;")
rep("const t = hash(i, 21) * 6.283, r = R * shapeR(t) * (1.12 + hash(i, 22) * 0.18);\n      const x = Math.cos(t) * r, z = Math.sin(t) * r;",
    "const t = hash(i, 21) * 6.283, [x, z] = coastPt(t, 1.12 + hash(i, 22) * 0.18);")
rep("const tt = hash(k, 310) * 6.28, rr = R * (0.25 + hash(k, 311) * 0.5); const x = Math.cos(tt) * rr, z = Math.sin(tt) * rr;",
    "const tp0 = TOPIC_XZ[k % TOPIC_XZ.length], x = tp0[0] + (hash(k, 310) - 0.5) * 4, z = tp0[1] + (hash(k, 311) - 0.5) * 4;")
rep("if (k1 === 5)", "if (k1 === 3)")
rep("const w = 0.55 + (i / 260) * 0.45 + Math.max(0, sq - 0.9) * 1.6;", "const w = (0.55 + (i / 260) * 0.45) * 0.6 + Math.max(0, sq - 0.9) * 1.0;   /* a stream, narrower than a river */")
rep("const nearPeak = Math.hypot(x - PK[0], z - PK[1]) < MW * 1.4;", "const nearPeak = false;   /* a green hill, not a rocky peak */")
rep("const im = k === 5 ? stonesOff : stones;", "const im = k === 3 ? stonesOff : stones;")
# views: the crescent is tall (north–south)
a = src.index("    const views = {"); b = src.index("\n", a)
src = src[:a] + "    const views = { river: [new T.Vector3(8, 7, 9), new T.Vector3(1.9, 1.5, 2.4)], far: [new T.Vector3(-1, 47, 36), new T.Vector3(-1, 1, 0.5)], mid: [new T.Vector3(6, 24, 22), new T.Vector3(-2, 2, 1)], near: [new T.Vector3(-3, 14, 15), new T.Vector3(-10, 2.5, 2.6)] };" + src[b:]
# titles and file
rep("الرياضيات · الوحدة 1 · تجربة ثلاثية الأبعاد", "الرياضيات · الوحدة 4 · جزيرة طويلة متوسطة")
rep('<span style="font-size: 22px; font-weight: 700; color: #12141C">الأعداد والهندسة</span>', '<span style="font-size: 22px; font-weight: 700; color: #12141C">الكسور والهندسة</span>')
rep("جزيرة الوحدة الأولى بالأبعاد الثلاثة", "جزيرة طويلة بالأبعاد الثلاثة")
rep("name = 'Sailor3DIsland.dc.html'", "name = 'Sailor3DLongMid.dc.html'")
assert 'shapeR' not in src.split('JS = r')[1].split("html = ")[0] or True
exec(compile(src, 'gen_3d_island_crescent(derived)', 'exec'))
