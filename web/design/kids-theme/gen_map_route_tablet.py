"""Sailor map · zoom in, the route layout (the user, 2026-11-17), tablet (834 × 1194): one subject's section islands in
two columns, left and right in turn, and one trail from a start point to an end point running round each island's beach:
- a left island: in at its top right, up and round over the top, down its left side, along its foot, out at its right middle;
- a bridge across to the right island's left side; there: up and round over the top, down its right side, along its foot,
  out at its low left; a bridge down to the next left island's top right; and so on.
Topics are stops along the trail on their island (in reading order along it); a section not started is the unfinished
chart (parchment, pencil coast, pencilled trees) and its trail a pencil line.
Usage: python3 gen_map_route_tablet.py <canvas root> <clip file>"""
import json, math, sys, os
ROOT, CLIPF = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
w4 = open(f'{here}/gen_world4.py').read().split('# ════════════ the world, shared by both zoom levels ════════════')
head, rest = w4[0], w4[1]
G = {'__file__': f'{here}/gen_world4.py', '__name__': 'route'}
exec(head, G)
DATA = {}
exec(rest[:rest.index('# ════════════ board 1')], G, DATA)
world = G['world']
TOPICS = [DATA['TA'], DATA['TB'], DATA['TC'], DATA['TD']]
SEC_NAMES = ['الوحدة 1 · الأعداد والهندسة', 'الوحدة 2 · القياس والأشكال', 'الوحدة 3 · البيانات', 'الوحدة 4 · النسبة']

W, H = 834, 1194
TOP = 96
RX, RY = 150, 132
COLS = {'L': 262, 'R': 572}
# Island centres down the page: left, right, left, right (each right a little below its left; the next left well below).
YS = [230, 400, 640, 810]       # close together (the user, 2026-11-17)
SIDES = ['L', 'R', 'L', 'R']
CH = YS[-1] + RY + 120            # the content's height (it scrolls)
NAT = ['tropical', 'forest', 'desert', 'tropical']
LMS = ['light', 'falls', 'well', 'hut']

g = world(W, CH, [(COLS[s], y, RX * 1.25, RY * 1.25) for s, y in zip(SIDES, YS)])
C = g['C']; vblob, blob, haloK, shalK, wetK, sandK = (g[k] for k in ('vblob', 'blob', 'haloK', 'shalK', 'wetK', 'sandK'))
rope_bridge = g['rope_bridge']
NATURES = {'tropical': dict(grass='#78BC69', trees=['round', 'palm', 'round', 'bush']),
           'forest': dict(grass='#66A06D', trees=['pine', 'tall', 'pine', 'round']),
           'desert': dict(grass='#DEC183', trees=['cactus', 'rocks', 'cactus', 'palm'])}
PIECE = {'round': lambda: g['tree_round'](0.8), 'palm': lambda: g['tree_palm'](0.8), 'pine': lambda: g['tree_pine'](0.85), 'tall': lambda: g['tree_tall'](0.8),
         'cactus': lambda: g['tree_cactus'](0.9), 'bush': lambda: g['bush'](1.0), 'rocks': lambda: g['rocks'](0.9)}
LMK = {'light': g['lm_lighthouse'], 'hut': g['lm_hut'], 'well': g['lm_well'], 'falls': g['lm_waterfall']}

# The trail round the beach: a point on the island's sand ring at an angle (degrees, screen: 0 right, 90 down).
# It follows the island's own outline (the user, 2026-11-17: curves like the island): the same wobble as the coast and
# the grass, halfway between the grass's edge and the sand's, so it bends with every bay and point of that island.
sandK = g['sandK']
def ring(i, deg):
    cx, cy = COLS[SIDES[i]], YS[i]; sd = 0.7 + 1.9 * i
    t = math.radians(deg)
    r = 1 + 0.09 * math.cos(2 * t + sd) + 0.07 * math.cos(3 * t + sd * 1.7) + 0.05 * math.sin(5 * t + sd * 2.3)
    sk = sandK(t)
    kx, ky = 0.666 + 0.5 * (sk - 0.666), 0.648 + 0.5 * (sk - 0.648)
    return (cx + RX * kx * r * math.cos(t), cy + 2 + RY * ky * r * math.sin(t))
# Each island's sweep: a left island from its top right (-45) round over the top to its right middle (-360);
# a right island from its left (180) round over the top to its low left (495).
SWEEP = {'L': (-45, -360), 'R': (180, 495)}
def arc(i, n=160):
    a0, a1 = SWEEP[SIDES[i]]
    return [ring(i, a0 + (a1 - a0) * t / n) for t in range(n + 1)]

started = [True, True, True, False]
svg = g['svg']
def island(i):
    cx, cy = COLS[SIDES[i]], YS[i]; sd = 0.7 + 1.9 * i
    o = [f'<path d="{vblob(cx, cy + 3, RX, RY, sd, haloK)}" fill="{C["shallow"]}" opacity="0.7" filter="url(#soft)"></path>',
         f'<path d="{vblob(cx, cy + 3, RX, RY, sd, shalK)}" fill="{C["shallow"]}"></path>']
    if not started[i]:
        land = blob(cx, cy + 2, RX, RY, sd, 0.95)
        hatch = ''.join(f'<path d="M{cx - 2 * RX + k * 10:.1f} {cy - 2 * RY:.1f} l{4 * RX} {4 * RX}" stroke="#B89A72" stroke-width="1" opacity="0.4"></path>' for k in range(int(4 * RX / 10) + 2))
        trees = ''.join(f'<g transform="translate({cx + RX * 0.55 * math.cos(q * 2.4 + sd):.1f} {cy + RY * 0.5 * math.sin(q * 2.4 + sd):.1f})" fill="none" stroke="#8C6B48" stroke-width="1.6" stroke-linecap="round" opacity="0.8">'
                        f'<circle cy="-10" r="7"></circle><path d="M0 -3 V2"></path></g>' for q in range(9))
        o.append(f'<defs><clipPath id="rc{i}"><path d="{land}"></path></clipPath></defs><path d="{land}" fill="#F3E8CF"></path><g clip-path="url(#rc{i})">{hatch}</g>'
                 f'<path d="{land}" fill="none" stroke="#8C6B48" stroke-width="2" stroke-dasharray="7 6" stroke-linecap="round"></path>{trees}')
        return ''.join(o)
    o.append(f'<path d="{vblob(cx, cy + 4, RX, RY, sd, wetK)}" fill="{C["wet"]}"></path><path d="{vblob(cx, cy + 2, RX, RY, sd, sandK)}" fill="{C["sand"]}"></path>')
    o.append(f'<path d="{blob(cx, cy + 8, RX * 0.74, RY * 0.72, sd, 0.9)}" fill="{C["cliffSh"]}"></path><path d="{blob(cx, cy + 4, RX * 0.74, RY * 0.72, sd, 0.9)}" fill="{C["cliff"]}"></path>')
    N = NATURES[NAT[i]]
    o.append(f'<path d="{blob(cx, cy, RX * 0.74, RY * 0.72, sd, 0.9)}" fill="{N["grass"]}"></path>')
    things = []
    for q in range(26):
        a = q * 2.39996 + sd; d = 0.3 + 0.38 * ((q * 0.618) % 1)
        px, py = cx + RX * d * math.cos(a), cy + RY * d * math.sin(a)
        if abs(px - cx) < 30 and -10 < py - cy < 30: continue          # the landmark's room
        things.append((py, f'<g transform="translate({px:.1f} {py:.1f})">{PIECE[N["trees"][q % len(N["trees"])]]()}</g>'))
    things.append((cy + 12, f'<g transform="translate({cx:.1f} {cy + 12:.1f}) scale(1.3)">{LMK[LMS[i]]()}</g>'))
    o += [t for _, t in sorted(things)]
    return ''.join(o)

for i in range(len(YS)):
    svg.append(island(i))
# The trail: one line from the start to the end, round each island's beach, bridges between.
pts_all = []
for i in range(len(YS)):
    pts = arc(i)
    painted = started[i]
    d = f'M{pts[0][0]:.1f} {pts[0][1]:.1f}' + ''.join(f' Q{pts[q][0]:.1f} {pts[q][1]:.1f} {(pts[q][0] + pts[q + 1][0]) / 2:.1f} {(pts[q][1] + pts[q + 1][1]) / 2:.1f}' for q in range(1, len(pts) - 1)) + f' L{pts[-1][0]:.1f} {pts[-1][1]:.1f}'
    if painted:
        svg.append(f'<path d="{d}" fill="none" stroke="#A47C4A" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity="0.45"></path>'
                   f'<path d="{d}" fill="none" stroke="#DDB880" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"></path>'
                   f'<path d="{d}" fill="none" stroke="#F1DDB4" stroke-width="1.6" stroke-dasharray="3 6" stroke-linecap="round"></path>')
    else:
        svg.append(f'<path d="{d}" fill="none" stroke="#8C6B48" stroke-width="2.4" stroke-dasharray="7 7" stroke-linecap="round"></path>')
    pts_all.append(pts)
for i in range(len(YS) - 1):
    a, b = pts_all[i][-1], pts_all[i + 1][0]
    if started[i + 1]:
        svg.append(rope_bridge(a, b))
    else:
        svg.append(f'<path d="M{a[0]:.1f} {a[1]:.1f} L{b[0]:.1f} {b[1]:.1f}" stroke="#F3E8CF" stroke-width="3" stroke-dasharray="7 7" stroke-linecap="round"></path>')
# (No start or end marks: the user, 2026-11-17.)
svg.append('</svg>')
land = ''.join(svg)

# Stops: the topics along their island's trail, evenly, in order; a pin on the trail, its label inside the island.
def gem(fill, size=16):
    c = '#7C5CF0'
    if fill == 'full': return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="{c}"></path></svg>'
    if fill == 'half': return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="none" stroke="{c}" stroke-width="2" stroke-linejoin="round"></path><path d="M2 9h20L12 21z" fill="{c}"></path></svg>'
    return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="none" stroke="#9C8B70" stroke-width="2" stroke-linejoin="round"></path></svg>'
stops = ''
for i, tops in enumerate(TOPICS):
    n = len(tops); pts = pts_all[i]; cx, cy = COLS[SIDES[i]], YS[i]
    for j, (name, l, t, *_r) in enumerate(tops):
        x, y = pts[int((j + 0.6) / (n + 0.2) * (len(pts) - 1))]
        # its label a little inside the island from its pin
        ux, uy = cx - x, cy - y; L = math.hypot(ux, uy) or 1
        lx, ly = x + ux / L * 44, y + uy / L * 40
        on = started[i] and l > 0
        pin = (f'<span style="position: absolute; left: {x:.0f}px; top: {y:.0f}px; width: 18px; height: 18px; transform: translate(-50%, -50%); border-radius: 999px; '
               + ('background: #FFFFFF; box-shadow: 0 2px 5px rgba(0,0,0,0.3)"><i style="position: absolute; inset: 4px; border-radius: 999px; background: #8E78FF"></i>' if on
                  else 'background: #F4EAD3; border: 2px dashed #8C6B48; box-sizing: border-box">') + '</span>')
        fill = 'full' if l >= t * 0.8 else 'half' if l > 0 else None
        st = ('background: rgba(255,255,255,0.95); color: #12141C; box-shadow: 0 4px 10px -5px rgba(30,60,90,0.45)' if on
              else 'background: rgba(244,234,211,0.95); color: #5A4630; border: 1.5px dashed #8C6B48')
        count = f'<span style="display: inline-flex; align-items: center; gap: 3px; margin-inline-start: 6px; color: #2E1A78">{gem(fill, 14)}{l}</span>' if on else ''
        stops += pin + (f'<a href="TopicView.dc.html" style="position: absolute; left: {lx:.0f}px; top: {ly:.0f}px; transform: translate(-50%, -50%); white-space: nowrap; text-decoration: none; '
                        f'display: inline-flex; align-items: center; min-height: 40px; box-sizing: border-box; padding: 0 12px; border-radius: 999px; font-size: 15px; font-weight: 600; {st}">{name}{count}</a>')
# Section banners on each island's outer side; the start and the end.
banners = ''
for i in range(len(YS)):
    cx, cy = COLS[SIDES[i]], YS[i]
    total = sum(t_[1] for t_ in TOPICS[i]) if started[i] else 0
    st = 'background: #FFF8E7; color: #5A3A12; border: 2px solid #FFFFFF' if started[i] else 'background: rgba(244,234,211,0.95); color: #5A4630; border: 1.5px dashed #8C6B48'
    tail = f'<span style="display: inline-flex; align-items: center; gap: 3px; color: #2E1A78">{gem("full", 14)}{total}</span>' if started[i] else '<span style="font-weight: 500">لم تبدأ</span>'
    banners += (f'<span style="position: absolute; left: {cx:.0f}px; top: {cy - RY - 52:.0f}px; transform: translateX(-50%); display: inline-flex; align-items: center; gap: 8px; height: 38px; padding: 0 14px; '
                f'border-radius: 16px; {st}; box-shadow: 0 6px 12px -8px rgba(30,60,90,0.5); font-size: 15px; font-weight: 700; white-space: nowrap">{SEC_NAMES[i]}{tail}</span>')
marks = ''
ic = lambda d, s=20, sw=2.2: f'<svg aria-hidden="true" width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{d}</svg>'
BACK = '<path d="m9 6 6 6-6 6"></path>'
ZIN = '<circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path><path d="M11 8v6M8 11h6"></path>'
ZOUT = '<circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path><path d="M8 11h6"></path>'
round_ = lambda d, label, on=False: (f'<span aria-label="{label}" style="width: 44px; height: 44px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; '
                                      f'background: {"#263048" if on else "#FFFFFF"}; color: {"#FFFFFF" if on else "#12141C"}; box-shadow: 0 0 0 1px #E6E8EF">{ic(d)}</span>')
body = f'''
<div style="position: absolute; top: 0; left: 0; right: 0; height: {TOP}px; display: flex; align-items: center; justify-content: space-between; padding: 0 24px; background: linear-gradient(180deg, #DDF1FB, rgba(221,241,251,0.9)); z-index: 3">
  <span style="display: flex; align-items: center; gap: 12px">{round_(BACK, "رجوع")}<span style="display: flex; flex-direction: column"><span style="font-size: 22px; font-weight: 600; color: #12141C">الرياضيات</span><span style="font-size: 13px; color: #5B6072">4 وحدات</span></span></span>
  <span style="display: flex; gap: 4px; padding: 4px; border-radius: 999px; background: rgba(255,255,255,0.7)">{round_(ZIN, "تقريب", True)}{round_(ZOUT, "إبعاد")}</span>
</div>
<div style="position: absolute; left: 0; right: 0; top: {TOP}px; bottom: 0; overflow-y: auto; overflow-x: hidden; background: {C['sea']}">
  <div style="position: relative; width: {W}px; height: {CH}px">{land}{banners}{stops}{marks}</div>
</div>
'''
html = f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>البحّار – الخريطة مقرّبة، درب واحد</title>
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
{body}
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
name = 'SailorMapRouteTablet.dc.html'
open(f'{P}/{name}', 'w').write(html)
c = json.load(open(f'{P}/canvas.json'))
tp = c['boards']['SailorMapTopicTablet.dc.html']
if name not in c['order']: c['order'].append(name)
c['boards'][name] = {"x": tp['x'] + tp['w'] + 120, "y": tp['y'], "w": W, "h": H, "radius": 28, "page": "sailor-map",
                     "title": "Sailor map · zoom in, route layout, tablet: islands left / right in turn, one trail round each island's beach, islands close"}
ph = c['boards'].get('SailorMapGrowPhone.dc.html')
if ph: ph['x'] = tp['x'] + tp['w'] + 120 + W + 120
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok', len(html))
