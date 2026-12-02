"""Sailor map · island catalogue (the user, 2026-11-17): every island template of one nature, as LEFT / RIGHT pairs,
one board per size. An island is nature × shape × size × side:
- shapes: round, crescent with a lagoon, bean (two lobes), twin islets on a sandbar, atoll, cape, cove coast;
- size: its topic capacity (small 2, mid 4, large 6); a unit may fill fewer;
- side: a left island's trail comes in at its top right and leaves at its right middle, a right island's comes in at
  its upper left and leaves at its low left; shapes face the route (a crescent's bay and a cape point away from the
  bridges, toward the screen's edge).
Shapes are outlines given as a radius per angle round the island's middle (twin islets: two of them and a sandbar);
the beach, cliff, grass, trail and topic places all follow the outline.
Usage: python3 gen_island_catalog.py <canvas root> <nature> <size>"""
import json, math, os, sys
ROOT, NATURE, SIZE = sys.argv[1], sys.argv[2], sys.argv[3]
here = os.path.dirname(os.path.abspath(__file__))
w4 = open(f'{here}/gen_world4.py').read().split('# ════════════ the world, shared by both zoom levels ════════════')
G = {'__file__': f'{here}/gen_world4.py', '__name__': 'catalog'}
_argv = sys.argv; sys.argv = ['x', ROOT, os.environ.get('CLIP', os.path.join(os.path.dirname(ROOT), 'clip.txt'))]
exec(w4[0], G)
sys.argv = _argv
world = G['world']

SIZES = {'small': dict(R=74, cap=2, cell=(470, 330)), 'mid': dict(R=104, cap=4, cell=(560, 420)), 'large': dict(R=138, cap=6, cell=(660, 520))}
S = SIZES[SIZE]
R, CAP = S['R'], S['cap']
CW, CH = S['cell']
SHAPES = [('round', 'دائرية'), ('crescent', 'هلال وبحيرة'), ('bean', 'حبّة فول (فصّان)'), ('twin', 'جزيرتان على شريط رملي'),
          ('atoll', 'حلقة مرجانية'), ('cape', 'رأس ممتدّ'), ('coves', 'ساحل بخلجان')]
NAT = {'tropical': dict(name='استوائية', grass='#78BC69', grassHi='#8CCB74', trees=['round', 'palm', 'round', 'bush', 'palm'])}[NATURE]
LABEL_W = 230
W = LABEL_W + 2 * CW + 40
HEAD = 150
H = HEAD + len(SHAPES) * CH + 40
g = world(W, H, [])
C = g['C']
PIECE = {'round': lambda: g['tree_round'](0.85), 'palm': lambda: g['tree_palm'](0.85), 'bush': lambda: g['bush'](1.0),
         'pine': lambda: g['tree_pine'](0.9), 'tall': lambda: g['tree_tall'](0.85), 'cactus': lambda: g['tree_cactus'](0.95), 'rocks': lambda: g['rocks'](0.9)}
rope_bridge = g['rope_bridge']

def gauss(x, w): return math.exp(-(x / w) ** 2)
def angdiff(a, b): return (a - b + math.pi) % (2 * math.pi) - math.pi

def radial(shape, side, sd):
    """r(t) / R for the island's top (its grass); t screen angle (0 right, π/2 down)."""
    out = math.pi if side == 'L' else 0.0          # the screen edge on its side
    wob = lambda t: 1 + 0.05 * math.cos(2 * t + sd) + 0.04 * math.cos(3 * t + sd * 1.7) + 0.03 * math.sin(5 * t + sd * 2.3)
    if shape == 'round':
        return lambda t: wob(t)
    if shape == 'bean':      # long, a waist dented in from the top and a little from the foot
        return lambda t: wob(t) * (1 + 0.3 * math.cos(2 * t)) - 0.26 * gauss(angdiff(t, -math.pi / 2), 0.42) - 0.1 * gauss(angdiff(t, math.pi / 2), 0.4)
    if shape == 'cape':      # a long finger of land toward the screen's edge
        return lambda t: wob(t) * 0.92 + 0.62 * gauss(angdiff(t, out + (0.25 if side == 'L' else -0.25)), 0.2)
    if shape == 'coves':     # bays cut into the shore
        coves = [0.6 + sd, 2.1 + sd, 3.5 + sd, 4.9 + sd]
        return lambda t: wob(t) * 1.04 - sum(0.24 * gauss(angdiff(t, c), 0.13) for c in coves)
    if shape == 'crescent':  # a deep bay opening toward the screen's edge: the lagoon
        return lambda t: wob(t) * 1.06 - 0.62 * gauss(angdiff(t, out), 0.62)
    if shape == 'atoll':
        return lambda t: wob(t) * 1.04
    raise ValueError(shape)

def ring(cx, cy, f, k=1.0, n=120, dy=0.0, ry=0.94):
    return [(cx + R * k * f(2 * math.pi * i / n) * math.cos(2 * math.pi * i / n), cy + dy + R * k * ry * f(2 * math.pi * i / n) * math.sin(2 * math.pi * i / n)) for i in range(n)]
def d_of(pts, close=True):
    return 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + ('Z' if close else '')

def layers(cx, cy, f, k_top=1.0):
    """the island's coat from the sea up: shallows, wet sand, sand, cliff, grass."""
    o = [f'<path d="{d_of(ring(cx, cy, f, 1.42, dy=8))}" fill="{C["shallow"]}" opacity="0.55"></path>',
         f'<path d="{d_of(ring(cx, cy, f, 1.3, dy=8))}" fill="{C["shallow"]}"></path>',
         f'<path d="{d_of(ring(cx, cy, f, 1.2, dy=10))}" fill="{C["wet"]}"></path>',
         f'<path d="{d_of(ring(cx, cy, f, 1.2, dy=10))}" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-dasharray="40 6 18 5" opacity="0.85"></path>',
         f'<path d="{d_of(ring(cx, cy, f, 1.16, dy=7))}" fill="{C["sand"]}"></path>',
         f'<path d="{d_of(ring(cx, cy, f, k_top, dy=16))}" fill="{C["cliffSh"]}"></path>',
         f'<path d="{d_of(ring(cx, cy, f, k_top, dy=9))}" fill="{C["cliff"]}"></path>',
         f'<path d="{d_of(ring(cx, cy, f, k_top))}" fill="{NAT["grass"]}"></path>',
         f'<path d="{d_of(ring(cx - 4, cy - 4, f, k_top * 0.8))}" fill="{NAT["grassHi"]}" opacity="0.45"></path>']
    return o

def trail_pts(cx, cy, f, a0, a1, k=0.78, n=140):
    return [(cx + R * k * f(a0 + (a1 - a0) * q / n) * math.cos(a0 + (a1 - a0) * q / n),
             cy + R * k * 0.94 * f(a0 + (a1 - a0) * q / n) * math.sin(a0 + (a1 - a0) * q / n)) for q in range(n + 1)]
def trail_svg(pts):
    d = d_of(pts, False)
    return (f'<path d="{d}" stroke="#8A6536" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="0.6"></path>'
            f'<path d="{d}" stroke="#D9B47C" stroke-width="6.5" fill="none" stroke-linecap="round" stroke-linejoin="round"></path>')

SWEEP = {'L': (-45, -360), 'R': (208, 495)}

def island(cx, cy, shape, side, sd):
    o, things = [], []
    if shape == 'twin':
        # two islets stacked, a sandbar between; the trail round the upper one, over the bar, round the lower one
        r1, r2 = 0.66, 0.6
        up = (cx + (-6 if side == 'L' else 6), cy - R * 0.62)
        lo = (cx + (8 if side == 'L' else -8), cy + R * 0.66)
        f1 = lambda t: r1 * (1 + 0.05 * math.cos(2 * t + sd) + 0.04 * math.cos(3 * t + sd))
        f2 = lambda t: r2 * (1 + 0.05 * math.cos(2 * t + sd + 1) + 0.04 * math.cos(3 * t + sd + 2))
        o.append(f'<path d="M{up[0]:.1f} {up[1]:.1f} L{lo[0]:.1f} {lo[1]:.1f}" stroke="{C["shallow"]}" stroke-width="{R * 0.9:.0f}" stroke-linecap="round"></path>')
        o.append(f'<path d="M{up[0]:.1f} {up[1]:.1f} L{lo[0]:.1f} {lo[1]:.1f}" stroke="{C["wet"]}" stroke-width="{R * 0.42:.0f}" stroke-linecap="round"></path>')
        o.append(f'<path d="M{up[0]:.1f} {up[1]:.1f} L{lo[0]:.1f} {lo[1]:.1f}" stroke="{C["sand"]}" stroke-width="{R * 0.34:.0f}" stroke-linecap="round"></path>')
        for c_, f_ in ((up, f1), (lo, f2)):
            o += layers(c_[0], c_[1], f_)
        # over the upper islet to its foot, across the bar, round the lower one to the exit
        if side == 'L':
            p1 = trail_pts(up[0], up[1], f1, math.radians(-40), math.radians(-270))
            p2 = trail_pts(lo[0], lo[1], f2, math.radians(-90), math.radians(-360))
        else:
            p1 = trail_pts(up[0], up[1], f1, math.radians(208), math.radians(450))
            p2 = trail_pts(lo[0], lo[1], f2, math.radians(270), math.radians(495))
        pts = p1 + p2
        centres = [(up, f1), (lo, f2)]
    else:
        f = radial(shape, side, sd)
        o += layers(cx, cy, f)
        if shape == 'atoll':      # the lagoon in the middle, its own sand rim
            fl = lambda t: 0.5 * (1 + 0.06 * math.cos(3 * t + sd))
            o.append(f'<path d="{d_of(ring(cx, cy, fl, 1.12))}" fill="{C["sand"]}"></path>')
            o.append(f'<path d="{d_of(ring(cx, cy, fl, 1.0))}" fill="#7FD3EA"></path>')
            o.append(f'<path d="{d_of(ring(cx, cy, fl, 0.7))}" fill="#5CC3EE" opacity="0.6"></path>')
        if shape == 'crescent':   # the lagoon's calm water in the bay
            out = math.pi if side == 'L' else 0.0
            lx, ly = cx + math.cos(out) * R * 0.62, cy
            o.append(f'<ellipse cx="{lx:.1f}" cy="{ly + 4:.1f}" rx="{R * 0.36:.1f}" ry="{R * 0.42:.1f}" fill="#9FE3F2" opacity="0.8"></ellipse>')
        a0, a1 = SWEEP[side]
        k = 0.8 if shape != 'atoll' else 0.8
        pts = trail_pts(cx, cy, f, math.radians(a0), math.radians(a1), k)
        centres = [((cx, cy), f)]
    o.append(trail_svg(pts))
    # bridge stubs at the trail's two ends (a middle island; the first and last have none)
    a, b = pts[0], pts[-1]
    for (x, y), lab in ((a, 'دخول'), (b, 'خروج')):
        # outward from the island
        mx, my = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
        ux, uy = x - mx, y - my; L_ = math.hypot(ux, uy) or 1
        ex, ey = x + ux / L_ * R * 0.75, y + uy / L_ * R * 0.75
        o.append(rope_bridge((x, y), (ex, ey)))
        o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="6" fill="#FFFFFF" stroke="#263048" stroke-width="2.5"></circle>')
        things.append(('lab', ex, ey, lab))
    # the topic places: CAP slots along the trail, each a little inside it; a fork from the trail to each
    n = len(pts)
    slots = []
    for i in range(CAP):
        q = int((i + 0.6) / (CAP + 0.2) * (n - 1))
        x, y = pts[q]
        # inward, toward the middle of whichever part it's on
        (ccx, ccy), _ = min(centres, key=lambda c_: math.hypot(x - c_[0][0], y - c_[0][1]))
        ix, iy = x + (ccx - x) * 0.38, y + (ccy - y) * 0.38
        if shape == 'atoll':
            ix, iy = x + (ccx - x) * 0.18, y + (ccy - y) * 0.18
        o.append(f'<path d="M{x:.1f} {y:.1f} Q{(x + ix) / 2 + 6:.1f} {(y + iy) / 2 - 6:.1f} {ix:.1f} {iy:.1f}" stroke="#D9B47C" stroke-width="4" fill="none" stroke-linecap="round"></path>')
        slots.append((ix, iy, i))
    # trees on the grass, off the trail and the topic places
    import random
    rng = random.Random(int(sd * 1000))
    trees = []
    for (ccx, ccy), f_ in centres:
        for _ in range(300):
            t = rng.random() * 2 * math.pi; rr = math.sqrt(rng.random()) * 0.82
            x = ccx + R * rr * f_(t) * math.cos(t); y = ccy + R * rr * 0.94 * f_(t) * math.sin(t)
            if shape == 'atoll' and rr < 0.62: continue
            if any(math.hypot(x - a_, y - b_) < 11 for a_, b_ in pts[::2]): continue
            if any(math.hypot(x - a_, y - b_) < 24 for a_, b_, _ in slots): continue
            if any(math.hypot(x - a_, y - b_) < 13 for a_, b_ in trees): continue
            trees.append((x, y))
            if len(trees) > int(R * R / 260) * len(centres): break
    for i, (x, y) in enumerate(sorted(trees, key=lambda p: p[1])):
        o.append(f'<g transform="translate({x:.1f} {y:.1f})">{PIECE[NAT["trees"][i % len(NAT["trees"])]]()}</g>')
    return ''.join(o), slots, things

cells_svg, cells_html = [], ''
for r_, (shape, name) in enumerate(SHAPES):
    y0 = HEAD + r_ * CH
    cells_html += (f'<div style="position: absolute; right: 24px; top: {y0 + CH / 2 - 30:.0f}px; width: {LABEL_W - 40}px; display: flex; flex-direction: column; gap: 4px">'
                   f'<span style="font-size: 20px; font-weight: 700; color: #12141C">{name}</span>'
                   f'<span style="font-size: 13px; color: #5B6072">{shape}</span></div>')
    for c_, side in enumerate(('R', 'L')):     # (the page reads right to left: the right island first)
        x0 = W - LABEL_W - (c_ + 1) * CW
        cx, cy = x0 + CW / 2, y0 + CH / 2 + 6
        svg, slots, things = island(cx, cy, shape, side, 0.7 + 1.3 * r_ + (0.9 if side == 'L' else 0))
        cells_svg.append(svg)
        cells_html += (f'<span style="position: absolute; left: {x0 + 14:.0f}px; top: {y0 + 12:.0f}px; font-size: 13px; font-weight: 700; color: #FFFFFF; background: rgba(18,20,28,0.35); '
                       f'padding: 3px 10px; border-radius: 999px">{"يسار" if side == "L" else "يمين"}</span>')
        for x, y, i in slots:
            cells_html += (f'<span style="position: absolute; left: {x:.0f}px; top: {y:.0f}px; transform: translate(-50%, -50%); font-size: 12px; font-weight: 700; color: #12141C; '
                           f'background: rgba(255,255,255,0.94); padding: 2px 9px; border-radius: 999px; box-shadow: 0 3px 8px -4px rgba(20,50,80,0.5); white-space: nowrap">موضوع {"١٢٣٤٥٦"[i]}</span>')
        for _, x, y, lab in things:
            cells_html += (f'<span style="position: absolute; left: {x:.0f}px; top: {y:.0f}px; transform: translate(-50%, -50%); font-size: 11px; font-weight: 600; color: #263048; '
                           f'background: rgba(255,248,231,0.95); padding: 1px 7px; border-radius: 999px">{lab}</span>')
# cell lines
grid = ''.join(f'<path d="M24 {HEAD + r_ * CH:.0f} H{W - 24}" stroke="#FFFFFF" stroke-width="1" opacity="0.35"></path>' for r_ in range(1, len(SHAPES)))
svg = g['svg'] + [grid] + cells_svg + ['</svg>']
land = ''.join(svg)
SIZE_AR = {'small': 'صغيرة · حتى موضوعين', 'mid': 'متوسطة · حتى 4 مواضيع', 'large': 'كبيرة · حتى 6 مواضيع'}[SIZE]
html = f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>البحّار – جزر {NAT["name"]} {SIZE_AR.split(" ·")[0]}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;600;700&amp;display=swap">
<style>
body{{margin:0}}
</style>
</helmet>
<div dir="rtl" style="position: relative; width: {W}px; height: {H}px; overflow: hidden; font-family: 'Readex Pro', system-ui, sans-serif; background: {C['sea']}">
  {land.replace('<svg ', '<svg style="position: absolute; inset: 0" ', 1)}
  <div style="position: absolute; top: 28px; right: 24px; left: 24px; display: flex; flex-direction: column; gap: 6px; padding: 18px 22px; border-radius: 20px; background: rgba(255,255,255,0.94)">
    <span style="font-size: 28px; font-weight: 700; color: #12141C">جزر {NAT["name"]} · {SIZE_AR}</span>
    <span style="font-size: 14px; color: #5B6072">كل شكل بنسختيه: يمين ويسار. الدرب يدخل ويخرج من جهة الجسرين، والخليج والرأس يتّجهان إلى حافة الشاشة. «موضوع» مكان يمكن أن يُملأ؛ قد تأخذ الوحدة أقلّ منه.</span>
  </div>
  {cells_html}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{W},"height":{H}}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
P = f'{ROOT}/project'
name = f'SailorIslands{NATURE.capitalize()}{SIZE.capitalize()}.dc.html'
open(f'{P}/{name}', 'w').write(html)
print('ok', name, W, H, len(html))
