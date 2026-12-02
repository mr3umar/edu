"""Sailor · lighter plan cards (user: the full-picture cards feel heavy). Two options side by side:
  1 · a white card, the nature bands as a strip on top (84), the words below on white; paler bands
  2 · the full-picture card as now, its bands paler (no darkening toward the flag)
  4 · as 1, two narrow tall cards in a row
Option 1 also by night. The objects are the app's (apps/web/src/components/sailor/natureObjects.ts).
Usage: python3 gen_plan_light.py <canvas root>"""
import sys, re, math, json, random
here = __file__.rsplit('/', 1)[0]; sys.path.insert(0, here)
from night_art import nightify
ROOT = sys.argv[1]; P = f'{ROOT}/project'
OBJ_SRC = open('/workspace/packages/core/src/lib/natureObjects.ts').read()
OBJ = {k: v for k, v in re.findall(r"\s(\w+): '([^']*)',", OBJ_SRC)}
PALE = {'forest': ['#F6F1DE', '#E4F3D6', '#D2ECC2', '#C1E4AE', '#B2DC9E'], 'desert': ['#FFF8EA', '#FCF0D6', '#F9E7C3', '#F5DDB0', '#F1D49F']}
NOW = {'forest': ['#F3E6C6', '#D6EEC0', '#AEDD95', '#83CB7C', '#5DB56C'], 'desert': ['#FFF3D6', '#FBE3AF', '#F4CF86', '#EBBB66', '#DDA651']}
OBJS = {'forest': ['flowers', 'bush', 'tree_round', 'tree_pine', 'tree_pine'], 'desert': ['rocks', 'tree_palm', 'tree_cactus', 'rocks', 'tree_cactus']}
SEA, SHALLOW = '#8FD3F2', '#C2E9F8'

def picture(nature, sea_at, W, H, pale=True, progress=0.0, route_y=None, flag=True):
    cols = (PALE if pale else NOW)[nature]
    bands = [('land', c, OBJS[nature][i]) for i, c in enumerate(cols)]
    bands.insert(sea_at, ('sea', SEA if pale else '#5CC3EE', None))
    weights = [0.62 if k == 'sea' else 1 for k, _, _ in bands]; tot = sum(weights)
    xs = [W]; [xs.append(xs[-1] - w / tot * W) for w in weights]
    ys = [k * H / 24 for k in range(25)]
    def edge(i):
        if i == 0: return lambda y: W + 40
        if i == len(bands): return lambda y: -40
        return lambda y, x0=xs[i], i=i: x0 + 7 * math.sin(y / 18 + i * 1.7)
    o = []
    for i, (k, c, _) in enumerate(bands):
        r, l = edge(i), edge(i + 1)
        d = 'M' + ' L'.join(f'{r(y):.1f} {y:.1f}' for y in ys) + ' L' + ' L'.join(f'{l(y):.1f} {y:.1f}' for y in reversed(ys)) + 'Z'
        o.append(f'<path d="{d}" fill="{c}"' + (f' stroke="{SHALLOW if pale else "#8ADCF0"}" stroke-width="6"' if k == 'sea' else '') + '></path>')
    land = 0
    for i, (k, c, ob) in enumerate(bands):
        if k != 'land' or i == len(bands) - 1: continue
        x = (xs[i] + xs[i + 1]) / 2 + (5 if land % 2 else -5); land += 1
        o.append(f'<g transform="translate({x:.1f} {H - 6:.1f}) scale({0.6 if H < 100 else 0.8})">{OBJ[ob]}</g>')
    ry = route_y if route_y is not None else H - 40
    pts = [(W - 22 - t * (W - 60), ry + 4 * math.sin(t * 6 * math.pi)) for t in [k / 60 for k in range(61)]]
    kk = int(progress * 60)
    if kk: o.append(f'<path d="M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts[:kk + 1]) + '" stroke="#FFFFFF" stroke-width="3.5" fill="none" stroke-linecap="round"></path>')
    o.append(f'<path d="M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts[kk:]) + '" stroke="#FFFFFF" stroke-width="2.2" stroke-dasharray="1 7" stroke-linecap="round" fill="none"></path>')
    mx, my = pts[kk]
    o.append(f'<g transform="translate({mx:.1f} {my:.1f})"><circle r="9" fill="#FFFFFF"></circle><circle r="5" fill="#8E78FF"></circle></g>')
    if flag:
        ex, ey = 28, ry
        o.append(f'<g transform="translate({ex} {ey + 4})"><ellipse cx="2" cy="1" rx="7" ry="2" fill="#000000" opacity="0.15"></ellipse>'
                 f'<path d="M0 -28 L18 -23 L0 -18z" fill="#8E78FF" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round" paint-order="stroke"></path>'
                 f'<path d="M0 0 V-28" stroke="#7A4E29" stroke-width="2.4" stroke-linecap="round"></path><circle cx="0" cy="-29" r="2" fill="#FFC93D"></circle></g>')
    return f'<svg aria-hidden="true" width="100%" height="{H}" viewBox="0 0 {W} {H}" preserveAspectRatio="none" style="display: block">{"".join(o)}</svg>'

GEM = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" style="vertical-align: -2px"><path d="M6 3h12l4 6-10 12L2 9z" fill="#7C5CF0"></path></svg>'
PLANS = [('استعداد لاختبار الرياضيات', 'متأخر', ('#FEF3E2', '#9A5800'), 'الصفحات 9–146 · 0 من 76 · بقيت 5 أيام', 'desert', 2, 0.0),
         ('اختبار العلوم', 'على المسار', ('#E2F6F3', '#0F766E'), 'الصفحات 15–66 · 12 من 38 · بقيت 6 أيام', 'forest', 4, 0.32)]
DARK = dict(card='#16203A', text='#EEF1FA', muted='#A9B6D6', chips={'متأخر': ('#3A3020', '#F0B866'), 'على المسار': ('#173A3A', '#6FD6C9')}, bg='#0D1426')
LIGHT = dict(card='#FFFFFF', text='#12141C', muted='#5B6072', chips={}, bg='#F3F4F8')

def card1(p, T, dark):
    name, status, chip, details, nature, sea, prog = p
    cb, ci = T['chips'].get(status, chip)
    pic = picture(nature, sea, 330, 84, True, prog, route_y=48)
    if dark: pic = nightify(pic, 0.42)
    return (f'<div style="border-radius: 24px; overflow: hidden; background: {T["card"]}; box-shadow: {"none" if dark else "0 0 0 1px #E6E8EF"}">'
            f'{pic}<div style="padding: 12px 16px 14px; display: flex; flex-direction: column; gap: 6px">'
            f'<span style="display: flex; align-items: center; justify-content: space-between; gap: 8px"><span style="font-size: 17px; font-weight: 600; color: {T["text"]}">{name}</span>'
            f'<span style="flex: none; padding: 3px 10px; border-radius: 999px; background: {cb}; color: {ci}; font-size: 13px; font-weight: 600">{status}</span></span>'
            f'<span style="font-size: 13px; color: {T["muted"]}">{GEM} {details}</span></div></div>')

def card4(p):
    # 4 · as 1, a narrow tall card, two in a row: picture on top; below on white the name, the items collected and the days left
    name, status, chip, details, nature, sea, prog = p
    _, items, days = details.split(' · ')
    return (f'<div style="flex: 1 1 0; min-width: 0; border-radius: 24px; overflow: hidden; background: #FFFFFF; box-shadow: 0 0 0 1px #E6E8EF; display: flex; flex-direction: column">'
            f'{picture(nature, sea, 173, 128, True, prog, route_y=64)}<div style="padding: 12px 14px 14px; display: flex; flex-direction: column; align-items: flex-start; gap: 6px">'
            f'<span style="font-size: 16px; font-weight: 600; line-height: 1.35; color: #12141C">{name}</span>'
            f'<span style="font-size: 13px; line-height: 1.45; color: #5B6072">{GEM} {items}<br>{days}</span></div></div>')

def card2(p):
    name, status, chip, details, nature, sea, prog = p
    return (f'<div style="position: relative; height: 150px; border-radius: 24px; overflow: hidden; box-shadow: 0 6px 14px -8px rgba(20,60,90,0.45)">{picture(nature, sea, 330, 150, True, prog)}'
            f'<span style="position: absolute; top: 10px; inset-inline-start: 10px; display: flex; flex-direction: column; align-items: flex-start; gap: 6px">'
            f'<span style="display: inline-flex; align-items: center; gap: 8px; height: 32px; padding-inline: 12px 6px; border-radius: 999px; background: rgba(255,255,255,0.94)"><span style="font-size: 17px; font-weight: 600">{name}</span>'
            f'<span style="font-size: 13px; font-weight: 600; color: {chip[1]}; background: {chip[0]}; padding: 2px 8px; border-radius: 999px">{status}</span></span>'
            f'<span style="padding: 3px 10px; border-radius: 13px; background: rgba(255,255,255,0.9); font-size: 13px; color: #5B6072">{GEM} {details}</span></span></div>')

def card3(p):
    # 3 · as 2, the words straight on the picture (no white boxes), a faint light halo for reading
    name, status, chip, details, nature, sea, prog = p
    halo = 'text-shadow: 0 0 6px rgba(255,255,255,0.9), 0 0 2px rgba(255,255,255,0.9)'
    return (f'<div style="position: relative; height: 150px; border-radius: 24px; overflow: hidden; box-shadow: 0 6px 14px -8px rgba(20,60,90,0.45)">{picture(nature, sea, 330, 150, True, prog)}'
            f'<span style="position: absolute; top: 12px; inset-inline: 16px; display: flex; flex-direction: column; gap: 4px">'
            f'<span style="display: flex; align-items: center; gap: 8px"><span style="font-size: 17px; font-weight: 600; color: #12141C; {halo}">{name}</span>'
            f'<span style="flex: none; font-size: 13px; font-weight: 600; color: {chip[1]}; background: {chip[0]}; padding: 2px 8px; border-radius: 999px">{status}</span></span>'
            f'<span style="font-size: 13px; font-weight: 500; color: #3B4256; {halo}">{GEM} {details}</span></span></div>')

def head(t, s, dark=False): return (f'<span style="display: flex; flex-direction: column; gap: 4px; padding: 0 4px"><span style="font-size: 20px; font-weight: 600; color: {"#EEF1FA" if dark else "#12141C"}">{t}</span>'
                                    f'<span style="font-size: 13px; color: {"#A9B6D6" if dark else "#5B6072"}">{s}</span></span>')
H = 2540
html = f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>البحّار – بطاقات خطط أخفّ</title>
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
<div dir="rtl" style="width: 390px; min-height: {H}px; box-sizing: border-box; background: #F3F4F8; font-family: 'Readex Pro', system-ui, sans-serif; color: #12141C; padding: 20px 16px 32px; display: flex; flex-direction: column; gap: 20px">
  {head('١ · بطاقة بيضاء وشريط صورة', 'الطبقات شريطاً في الأعلى بألوان أفتح، والكلمات تحته على الأبيض: أخفّ وأوضح للقراءة')}
  {''.join(card1(p, LIGHT, False) for p in PLANS)}
  {head('٢ · الصورة كاملة بألوان أفتح', 'البطاقة كما هي، طبقاتها أفتح ولا تغمق نحو العلم')}
  {''.join(card2(p) for p in PLANS)}
  {head('٣ · الصورة كاملة والكلمات عليها مباشرة', 'مثل ٢، بلا مربعات بيضاء خلف الكلمات؛ هالة فاتحة خفيفة تبقيها مقروءة')}
  {''.join(card3(p) for p in PLANS)}
  {head('٤ · مثل ١ ببطاقتين طويلتين في صف', 'البطاقة البيضاء نفسها أضيق وأطول، اثنتان جنباً إلى جنب: الصورة في الأعلى، وتحتها الاسم وعدد المعلومات والأيام الباقية')}
  <div style="display: flex; gap: 12px; align-items: stretch">{''.join(card4(p) for p in PLANS)}</div>
  <div style="margin: 8px -16px -32px; padding: 20px 16px 32px; background: {DARK['bg']}; display: flex; flex-direction: column; gap: 20px">
    {head('١ ليلاً', 'الشريط بألوان الليل، والبطاقة بلون السطح الليلي', True)}
    {''.join(card1(p, DARK, True) for p in PLANS)}
  </div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":390,"height":{H}}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
open(f'{P}/SailorPlansLight.dc.html', 'w').write(html)
c = json.load(open(f'{P}/canvas.json'))
X0 = 13760
if 'SailorPlansLight.dc.html' not in c['boards']:
    for k, b in c['boards'].items():
        if b.get('page') == 'kids' and b['x'] >= X0 - 30: b['x'] += 470
    for k, nt in c['notes'].items():
        if nt.get('page') == 'kids' and nt['x'] >= X0 - 30: nt['x'] += 470
    c['order'].append('SailorPlansLight.dc.html')
c['boards']['SailorPlansLight.dc.html'] = {"x": X0, "y": 260, "w": 390, "h": H, "title": "Sailor · lighter plan cards: 1 white card + picture strip (light, night), 2 full picture paler, 3 words on the picture, 4 as 1, two tall cards in a row", "radius": 28, "page": "kids"}
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
# a quick look at the strips
open(f'{ROOT}/../planlight.svg', 'w').write('<svg xmlns="http://www.w3.org/2000/svg" width="330" height="430">'
    + picture('desert', 2, 330, 84, True, 0, 48).replace('<svg ', '<svg y="0" ', 1)
    + picture('forest', 4, 330, 84, True, 0.32, 48).replace('<svg ', '<svg y="94" ', 1)
    + nightify(picture('forest', 4, 330, 84, True, 0.32, 48), 0.42).replace('<svg ', '<svg y="188" ', 1)
    + picture('desert', 2, 330, 150, True, 0).replace('<svg ', '<svg y="280" ', 1) + '</svg>')
print('ok')
