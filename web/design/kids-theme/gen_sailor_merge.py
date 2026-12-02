"""Sailor home: the weekly stars merged with the welcome scene, two mock-ups from SailorHome.dc.html.
A · overlap: the scene as it is; the weekly card (Sunrise colours) rises into it and floats on the waves.
B · full merge: a taller scene; the week's seven stars arc across the sky with the day letters; goal tag and +23 as pills above the sea."""
import json, math, re, sys, os
ROOT = sys.argv[1]
PREVIEW = len(sys.argv) > 2 and sys.argv[2] == 'preview'
here = os.path.dirname(os.path.abspath(__file__))
P = f'{ROOT}/project'
base = open(f'{P}/SailorHome.dc.html').read()
if '<!-- Learning days: stars -->' not in base:
    sys.exit('SailorHome already merged: run gen_sailor.py first, then this')
wk = {}
exec(open(f'{here}/gen_week_options.py').read().split('def card(O):')[0].replace('ROOT = sys.argv[1]', 'ROOT = None'), wk)
SUN = wk['OPTIONS'][0]; STAR = wk['STAR']; GEM = wk['GEM']; DAYS, LEARNED, TILT = wk['DAYS'], wk['LEARNED'], wk['TILT']
SEA = '#2E9BDA'

def scene(W, H, horizon, sun, boat, birds=True, sky_extra=''):
    """The welcome scene with a movable horizon (the same drawing rules as gen_sailor's)."""
    def wave(y, amp, length, col, op=1, phase=0):
        d = f'M-20 {y}'; x = -20 + phase
        while x < W + 40:
            d += f' q{length / 4:.1f} -{amp} {length / 2:.1f} 0 t{length / 2:.1f} 0'; x += length
        return f'<path d="{d} V{H + 10} H-20Z" fill="{col}" opacity="{op}"></path>'
    h = horizon; sx, sy = sun; bx, by = boat
    return (f'<svg aria-hidden="true" width="100%" viewBox="0 0 {W} {H}" style="display: block">'
            '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1DA"></stop><stop offset="0.6" stop-color="#E4F1FA"></stop><stop offset="1" stop-color="#CBE9F7"></stop></linearGradient>'
            '<radialGradient id="sunGlow"><stop offset="0" stop-color="#FFE2A6" stop-opacity="0.95"></stop><stop offset="1" stop-color="#FFE2A6" stop-opacity="0"></stop></radialGradient>'
            '<radialGradient id="starGlow"><stop offset="0" stop-color="#FFE7A0" stop-opacity="0.9"></stop><stop offset="1" stop-color="#FFE7A0" stop-opacity="0"></stop></radialGradient>'
            '<linearGradient id="seaFar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FCFF0"></stop><stop offset="1" stop-color="#4DB4E6"></stop></linearGradient></defs>'
            f'<rect width="{W}" height="{H}" fill="url(#sky)"></rect>'
            f'<circle cx="{sx}" cy="{sy}" r="64" fill="url(#sunGlow)"></circle><circle cx="{sx}" cy="{sy}" r="27" fill="#FFD27A"></circle><circle cx="{sx - 7}" cy="{sy - 7}" r="9" fill="#FFE6AE" opacity="0.8"></circle>'
            + (f'<path d="M196 {h - 86} q5 -5 10 0 q5 -5 10 0 M232 {h - 64} q4 -4 8 0 q4 -4 8 0" stroke="#7D8AA0" stroke-width="1.6" fill="none" stroke-linecap="round"></path>' if birds else '')
            + sky_extra +
            f'<rect x="0" y="{h}" width="{W}" height="{H - h}" fill="url(#seaFar)"></rect>'
            f'<path d="M214 {h + 2} q14 -16 30 -10 q10 -12 22 -2 q10 0 14 12z" fill="#81C19A"></path><path d="M214 {h + 2} h66" stroke="#E8D497" stroke-width="3"></path>'
            f'<path d="M292 {h + 2} q8 -9 16 -5 q8 -4 12 5z" fill="#98CFAD"></path><path d="M18 {h + 2} q10 -8 20 -4 q8 -6 14 4z" fill="#A8D6BA"></path>'
            + wave(h + 14, 5, 70, '#5DBDE9', 0.9, 0) + wave(h + 30, 6, 90, '#45ACE0', 1, 20) + wave(h + 52, 7, 110, '#3A9FD8', 1, -30) + wave(h + 76, 8, 130, SEA, 1, 10) +
         # no wave crests on the open sea (user, 2026-11-15): only the boat's wake
            f'<g transform="translate({bx} {by}) rotate(-4)"><path d="M18 -6 V30" stroke="#8A5A2B" stroke-width="2.4"></path>'
            '<path d="M21 -3 V27 H44 Q38 10 21 -3z" fill="#8E78FF"></path><path d="M21 -3 V27 H31 Q29 10 21 -3z" fill="#A996FF"></path>'
            '<path d="M15 2 V27 H2 Q6 14 15 2z" fill="#FFFFFF"></path><path d="M0 28 H46 L39 40 H8z" fill="#FF8A6B"></path><path d="M24 28 H46 L39 40 H24z" fill="#E86E52"></path>'
            '<path d="M-6 44 q8 -5 16 0 q8 5 16 0 q8 -5 16 0 q8 5 16 0" stroke="#FFFFFF" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.8"></path></g></svg>')

# pieces of the current home
h0 = base.index('<div style="position: relative; overflow: hidden; background: #2E9BDA">')
c0 = base.index('<div style="display: flex; flex-direction: column; gap: 12px; padding: 16px 16px 0">')
hero_old = base[h0:c0]
greet = re.search(r'<div style="position: absolute; top: 20px; left: 16px; right: 16px">.*?</div>\s*</div>', hero_old, re.S).group(0)
gem_pill = re.search(r'<span style="position: absolute; top: 96px; right: 16px;.*?</span>', hero_old, re.S).group(0)
w0 = base.index('<!-- Learning days: stars -->')
w1 = base.index('<div style="display: flex; align-items: center; justify-content: space-between; min-height: 36px', w0)

def stars_row(O, size=40):
    return ''.join(
        f'<span style="display: flex; flex-direction: column; align-items: center; gap: 6px">'
        f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 40 40" style="transform: rotate({t}deg)"><path d="{STAR}" fill="{O["on"] if l else O["off"]}" stroke="{O["onEdge"] if l else O["offEdge"]}" stroke-width="3" stroke-linejoin="round"></path></svg>'
        f'<span style="font-size: 12px; font-weight: 600; color: {O["day"] if l else O["dayOff"]}">{d}</span></span>'
        for d, l, t in zip(DAYS, LEARNED, TILT))

# ── A · overlap ──
card_A = f'''<div style="position: relative; z-index: 1; margin: -86px 16px 0; background: {SUN['bg']}; border-radius: 28px; padding: 16px; display: flex; flex-direction: column; gap: 14px; box-shadow: 0 0 0 1px {SUN['ring']}, 0 18px 30px -18px rgba(20,60,90,0.55)">
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px">
        <span style="display: flex; flex-direction: column; gap: 2px"><span style="font-size: 17px; font-weight: 600">نجومي هذا الأسبوع</span><span style="font-size: 13px; color: {SUN['sub']}">تعلّمتِ 4 أيام، وهدفك 3</span></span>
        <span style="padding: 6px 12px; border-radius: 999px; background: {SUN['chipBg']}; color: {SUN['chipInk']}; font-size: 13px; font-weight: 600">✓ هدف الأسبوع</span>
      </div>
      <div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px">{stars_row(SUN)}</div>
      <span style="display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-radius: 16px; background: {SUN['pillBg']}; font-size: 14px; color: {SUN['pillInk']}"><b style="font-size: 17px; font-weight: 600">+23</b>{GEM}<span>معلومة هذا الأسبوع</span></span>
    </div>'''
hero_A = (f'<div style="position: relative; overflow: hidden; background: {SEA}">\n    {scene(362, 300, 146, (92, 118), (170, 150))}\n    {greet}\n    {gem_pill}\n  </div>\n  {card_A}\n  ')
A = base[:h0] + hero_A + base[c0:w0] + base[w1:]

# ── B · full merge: stars in the sky ──
W, H, HZ = 362, 360, 250
cx, cy, R = 181, 300, 210     # the arc's circle: stars sit on its upper rim
xs = [302 - i * 40.3 for i in range(7)]   # RTL: Saturday on the right
pts = [(x, cy - math.sqrt(max(R * R - (x - cx) ** 2, 0)) + 10) for x in xs]
sky = ''
for (x, y), l in zip(pts, LEARNED):
    if l: sky += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="26" fill="url(#starGlow)"></circle>'
for (x, y), l, t in zip(pts, LEARNED, TILT):
    sky += (f'<g transform="translate({x - 18:.1f} {y - 18:.1f}) rotate({t} 18 18) scale(0.9)"><path d="{STAR}" fill="{"#FFC93D" if l else "rgba(255,255,255,0.55)"}" '
            f'stroke="#FFFFFF" stroke-width="3" stroke-linejoin="round"></path></g>')
sky += f'<path d="M{pts[0][0]:.1f} {pts[0][1] + 34:.1f} ' + ' '.join(f'L{x:.1f} {y + 34:.1f}' for x, y in pts[1:]) + '" stroke="#FFFFFF" stroke-width="1.4" stroke-dasharray="1 6" stroke-linecap="round" fill="none" opacity="0.8"></path>'
letters = ''.join(f'<span style="position: absolute; top: {(y + 22) / H * 100:.2f}%; left: {x:.0f}px; transform: translateX(-50%); font-size: 12px; font-weight: 700; color: {"#5A3A12" if l else "#9A8A78"}">{d}</span>'
                  for (x, y), l, d in zip(pts, LEARNED, DAYS))
pct = lambda v, tot: f'{v / tot * 100:.2f}%'
letters = re.sub(r'left: ([0-9.]+)px', lambda m: f'left: {pct(float(m.group(1)), W)}', letters)
B_over = (f'<span style="position: absolute; top: {(HZ - 50) / H * 100:.2f}%; left: 50%; transform: translateX(-50%); display: inline-flex; gap: 8px; white-space: nowrap">'
          f'<span style="display: inline-flex; align-items: center; height: 32px; padding: 0 12px; border-radius: 16px; background: {SUN["chipBg"]}; color: {SUN["chipInk"]}; font-size: 13px; font-weight: 600">4 أيام · ✓ هدف الأسبوع</span>'
          f'<span style="display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; border-radius: 16px; background: rgba(255,255,255,0.9); color: #5A3A12; font-size: 13px"><b style="font-size: 15px; font-weight: 700">+23</b>{GEM}معلومة</span></span>')
gem_B = gem_pill.replace('top: 96px; right: 16px;', 'top: 20px; left: 16px;')
greet_B = greet
hero_B = (f'<div style="position: relative; overflow: hidden; background: {SEA}">\n    {scene(W, H, HZ, (300, HZ - 6), (60, HZ + 4), birds=False, sky_extra=sky)}\n    {greet_B}\n    {letters}\n    {B_over}\n  </div>\n  ')
B = base[:h0] + hero_B + base[c0:w0] + base[w1:]
B = B.replace('<div dir="rtl" style="position: relative; width: 390px;', '<div dir="rtl" style="position: relative; width: 390px;', 1)

if PREVIEW:
    open(os.path.join(ROOT, '..', 'merge_B_scene.svg'), 'w').write(scene(W, H, HZ, (300, HZ - 6), (60, HZ + 4), birds=False, sky_extra=sky).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ', 1).replace('width="100%"', f'width="{W}" height="{H}"'))
    open(os.path.join(ROOT, '..', 'merge_A_scene.svg'), 'w').write(scene(362, 300, 146, (92, 118), (170, 150)).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ', 1).replace('width="100%"', 'width="362" height="300"'))
    print('previews'); sys.exit(0)
open(f'{P}/SailorHomeMergeA.dc.html', 'w').write(A.replace('<title>البحّار – الرئيسية</title>', '<title>البحّار – الرئيسية · دمج أ</title>'))
# the user chose A (2026-11-15): it becomes the Sailor home itself
# practice section = option 5 from the practice canvas (user: "apply five"): see all, carry on, two start cards, last finished
_pg = {'__file__': f'{here}/gen_practice.py', '__name__': 'practice'}
_av = sys.argv; sys.argv = ['x', os.path.join(os.path.dirname(ROOT), 'practice')]
exec(open(f'{here}/gen_practice.py').read().split('if PREVIEW:')[0], _pg)
sys.argv = _av
_sec = _pg['section'](True)
_sec = _sec[_sec.index('<div style="display: flex; align-items: center; justify-content: space-between; min-height: 36px'):]   # drop the board's caption
_sec = _sec.replace('min-height: 36px; margin-top: 4px; padding: 0 4px', 'min-height: 36px; margin-top: 8px; padding: 0 4px', 1)
_i = A.index('>تماريني</h2>'); _a = A.rfind('<div', 0, _i)
_j = A.index('>خريطة معرفتي</h2>'); _b = A.rfind('<div', 0, _j)
A = A[:_a] + _sec + '\n\n    ' + A[_b:]
A = A.replace('min-height: 2360px', 'min-height: 2520px').replace('"height":2360', '"height":2520')  # the section is taller
open(f'{P}/SailorHome.dc.html', 'w').write(A)
open(f'{P}/SailorHomeMergeB.dc.html', 'w').write(B.replace('<title>البحّار – الرئيسية</title>', '<title>البحّار – الرئيسية · دمج ب</title>'))
c = json.load(open(f'{P}/canvas.json'))
Hb = c['boards']['SailorHome.dc.html']['h']
new = {'SailorHomeMergeA.dc.html': (7650, 'Sailor home · A: weekly card overlaps the welcome scene (Sunrise colours)'),
       'SailorHomeMergeB.dc.html': (8120, 'Sailor home · B: the week\'s stars in the sky of the welcome scene')}
first = 'SailorHomeMergeB.dc.html' not in c['boards']
for f, (x, t) in new.items():
    c['boards'][f] = {"x": x, "y": 260, "w": 390, "h": Hb, "title": t, "radius": 28, "page": "kids"}
    if f not in c['order']: c['order'].append(f)
if first:
    for k in ('KidsShapesHome', 'KidsShapesScreen', 'KidsShapesSoft', 'KidsShapesSky', 'KidsShapesMosaic'):
        c['boards'][k + '.dc.html']['x'] += 940
    c['notes']['kidsM']['x'] += 940; c['notes']['kidsMvar']['x'] += 940
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok')
