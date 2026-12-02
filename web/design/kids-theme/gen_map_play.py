"""Sailor map · zoom-out mode on a tablet (834 × 1194). Design preview controls above the device (not the app's): Play, or a stage 1–5 / the whole world; play grows one subject's archipelago, a section island
at a time, from one to five (the Map rules' part 2: each island joins the last, turning one way then the other, sized
by its topics; the newest, not started, under fog). As islands come, the view zooms out to keep them all in sight.
Pure CSS (a checkbox behind the play button), so it plays on the canvas; Replay resets it.
Usage: python3 gen_map_play.py <canvas root> <clip file (as the other map generators)>"""
import json, math, sys, os
ROOT, CLIPF = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
w4 = open(f'{here}/gen_world4.py').read().split('# ════════════ the world, shared by both zoom levels ════════════')[0]
G = {'__file__': f'{here}/gen_world4.py', '__name__': 'mapplay'}
exec(w4, G)
world = G['world']

W, H = 834, 1194
TOP = 88                      # the app's bar
MAP_H = H - TOP               # the map under it
TOPICS = [5, 4, 4, 3, 2]      # per section
NAMES = ['الأعداد', 'الكسور', 'الهندسة', 'القياس', 'الإحصاء']
radii = [22 + 8 * t for t in TOPICS]

def layout(radii, gap=18):
    pos = [(0.0, 0.0)]
    for i in range(1, len(radii)):
        ang = math.radians(90 + (48 if i % 2 else -48))
        d = radii[i - 1] + radii[i] + gap
        pos.append((pos[-1][0] + d * math.cos(ang), pos[-1][1] + d * math.sin(ang)))
    xs = [p[0] for p in pos]; ys = [p[1] for p in pos]
    ox = (min(x - r for x, r in zip(xs, radii)) + max(x + r for x, r in zip(xs, radii))) / 2
    oy = (min(y - r for y, r in zip(ys, radii)) + max(y + r for y, r in zip(ys, radii))) / 2
    return [(x - ox, y - oy) for x, y in pos]

CX, CY = W / 2, MAP_H / 2 + 10
pos = [(CX + x, CY + y) for x, y in layout(radii)]
ISL = [(x, y, r, 0.6 + 1.7 * i, i == len(radii) - 1) for i, ((x, y), r) in enumerate(zip(pos, radii))]

# The other subjects, still (zoomed out the whole world shows): science's two sections, geography's under fog.
OTHERS = [dict(name='العلوم', line='وحدتان', isl=[(160, 210, 46, 2.3, False), (250, 300, 34, 3.1, False)]),
          dict(name='الجغرافيا', line='لم تبدأ', isl=[(660, 900, 40, 1.2, True), (740, 990, 30, 4.4, True)])]
g = world(W, MAP_H, [(x, y, r * 1.3, r * 1.3) for x, y, r, *_ in ISL] + [(x, y, r * 1.3, r * 1.3) for o in OTHERS for x, y, r, *_ in o['isl']])
C = g['C']; vblob, blob, haloK, shalK, wetK, sandK = (g[k] for k in ('vblob', 'blob', 'haloK', 'shalK', 'wetK', 'sandK'))

def island(x, y, r, sd, fogged):
    ry = r * 0.92; o = []
    o.append(f'<path d="{vblob(x, y + 3, r, ry, sd, haloK)}" fill="{C["shallow"]}" opacity="0.7" filter="url(#soft)"></path>')
    o.append(f'<path d="{vblob(x, y + 3, r, ry, sd, shalK)}" fill="{C["shallow"]}"></path>')
    o.append(f'<path d="{vblob(x, y + 4, r, ry, sd, wetK)}" fill="{C["wet"]}"></path><path d="{vblob(x, y + 2, r, ry, sd, sandK)}" fill="{C["sand"]}"></path>')
    o.append(f'<path d="{blob(x, y + 6, r, ry, sd, 0.9)}" fill="{C["cliffSh"]}"></path><path d="{blob(x, y + 4, r, ry, sd, 0.9)}" fill="{C["cliff"]}"></path>')
    o.append(f'<path d="{blob(x, y, r, ry, sd, 0.9)}" fill="#7ACB5A"></path>')
    for i in range(int(r * 0.42)):
        a = i * 2.39996 + sd; d = r * 0.68 * math.sqrt((i + 0.5) / (r * 0.42))
        o.append(f'<g transform="translate({x + d * math.cos(a):.1f} {y + d * math.sin(a) * 0.9:.1f})">{g["tree_round"](0.5) if i % 3 else g["tree_palm"](0.5)}</g>')
    if fogged:
        o.append(f'<g opacity="0.8" filter="url(#fogBlur)">' + ''.join(f'<circle cx="{x + dx * r:.1f}" cy="{y + dy * r:.1f}" r="{rr * r:.1f}" fill="#FFFFFF"></circle>'
                 for dx, dy, rr in ((-0.4, 0, 0.5), (0.1, -0.25, 0.55), (0.35, 0.15, 0.5), (0, 0.3, 0.5))) + '</g>')
    return ''.join(o)

def bridge(a, b):
    (x1, y1, r1, *_), (x2, y2, r2, *_) = a, b
    d = math.hypot(x2 - x1, y2 - y1); ux, uy = (x2 - x1) / d, (y2 - y1) / d
    p, q = (x1 + ux * r1 * 0.8, y1 + uy * r1 * 0.75), (x2 - ux * r2 * 0.8, y2 - uy * r2 * 0.75)
    ang = math.degrees(math.atan2(uy, ux))
    return ''.join(f'<rect x="{p[0] + (q[0] - p[0]) * t / 8 - 1.6:.1f}" y="{p[1] + (q[1] - p[1]) * t / 8 - 4.5:.1f}" width="3.2" height="9" rx="0.8" fill="{C["wood"]}" '
                   f'transform="rotate({ang:.1f} {p[0] + (q[0] - p[0]) * t / 8:.1f} {p[1] + (q[1] - p[1]) * t / 8:.1f})"></rect>' for t in range(9))

# Timing: island k (k ≥ 1) rises at STEP·k − 0.4s, its bridge just before; the camera eases out in steps with them.
STEP = 1.3
layers = []
for i, isl in enumerate(ISL):
    if i:
        layers.append(f'<g class="br br{i}">{bridge(ISL[i - 1], isl)}</g>')
    layers.append(f'<g class="isl isl{i}">{island(*isl)}</g>')
for o in OTHERS:
    layers.insert(0, '<g class="ctx">' + bridge(*o['isl']) + ''.join(island(*i) for i in o['isl']) + '</g>')
sea = ''.join(g['svg'])   # the defs and the sea
svg = sea + ''.join(layers) + '</svg>'

# Section labels, as the map's chips, appearing with their island.
labels = ''.join(f'<span class="lab lab{i}" style="top: {y - r * 1.0 - 48:.0f}px; left: {x:.0f}px">{NAMES[i]}'
                 + (f'<b>{TOPICS[i]} مواضيع</b>' if i < len(ISL) - 1 else '<b>لم تبدأ</b>') + '</span>' for i, (x, y, r, *_) in enumerate(ISL))

# Zoomed out, every subject shows: each subject's name on the map over its archipelago (not in the header), the
# subject labels larger than the sections'. Maths' sits over its first island and moves up as the chain grows
# (it's over the whole chain's top; the chain grows downward, so its top stays the first island's).
top_main = min(y - r for x, y, r, *_ in ISL)
subj_main = f'<span class="lab subj" style="top: {top_main - 124:.0f}px; left: {ISL[0][0]:.0f}px">الرياضيات<b>5 وحدات</b></span>'
ctx_labels = ''.join(f'<span class="lab subj ctxlab" style="top: {min(y - r for x, y, r, *_ in o["isl"]) - 56:.0f}px; left: {sum(x for x, *_ in o["isl"]) / len(o["isl"]):.0f}px">{o["name"]}<b>{o["line"]}</b></span>' for o in OTHERS)
# The camera: zoomed in on the first island, then out a step with each new one, to the whole archipelago, then the world.
x0, y0 = ISL[0][0], ISL[0][1]
def scale_for(n):
    xs = [x for x, *_ in ISL[:n]]; ys = [y for _, y, *_ in ISL[:n]]; rs = [r for _, _, r, _, _ in ISL[:n]]
    span_w = max(x + r for x, r in zip(xs, rs)) - min(x - r for x, r in zip(xs, rs)) + 220
    span_h = max(y + r for y, r in zip(ys, rs)) - min(y - r for y, r in zip(ys, rs)) + 260
    return max(1.0, min(2.4, W / span_w, MAP_H / span_h))
def centre_for(n):
    xs = [x for x, *_ in ISL[:n]]; ys = [y for _, y, *_ in ISL[:n]]
    return sum(xs) / n, sum(ys) / n
cam = []
for n in range(1, len(ISL) + 1):
    s = scale_for(n); cx, cy = centre_for(n)
    tx, ty = W / 2 - cx * s, MAP_H / 2 - cy * s
    cam.append((s, tx, ty))
# Then, once the fifth is in, out to the whole world (1×), the other subjects coming into view.
TOTAL = STEP * (len(ISL) - 1) + 2.4
frames = []
for n, (s, tx, ty) in enumerate(cam):
    pct = 0 if n == 0 else min(100, (STEP * n) / TOTAL * 100)
    frames.append(f'{pct:.1f}% {{ transform: translate({tx:.1f}px, {ty:.1f}px) scale({s:.3f}); }}')
frames.append(f'{(STEP * (len(ISL) - 1) + 0.9) / TOTAL * 100:.1f}% {{ transform: translate({cam[-1][1]:.1f}px, {cam[-1][2]:.1f}px) scale({cam[-1][0]:.3f}); }}')
frames.append('100% { transform: translate(0px, 0px) scale(1); }')
s0, tx0, ty0 = cam[0]

CTL = 72                       # the design controls' strip over the device
STAGES = len(ISL) + 1          # 1–5 islands, then the whole world
def cam_css(k):
    sc, tx, ty = (1.0, 0.0, 0.0) if k > len(ISL) else cam[k - 1]
    return f'transform: translate({tx:.1f}px, {ty:.1f}px) scale({sc:.3f});'
css_play = ''.join(
    f'#mp-play:checked ~ .mp-device .isl{i} {{ animation: mp-rise 700ms cubic-bezier(0.2, 0, 0, 1) {STEP * i - 0.3:.2f}s both; }}\n'
    f'#mp-play:checked ~ .mp-device .lab{i} {{ animation: mp-rise-lab 600ms cubic-bezier(0.2, 0, 0, 1) {STEP * i + 0.1:.2f}s both; }}\n'
    f'#mp-play:checked ~ .mp-device .br{i} {{ animation: mp-fade 500ms ease-out {STEP * i - 0.6:.2f}s both; }}\n'
    for i in range(1, len(ISL)))
# A stage picked: its islands, bridges and labels shown, the camera there (eased).
css_stage = ''
for k in range(1, STAGES + 1):
    n = min(k, len(ISL))
    shown = ', '.join(f'#st{k}:checked ~ .mp-device :is(.isl{i}, .br{i}, .lab{i})' for i in range(1, n))
    if shown:
        css_stage += f'{shown} {{ opacity: 1; transform: none; }}\n'
        css_stage += ', '.join(f'#st{k}:checked ~ .mp-device .lab{i}' for i in range(1, n)) + ' { transform: translateX(-50%); }\n'
    css_stage += f'#st{k}:checked ~ .mp-device .mp-cam {{ {cam_css(k)} }}\n'
    css_stage += f'#st{k}:checked ~ .mp-ctl label[for="st{k}"] {{ background: #263048; color: #FFFFFF; }}\n'

style = f"""
.mp-device .isl, .mp-device .br {{ transform-box: fill-box; transform-origin: center; transition: opacity 500ms, transform 600ms cubic-bezier(0.2, 0, 0, 1); }}
.mp-device .isl:not(.isl0), .mp-device .br, .mp-device .lab:not(.lab0):not(.subj) {{ opacity: 0; transform: scale(0.6); }}
.mp-device .lab {{ transition: opacity 400ms 150ms; }}
.mp-device .lab:not(.lab0):not(.subj) {{ transform: translateX(-50%) translateY(8px); }}
.mp-cam {{ position: absolute; inset: 0; transform-origin: 0 0; transition: transform 900ms cubic-bezier(0.4, 0, 0.2, 1); {cam_css(1)} }}
{css_stage}
#mp-play:checked ~ .mp-device .mp-cam {{ animation: mp-cam {TOTAL:.2f}s cubic-bezier(0.4, 0, 0.2, 1) both; }}
@keyframes mp-cam {{ {' '.join(frames)} }}
@keyframes mp-rise {{ from {{ opacity: 0; transform: scale(0.55) translateY(14px); }} 70% {{ opacity: 1; transform: scale(1.06); }} to {{ opacity: 1; transform: none; }} }}
@keyframes mp-rise-lab {{ from {{ opacity: 0; transform: translateX(-50%) translateY(8px); }} to {{ opacity: 1; transform: translateX(-50%); }} }}
@keyframes mp-fade {{ from {{ opacity: 0; }} to {{ opacity: 1; }} }}
{css_play}
.lab {{ position: absolute; transform: translateX(-50%); display: inline-flex; flex-direction: column; align-items: center; gap: 2px; white-space: nowrap; padding: 6px 12px; border-radius: 14px;
       background: rgba(255,255,255,0.92); box-shadow: 0 6px 14px -8px rgba(20,60,90,0.45); font-size: 15px; font-weight: 600; color: #12141C; }}
.lab b {{ font-size: 13px; font-weight: 500; color: #5B6072; }}
/* A section's label (smaller) under its subject's (larger, stronger). */
.lab:not(.subj) {{ padding: 4px 10px; border-radius: 12px; font-size: 13px; }}
.lab:not(.subj) b {{ font-size: 12px; }}
.lab.subj {{ padding: 8px 16px; border-radius: 18px; background: #263048; color: #FFFFFF; font-size: 19px; font-weight: 700; box-shadow: 0 10px 20px -10px rgba(20,60,90,0.6); }}
.lab.subj b {{ color: #C9D3EA; font-size: 13px; }}
/* The design controls (not the app's): above the device. */
.mp-ctl {{ position: absolute; top: 0; left: 0; right: 0; height: {CTL}px; display: flex; align-items: center; gap: 10px; padding: 0 20px; background: #F1F2F6; border-bottom: 1px solid #E6E8EF; }}
.mp-ctl .tag {{ font-size: 13px; font-weight: 700; color: #5B6072; margin-inline-end: 6px; }}
.mp-ctl label {{ height: 40px; min-width: 40px; padding: 0 12px; box-sizing: border-box; border-radius: 999px; background: #FFFFFF; box-shadow: 0 0 0 1px #E6E8EF; color: #12141C; font-size: 15px; font-weight: 600;
                 display: inline-flex; align-items: center; justify-content: center; gap: 6px; cursor: pointer; user-select: none; }}
.mp-ctl label.play {{ background: #FFC93D; box-shadow: none; }}
.mp-ctl label.play .again {{ display: none; }}
#mp-play:checked ~ .mp-ctl label.play .start {{ display: none; }}
#mp-play:checked ~ .mp-ctl label.play .again {{ display: inline; }}
@media (prefers-reduced-motion: reduce) {{
  #mp-play:checked ~ .mp-device :is(.mp-cam, .isl, .br, .lab) {{ animation-duration: 1ms; }}
}}
"""
ic = lambda d, s=22, sw=2.2: f'<svg aria-hidden="true" width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{d}</svg>'
BACK = '<path d="m9 6 6 6-6 6"></path>'
ZIN = '<circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path><path d="M11 8v6M8 11h6"></path>'
ZOUT = '<circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path><path d="M8 11h6"></path>'
PLAY = '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"></path>'
AGAIN = '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"></path><path d="M3 3v5h5"></path>'
round_ = lambda d, label, on=False: (f'<span aria-label="{label}" style="width: 48px; height: 48px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; '
                                      f'background: {"#263048" if on else "#FFFFFF"}; color: {"#FFFFFF" if on else "#12141C"}; box-shadow: 0 0 0 1px #E6E8EF">{ic(d)}</span>')
body = f"""
<input type="checkbox" id="mp-play" style="position: absolute; opacity: 0; pointer-events: none">
{''.join(f'<input type="radio" name="mp-stage" id="st{k}" style="position: absolute; opacity: 0; pointer-events: none"' + (' checked' if k == 1 else '') + '>' for k in range(1, STAGES + 1))}
<div class="mp-ctl" dir="rtl">
  <span class="tag">معاينة التصميم</span>
  <label for="mp-play" class="play">{ic(PLAY, 18)}<span class="start">شغّل</span><span class="again">أعد</span></label>
  <span style="width: 1px; height: 28px; background: #D3D6E0; margin: 0 4px"></span>
  {''.join(f'<label for="st{k}">{k}</label>' for k in range(1, len(ISL) + 1))}
  <label for="st{STAGES}">العالم كله</label>
</div>
<div class="mp-device" style="position: absolute; left: 0; right: 0; top: {CTL}px; height: {H}px; overflow: hidden">
<div style="position: absolute; top: 0; left: 0; right: 0; height: {TOP}px; display: flex; align-items: center; justify-content: space-between; padding: 0 24px; background: linear-gradient(180deg, #DDF1FB, rgba(221,241,251,0)); z-index: 3">
  <span style="display: flex; align-items: center; gap: 14px">{round_(BACK, "رجوع")}<span style="display: flex; flex-direction: column"><span style="font-size: 22px; font-weight: 600; color: #12141C">خريطة معرفتي</span><span style="font-size: 15px; color: #5B6072">3 مواد</span></span></span>
  <span style="display: flex; gap: 6px; padding: 4px; border-radius: 999px; background: rgba(255,255,255,0.7)">{round_(ZIN, "تقريب")}{round_(ZOUT, "إبعاد", True)}</span>
</div>
<div class="mp-stage" style="position: absolute; left: 0; right: 0; top: {TOP}px; bottom: 0; overflow: hidden; background: {C['sea']}">
  <div class="mp-cam">{svg}{labels}{subj_main}{ctx_labels}</div>
</div>
</div>
"""
# (The controls sit after the input, so :checked reaches them; the dots too.)
html = f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>البحّار – الخريطة مبتعدة على الجهاز اللوحي</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;600;700&amp;display=swap">
<style>
body{{margin:0}}
{style}
</style>
</helmet>
<div dir="rtl" style="position: relative; width: {W}px; height: {H + CTL}px; overflow: hidden; font-family: 'Readex Pro', system-ui, sans-serif; background: {C['sea']}">
{body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{W},"height":{H + CTL}}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
P = f'{ROOT}/project'
open(f'{P}/SailorMapGrowTablet.dc.html', 'w').write(html)
c = json.load(open(f'{P}/canvas.json'))
row1 = [b for b in c['boards'].values() if b.get('page') == 'sailor-map' and b['y'] == 260]
Y2 = 260 + max(b['h'] for b in row1) + 300
name = 'SailorMapGrowTablet.dc.html'
if name not in c['order']: c['order'].append(name)
c['boards'][name] = {"x": 0, "y": Y2, "w": W, "h": H + CTL, "title": "Sailor map · zoom out, tablet (834): a subject's archipelago, one section island to five (design preview: play, or pick a stage)", "radius": 28, "page": "sailor-map"}
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok', Y2)
