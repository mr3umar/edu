"""Sailor · 3D island, large teardrop (the user, 2026-11-18: another shape, large size, same nature).
Built from gen_3d_island_board.py (the large cove island) by swapping only the shape-dependent parts, so every rule in
docs/sailor-3d-island.md stays shared. A teardrop has no bay (every coast point is seen from its middle), so the
centre method of the base works: the outline is a radius per direction. Round at the south end, where the trail comes
in (bridges land there); narrowing to a pointed PROW in the north, which carries the cliff, with the mountain behind
it and the lighthouse on it; the land is high at the prow and low at the round end. 6 topics (large).
Usage: python3 gen_3d_island_teardrop.py <canvas root>"""
import os
here = os.path.dirname(os.path.abspath(__file__))
src = open(f'{here}/gen_3d_island_board.py').read()

def rep(a, b):
    global src
    assert a in src, a[:90]
    src = src.replace(a, b, 1)

# ── the outline: round body, a pointed prow to the north ──
a = src.index("    const shapeR = (t) => {"); b = src.index("    const R = 17;")
src = src[:a] + '''    const TIP = -Math.PI / 2 + 0.18 + 1.09;                                    // the prow points east (a little north), seen side-on from the far view
    const shapeR = (t) => {
      let r = 1 + 0.05 * Math.cos(2 * t + 0.4) + 0.03 * Math.sin(3 * t + 1.1) + 0.03 * Math.sin(5 * t + 0.3);
      r += 0.62 * Math.exp(-Math.abs(ad(t, TIP)) / 0.36);                      // the pointed prow
      r -= 0.10 * Math.exp(-((ad(t, TIP + Math.PI) / 0.5) ** 2));             // a soft flat at the round end (the way in)
      return r;
    };
''' + src[b:]
rep("    const R = 17;", "    const R = 13.5;")

# ── mountain behind the prow; the river from its foot south-west, over a ledge, out to the west beach ──
a = src.index("    const PK = [6.6, -9.2]"); b = src.index("    const riverCurve = new T.CatmullRomCurve3")
src = src[:a] + '''    const PK = [9.35, -2.62], MH = 8.0, MW = 3.3;                               // the mountain, behind the prow
    const riverPts = [[6.3, -3.95], [5.2, -4.3], [4.0, -4.75], [2.9, -5.2], [1.9, -5.6], [1.0, -6.0]];   /* (into the lake: the user, 2026-11-18) */
    const FALL = [3.6, -4.9], FALL_DIR = [-0.93, -0.36];
    const LAKE = [1.0, -6.0], LAKE_R = 2.6;                                     // the river ends in a lake (the user, 2026-11-18)                     // the fall over a ledge on the way down
''' + src[b:]
rep("const TOPIC_XZ = [[1, 2], [5.5, -5], [-7, 4.5], [7.5, 5.5], [-1.5, 9.5], [-8.5, -6]];",
    "const TOPIC_XZ = [[-0.42, 1.35], [6.55, 3.91], [-6.53, -2.8], [-2.78, 7.65], [-6.67, 2.35], [7.0, -9.29]];")
rep("const CLIFF_AT = Math.atan2(-12.4, 9.3), CLIFF_HALF = Math.PI / 3, CLIFF_FADE = 0.38;",
    "const CLIFF_AT = TIP, CLIFF_HALF = Math.PI / 4, CLIFF_FADE = 0.38;   /* the cliff is the prow */")
# the trail: round the rim, its way in and out at the round south end
rep("const t = -0.6 - i / 140 * 5.0;", "const t = (Math.PI / 2 - 0.5 + 1.09) - i / 140 * 5.28;")
# plants: the island reaches further north
rep("const x = (hash(i, 11) - 0.5) * 2 * R * 1.1, z = (hash(i, 12) - 0.5) * 2 * R * 1.1;", "const x = (hash(i, 11) - 0.5) * 44 + 3, z = (hash(i, 12) - 0.5) * 34 - 1;")
a = src.index("    const views = {"); b = src.index("\n", a)
src = src[:a] + "    const views = { river: [new T.Vector3(-4.17, 9, 4.65), new T.Vector3(1.83, 2, -5.35)], far: [new T.Vector3(3, 64, 46), new T.Vector3(3, 1, 0)], mid: [new T.Vector3(14, 28, 24), new T.Vector3(3, 3, 1)], near: [new T.Vector3(7.08, 15, 12.35), new T.Vector3(-0.42, 3.5, 1.35)] };" + src[b:]
rep("الرياضيات · الوحدة 1 · تجربة ثلاثية الأبعاد", "الرياضيات · الوحدة 3 · جزيرة قطرة كبيرة")
rep("جزيرة الوحدة الأولى بالأبعاد الثلاثة", "جزيرة على شكل قطرة بالأبعاد الثلاثة")
# the lake: a round basin below the water's level, the land around it a beach; the river's ribbon stops at its shore
rep("      h += 1.35 * sm(0.28, -0.28, along) * sm(4.6, 3.0, dW);\n      return h;",
    "      h += 1.35 * sm(0.28, -0.28, along) * sm(4.6, 3.0, dW);\n      { const dL = Math.hypot(x - LAKE[0], z - LAKE[1]), w = sm(LAKE_R + 3.4, LAKE_R - 0.6, dL); h = h * (1 - w) + -0.7 * w; }   /* the lake's basin */\n      return h;")
rep("if (Math.hypot(q.x, q.z) > R * shapeR(tq) * 1.0 && landH(q.x, q.z) < -0.2)", "if (landH(q.x, q.z) < -0.1)")
rep("const sIs = free(x, z, 0, onBeach); if (sIs === null) continue;", "const sIs = free(x, z, 0, onBeach); if (sIs === null || yb < 0.12) continue;   /* (nothing in the lake) */")
# the mountain has two tops (the user, 2026-11-18): a second, lower peak beside the first, a saddle between them
rep("const PK = [9.35, -2.62], MH = 8.0, MW = 3.3;", "const PK = [9.35, -2.62], MH = 8.0, MW = 3.3, PK2 = [11.3, -0.4], MH2 = 5.9, MW2 = 2.5;   /* two tops */")
rep("      h += MH * Math.exp(-Math.pow(dm / MW, 1.55)) * (0.88 + 0.24 * fbm(x * 0.6, z * 0.6)) * sm(0.97, 0.8, s);",
    "      { const pk1 = MH * Math.exp(-Math.pow(dm / MW, 1.55)), pk2 = MH2 * Math.exp(-Math.pow(Math.hypot(x - PK2[0], z - PK2[1]) / MW2, 1.55));\n        h += Math.max(pk1, pk2) * (0.88 + 0.24 * fbm(x * 0.6, z * 0.6)) * sm(0.97, 0.8, s); }   /* the higher of the two at each point: two tops, a saddle between */")
rep("const nearPeak = Math.hypot(x - PK[0], z - PK[1]) < MW * 1.4;", "const nearPeak = Math.hypot(x - PK[0], z - PK[1]) < MW * 1.4 || Math.hypot(x - PK2[0], z - PK2[1]) < MW2 * 1.4;")
rep("if (y > TOPY + MH - 1.2) rk.lerp(C('#FFFFFF'), Math.min(1, (y - (TOPY + MH - 1.2)) / 0.6) * 0.9);", "if (y > TOPY + MH2 - 0.6) rk.lerp(C('#FFFFFF'), Math.min(1, (y - (TOPY + MH2 - 0.6)) / 0.8) * 0.9);   /* snow on both tops */")
rep("if (Math.hypot(x - PK[0], z - PK[1]) < MW * 1.55) return null;", "if (Math.hypot(x - PK[0], z - PK[1]) < MW * 1.55 || Math.hypot(x - PK2[0], z - PK2[1]) < MW2 * 1.55) return null;")
rep("const capt = Math.PI * 1.56;", "const capt = TIP;   /* the lighthouse on the prow */")
rep("name = 'Sailor3DIsland.dc.html'", "name = 'Sailor3DTeardropLarge.dc.html'")
exec(compile(src, 'gen_3d_island_teardrop(derived)', 'exec'))
