"""Sailor plan cards, 'nature layers' concept: abstract vertical bands in the island nature's colours; the trail crosses
them from the start (right, RTL) to the chest (left). Three variants on a new canvas:
  V1 wavy bands · V2 leaning bands · V3 one band per section the plan covers (done / current / ahead)."""
import json, math, random, sys, os
ROOT = sys.argv[1]
_here = os.path.dirname(os.path.abspath(__file__))
_G = {'__file__': f'{_here}/gen_world4.py', '__name__': 'layers'}
_argv = sys.argv; sys.argv = ['x', os.path.dirname(ROOT), os.path.join(os.path.dirname(ROOT), 'clip.txt')]
exec(open(f'{_here}/gen_world4.py').read().split('# ════════════ the world, shared by both zoom levels ════════════')[0], _G)
sys.argv = _argv
KIT = _G['world'](330, 150, [])
PREVIEW = len(sys.argv) > 2 and sys.argv[2] == 'preview'
W, H = 330, 150
PAL = {
  'forest': ['#F3E6C6', '#D6EEC0', '#AEDD95', '#83CB7C', '#5DB56C'],
  'desert': ['#FFF3D6', '#FBE3AF', '#F4CF86', '#EBBB66', '#DDA651'],
}
OBJ = {  # one kit object per land band, from the shore inward
  'forest': ['flowers', 'bush', 'tree_round', 'tree_pine', 'tree_pine'],
  'desert': ['rocks', 'tree_palm', 'tree_cactus', 'rocks', 'tree_cactus'],
}
SEA_BAND = ('#8ADCF0', '#5CC3EE')
LAST_SEA = {}  # per variant: where the previous card put its sea
def obj(kind, x, y, s=1.0):
    piece = KIT[kind](s) if kind not in ('flowers',) else KIT['flowers'](s * 1.4)
    return f'<g transform="translate({x:.1f} {y:.1f})">{piece}</g>'
STAR_GEM = '<path d="M6 3h12l4 6-10 12L2 9z" fill="#7C5CF0"></path><path d="M2 9h20M9 3l3 18 3-18" stroke="#FFFFFF" stroke-width="1.2" fill="none" opacity="0.55"></path>'

def band_paths(bands, mode):
    """bands: list of (kind, colour, weight) from the right (start) to the left. Returns paths and each band's x-range at mid height."""
    tot = sum(w for _, _, w in bands); xs = [W]
    for _, _, w in bands: xs.append(xs[-1] - w / tot * W)
    def bound(i):
        if i == 0: return lambda y: W + 40
        if i == len(bands): return lambda y: -40
        x0 = xs[i]
        if mode == 'leaning': return lambda y, x0=x0: x0 + (y - H / 2) * 0.36
        return lambda y, x0=x0, i=i: x0 + 9 * math.sin(y / 22 + i * 1.7)
    ys = [k * H / 24 for k in range(25)]
    out, ranges = [], []
    for i, (kind, col, _) in enumerate(bands):
        r_, l_ = bound(i), bound(i + 1)
        d = 'M' + ' L'.join(f'{r_(y):.1f} {y:.1f}' for y in ys) + ' L' + ' L'.join(f'{l_(y):.1f} {y:.1f}' for y in reversed(ys)) + 'Z'
        if kind == 'sea':
            out.append(f'<path d="{d}" fill="{SEA_BAND[1]}"></path>')
            # lighter shallows along both shores, and a few crests
            out.append(f'<path d="{d}" fill="none" stroke="{SEA_BAND[0]}" stroke-width="10" opacity="0.9"></path>')
        else:
            out.append(f'<path d="{d}" fill="{col}"></path>')
        ranges.append((xs[i + 1], xs[i]))
    return ''.join(out), ranges
def trail_pts():
    return [(W - 22 - t * (W - 70), 104 + 9 * math.sin(t * 6.0)) for t in [k / 60 for k in range(61)]]
def picture(key, nature, progress, mode, sections=None):
    rnd = random.Random(f'{key}-{nature}')
    cols = PAL[nature]
    if mode == 'sections':
        n = len(sections); base = cols[1:] if n <= 4 else cols
        bands = [('land', base[min(i, len(base) - 1)], 1.0) for i in range(n)]
        sec_index = list(range(n))
    else:
        bands = [('land', c_, 1.0) for c_ in cols]
        sec_index = list(range(len(cols)))
    # the sea appears once, never as the starting shore, and never at the same place as on the card before
    # (at least two bands away, so stacked cards look different)
    prev = LAST_SEA.get(mode)
    allowed = range(1, len(bands))   # after insertion the sea sits at 1..len-1 of the new list: never the start shore, never the last band (the flag's)
    cands = [i for i in allowed if prev is None or abs(i - prev) >= 2] or [i for i in allowed if i != prev]
    at = rnd.choice(cands); LAST_SEA[mode] = at
    bands.insert(at, ('sea', None, 0.62)); sec_index.insert(at, None)
    paths, ranges = band_paths(bands, 'leaning' if mode == 'leaning' else 'wavy')
    o = [paths]
    o.append(f'<defs><linearGradient id="lg{key}" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.35"></stop><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"></stop></linearGradient></defs><rect width="{W}" height="{H}" fill="url(#lg{key})"></rect>')
    sea_rng = ranges[at]
    for x_, y_ in ((sea_rng[0] + (sea_rng[1] - sea_rng[0]) * 0.3, 40), (sea_rng[0] + (sea_rng[1] - sea_rng[0]) * 0.6, 140)):
        o.append(f'<path d="M{x_ - 5:.1f} {y_} q5 -4.5 10 0 q-5 -2.5 -10 0z" fill="#FFFFFF" opacity="0.6"></path>')
    if mode != 'sections':
        land_i = 0
        for i, (kind, _, _) in enumerate(bands):
            if kind == 'sea': continue
            lo, hi = ranges[i]; xr = (lo + hi) / 2 + rnd.uniform(-8, 8)
            o.append(obj(OBJ[nature][land_i], xr, 140 if land_i % 2 == 0 else 64, 0.72 if land_i < 2 else 0.8)); land_i += 1
    pts = trail_pts()
    if mode == 'sections' and 'current' in sections:
        ci = sec_index.index(sections.index('current')); lo, hi = ranges[ci]
        progress = (W - 22 - (lo + hi) / 2) / (W - 70)
    k = max(0, min(60, int(progress * 60)))
    done = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts[:k + 1])
    ahead = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts[k:])
    o.append(f'<path d="{done}" stroke="#FFFFFF" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.95"></path>'
             f'<path d="{ahead}" stroke="#FFFFFF" stroke-width="2.2" stroke-dasharray="1 7" stroke-linecap="round" fill="none"></path>')
    # (no bridge: the trail simply runs across the water — user)
    sx, sy = pts[0]
    o.append(f'<g transform="translate({sx:.1f} {sy:.1f})"><circle r="5" fill="#FFFFFF"></circle><circle r="2.2" fill="#8E78FF"></circle></g>')
    if mode == 'sections':
        for si, st in enumerate(sections):
            lo, hi = ranges[sec_index.index(si)]; xr = (lo + hi) / 2
            if st == 'done':
                o.append(f'<g transform="translate({xr:.1f} 136)"><circle r="8" fill="#FFFFFF" opacity="0.9"></circle><path d="M-3.5 0 L-1 2.5 L3.5 -2.5" stroke="#3F9A3A" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"></path></g>')
            elif st == 'ahead':
                o.append(f'<g transform="translate({xr:.1f} 136)"><circle r="8" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-dasharray="2 3" opacity="0.9"></circle></g>')
            else:
                o.append(f'<g transform="translate({xr:.1f} 136)"><circle r="8" fill="#FFFFFF"></circle><circle r="3" fill="#8E78FF"></circle></g>')
    # the destination: a flag planted at the trail's end (instead of the chest — user)
    ex, ey = pts[-1]
    o.append(f'<g transform="translate({ex - 6:.1f} {ey + 2:.1f})"><ellipse cx="2" cy="1" rx="9" ry="2.6" fill="#000" opacity="0.15"></ellipse>'
             f'<path d="M0 -34 L22 -28 L0 -21z" fill="#8E78FF" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round" paint-order="stroke"></path>'
             f'<path d="M0 -34 L11 -31 L0 -28z" fill="#A996FF"></path>'
             f'<path d="M0 0 V-34" stroke="{KIT["C"]["trunkSh"]}" stroke-width="2.6" stroke-linecap="round"></path>'   # the pole in front of the cloth (user)
             f'<circle cx="0" cy="-35" r="2.2" fill="#FFC93D"></circle></g>')
    # the progress pin (no boat)
    mx, my = pts[k]
    o.append(f'<g transform="translate({mx:.1f} {my:.1f})"><ellipse cx="0" cy="10" rx="8" ry="2.2" fill="#000" opacity="0.15"></ellipse>'
             f'<circle r="10" fill="#FFFFFF"></circle><circle r="5.5" fill="#8E78FF"></circle><circle cx="-1.6" cy="-1.6" r="1.8" fill="#C9BDFF"></circle></g>')
    return f'<svg aria-hidden="true" width="100%" viewBox="0 0 {W} {H}" style="display: block; position: absolute; inset: 0">{"".join(o)}</svg>'

GEM_ICON = '<svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" style="vertical-align: -2px"><path d="M6 3h12l4 6-10 12L2 9z" fill="#7C5CF0"></path></svg>'
PLANS = [dict(name='العلوم', status='نلحق بها؟', chipBg='#FFEBD1', chipInk='#8A4100', count='14 من 46', left='بقي 5 أيام', nature='forest', progress=14 / 46, sections=['done', 'current', 'ahead']),
         dict(name='الجغرافيا', status='على المسار', chipBg='#DDF5F1', chipInk='#0B5C54', count='13 من 21', left='بقي 9 أيام', nature='desert', progress=13 / 21, sections=['done', 'current'])]
def card(i, P, mode):
    pic = picture(f'{mode}{i}', P['nature'], P['progress'], mode, P['sections'] if mode == 'sections' else None)
    sec_note = ''
    if mode == 'sections':
        nd = sum(1 for s in P['sections'] if s == 'done')
        sec_note = f' · {nd} من {len(P["sections"])} أقسام'
    return (f'<a href="#" aria-label="خطة {P["name"]}: {P["count"]}، {P["left"]}، {P["status"]}" style="position: relative; display: block; height: 150px; border-radius: 24px; overflow: hidden; text-decoration: none; color: #12141C; box-shadow: 0 0 0 1px rgba(0,0,0,0.04), 0 10px 20px -14px rgba(60,50,20,0.45)">{pic}'
            f'<span style="position: absolute; top: 10px; inset-inline-start: 10px; display: flex; flex-direction: column; align-items: flex-start; gap: 6px">'
            f'<span style="display: inline-flex; align-items: center; gap: 8px; height: 32px; padding-inline: 12px 6px; border-radius: 16px; background: rgba(255,255,255,0.94); box-shadow: 0 4px 10px -6px rgba(60,50,20,0.4)">'
            f'<span style="font-size: 16px; font-weight: 600">{P["name"]}</span><span style="font-size: 11.5px; font-weight: 600; color: {P["chipInk"]}; background: {P["chipBg"]}; padding: 3px 8px; border-radius: 999px">{P["status"]}</span></span>'
            f'<span style="display: inline-flex; align-items: center; gap: 6px; height: 26px; padding-inline: 10px; border-radius: 13px; background: rgba(255,255,255,0.9); font-size: 12px; color: #3B4256">{GEM_ICON}{P["count"]} · {P["left"]}{sec_note}</span></span></a>')

VARIANTS = [('wavy', 'Wavy.dc.html', '١ · طبقات متموّجة', 'ألوان الطبيعة في طبقات بحواف متموّجة، والدرب يعبرها من الشاطئ إلى الكنز'),
            ('leaning', 'Leaning.dc.html', '٢ · طبقات مائلة', 'الطبقات نفسها بحواف مائلة، أكثر حركة'),
            ('sections', 'Sections.dc.html', '٣ · طبقة لكل قسم', 'كل طبقة قسم من الخطة: المنجز بعلامة، والحالي بدائرة، والقادم بخط متقطع')]
def board(mode, title, note, Hb):
    return f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>{title}</title>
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
<div dir="rtl" style="width: 390px; height: {Hb}px; box-sizing: border-box; background: #F4F5FB; font-family: 'Readex Pro', system-ui, sans-serif; color: #12141C; padding: 20px 16px; display: flex; flex-direction: column; gap: 12px">
  <span style="display: flex; flex-direction: column; gap: 4px; padding: 0 4px"><span style="font-size: 20px; font-weight: 600">{title}</span><span style="font-size: 13px; color: #4F5468; line-height: 1.5">{note}</span></span>
  <div style="display: flex; align-items: center; justify-content: space-between; min-height: 36px; margin-top: 4px; padding: 0 4px"><h2 style="margin: 0; font-size: 21px; font-weight: 600">خططي</h2></div>
  {''.join(card(i, P, mode) for i, P in enumerate(PLANS))}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":390,"height":{Hb}}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
Hb = 500
if PREVIEW:
    out = os.path.join(ROOT, 'layer_previews'); os.makedirs(out, exist_ok=True)
    for mode, *_ in VARIANTS:
        for i, P in enumerate(PLANS):
            svg = picture(f'{mode}{i}', P['nature'], P['progress'], mode, P['sections'] if mode == 'sections' else None)
            open(f'{out}/{mode}{i}.svg', 'w').write(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ', 1).replace('width="100%"', f'width="{W}" height="{H}"').replace('; position: absolute; inset: 0', ''))
    print('previews'); sys.exit(0)
P_ = f'{ROOT}/project'; os.makedirs(P_, exist_ok=True)
names = []
for k, (mode, fname, title, note) in enumerate(VARIANTS):
    open(f'{P_}/{fname}', 'w').write(board(mode, title, note, Hb)); names.append(fname)
main = board('wavy', VARIANTS[0][2], VARIANTS[0][3], Hb)
open(f'{P_}/Main.dc.html', 'w').write(main)
index = {"v": 3, "createdOnFiles": {"v": 1, "at": "2026-11-15T16:00:00Z"}, "title": "Sailor plan cards – nature layers",
         "launch": {"view": "canvas"}, "pages": [],
         "boards": {"Main.dc.html": {"x": 0, "y": 0, "w": 390, "h": Hb, "title": "1 · Wavy layers", "radius": 28},
                    "Leaning.dc.html": {"x": 470, "y": 0, "w": 390, "h": Hb, "title": "2 · Leaning layers", "radius": 28},
                    "Sections.dc.html": {"x": 940, "y": 0, "w": 390, "h": Hb, "title": "3 · One layer per section", "radius": 28}},
         "order": ["Main.dc.html", "Leaning.dc.html", "Sections.dc.html"], "notes": {}, "designSystems": []}
os.remove(f'{P_}/Wavy.dc.html')
import re as _re
home = open(f'{_here}/SailorHome.dc.html').read()
cards = _re.findall(r'<a href="PlanTrailSimple\.dc\.html" aria-label="خطة .*?</a>', home, _re.S)
assert len(cards) == 2, len(cards)
LAST_SEA.clear()
home = home.replace(cards[0] + cards[1], ''.join(card(i, P, 'wavy') for i, P in enumerate(PLANS)))
home = home.replace('<title>البحّار – الرئيسية</title>', '<title>البحّار – الرئيسية · طبقات</title>')
open(f'{P_}/SailorHomeLayers.dc.html', 'w').write(home)  # moved to the main canvas's Kids theme page (user); copy it there
Hh = int(_re.search(r'"\$preview":\{"width":390,"height":(\d+)\}', home).group(1))
_moved =  {"x": 1410, "y": 0, "w": 390, "h": Hh, "title": "Sailor home · A with option 1 plan cards (wavy nature layers)", "radius": 28}
index['notes']['rules'] = {"x": 0, "y": Hb + 80, "w": 860, "text":
    "Nature-layer plan cards · rules\n"
    "1. Vertical bands in the island nature's colours, right (start shore) to left (destination); the trail crosses them.\n"
    "2. One sea band per card, at a random place.\n"
    "3. The sea is never the starting shore.\n"
    "4. The flag is never on the sea: the last band (where the trail ends) is always land.\n"
    "5. Two cards never put the sea in the same place: each is at least two bands from the card before.\n"
    "6. No bridge: the trail runs straight across the water.\n"
    "7. Progress: a white pin with a violet centre; the trail is solid up to it, dotted beyond. No boat.\n"
    "8. One kit object per land band (kit pieces only), clear of the trail and the text.",
    "fill": "orange", "size": "m"}
json.dump(index, open(f'{P_}/canvas.json', 'w'), ensure_ascii=False)
print('ok')
