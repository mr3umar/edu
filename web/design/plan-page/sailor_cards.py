"""Plan page in Sailor: a card per stop, each headed by its own leg of the voyage (the plan card's picture: a nature's
pale bands, one sea, an object per land band, the flag at its end), and one route sailing through them all: across
each card's picture, then down the page's edge to the next card, which it crosses the other way. Inside the pictures
the route is the cards' (solid white walked, white dots ahead, the white pin with the violet middle); on the page it
is the sea's colour. Day only. Mock only.  Usage: python3 sailor_cards.py <out-dir>"""
import os, sys, math
OUT = sys.argv[1]
_here = os.path.dirname(os.path.abspath(__file__))
_g = open(os.path.join(_here, 'sailor_game.py'), encoding='utf-8').read()
_g = _g[:_g.index('def board():')].replace("os.path.dirname(os.path.abspath(__file__))", repr(_here))
exec(_g)

DESERT = ['#FFF8EA', '#FCF0D6', '#F9E7C3', '#F5DDB0', '#F1D49F']   # lib/sailorPlanLayers NATURES.desert
NAT = {'forest': (FOREST, ['flowers', 'bush', 'tree_round', 'tree_pine', 'tree_pine']),
       'desert': (DESERT, ['rocks', 'tree_palm', 'tree_cactus', 'rocks', 'tree_cactus'])}
ROUTE_PAGE = '#5CC3EE'      # sailor.progress: the route walked, on the page
ROUTE_AHEAD = '#8FD3F2'     # the sea band's blue: the dots ahead, on the page

LW = 358                    # the list's width
CX0, CX1 = 22, 336          # cards' sides
CW = CX1 - CX0
SH = 96                     # the picture's height
RY = 64                     # the route's height in the picture
SIDE = {'left': 8, 'right': LW - 8}
GAP = 30
FIN_H = 150

# per stop: its card's height, its nature, where its sea is, which way the route crosses it (start side)
KIND = ['done', 'done', 'now', 'todo', 'todo']
HEIGHT = {'done': 206, 'now': 400, 'todo': 176}
PROGRESS = {'done': 1.0, 'now': 0.6, 'todo': 0.0}


def card_tops():
    y, tops = 0, []
    for k in KIND:
        tops.append(y)
        y += HEIGHT[k] + GAP
    tops.append(y)   # the finish
    return tops


TOPS = card_tops()
LIST_H = TOPS[-1] + FIN_H + 10


def enters(i):
    # even cards are crossed from the right (Arabic's start side), odd ones from the left
    return 'right' if i % 2 == 0 else 'left'


def strip(i, nature, sea_at, kind, w=CW, h=SH, final=False):
    """One leg's picture, drawn for its own direction: from the side it's entered to the other."""
    bands_c, objs = NAT[nature]
    weights, cols, ob = [], [], []
    for j, col in enumerate(bands_c):
        if j == sea_at:
            weights.append(0.62); cols.append(SEA_DEEP); ob.append(None)
        weights.append(1); cols.append(col); ob.append(objs[j])
    tot = sum(weights); edges = [0]
    for wt in weights:
        edges.append(edges[-1] + wt / tot * w)
    rtl = enters(i) == 'right'
    X = (lambda x: w - x) if rtl else (lambda x: x)

    def ex(j, y):
        return edges[j] + (0 if j == 0 else 7 * math.sin(y / 16 + j * 1.7 + i))
    s = ''
    for j in range(len(weights)):
        ys = list(range(-6, h + 7, 8))
        a = [(ex(j, y) - (20 if j == 0 else 0), y) for y in ys]
        b = [((w + 20) if j == len(weights) - 1 else ex(j + 1, y), y) for y in reversed(ys)]
        s += '<path d="M' + ' L'.join(f'{X(x):.1f} {y}' for x, y in a + b) + f'Z" fill="{cols[j]}"></path>'
    s += f'<rect width="{w}" height="{h}" fill="url(#lt{i})"></rect>'
    # an object on each land band, above the route
    for j in range(len(weights)):
        if ob[j] and j < len(weights) - 1:
            mx = (edges[j] + edges[j + 1]) / 2
            s += f'<g transform="translate({X(mx):.1f} {RY - 22}) scale(1.25)">{NATURE_OBJ[ob[j]]}</g>'
    # the route, a gentle wave from the entry edge to the flag
    p = PROGRESS[kind]
    end = w - 34

    def wy(x):
        return RY + 4 * math.sin(x / 30)

    def seg(x0, x1):
        pts = [(x, wy(x)) for x in range(int(x0), int(x1) + 1, 6)]
        return 'M' + ' L'.join(f'{X(x):.1f} {y:.1f}' for x, y in pts)
    walked = 0 + p * end
    if p > 0:
        s += f'<path d="{seg(0, walked)}" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.95"></path>'
    if p < 1:
        s += f'<path d="{seg(walked, end)}" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 8"></path>'
    # the flag at the end (on the last land), its cloth to the leading side (right in Arabic)
    fx = X(end + 6)
    s += f'''<rect x="{fx - 1.4:.1f}" y="{RY - 40}" width="2.8" height="42" rx="1" fill="{POLE}"></rect>
      <path d="M{fx + 1.4:.1f} {RY - 40} L{fx + 22:.1f} {RY - 33} L{fx + 1.4:.1f} {RY - 26} Z" fill="{FLAG_C}"></path>'''
    if final:
        s += f'<g transform="translate({X(end - 40) - 24:.1f} {RY - 34}) scale(1.4)" filter="url(#sk{i})">{ICONS["chest"]}</g>'
    if kind == 'done':
        s += f'<g transform="translate({fx + 26 if rtl else fx - 52:.1f} {RY - 46}) scale(0.85)" filter="url(#sk{i})">{ICONS["star"]}</g>'
    if kind == 'now':
        px = X(walked)
        s += f'<circle cx="{px:.1f}" cy="{wy(walked):.1f}" r="12" fill="#FFFFFF" filter="url(#sk{i})"></circle><circle cx="{px:.1f}" cy="{wy(walked):.1f}" r="6" fill="{PIN}"></circle>'
    defs = f'''<defs><linearGradient id="lt{i}" x1="{1 if rtl else 0}" y1="0" x2="{0 if rtl else 1}" y2="0"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.35"></stop><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"></stop></linearGradient>
      <filter id="sk{i}" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#143C5A" flood-opacity="0.3"></feDropShadow></filter></defs>'''
    return f'<div style="width: {w}px; height: {h}px; flex-shrink: 0; overflow: hidden"><svg aria-hidden="true" width="{w}" height="{h}" viewBox="0 0 {w} {h}" style="display: block">{defs}{s}</svg></div>'


def stars_row(n, size=22):
    return '<span style="display: flex; gap: 1px">' + ''.join(html_star(size, k < n) for k in range(3)) + '</span>'


def task_chips(tasks):
    pairs = [(c['vio_t'], c['vio_i']), (c['sand_t'], c['sand_i']), (c['sea_t'], c['sea_i'])]
    out = ''
    for (d, _, _), t, (tint, ink) in zip(TASKS, tasks, pairs):
        txt = t[1].replace(' من ', '/') if isinstance(t, tuple) and t[0] == 'done' else ''
        out += f'<span style="display: inline-flex; align-items: center; gap: 4px; height: 30px; padding: 0 9px; white-space: nowrap; border-radius: 15px; background: {tint}; color: {ink}; font-size: 13px; font-weight: 500">{icon(d, 14, 2.2)}{txt}</span>'
    return f'<div style="display: flex; gap: 6px">{out}</div>'


def card(i):
    name, n, l, done, tasks = STOPS[i]
    kind = KIND[i]
    nature = 'forest' if i % 2 == 0 else 'desert'
    pic = strip(i, nature, [2, 1, 3, 2, 1][i], kind)
    num = f'<span style="width: 30px; height: 30px; border-radius: 15px; background: {SEA if kind == "done" else c["s2"]}; color: {"#FFFFFF" if kind == "done" else c["muted"]}; font-family: {T}; font-size: 15px; font-weight: 600; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(CHECK, 16, 3) if kind == "done" else i + 1}</span>'
    if kind == 'done':
        body = f'''<div style="display: flex; align-items: center; gap: 10px">{num}<span style="flex: 1; display: flex; flex-direction: column; gap: 0"><span style="font-size: 17px; font-weight: 600">{name}</span><span style="font-size: 13px; color: {c['muted']}">رسوت {done}</span></span>{stars_row(STARS[i])}</div>
          {task_chips(tasks)}'''
    elif kind == 'now':
        body = f'''<div style="display: flex; align-items: center; gap: 10px">{num}<span style="flex: 1; display: flex; flex-direction: column; gap: 4px"><span style="align-self: flex-start">{chip_("في الطريق إليها", c['sea_t'], c['sea_i'])}</span><span style="font-family: {T}; font-size: 20px; font-weight: 600">{name}</span></span>{stars_row(STARS[i], 24)}</div>
          <div style="display: flex; align-items: center; gap: 10px"><span style="flex: 1; display: block; height: 10px; border-radius: 5px; background: {c['track']}; overflow: hidden"><span style="display: block; width: {100*l/n:.0f}%; height: 100%; border-radius: 5px; background: {c['prog']}"></span></span><span style="font-size: 13px; color: {c['muted']}">{l} من {n} معلومة</span></div>
          {quest_rows(tasks)}'''
    else:
        body = f'''<div style="display: flex; align-items: center; gap: 10px">{num}<span style="flex: 1; font-size: 17px; font-weight: 600">{name}</span>{stars_row(0)}</div>
          <span style="font-size: 13px; color: {c['muted']}; padding-inline-start: 40px">{n} معلومات · 3 مهام · نجمة لكل مهمة</span>'''
    h = HEIGHT[kind]
    return f'''<div style="position: absolute; top: {TOPS[i]}px; left: {CX0}px; width: {CW}px; height: {h}px; box-sizing: border-box; background: {c['s1']}; border-radius: 24px; {c['hair']} overflow: hidden; display: flex; flex-direction: column">
      {pic}<div style="min-width: 0; padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 12px">{body}</div></div>'''


def quest_rows(tasks):
    pairs = [(c['vio_t'], c['vio_i']), (c['sand_t'], c['sand_i']), (c['sea_t'], c['sea_i'])]
    arts = [lambda ink: f'<span style="color: {ink}">{icon(SPARK, 20, 2)}</span>', lambda ink: sicon('cards', 28), lambda ink: sicon('quiz', 28)]
    rows = ''
    for i, ((d, tname, opt), t) in enumerate(zip(TASKS, tasks)):
        tint, ink = pairs[i]
        done = isinstance(t, tuple) and t[0] == 'done'
        part = isinstance(t, tuple) and t[0] == 'part'
        tick = f'<span aria-label="تمّت" style="position: absolute; top: -5px; left: -5px; width: 20px; height: 20px; border-radius: 10px; background: {SEA}; box-shadow: 0 0 0 2px #FFFFFF; color: #FFFFFF; display: flex; align-items: center; justify-content: center">{icon(CHECK, 12, 3)}</span>' if done else ''
        tile = f'<span style="position: relative; width: 44px; height: 44px; border-radius: 15px; background: {tint}; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{arts[i](ink)}{tick}</span>'
        top = '' if i == 0 else f'border-top: 1px solid {c["s3"]};'
        if done:
            end, line = html_star(26), f'تمّت · {opt}'
        elif part:
            end, line = main_btn(c, 'تابع', True), f'{t[1]} من 10 · +1 نجمة'
        else:
            end, line = soft_btn(c, 'ابدأ', tint, ink), f'{opt} · +1 نجمة'
        rows += f'''<div style="{top} display: flex; align-items: center; gap: 12px; padding: 10px 0">{tile}
          <span style="flex: 1; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 15px; font-weight: 600">{tname}</span><span style="font-size: 13px; color: {c['muted']}">{line}</span></span>{end}</div>'''
    return f'<div style="display: flex; flex-direction: column">{rows}</div>'


def finish_card():
    i = len(STOPS)
    pic = strip(i, 'forest', 1, 'todo', final=True)
    return f'''<div style="position: absolute; top: {TOPS[-1]}px; left: {CX0}px; width: {CW}px; height: {FIN_H}px; box-sizing: border-box; background: {c['s1']}; border-radius: 24px; {c['hair']} overflow: hidden; display: flex; flex-direction: column">
      {pic}<div style="padding: 12px 16px; display: flex; align-items: center; gap: 10px"><span style="flex: 1; display: flex; flex-direction: column; gap: 0"><span style="font-size: 17px; font-weight: 600">خط النهاية · كنز الرحلة</span><span style="font-size: 13px; color: {c['muted']}">19 ديسمبر · يُفتح بـ{CHEST_AT} نجمة</span></span>
      <span style="display: flex; align-items: center; gap: 4px; font-family: {T}; font-size: 15px; font-weight: 600; color: {c['sand_i']}">{sicon('star', 20)}{GOT}/{CHEST_AT}</span></div></div>'''


def page_route():
    """The route on the page: from the start down to card 0's entry, then from each card's exit along the page's
    edge to the next card's entry (the same side)."""
    s = ''
    walked_upto = 2   # cards 0 and 1 crossed; in card 2
    # the start: a white dot with the violet middle, above card 0's right side
    sx, sy = SIDE['right'], -24
    s += f'<path d="M{sx} {sy} L{sx} {TOPS[0] + RY - 16} Q{sx} {TOPS[0] + RY} {sx - 14} {TOPS[0] + RY}" fill="none" stroke="{ROUTE_PAGE}" stroke-width="4" stroke-linecap="round"></path>'
    s += f'<circle cx="{sx}" cy="{sy}" r="8" fill="#FFFFFF" stroke="{ROUTE_PAGE}" stroke-width="2"></circle><circle cx="{sx}" cy="{sy}" r="3.5" fill="{FLAG_C}"></circle>'
    for i in range(len(STOPS)):
        out_side = 'left' if enters(i) == 'right' else 'right'
        x = SIDE[out_side]
        edge = CX0 if out_side == 'left' else CX1
        y0 = TOPS[i] + RY
        y1 = TOPS[i + 1] + RY
        d = f'M{edge} {y0} L{x + (6 if out_side == "left" else -6)} {y0} Q{x} {y0} {x} {y0 + 14} L{x} {y1 - 14} Q{x} {y1} {x + (6 if out_side == "left" else -6)} {y1} L{edge} {y1}'
        if i < walked_upto:
            s += f'<path d="{d}" fill="none" stroke="{ROUTE_PAGE}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></path>'
        else:
            s += f'<path d="{d}" fill="none" stroke="{ROUTE_AHEAD}" stroke-width="4" stroke-linecap="round" stroke-dasharray="0.5 11"></path>'
    return f'<svg aria-hidden="true" width="{LW}" height="{LIST_H + 30}" viewBox="0 -30 {LW} {LIST_H + 30}" style="position: absolute; top: -30px; left: 0">{s}</svg>'


def voyage():
    cards = ''.join(card(i) for i in range(len(STOPS))) + finish_card()
    return f'<div style="position: relative; width: {LW}px; height: {LIST_H}px; margin-top: 36px">{page_route()}{cards}</div>'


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
      <div style="display: flex; align-items: baseline; justify-content: space-between; padding: 22px 2px 0"><h2 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 20px">رحلتك</h2><span style="font-size: 13px; color: {c['faint']}">بأي ترتيب تشاء</span></div>
      {voyage()}'''
    return sp(c, 'A · البحّار، بطاقات', LIST_H + 500, body)


open(os.path.join(OUT, 'PlanPageASailorCards.dc.html'), 'w', encoding='utf-8').write(board())
print('wrote PlanPageASailorCards', LIST_H + 500)
