"""Sailor v2 · plan page, two concepts (the user, 2026-11-28: "design 1 & 3"; images only after they like one):
1. The treasure map: the page is an old chart; each stop a painted vignette on it, the route an ink line (walked in red
   ink, ahead dashed), the stops ahead under painted fog, the current one ringed, the finish an X with the chest.
3. Collectible cards: each stop a trading card clipped to a rope that runs down the page (the rope is the route:
   taut and coloured where sailed, faded ahead); finished cards face up with a gold frame and their stars, the current
   one face up and glowing, the ones ahead face down (a card back with a ship's wheel), the last a gold chest card.
Frames, paper, rope, fog and card backs are drawn in code; the paintings inside are round-1 pieces standing in for the
real stop art (islands, the chest, the ship's-wheel badge). Day only. Mock only.
Usage: python3 plan_concepts.py <out-dir>"""
import os, sys, math
OUT = sys.argv[1]
PLAN_DIR = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'plan-page'))
_k = open(os.path.join(PLAN_DIR, 'sailor_stations.py'), encoding='utf-8').read()
_k = _k[:_k.index('\ndef board():')]
sys.argv = [sys.argv[0], OUT]
_me = __file__; __file__ = os.path.join(PLAN_DIR, 'sailor_stations.py')   # the helpers find their files beside them
exec(_k)
__file__ = _me

STAR_IMG = '/_blob/28d798dbf0b0a22a624f3587bbc3c1fe'
ART = {
    'tropical': '/_blob/36617866fc4069309d95276bd471a001', 'forest': '/_blob/4c07c550bd260714b406c42d0d3b84ed',
    'desert': '/_blob/3aa1bd981117d18686731b9cbd51cdce', 'snow': '/_blob/eb0b676e920c0b7363aa770c844f39f3',
    'volcano': '/_blob/09dca9e0a7287ab80909f4966c55b9d7', 'finish': '/_blob/426b595e9fc015f5eb85a938369e96e6',
}
CHEST = '/_blob/510f066194ca759e7eb6735c93c16435'     # two chests side by side: closed (left half), open (right half)
BADGES = '/_blob/4a8501f858010342a1864c438ed1b6ee'    # three badges in a row (1536 × 1024): the ship's wheel is the third
STOP_ART = ['tropical', 'forest', 'desert', 'snow', 'volcano']
INKC = '#5A3A1E'; RED = '#A63A2B'; PAPER = '#F3E2BE'


def pstar(on=True, size=18):
    return f'<img src="{STAR_IMG}" alt="" style="width: {size}px; height: {size}px; display: block; {"" if on else "opacity: 0.3; filter: grayscale(1)"}">'


def pstars(n, size=18):
    return '<span style="display: flex; gap: 1px">' + ''.join(pstar(k < n, size) for k in range(3)) + '</span>'


def crop(src, w, h, iw, ih, x, y, extra=''):
    """A window w × h onto an image drawn iw × ih, its top-left at -x, -y."""
    return f'<span style="position: relative; display: block; width: {w}px; height: {h}px; overflow: hidden; flex-shrink: 0; {extra}"><img src="{src}" alt="" style="position: absolute; left: {-x}px; top: {-y}px; width: {iw}px; height: {ih}px; max-width: none"></span>'


def page(title, h, body, extra_css=''):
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
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600;700&amp;family=IBM+Plex+Sans+Arabic:wght@400;500;600&amp;display=swap">
<style>
body{{margin:0}}
a{{color:#5B2BD0}}a:hover{{color:#4A1FB0}}
.pulse{{animation: pulse 2.4s ease-in-out infinite}}
@keyframes pulse{{0%,100%{{transform: scale(0.92); opacity: 0.55}}50%{{transform: scale(1.06); opacity: 1}}}}
{extra_css}
@media (prefers-reduced-motion: reduce){{.pulse,.shine,.sway{{animation: none}}}}
</style>
</helmet>
<div dir="rtl" style="width: 390px; height: {h}px; box-sizing: border-box; position: relative; overflow: hidden; background: #F3F4F8; font-family: {B}; color: #12141C; font-variant-numeric: tabular-nums">
<div aria-hidden="true" style="position: absolute; inset: 0 0 auto 0; height: 320px; background: linear-gradient(180deg, #DDF1FB 0%, #F3F4F8 100%)"></div>
<div style="position: relative; padding: 12px 16px 0; display: flex; flex-direction: column; gap: 12px">
{body}
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":390,"height":{h}}}}}'>
class Component extends DCLogic {{
  renderVals() {{
    return {{}};
  }}
}}
</script>
</body>
</html>
'''


def head(summary_line):
    return f'''<div style="display: flex; align-items: center; justify-content: space-between; height: 48px">{round_b(c, "رجوع", BACK)}{round_b(c, "خيارات", DOTS)}</div>
      <div style="display: flex; flex-direction: column; gap: 8px; padding: 4px 2px">
        <div style="display: flex; gap: 6px">{chip_("الرياضيات", c['sea_t'], c['sea_i'])}{chip_("في الموعد", c['goal_t'], c['goal_i'])}</div>
        <h1 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 28px; line-height: 1.3">{PLAN}</h1>
        <span style="font-size: 15px; color: {c['muted']}">{summary_line}</span>
      </div>
      <div style="display: flex; gap: 8px">{main_btn(c, "تابع: النسبة المئوية").replace('<button style="', '<button style="flex: 1; ')}{soft_btn(c, "اقرأ", c['sea_t'], c['sea_i'])}</div>'''


def quests():
    name, n, l, _, tasks = STOPS[2]
    return box(c, f'''
      <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 10px">
        <span style="display: flex; flex-direction: column; gap: 4px"><span style="align-self: flex-start">{chip_("المحطة الحالية", c['sea_t'], c['sea_i'])}</span><span style="font-family: {T}; font-size: 20px; font-weight: 600">{name}</span></span>
        {pstars(STARS[2], 24)}
      </div>
      <div style="display: flex; align-items: center; gap: 8px"><span style="flex: 1; display: block; height: 8px; border-radius: 4px; background: {c['track']}; overflow: hidden"><span style="display: block; width: {100*l/n:.0f}%; height: 100%; border-radius: 4px; background: {c['prog']}"></span></span><span style="font-size: 13px; color: {c['muted']}">{l} من {n} معلومة</span></div>
      {quest_rows2(tasks).replace(html_star(24), pstar(True, 24))}''', pad='16px', gap=10)


# =====================================================================================================================
# 1 · The treasure map
# =====================================================================================================================
MAP_H = 1330
MPOS = [(268, 150), (118, 380), (270, 610), (116, 840), (268, 1060)]
XPOS = (122, 1245)


def map_paper():
    return f'''<svg aria-hidden="true" width="390" height="{MAP_H}" viewBox="0 0 390 {MAP_H}" style="position: absolute; inset: 0">
      <defs>
        <filter id="tmPaper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="4" result="n"></feTurbulence><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.42  0 0 0 0 0.29  0 0 0 0 0.14  0 0 0 0.16 0"></feColorMatrix></filter>
        <filter id="tmBlot" x="-50%" y="-50%" width="200%" height="200%"><feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="9"></feTurbulence><feColorMatrix type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.38  0 0 0 0 0.16  0 0 0 0.5 -0.12"></feColorMatrix></filter>
        <radialGradient id="tmEdge" cx="0.5" cy="0.5" r="0.75"><stop offset="0.62" stop-color="#8A5A24" stop-opacity="0"></stop><stop offset="1" stop-color="#8A5A24" stop-opacity="0.38"></stop></radialGradient>
        <pattern id="tmGrid" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" fill="none" stroke="{INKC}" stroke-opacity="0.08" stroke-width="1"></path></pattern>
      </defs>
      <rect width="390" height="{MAP_H}" fill="{PAPER}"></rect>
      <rect width="390" height="{MAP_H}" fill="url(#tmGrid)"></rect>
      <rect width="390" height="{MAP_H}" filter="url(#tmBlot)"></rect>
      <rect width="390" height="{MAP_H}" filter="url(#tmPaper)"></rect>
      <rect width="390" height="{MAP_H}" fill="url(#tmEdge)"></rect>
    </svg>'''


def compass(x, y, r=30):
    pts = []
    for k in range(8):
        a = k * math.pi / 4 - math.pi / 2; rr = r if k % 2 == 0 else r * 0.55
        b1 = a - math.pi / 8; b2 = a + math.pi / 8
        pts.append(f'<path d="M{x} {y} L{x + rr * math.cos(a):.1f} {y + rr * math.sin(a):.1f} L{x + r * 0.2 * math.cos(b2):.1f} {y + r * 0.2 * math.sin(b2):.1f} Z" fill="{INKC if k % 2 == 0 else "none"}" stroke="{INKC}" stroke-width="1.2" opacity="0.8"></path>')
    return f'<g>{"".join(pts)}<circle cx="{x}" cy="{y}" r="{r * 0.72}" fill="none" stroke="{INKC}" stroke-width="1" opacity="0.6"></circle><circle cx="{x}" cy="{y}" r="2.5" fill="{RED}"></circle></g>'


def ink_waves():
    marks = [(40, 520), (330, 300), (60, 980), (330, 760), (200, 1180), (340, 1150), (50, 230)]
    return ''.join(f'<path d="M{x} {y} q6 -6 12 0 t12 0 t12 0" fill="none" stroke="{INKC}" stroke-opacity="0.35" stroke-width="1.6" stroke-linecap="round"></path>' for x, y in marks)


def map_route():
    pts = [(338, 34)] + MPOS + [XPOS]
    s = ''
    for i in range(len(pts) - 1):
        (x0, y0), (x1, y1) = pts[i], pts[i + 1]
        my = (y0 + y1) / 2
        d = f'M{x0} {y0} C{x0} {my} {x1} {my} {x1} {y1}'
        if i < 3:
            s += f'<path d="{d}" fill="none" stroke="{RED}" stroke-width="3.6" stroke-linecap="round" opacity="0.9"></path>'
        else:
            s += f'<path d="{d}" fill="none" stroke="{INKC}" stroke-width="3" stroke-linecap="round" stroke-dasharray="7 8" opacity="0.7"></path>'
    xx, xy = XPOS
    s += f'<path d="M{xx - 16} {xy - 16} L{xx + 16} {xy + 16} M{xx + 16} {xy - 16} L{xx - 16} {xy + 16}" stroke="{RED}" stroke-width="7" stroke-linecap="round"></path>'
    return s


def map_stop(i):
    x, y = MPOS[i]
    kind = KIND[i]
    name, n, l, done, tasks = STOPS[i]
    img = f'<img src="{ART[STOP_ART[i]]}" alt="" style="position: absolute; left: {x - 78}px; top: {y - 78}px; width: 156px; height: 156px; {"filter: saturate(0.5) blur(1px); opacity: 0.75;" if kind == "todo" else ""}">'
    extra = ''
    if kind == 'todo':   # painted fog over the stops ahead
        extra += f'<span aria-hidden="true" style="position: absolute; left: {x - 105}px; top: {y - 95}px; width: 210px; height: 190px; border-radius: 50%; background: radial-gradient(closest-side, rgba(247,236,212,0.95) 30%, rgba(247,236,212,0.7) 60%, rgba(247,236,212,0) 100%); filter: blur(4px)"></span>'
        extra += f'<span aria-hidden="true" style="position: absolute; left: {x - 20}px; top: {y - 24}px; width: 40px; height: 40px; border-radius: 20px; background: rgba(255,255,255,0.8); box-shadow: 0 0 0 2px {INKC}; color: {INKC}; font-family: {T}; font-size: 20px; font-weight: 700; display: flex; align-items: center; justify-content: center">{i + 1}</span>'
    if kind == 'done':   # a red ink stamp
        extra += f'<span aria-hidden="true" style="position: absolute; left: {x + (10 if x < 195 else -84)}px; top: {y - 80}px; width: 74px; height: 74px; border-radius: 37px; box-shadow: inset 0 0 0 3px {RED}, inset 0 0 0 7px rgba(0,0,0,0), inset 0 0 0 8.5px {RED}; color: {RED}; transform: rotate(-14deg); display: flex; flex-direction: column; align-items: center; justify-content: center; font-family: {T}; font-size: 13px; font-weight: 700; line-height: 1.1; opacity: 0.85">{icon(CHECK, 16, 3)}رسوت</span>'
    if kind == 'now':
        extra += f'<span aria-hidden="true" class="pulse" style="position: absolute; left: {x - 66}px; top: {y - 58}px; width: 132px; height: 132px; border-radius: 66px; box-shadow: 0 0 0 4px {PIN}, 0 0 24px 6px rgba(142,120,255,0.45)"></span>'
        extra += f'<span aria-hidden="true" style="position: absolute; left: {x - 15}px; top: {y - 92}px; width: 30px; height: 30px; border-radius: 15px; background: #FFFFFF; box-shadow: 0 4px 8px -2px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center"><span style="width: 14px; height: 14px; border-radius: 7px; background: {PIN}"></span></span>'
    # the label: a slip of paper beside it
    left_side = x > 195
    pos = 'left: 14px' if left_side else 'right: 14px'
    line = f'رسوت {done}' if kind == 'done' else (f'{l} من {n} معلومة' if kind == 'now' else 'تنكشف حين تصلها')
    label = f'''<span style="position: absolute; top: {y - 38}px; {pos}; width: 156px; box-sizing: border-box; background: #FBF3E1; border-radius: 4px; box-shadow: 0 0 0 1px rgba(90,58,30,0.35), 2px 3px 0 rgba(90,58,30,0.15); transform: rotate({-2 if left_side else 2}deg); padding: 8px 10px; display: flex; flex-direction: column; gap: 4px; color: {INKC}">
      <span style="font-size: 15px; font-weight: 600">{name}</span>
      <span style="font-size: 13px; opacity: 0.85; white-space: nowrap">{line}</span>{pstars(STARS[i], 16)}</span>'''
    return img + extra + label


def treasure_map():
    stops = ''.join(map_stop(i) for i in range(len(STOPS)))
    xx, xy = XPOS
    finish = f'''{crop(CHEST, 96, 80, 192, 192, 6, 58, f'position: absolute; left: {xx + 34}px; top: {xy - 58}px')}
      <span style="position: absolute; top: {xy - 34}px; right: 14px; width: 120px; box-sizing: border-box; background: #FBF3E1; border-radius: 4px; box-shadow: 0 0 0 1px rgba(90,58,30,0.35), 2px 3px 0 rgba(90,58,30,0.15); transform: rotate(2deg); padding: 8px 10px; display: flex; flex-direction: column; gap: 2px; color: {INKC}">
        <span style="font-size: 15px; font-weight: 600">الكنز</span><span style="display: flex; align-items: center; gap: 4px; font-size: 13px">{pstar(True, 14)}{GOT} من {CHEST_AT} لفتحه</span></span>'''
    hud = f'<span style="position: absolute; top: 14px; left: 14px; display: inline-flex; align-items: center; gap: 6px; height: 40px; padding: 0 14px 0 10px; border-radius: 20px; background: #FBF3E1; box-shadow: 0 0 0 1px rgba(90,58,30,0.35); font-family: {T}; font-size: 17px; font-weight: 600; color: {INKC}">{pstar(True, 24)}{GOT}<span style="font-size: 15px; opacity: 0.6"> / {ALL}</span></span>'
    return f'''<div role="img" aria-label="خريطة الكنز: 5 محطات، رسوت في اثنتين، وأنت في الثالثة" style="position: relative; width: 390px; height: {MAP_H}px; margin: 8px -16px 0; overflow: hidden">
      {map_paper()}
      <svg aria-hidden="true" width="390" height="{MAP_H}" viewBox="0 0 390 {MAP_H}" style="position: absolute; inset: 0">{compass(320, 92, 24)}{ink_waves()}{map_route()}<circle cx="338" cy="34" r="7" fill="{RED}"></circle></svg>
      {stops}{finish}{hud}
      <span style="position: absolute; top: 24px; right: 64px; font-size: 13px; font-weight: 700; color: {RED}">انطلق من هنا</span>
    </div>'''


def board_map():
    body = f'''{head(f"تنتهي في 19 ديسمبر · {DONE_STOPS} من {len(STOPS)} محطات · {LEARNED} من {TOTAL} معلومة")}
      <div style="display: flex; align-items: baseline; justify-content: space-between; padding: 18px 2px 0"><h2 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 20px">خريطة رحلتك</h2><span style="font-size: 13px; color: {c['faint']}">بأي ترتيب تشاء</span></div>
      {treasure_map()}
      <div style="margin-top: -20px; position: relative">{quests()}</div>'''
    return page('Sailor v2 · plan, treasure map', 2050, body)


# =====================================================================================================================
# 3 · Collectible cards on a rope
# =====================================================================================================================
CW3, CH3 = 160, 226
ROWS = [(0, 1), (2, 3), (4, 5)]          # two cards a row: the first on the right (Arabic's start)
ROW_Y = [30, 330, 630]                    # each row's rope height
CARD_X = {0: 390 - 16 - CW3 - 6, 1: 16 + 6}
CARDS_H = 930
SHINE_CSS = '''.shine{position: absolute; inset: 0; background: linear-gradient(115deg, rgba(255,255,255,0) 35%, rgba(255,255,255,0.55) 50%, rgba(255,255,255,0) 65%); background-size: 260% 100%; animation: shine 4.5s ease-in-out infinite; mix-blend-mode: soft-light; pointer-events: none}
@keyframes shine{0%{background-position: 130% 0}60%,100%{background-position: -40% 0}}
.sway{animation: sway 5s ease-in-out infinite; transform-origin: 50% 0}
@keyframes sway{0%,100%{transform: rotate(var(--r))}50%{transform: rotate(calc(var(--r) + 1.2deg))}}'''


def rope_svg():
    s = ''
    for r, y in enumerate(ROW_Y):
        d = f'M8 {y} Q195 {y + 34} 382 {y}'
        walked = r == 0 or r == 1   # rows 1–2 reached (the current card is in row 2)
        s += f'<path d="{d}" fill="none" stroke="#8C6239" stroke-width="5" stroke-linecap="round" opacity="{1 if walked else 0.45}"></path>'
        s += f'<path d="{d}" fill="none" stroke="#C98F55" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="3 5" opacity="{1 if walked else 0.45}"></path>'
        if r < len(ROW_Y) - 1:   # down the side to the next row: the left end in Arabic's flow (the second card's side)
            x = 8
            d2 = f'M{x} {y} C{x - 2} {y + 120} {x + 2} {ROW_Y[r + 1] - 120} {x} {ROW_Y[r + 1]}'
            w2 = r == 0
            s += f'<path d="{d2}" fill="none" stroke="#8C6239" stroke-width="5" stroke-linecap="round" opacity="{1 if w2 else 0.45}"></path><path d="{d2}" fill="none" stroke="#C98F55" stroke-width="2.4" stroke-dasharray="3 5" opacity="{1 if w2 else 0.45}"></path>'
            # the next row starts from the left: its rope comes in from the left end (drawn the same)
    return f'<svg aria-hidden="true" width="390" height="{CARDS_H}" viewBox="0 0 390 {CARDS_H}" style="position: absolute; inset: 0">{s}</svg>'


def pin(x, y):
    return f'<span aria-hidden="true" style="position: absolute; left: {x - 7}px; top: {y - 14}px; width: 14px; height: 30px; border-radius: 3px; background: linear-gradient(90deg, #B98149, #D9A46B 45%, #B98149); box-shadow: 0 2px 3px rgba(0,0,0,0.25); z-index: 3"></span>'


def card_front(i, kind):
    name, n, l, done, tasks = STOPS[i]
    gold = kind == 'done'
    frame = 'linear-gradient(145deg, #FBE7A1, #E3B34C 40%, #F8DC8A 60%, #C9962B)' if gold else 'linear-gradient(145deg, #CFEFFF, #5CC3EE 45%, #B5E8FA 60%, #2E9BDA)'
    line = f'رسوت {done}' if gold else f'{l} من {n} معلومة'
    glow = '' if gold else 'box-shadow: 0 0 0 3px rgba(142,120,255,0.9), 0 0 26px 6px rgba(142,120,255,0.45), 0 14px 26px -12px rgba(20,60,90,0.55);'
    return f'''<div style="position: relative; width: {CW3}px; height: {CH3}px; border-radius: 16px; padding: 5px; box-sizing: border-box; background: {frame}; {glow or 'box-shadow: 0 14px 26px -12px rgba(20,60,90,0.55);'}">
      <div style="position: relative; width: 100%; height: 100%; border-radius: 12px; overflow: hidden; background: #FFFDF6; display: flex; flex-direction: column">
        <div style="position: relative; height: 122px; background: linear-gradient(180deg, #CDEFFB, #8FD3F2); display: flex; align-items: center; justify-content: center; overflow: hidden">
          <img src="{ART[STOP_ART[i]]}" alt="" style="width: 150px; height: 150px; margin-top: 8px">
          <span style="position: absolute; top: 6px; right: 6px; width: 24px; height: 24px; border-radius: 12px; background: rgba(255,255,255,0.9); color: {c['prim']}; font-family: {T}; font-size: 13px; font-weight: 700; display: flex; align-items: center; justify-content: center">{i + 1}</span>
          {'<span class="shine"></span>' if gold else ''}
        </div>
        <div style="margin: -12px 8px 0; position: relative; background: {c['prim']}; color: #FFFFFF; border-radius: 8px; padding: 5px 8px; text-align: center; font-size: 15px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{name}</div>
        <div style="flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px">{pstars(STARS[i], 22)}<span style="font-size: 13px; color: {c['muted']}">{line}</span></div>
      </div></div>'''


def card_back(i, final=False):
    if final:
        art = crop(CHEST, 112, 96, 224, 224, 6, 66)
        title, line = 'كنز الرحلة', f'{GOT} من {CHEST_AT} نجمة'
        bg = 'linear-gradient(145deg, #FBE7A1, #E3B34C 45%, #C9962B)'
        inner = 'radial-gradient(circle at 50% 38%, #3B4A73, #263048 70%)'
    else:
        art = crop(BADGES, 92, 92, 412, 275, 285, 70)    # the ship's-wheel badge
        title, line = f'المحطة {i + 1}', 'اكشفها حين تصلها'
        bg = 'linear-gradient(145deg, #3B4A73, #263048)'
        inner = 'repeating-linear-gradient(45deg, rgba(255,255,255,0.05) 0 8px, rgba(255,255,255,0) 8px 16px), radial-gradient(circle at 50% 40%, #34406A, #1E2740 75%)'
    return f'''<div style="position: relative; width: {CW3}px; height: {CH3}px; border-radius: 16px; padding: 5px; box-sizing: border-box; background: {bg}; box-shadow: 0 14px 26px -12px rgba(20,60,90,0.55)">
      <div style="width: 100%; height: 100%; border-radius: 12px; background: {inner}; box-shadow: inset 0 0 0 1.5px rgba(255,255,255,0.18); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; color: #FFFFFF">
        {art}<span style="font-family: {T}; font-size: 17px; font-weight: 600">{title}</span><span style="font-size: 13px; opacity: 0.8">{line}</span></div></div>'''


def cards():
    out = ''
    for r, row in enumerate(ROWS):
        for side, i in enumerate(row):
            x = CARD_X[side]; y = ROW_Y[r] + 22
            tilt = [-3, 3][side] * (1 if r % 2 == 0 else -1)
            if i < len(STOPS):
                kind = KIND[i]
                face = card_back(i) if kind == 'todo' else card_front(i, kind)
            else:
                face = card_back(i, final=True)
            out += f'<div class="sway" style="--r: {tilt}deg; position: absolute; left: {x}px; top: {y}px; transform: rotate({tilt}deg)">{face}</div>'
            out += pin(x + CW3 / 2, ROW_Y[r] + 19 + (14 if 40 < x + CW3 / 2 < 350 else 0))
    hud = f'<span style="position: absolute; top: -24px; left: 0; display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 12px 0 8px; border-radius: 18px; background: #FFFFFF; box-shadow: {c["sticker"]}; font-family: {T}; font-size: 15px; font-weight: 600">{pstar(True, 20)}{GOT} / {ALL}</span>'
    return f'<div style="position: relative; width: 390px; height: {CARDS_H}px; margin: 40px -16px 0">{rope_svg()}{out}</div>'


def board_cards():
    body = f'''{head(f"تنتهي في 19 ديسمبر · {DONE_STOPS} من {len(STOPS)} بطاقات · {LEARNED} من {TOTAL} معلومة")}
      <div style="display: flex; align-items: baseline; justify-content: space-between; padding: 18px 2px 0"><h2 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 20px">بطاقات رحلتك</h2><span style="display: inline-flex; align-items: center; gap: 4px; font-size: 13px; color: {c['faint']}">{pstar(True, 16)}{GOT} من {ALL} نجمة</span></div>
      {cards()}
      {quests()}'''
    return page('Sailor v2 · plan, collectible cards', 1660, body, SHINE_CSS)


os.makedirs(OUT, exist_ok=True)
open(os.path.join(OUT, 'SailorV2PlanMap.dc.html'), 'w', encoding='utf-8').write(board_map())
open(os.path.join(OUT, 'SailorV2PlanCards.dc.html'), 'w', encoding='utf-8').write(board_cards())
print('wrote SailorV2PlanMap, SailorV2PlanCards')
