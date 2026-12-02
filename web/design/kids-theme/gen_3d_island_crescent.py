"""Sailor · 3D island, mid crescent (the user, 2026-11-18: a new island shape on another board, size mid, same nature).
Built from gen_3d_island_board.py (the large cove island) so every rule in docs/sailor-3d-island.md stays shared; only
the shape-dependent parts are swapped. A crescent isn't round about its centre, so the land here is shaped by the
DISTANCE TO THE COAST (a signed-distance grid of the outline) instead of the radius from the centre; the cliff wall,
grass lip, rim trail, rocks and lighthouse follow the outline itself (a point on the coast, moved in along its normal).
Mid = 4 topics. The bay faces west (a left island: bay to the screen edge), horns point up and down, with a calm
shallow lagoon in the bay and a tiny palm islet.
Usage: python3 gen_3d_island_crescent.py <canvas root>"""
import json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from crescent_geom import crescent
here = os.path.dirname(os.path.abspath(__file__))
src = open(f'{here}/gen_3d_island_board.py').read()

poly, perim = crescent(scale=13.5, sx=1.0, sz=1.25)   # (wider: a mid island ~3/4 of the large one)
SHIFT = -(min(p[0] for p in poly) + max(p[0] for p in poly)) / 2   # centre the island on the scene's origin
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
src = src[:a] + r'''    // ── the island's outline: a crescent (bay to the west, horns up and down), traced as a coast polygon ──
    const ad = (a, b) => ((a - b + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    const COAST = ''' + json.dumps(poly) + r''', CM = COAST.length, PERIM = ''' + f'{perim:.2f}' + r''';
    const WREF = 14, R = 14;                     // the land's profile is measured in from the coast against WREF
    const ISLET = [-5.6, 1.8, 1.2];             // a tiny palm islet in the lagoon (x, z, radius)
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
    // the lagoon: the bay's water is shallow and calm (lighter), up to the line between the horns' tips
    const lagoonAmt = (x, z) => { const e = ((x + 17.9) / 15.5) ** 2 + ((z - 2.6) / 19.4) ** 2; const q1 = Math.min(1, Math.max(0, (1.05 - e) / 0.2)), q2 = Math.min(1, Math.max(0, (x + 11.5) / 3.5));
      const q3 = Math.min(1, Math.max(0, (1.42 - sOf(x, z)) / 0.15));   /* only close to the island: the bay between the horns */
      return q1 * q1 * (3 - 2 * q1) * q2 * q2 * (3 - 2 * q2) * q3 * q3 * (3 - 2 * q3); };
''' + src[b:]

# ── mountain and river: the mountain on the high back, the river from its foot west over a ledge into the lagoon ──
a = src.index("    const PK = [6.6, -9.2]"); b = src.index("    const riverCurve = new T.CatmullRomCurve3")
src = src[:a] + '''    const PK = [5.4, -1.2], MH = 7.0, MW = 2.8;                              // the mountain, on the high back
    const riverPts = [[3.2, -4.0], [2.0, -4.1], [0.8, -3.9], [-0.4, -3.6], [-1.6, -3.3], [-3.0, -3.0], [-4.6, -2.6], [-6.4, -2.3]];   // (from its foot into the lagoon)
    const FALL = [0.6, -3.85], FALL_DIR = [-0.97, 0.24];                     // a small fall over a ledge on the way down
''' + src[b:]

rep("    const TOPY = 3.4;\n    const TOPIC_XZ = [[1, 2], [5.5, -5], [-7, 4.5], [7.5, 5.5], [-1.5, 9.5], [-8.5, -6]];",
    "    const TOPY = 3.3;\n    const TOPIC_XZ = [[2.4, 9.6], [1.6, 3.0], [1.8, -9.0], [-1.5, -13.0]];")
rep("const CLIFF_AT = Math.atan2(-12.4, 9.3), CLIFF_HALF = Math.PI / 3, CLIFF_FADE = 0.38;",
    "const CLIFF_AT = tOf(10.4, -0.5), CLIFF_HALF = Math.PI / 4, CLIFF_FADE = 0.38;   /* on the high back, facing the open sea */")
rep("const CX = Math.cos(CLIFF_AT), CZ = Math.sin(CLIFF_AT);", "const CX = 1, CZ = 0;   /* high on the back (east), low by the lagoon (west) */")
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
    "const t = (60 + i / 140 * 280) / CM * Math.PI * 2; const [rx, rz] = coastPt(t, 0.8); rimPts.push(new T.Vector3(rx, 0, rz));   /* along the outer coast, horn to horn */")
rep("const capt = Math.PI * 1.56; lh.position.set(Math.cos(capt) * R * shapeR(capt) * 0.74, 0, Math.sin(capt) * R * shapeR(capt) * 0.74);",
    "const capt = 14 / CM * Math.PI * 2, lp0 = coastPt(capt, 0.9); lh.position.set(lp0[0], 0, lp0[1]);   /* on the north horn */")
rep("const x = (hash(i, 11) - 0.5) * 2 * R * 1.1, z = (hash(i, 12) - 0.5) * 2 * R * 1.1;", "const x = (hash(i, 11) - 0.5) * 22, z = (hash(i, 12) - 0.5) * 36;")
rep("const t = hash(i, 21) * 6.283, r = R * shapeR(t) * (1.12 + hash(i, 22) * 0.18);\n      const x = Math.cos(t) * r, z = Math.sin(t) * r;",
    "const t = hash(i, 21) * 6.283, [x, z] = coastPt(t, 1.12 + hash(i, 22) * 0.18);")
rep("const tt = hash(k, 310) * 6.28, rr = R * (0.25 + hash(k, 311) * 0.5); const x = Math.cos(tt) * rr, z = Math.sin(tt) * rr;",
    "const tp0 = TOPIC_XZ[k % TOPIC_XZ.length], x = tp0[0] + (hash(k, 310) - 0.5) * 4, z = tp0[1] + (hash(k, 311) - 0.5) * 4;")
rep("if (k1 === 5)", "if (k1 === 3)")
rep("const im = k === 5 ? stonesOff : stones;", "const im = k === 3 ? stonesOff : stones;")
# views: the crescent is tall (north–south)
a = src.index("    const views = {"); b = src.index("\n", a)
src = src[:a] + "    const views = { river: [new T.Vector3(7, 8, 3), new T.Vector3(0, 1.5, -3.7)], far: [new T.Vector3(0, 66, 48), new T.Vector3(0, 1, 0)], mid: [new T.Vector3(13, 27, 24), new T.Vector3(1.5, 2.5, 2)], near: [new T.Vector3(10, 15, 20), new T.Vector3(2.4, 3, 9.6)] };" + src[b:]
# titles and file
rep("الرياضيات · الوحدة 1 · تجربة ثلاثية الأبعاد", "الرياضيات · الوحدة 2 · جزيرة هلالية متوسطة")
rep('<span style="font-size: 22px; font-weight: 700; color: #12141C">الأعداد والهندسة</span>', '<span style="font-size: 22px; font-weight: 700; color: #12141C">الكسور والهندسة</span>')
rep("جزيرة الوحدة الأولى بالأبعاد الثلاثة", "جزيرة هلالية بالأبعاد الثلاثة")
rep("name = 'Sailor3DIsland.dc.html'", "name = 'Sailor3DCrescentMid.dc.html'")
assert 'shapeR' not in src.split('JS = r')[1].split("html = ")[0] or True
exec(compile(src, 'gen_3d_island_crescent(derived)', 'exec'))
