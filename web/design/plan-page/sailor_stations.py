"""Plan page in Sailor: one picture behind the whole voyage (the plan card's nature bands, run down the page and
changing as it goes: forest, a sea, deeper forest, a second sea, then desert to the flag), white station cards on it
in turn on either side, each carrying its stop's mark on its inner edge, and the route crossing the land and the seas
between them (solid white walked, white dots ahead, done stops in the sea, the white pin with the violet middle).
Day only. Mock only.  Usage: python3 sailor_stations.py <out-dir>"""
import os, sys, math
OUT = sys.argv[1]
_here = os.path.dirname(os.path.abspath(__file__))
_k = open(os.path.join(_here, 'sailor_cards.py'), encoding='utf-8').read()
_k = _k[:_k.index('\ndef board():')].replace("os.path.dirname(os.path.abspath(__file__))", repr(_here))
exec(_k)

MAPW = 390                       # full bleed
CW2 = 272                        # a station card's width
SIDE_X = {0: (MAPW - 16 - CW2, MAPW - 16), 1: (16, 16 + CW2)}    # even cards on the right (Arabic's start), odd on the left
GUT = {0: 34, 1: MAPW - 34}      # the free strip beside each card, where the route runs
H2 = {'done': 124, 'now': 306, 'todo': 86}
GAP2 = 74
TOP0 = 96


def tops2():
    y, out = TOP0, []
    for k in KIND:
        out.append(y)
        y += H2[k] + GAP2
    return out, y


TOPS2, AFTER = tops2()
FLAG2 = (118, AFTER + 74)
FIN_TOP = AFTER + 96
MAPH = FIN_TOP + 140


def node_xy(i):
    left, right = SIDE_X[i % 2]
    return (left if i % 2 == 0 else right), TOPS2[i] + 36


# the bands, top to bottom (y edges); the second sea hands over from forest to desert
BANDS = [('#F6F1DE', 0), ('#E4F3D6', 230), (SEA_DEEP, TOPS2[1] + H2['done'] + 8), ('#D2ECC2', TOPS2[2] - 6),
         ('#C1E4AE', TOPS2[2] + 240), (SEA_DEEP, TOPS2[3] + H2['todo'] + 10), ('#FCF0D6', TOPS2[4] - 4), ('#F5DDB0', TOPS2[4] + 150)]
SEA_W = 96


def band_y(i):
    col, y = BANDS[i]
    return y


def edge(i, x):
    return band_y(i) + (0 if i == 0 else 8 * math.sin(x / 26 + i * 1.9))


def band_paths():
    s = ''
    xs = list(range(-10, MAPW + 11, 12)) + [MAPW + 10]
    for i, (col, y) in enumerate(BANDS):
        top = [(x, edge(i, x)) for x in xs]
        if i + 1 < len(BANDS):
            nxt = BANDS[i + 1][1]
            if col == SEA_DEEP:
                pass
            bot = [(x, edge(i + 1, x)) for x in reversed(xs)]
        else:
            bot = [(x, MAPH + 10) for x in reversed(xs)]
        s += '<path d="M' + ' L'.join(f'{x} {y_:.1f}' for x, y_ in top + bot) + f'Z" fill="{col}"></path>'
        if col == SEA_DEEP:   # a lighter shallow line along the sea's upper edge
            s += '<path d="M' + ' L'.join(f'{x} {edge(i, x) + 6:.1f}' for x in xs) + '" fill="none" stroke="#C2E9F8" stroke-width="5" stroke-linecap="round"></path>'
    return s


def route_paths():
    walked_to = 2   # in card 2 (the pin)
    pts = []
    sx, sy = MAPW - 70, 34
    s = ''
    # the start → node 0
    n0x, n0y = node_xy(0)
    d0 = f'M{sx} {sy} C{sx} {sy + 40} {GUT[0] + 40} {n0y - 40} {GUT[0]} {n0y - 18} Q{GUT[0]} {n0y} {n0x} {n0y}'
    segs = [d0]
    for i in range(len(STOPS)):
        x0, y0 = node_xy(i)
        g0 = GUT[i % 2]
        bottom = TOPS2[i] + H2[KIND[i]]
        ym = bottom + GAP2 / 2
        if i + 1 < len(STOPS):
            x1, y1 = node_xy(i + 1)
            g1 = GUT[(i + 1) % 2]
        else:
            x1, y1 = FLAG2[0] + 2, FLAG2[1]
            g1 = GUT[0]
        d = f'M{x0} {y0} Q{g0} {y0} {g0} {y0 + 26} L{g0} {ym - 26} C{g0} {ym + 6} {g1} {ym - 6} {g1} {ym + 26}'
        if i + 1 < len(STOPS):
            d += f' L{g1} {y1 - 26} Q{g1} {y1} {x1} {y1}'
        else:
            d += f' Q{g1} {y1} {x1} {y1}'
        segs.append(d)
    for k, d in enumerate(segs):
        if k <= walked_to:
            s += f'<path d="{d}" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"></path>'
        else:
            s += f'<path d="{d}" fill="none" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="1 12"></path>'
    s += f'<circle cx="{sx}" cy="{sy}" r="10" fill="#FFFFFF"></circle><circle cx="{sx}" cy="{sy}" r="4.5" fill="{FLAG_C}"></circle>'
    return s


def objects():
    # beside each card, in the free half of its strip (the route keeps to the outer half)
    o = [('flowers', 70, 60), ('tree_round', 76, TOPS2[0] + 112), ('bush', 316, TOPS2[1] + 104), ('tree_pine', 70, TOPS2[2] + 150),
         ('tree_pine', 84, TOPS2[2] + 250), ('bush', 318, TOPS2[3] + 78), ('tree_palm', 64, TOPS2[4] + 118), ('tree_cactus', 40, FIN_TOP + 96),
         ('rocks', 340, FIN_TOP - 40)]
    return ''.join(f'<g transform="translate({x} {y}) scale(1.7)">{NATURE_OBJ[n]}</g>' for n, x, y in o)


def marks():
    s = ''
    for i in range(len(STOPS)):
        x, y = node_xy(i)
        kind = KIND[i]
        if kind == 'done':
            s += f'<circle cx="{x}" cy="{y}" r="20" fill="#FFFFFF" filter="url(#stk2)"></circle><circle cx="{x}" cy="{y}" r="16.5" fill="{SEA}"></circle><path d="M{x-6.5} {y+0.5} l4.5 4.5 l9 -9.5" fill="none" stroke="#FFFFFF" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"></path>'
        elif kind == 'now':
            s += f'<circle cx="{x}" cy="{y}" r="21" fill="#FFFFFF" filter="url(#stk2)"></circle><circle cx="{x}" cy="{y}" r="10.5" fill="{PIN}"></circle>'
        else:
            s += f'<circle cx="{x}" cy="{y}" r="18" fill="#FFFFFF" stroke="{c["s3"]}" stroke-width="1"></circle><text x="{x}" y="{y + 6}" text-anchor="middle" font-family="Readex Pro" font-weight="600" font-size="15" fill="{c["muted"]}">{i + 1}</text>'
    fx, fy = FLAG2
    s += f'''<rect x="{fx - 1.6}" y="{fy - 64}" width="3.2" height="64" rx="1.2" fill="{POLE}"></rect>
      <path d="M{fx + 1.6} {fy - 64} L{fx + 32} {fy - 53} L{fx + 1.6} {fy - 42} Z" fill="{FLAG_C}"></path>
      <g transform="translate({fx + 18} {fy - 42}) scale(1.45)" filter="url(#stk2)">{ICONS['chest']}</g>'''
    return s


def station(i):
    name, n, l, done, tasks = STOPS[i]
    kind = KIND[i]
    left, right = SIDE_X[i % 2]
    # room on the inner edge for the stop's mark, which sits half on the card
    pad_in = 'padding-inline-end: 30px;' if i % 2 == 0 else 'padding-inline-start: 30px;'
    pad_in = 'padding-left: 30px;' if i % 2 == 0 else 'padding-right: 30px;'
    if kind == 'done':
        body = f'''<div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 8px"><span style="display: flex; flex-direction: column; gap: 0"><span style="font-size: 17px; font-weight: 600">{name}</span><span style="font-size: 13px; color: {c['muted']}">رسوت {done}</span></span>{stars_row(STARS[i], 20)}</div>
          {task_chips(tasks)}'''
    elif kind == 'now':
        body = f'''<div style="display: flex; flex-direction: column; gap: 4px"><span style="align-self: flex-start">{chip_("في الطريق إليها", c['sea_t'], c['sea_i'])}</span>
            <span style="display: flex; align-items: center; justify-content: space-between; gap: 8px"><span style="font-family: {T}; font-size: 20px; font-weight: 600">{name}</span>{stars_row(STARS[i], 22)}</span></div>
          <div style="display: flex; align-items: center; gap: 8px"><span style="flex: 1; display: block; height: 8px; border-radius: 4px; background: {c['track']}; overflow: hidden"><span style="display: block; width: {100*l/n:.0f}%; height: 100%; border-radius: 4px; background: {c['prog']}"></span></span><span style="font-size: 13px; color: {c['muted']}">{l} من {n}</span></div>
          {quest_rows2(tasks)}'''
    else:
        body = f'''<div style="display: flex; align-items: center; justify-content: space-between; gap: 8px"><span style="font-size: 17px; font-weight: 600">{name}</span>{stars_row(0, 20)}</div>
          <span style="font-size: 13px; color: {c['muted']}">{n} معلومات · 3 مهام</span>'''
    return f'''<div style="position: absolute; top: {TOPS2[i]}px; left: {left}px; width: {CW2}px; height: {H2[kind]}px; box-sizing: border-box; background: #FFFFFF; border-radius: 24px; {c['hair']} box-shadow: 0 0 0 1px #E6E8EF, {c['sticker']}; padding: 14px 16px; {pad_in} display: flex; flex-direction: column; gap: 10px">{body}</div>'''


def quest_rows2(tasks):
    pairs = [(c['vio_t'], c['vio_i']), (c['sand_t'], c['sand_i']), (c['sea_t'], c['sea_i'])]
    arts = [lambda ink: f'<span style="color: {ink}">{icon(SPARK, 18, 2)}</span>', lambda ink: sicon('cards', 26), lambda ink: sicon('quiz', 26)]
    rows = ''
    for i, ((d, tname, opt), t) in enumerate(zip(TASKS, tasks)):
        tint, ink = pairs[i]
        done = isinstance(t, tuple) and t[0] == 'done'
        part = isinstance(t, tuple) and t[0] == 'part'
        tick = f'<span aria-label="أنجزتها" style="position: absolute; top: -5px; left: -5px; width: 18px; height: 18px; border-radius: 9px; background: {SEA}; box-shadow: 0 0 0 2px #FFFFFF; color: #FFFFFF; display: flex; align-items: center; justify-content: center">{icon(CHECK, 11, 3)}</span>' if done else ''
        tile = f'<span style="position: relative; width: 40px; height: 40px; border-radius: 14px; background: {tint}; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{arts[i](ink)}{tick}</span>'
        top = '' if i == 0 else f'border-top: 1px solid {c["s3"]};'
        if done:
            end, line = html_star(24), 'أنجزتها'
        elif part:
            end, line = f'<button style="height: 44px; border: 0; border-radius: 16px; background: {c["prim"]}; color: #FFFFFF; font-family: {B}; font-size: 15px; font-weight: 600; padding: 0 14px">تابع</button>', f'{t[1]} من 10 · +1 نجمة'
        else:
            end, line = f'<button style="height: 44px; border: 0; border-radius: 16px; background: {tint}; color: {ink}; font-family: {B}; font-size: 15px; font-weight: 600; padding: 0 14px">ابدأ</button>', '+1 نجمة'
        rows += f'''<div style="{top} display: flex; align-items: center; gap: 10px; padding: 8px 0">{tile}
          <span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0"><span style="font-size: 15px; font-weight: 600; white-space: nowrap">{tname}</span><span style="font-size: 13px; color: {c['muted']}">{line}</span></span>{end}</div>'''
    return f'<div style="display: flex; flex-direction: column">{rows}</div>'


def finish_card():
    return f'''<div style="position: absolute; top: {FIN_TOP}px; right: 16px; width: 214px; box-sizing: border-box; background: #FFFFFF; border-radius: 24px; box-shadow: 0 0 0 1px #E6E8EF, {c['sticker']}; padding: 12px 16px; display: flex; flex-direction: column; gap: 6px">
      <span style="font-size: 17px; font-weight: 600">خط النهاية</span>
      <span style="font-size: 13px; color: {c['muted']}">19 ديسمبر · الكنز يُفتح بـ{CHEST_AT} نجمة</span>
      <span style="display: flex; align-items: center; gap: 8px"><span style="flex: 1; display: block; height: 8px; border-radius: 4px; background: {c['sand_t']}; overflow: hidden"><span style="display: block; width: {100*GOT/CHEST_AT:.0f}%; height: 100%; border-radius: 4px; background: #FFC93D"></span></span><span style="display: flex; align-items: center; gap: 3px; font-family: {T}; font-size: 15px; font-weight: 600; color: {c['sand_i']}">{sicon('star', 18)}{GOT}/{CHEST_AT}</span></span></div>'''


def voyage2():
    svg = f'''<svg aria-hidden="true" width="{MAPW}" height="{MAPH}" viewBox="0 0 {MAPW} {MAPH}" style="position: absolute; inset: 0">
      <defs><linearGradient id="lt2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.4"></stop><stop offset="0.25" stop-color="#FFFFFF" stop-opacity="0"></stop></linearGradient>
      <filter id="stk2" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#143C5A" flood-opacity="0.3"></feDropShadow></filter></defs>
      {band_paths()}<rect width="{MAPW}" height="{MAPH}" fill="url(#lt2)"></rect>{objects()}{route_paths()}</svg>'''
    marks_svg = f'<svg aria-hidden="true" width="{MAPW}" height="{MAPH}" viewBox="0 0 {MAPW} {MAPH}" style="position: absolute; inset: 0; pointer-events: none"><defs><filter id="stk2" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#143C5A" flood-opacity="0.3"></feDropShadow></filter></defs>{marks()}</svg>'
    cards = ''.join(station(i) for i in range(len(STOPS))) + finish_card()
    start = f'<span style="position: absolute; top: 20px; right: 92px; font-size: 13px; font-weight: 600; color: {c["sand_i"]}">انطلاق</span>'
    return f'<div role="img" aria-label="رحلتك: 5 محطات، رسوت في اثنتين، وأنت في الثالثة" style="position: relative; width: {MAPW}px; height: {MAPH}px; margin: 8px -16px 0; border-radius: 32px 32px 0 0; overflow: hidden">{svg}{cards}{marks_svg}{start}</div>'


def board():
    head_ = f'''<div style="display: flex; align-items: center; justify-content: space-between; height: 48px">{round_b(c, "رجوع", BACK)}{round_b(c, "خيارات", DOTS)}</div>
      <div style="display: flex; flex-direction: column; gap: 8px; padding: 4px 2px">
        <div style="display: flex; gap: 6px">{chip_("الرياضيات", c['sea_t'], c['sea_i'])}{chip_("في الموعد", c['goal_t'], c['goal_i'])}</div>
        <h1 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 28px; line-height: 1.3">{PLAN}</h1>
        <span style="font-size: 15px; color: {c['muted']}; display: flex; align-items: center; gap: 6px">{icon(CAL, 16, 2)}تنتهي في 19 ديسمبر</span>
      </div>'''
    summary = box(c, f'''
      <div style="display: flex; align-items: center; gap: 14px">
        <span style="display: flex; flex-direction: column; gap: 2px; flex: 1"><span style="font-family: {T}; font-size: 28px; font-weight: 500; line-height: 1.1">{DONE_STOPS} من {len(STOPS)}</span><span style="font-size: 13px; color: {c['muted']}">محطات رسوت فيها · {LEARNED} من {TOTAL} معلومة</span></span>
        <span style="display: inline-flex; align-items: center; gap: 6px; height: 44px; padding: 0 14px 0 10px; border-radius: 22px; background: {c['sand_t']}; font-family: {T}; font-size: 17px; font-weight: 600; color: {c['sand_i']}">{sicon('star', 26)}{GOT}<span style="font-size: 15px; opacity: 0.7"> / {ALL}</span></span>
      </div>
      <div style="display: flex; gap: 8px">{main_btn(c, "تابع: النسبة المئوية").replace('<button style="', '<button style="flex: 1; ')}{soft_btn(c, "اقرأ", c['sea_t'], c['sea_i'])}</div>''', pad='16px', gap=14)
    body = f'''{head_}{summary}
      <div style="display: flex; align-items: baseline; justify-content: space-between; padding: 18px 2px 0"><h2 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 20px">رحلتك</h2><span style="font-size: 13px; color: {c['faint']}">بأي ترتيب تشاء</span></div>
      {voyage2()}'''
    return sp(c, 'البحّار · محطات على الخريطة', MAPH + 432, body).replace('padding: 12px 16px 40px;', 'padding: 12px 16px 0;')


html = board()
open(os.path.join(OUT, 'PlanPageASailorStations.dc.html'), 'w', encoding='utf-8').write(html)
print('wrote PlanPageASailorStations', MAPH + 432)
