"""Sailor home on a tablet (834 wide) and the web (1280 wide, an 834 column), from SailorHomeCurrent, as the live wide homes lay out:
plans three across (TabletHome), books a grid four across, practice to carry on two across, the weekly card full width
(the companion's banner is hidden). The welcome scene widens (cropped, never stretched); the map card is left as it is (on hold),
only kept to a sensible height. Run after gen_sailor_current.py; SAILOR_DARK=night gen_sailor_dark.py builds the night ones.
Usage: python3 gen_sailor_wide.py <canvas root>"""
import sys, re, json
ROOT = sys.argv[1]; P = f'{ROOT}/project'
BASE = open(f'{P}/SailorHomeCurrent.dc.html').read()
SCENE_PHONE = re.search(r'<svg aria-hidden="true" width="100%" viewBox="0 0 362 300".*?</svg>', BASE, re.S).group(0)

PLANS_START = '<a href="#" aria-label="خطة العلوم'
PLANS_END = re.compile(r'بقيت 9 أيام</span></span></a>', re.S)
LIB = 'display: flex; gap: 14px; margin: -2px -16px 0; padding: 14px 16px 4px; overflow-x: auto'
CARRY_START = '<a href="#" style="display: flex; align-items: center; gap: 12px; border-radius: 24px; padding: 12px;'
CARRY_END = re.compile(r'>أكمل</span></a>')

def one(s, a, b):
    if a not in s: raise SystemExit('not found: ' + a[:70])
    return s.replace(a, b, 1)

SCALE = 390 / 362   # the phone's scene scale (px per unit)
def wide_scene(W):
    """the welcome scene as wide as the screen, every piece at the phone's size: the sun (or moon) mid-sky, clear of the
    profile picture; the boat between the profile picture's side and the sun, never under it, never behind the weekly card"""
    sc = SCENE_PHONE
    U = round(W / SCALE)
    defs = re.search(r'<defs>.*?</defs>', sc, re.S).group(0)
    sun = re.search(r'<circle cx="92" cy="118" r="64".*?opacity="0.8"></circle>', sc, re.S).group(0)
    birds = re.search(r'<path d="M196 60[^>]*></path>', sc).group(0)
    boat = re.search(r'<g transform="translate\(170 150\) rotate\(-4\)">.*?</g>', sc, re.S).group(0)
    big = re.search(r'<path d="M214 148 q14.*?</path><path d="M214 148 h66"[^>]*></path>', sc, re.S).group(0)
    small = re.search(r'<path d="M292 148[^>]*></path>', sc).group(0); left = re.search(r'<path d="M18 148[^>]*></path>', sc).group(0)
    def waves(y, seg, amp, fill, op):
        n = int((U + 40) / (2 * seg)) + 2
        return f'<path d="M-20 {y} ' + f'q{seg / 2} -{amp} {seg} 0 t{seg} 0 ' * n + f'V310 H-20Z" fill="{fill}" opacity="{op}"></path>'
    sun_x = U / 2; boat_x = 110 if W < 1000 else 300
    isl = [(big, U * 0.64 - 214), (small, U * 0.83 - 292), (left, 12)] + ([(big, U * 0.86 - 214)] if W >= 1000 else [])
    g = lambda body, dx: f'<g transform="translate({dx:.0f} 0)">{body}</g>'
    return (f'<svg aria-hidden="true" width="100%" viewBox="0 0 {U} 300" data-wide="{sun_x - 92:.0f}" data-u="{U}" style="display: block">{defs}'
            f'<rect width="{U}" height="300" fill="url(#sky)"></rect>{g(sun, sun_x - 92)}{birds}'
            f'<rect x="0" y="146" width="{U}" height="154" fill="url(#seaFar)"></rect>' + ''.join(g(p, dx) for p, dx in isl)
            + waves(160, 35, 5, '#5DBDE9', 0.9) + waves(176, 45, 6, '#45ACE0', 1) + waves(198, 55, 7, '#3A9FD8', 1) + waves(222, 65, 8, '#2E9BDA', 1)
            + boat.replace('translate(170 150)', f'translate({boat_x} 150)') + '</svg>')

def wide(W, pad, col, H, title):
    s = BASE
    inner = col - 2 * pad                     # the content's width
    side = f'max({pad}px, calc(50% - {col // 2 - pad}px))'   # the column's inline inset
    s = re.sub(r'<title>[^<]*</title>', f'<title>{title}</title>', s, count=1)
    s = one(s, 'width: 390px; min-height: 2400px', f'width: {W}px; min-height: {H}px').replace('"width":390,"height":2400', f'"width":{W},"height":{H}')
    # the scene, drawn wide at the phone's scale (user: a stretched or cropped phone scene made everything too big)
    i = s.find('<svg aria-hidden="true" width="100%" viewBox="0 0 362 300"'); j = s.find('</svg>', i) + 6
    s = s[:i] + wide_scene(W) + s[j:]
    s = one(s, 'position: absolute; top: 20px; left: 16px; right: 16px', f'position: absolute; top: 28px; left: {side}; right: {side}')
    # the weekly card stays phone-wide (user: full width was too wide), at the column's start; the scene shows beside it
    s = one(s, 'margin: -86px 16px 0;', f'margin: -86px 0 0; margin-inline-start: {side}; align-self: flex-start; width: 400px; box-sizing: border-box;')
    # the sections' column
    s = one(s, 'display: flex; flex-direction: column; gap: 12px; padding: 16px 16px 0', f'display: flex; flex-direction: column; gap: 16px; padding: 20px 0 0; width: {inner}px; margin: 0 auto')
    # plans: three across (a third plan to fill the row)
    i = s.find(PLANS_START); j = PLANS_END.search(s, i).end()
    plans = s[i:j]
    m = re.search(r'<a href="#" aria-label="خطة العلوم.*?</a>', plans, re.S).group(0)
    third = (m.replace('خطة العلوم: 14 من 46، بقيت 5 أيام، متأخر', 'خطة الرياضيات: 30 من 40، بقيت 12 يوماً، متقدّم').replace('>العلوم<', '>الرياضيات<')
              .replace('color: #9A5800; background: #FEF3E2', 'color: #0F766E; background: #E2F6F3').replace('>متأخر<', '>متقدّم<')
              .replace('الصفحات 12–40 · 14 من 46 · بقيت 5 أيام', 'الصفحات 50–72 · 30 من 40 · بقي 12 يوماً'))
    grid = (f'<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px">'
            + (plans + third).replace('display: block; height: 150px', 'display: block; height: 170px') + '</div>')
    s = s[:i] + grid + s[j:]
    s = s.replace('viewBox="0 0 330 150" style="display: block; position: absolute; inset: 0"', 'viewBox="0 0 330 150" preserveAspectRatio="xMidYMid slice" style="display: block; position: absolute; inset: 0; height: 100%"')
    # the chips sit on a narrower card: the pages line goes under, wrapping
    s = s.replace('height: 26px; padding-inline: 10px; border-radius: 999px; background: rgba(255,255,255,0.9)', 'min-height: 26px; padding: 3px 10px; border-radius: 13px; background: rgba(255,255,255,0.9); max-width: 100%; box-sizing: border-box')
    # books: a grid four across; the open button on each cover's bottom edge
    bw = (inner - 3 * 20) / 4; ch = bw * 4 / 3
    s = one(s, LIB, 'display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px; padding: 14px 0 4px')
    s = one(s, 'position: relative; flex: 0 0 120px;', 'position: relative; min-width: 0;')
    s = one(s, 'top: 128px; inset-inline-end: -6px', f'top: {ch - 34:.0f}px; inset-inline-end: -6px')
    # practice: carrying on, two across
    i = s.find(CARRY_START); j = CARRY_END.search(s, i).end()
    s = s[:i] + f'<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px">{s[i:j]}</div>' + s[j:]
    # the map card (on hold): only a sensible height
    s = one(s, '<svg aria-hidden="true" width="100%" height="auto" viewBox="0 90 362 400" style="display: block">',
            '<svg aria-hidden="true" width="100%" height="360" viewBox="0 90 362 400" preserveAspectRatio="xMidYMid slice" style="display: block">')
    return s

OUT = [('SailorHomeTablet', 834, 28, 834, 2100, 'البحّار – الرئيسية على الجهاز اللوحي', 'Sailor home · tablet (834), current functionality, light'),
       ('SailorHomeWeb', 1280, 32, 834, 2140, 'البحّار – الرئيسية على الويب', 'Sailor home · web, wide (1280, an 834 column), light')]
c = json.load(open(f'{P}/canvas.json'))
X0 = 18460
widths = sum(w + 80 for _, w, *_ in OUT) * 2
if 'SailorHomeTablet.dc.html' not in c['boards']:
    for k, b in c['boards'].items():
        if b.get('page') == 'kids' and b['x'] >= X0 - 30: b['x'] += widths
    for k, nt in c['notes'].items():
        if nt.get('page') == 'kids' and nt['x'] >= X0 - 30: nt['x'] += widths
    for name, *_ in OUT: c['order'] += [name + '.dc.html', name + 'Night.dc.html']
x = X0
for name, W, pad, col, H, title, t in OUT:
    open(f'{P}/{name}.dc.html', 'w').write(wide(W, pad, col, H, title))
    c['boards'][name + '.dc.html'] = {"x": x, "y": 260, "w": W, "h": H, "title": t, "radius": 28, "page": "kids"}
    c['boards'][name + 'Night.dc.html'] = {"x": x + W + 80, "y": 260, "w": W, "h": H, "title": t.replace('light', 'dark = night'), "radius": 28, "page": "kids"}
    x += 2 * (W + 80)
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok')
