"""Plan page in Sailor, a game take on concept A, inside Sailor's system (docs/kids-theme.md): the voyage drawn as the
plan card's picture run down the page (a nature's pale bands, one sea, an object per land band: core's
lib/sailorPlanLayers + lib/natureObjects), the route as the cards' (solid white walked, white dots ahead, done stops
in the sea, the white pin with the violet middle, the flag at the end); rewards in Sailor's own icons
(lib/sailorIcons: star, chest, cards, quiz, plans) as stickers. A star per task, a chest at the flag, badges.
Day only. Mock only.  Usage: python3 sailor_game.py <out-dir>"""
import os, sys, re, math
OUT = sys.argv[1]
_here = os.path.dirname(os.path.abspath(__file__))
_s = open(os.path.join(_here, 'sailor.py'), encoding='utf-8').read()
_s = _s[:_s.index("for name, c, night in")].replace("os.path.dirname(os.path.abspath(__file__))", repr(_here))
exec(_s)

CORE = os.path.join(_here, '..', '..', 'packages', 'core', 'src', 'lib')


def _frags(f):
    s = open(os.path.join(CORE, f), encoding='utf-8').read()
    return dict(re.findall(r"^\s*([a-z_]+):\s*'(.*)',?\s*$", s, re.M))


NATURE_OBJ = _frags('natureObjects.ts')
ICONS = _frags('sailorIcons.ts')
FOREST = ['#F6F1DE', '#E4F3D6', '#D2ECC2', '#C1E4AE', '#B2DC9E']   # lib/sailorPlanLayers NATURES.forest
SEA_DEEP = '#8FD3F2'                                              # SEA_BAND.deep
c = DAY
SEA = '#2E9BDA'; PIN = '#8E78FF'; FLAG_C = '#7C5CFA'; POLE = '#6B4A2B'
STAR_OFF, STAR_OFF_EDGE = 'rgba(255,255,255,0.65)', '#F1D3B6'      # sailor.week star-off
STAR32 = 'M16 3 l4 8.2 9 1.3 -6.5 6.4 1.5 9 -8 -4.3 -8 4.3 1.5 -9 -6.5 -6.4 9 -1.3z'
STICKER = c['sticker']

STARS = [sum(1 for t in s[4] if isinstance(t, tuple) and t[0] == 'done') for s in STOPS]
GOT = sum(STARS); ALL = 3 * len(STOPS); CHEST_AT = 12


def sicon(name, size, extra=''):
    return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 32 32" style="flex-shrink: 0; {extra}">{ICONS[name]}</svg>'


def svg_star(x, y, size, on):
    s = size / 32
    if on:
        return f'<g transform="translate({x - size/2} {y - size/2}) scale({s})">{ICONS["star"]}</g>'
    return f'<g transform="translate({x - size/2} {y - size/2}) scale({s})"><path d="{STAR32}" fill="{STAR_OFF}" stroke="{STAR_OFF_EDGE}" stroke-width="1.6" stroke-linejoin="round"></path></g>'


def html_star(size, on=True):
    if on:
        return sicon('star', size)
    return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 32 32" style="flex-shrink: 0"><path d="{STAR32}" fill="{c["s2"]}" stroke="{c["track"]}" stroke-width="1.6" stroke-linejoin="round"></path></svg>'


# --- the map: the plan card's picture, run from the start (top) to the flag (foot) ---------------------------
MW, MH = 358, 1090
WEIGHTS = [1, 1, 0.62, 1, 1, 1]
COLS = [FOREST[0], FOREST[1], SEA_DEEP, FOREST[2], FOREST[3], FOREST[4]]
OBJS = [('flowers', 64, 120), ('bush', 292, 330), None, ('tree_round', 70, 600), ('tree_pine', 290, 790), ('tree_pine', 300, 1050)]
_tot = sum(WEIGHTS); EDGES = [0]
for w in WEIGHTS:
    EDGES.append(EDGES[-1] + w / _tot * MH)


def edge_y(i, x):
    # a band's wavy edge (lib/sailorPlanLayers bandEdge, turned to run across the page)
    return EDGES[i] + (0 if i == 0 else 9 * math.sin(x / 22 + i * 1.7))


def band_path(i):
    xs = list(range(-10, MW + 11, 12)) + [MW + 10]
    top = [(x, edge_y(i, x)) for x in xs]
    bot = [(x, (MH + 40) if i == len(WEIGHTS) - 1 else edge_y(i + 1, x)) for x in reversed(xs)]
    return 'M' + ' L'.join(f'{x:.0f} {y:.1f}' for x, y in top + bot) + 'Z'


START = (300, 40)
POS = [(244, 140), (118, 300), (246, 580), (112, 750), (244, 920)]
FLAG = (96, 1010)


def curve(a, b):
    (x1, y1), (x2, y2) = a, b
    my = (y1 + y2) / 2
    return f'M{x1} {y1} C{x1} {my} {x2} {my} {x2} {y2}'


def node(x, y, kind, label):
    if kind == 'done':   # in the sea, with a white tick
        return f'''<circle cx="{x}" cy="{y}" r="22" fill="#FFFFFF" filter="url(#stk)"></circle><circle cx="{x}" cy="{y}" r="18.5" fill="{SEA}"></circle>
          <path d="M{x-7.5} {y+0.5} l5 5 l10 -10.5" fill="none" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"></path>'''
    if kind == 'now':    # the white pin, violet in the middle
        return f'<circle cx="{x}" cy="{y}" r="22" fill="#FFFFFF" filter="url(#stk)"></circle><circle cx="{x}" cy="{y}" r="11" fill="{PIN}"></circle>'
    # ahead: a white ring
    return f'''<circle cx="{x}" cy="{y}" r="19" fill="#FFFFFF" fill-opacity="0.55" stroke="#FFFFFF" stroke-width="4"></circle>
      <text x="{x}" y="{y + 6}" text-anchor="middle" font-family="Readex Pro" font-weight="600" font-size="17" fill="{c['prim']}">{label}</text>'''


def game_map():
    s = f'''<defs>
        <linearGradient id="light" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.35"></stop><stop offset="0.35" stop-color="#FFFFFF" stop-opacity="0"></stop></linearGradient>
        <filter id="stk" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#143C5A" flood-opacity="0.3"></feDropShadow></filter>
      </defs>'''
    for i in range(len(WEIGHTS)):
        s += f'<path d="{band_path(i)}" fill="{COLS[i]}"></path>'
    s += f'<rect x="0" y="0" width="{MW}" height="{MH}" fill="url(#light)"></rect>'
    for o in OBJS:
        if o:
            name, ox, oy = o
            s += f'<g transform="translate({ox} {oy}) scale(1.9)">{NATURE_OBJ[name]}</g>'
    pts = [START] + POS + [FLAG]
    for i in range(len(pts) - 1):
        d = curve(pts[i], pts[i + 1])
        if i < 3:   # walked: start → 1 → 2 → 3 (the pin)
            s += f'<path d="{d}" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.95"></path>'
        else:
            s += f'<path d="{d}" fill="none" stroke="#FFFFFF" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="1.5 10"></path>'
    # the start: a white dot, violet in the middle
    s += f'<circle cx="{START[0]}" cy="{START[1]}" r="9" fill="#FFFFFF"></circle><circle cx="{START[0]}" cy="{START[1]}" r="4" fill="{FLAG_C}"></circle>'
    # the flag on the last land, the cloth to the leading side (right in Arabic), the chest beside it
    fx, fy = FLAG
    s += f'''<rect x="{fx - 1.6}" y="{fy - 62}" width="3.2" height="62" rx="1.2" fill="{POLE}"></rect>
      <path d="M{fx + 1.6} {fy - 62} L{fx + 30} {fy - 52} L{fx + 1.6} {fy - 42} Z" fill="{FLAG_C}"></path>
      <g transform="translate({fx - 58} {fy - 40}) scale(1.5)" filter="url(#stk)">{ICONS["chest"]}</g>'''
    for i, ((x, y), n) in enumerate(zip(POS, STARS)):
        kind = 'done' if STOPS[i][3] else 'now' if i == 2 else 'todo'
        s += node(x, y, kind, str(i + 1))
        s += ''.join(svg_star(x + dx, y - 38 + dy, 20 if k != 1 else 24, k < n) for k, (dx, dy) in enumerate([(-22, 5), (0, 0), (22, 5)]))
    return f'<svg role="img" aria-label="رحلتك: 5 محطات، أنجزت 2، وأنت في الثالثة" width="{MW}" height="{MH}" viewBox="0 0 {MW} {MH}" style="display: block">{s}</svg>'


def label(x, y, name, line, side):
    pos = f'left: {x + 34}px' if side == 'right' else f'right: {MW - x + 34}px'
    return f'''<button style="position: absolute; top: {y - 26}px; {pos}; border: 0; background: #FFFFFF; border-radius: 16px; {c['hair']} padding: 6px 12px; display: flex; flex-direction: column; align-items: flex-start; gap: 0; font-family: {B}; color: {c['ink']}; text-align: start">
        <span style="font-size: 15px; font-weight: 600; white-space: nowrap">{name}</span><span style="font-size: 13px; color: {c['muted']}; white-space: nowrap">{line}</span></button>'''


def map_block():
    labels = ''
    for i, ((x, y), s, side) in enumerate(zip(POS, STOPS, ['left', 'right', 'left', 'right', 'left'])):
        name, n, l, done, _ = s
        line = f'{STARS[i]} من 3 نجوم' if (done or STARS[i]) else f'{n} معلومات'
        labels += label(x, y, name, line, side)
    fx, fy = FLAG
    labels += f'''<span style="position: absolute; top: {fy + 12}px; left: {fx - 10}px; background: #FFFFFF; border-radius: 16px; {c['hair']} padding: 6px 12px; display: flex; flex-direction: column">
        <span style="font-size: 15px; font-weight: 600">كنز النهاية</span><span style="font-size: 13px; color: {c['muted']}">يُفتح بـ{CHEST_AT} نجمة</span></span>'''
    hud = f'''<span style="position: absolute; top: 14px; left: 14px; display: inline-flex; align-items: center; gap: 6px; height: 40px; padding: 0 14px 0 10px; border-radius: 20px; background: #FFFFFF; {c['hair']} font-family: {T}; font-size: 17px; font-weight: 600; color: {c['ink']}">{sicon('star', 24)}<span>{GOT}<span style="color: {c['faint']}; font-size: 15px"> / {ALL}</span></span></span>'''
    return f'<div style="position: relative; width: {MW}px; height: {MH}px; border-radius: 24px; overflow: hidden">{game_map()}{labels}{hud}</div>'


def quest_card():
    name, n, l, _, tasks = STOPS[2]
    pairs = [(c['vio_t'], c['vio_i']), (c['sand_t'], c['sand_i']), (c['sea_t'], c['sea_i'])]
    arts = [lambda ink: f'<span style="color: {ink}">{icon(SPARK, 22, 2)}</span>', lambda ink: sicon('cards', 30), lambda ink: sicon('quiz', 30)]
    rows = ''
    for i, ((d, tname, opt), t) in enumerate(zip(TASKS, tasks)):
        tint, ink = pairs[i]
        done = isinstance(t, tuple) and t[0] == 'done'
        part = isinstance(t, tuple) and t[0] == 'part'
        tick = f'<span aria-label="تمّت" style="position: absolute; top: -5px; left: -5px; width: 22px; height: 22px; border-radius: 11px; background: {SEA}; box-shadow: 0 0 0 2px #FFFFFF; color: #FFFFFF; display: flex; align-items: center; justify-content: center">{icon(CHECK, 13, 3)}</span>' if done else ''
        tile = f'<span style="position: relative; width: 48px; height: 48px; border-radius: 16px; background: {tint}; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{arts[i](ink)}{tick}</span>'
        top = '' if i == 0 else f'border-top: 1px solid {c["s3"]};'
        if done:
            end = html_star(28)
            line = f'تمّت · {opt}'
            barh = ''
        elif part:
            end = main_btn(c, 'تابع', True)
            line = f'{t[1]} من 10 · +1 نجمة عند الإكمال'
            barh = f'<span style="display: block; height: 8px; border-radius: 4px; background: {c["track"]}; overflow: hidden; margin-top: 6px"><span style="display: block; width: {t[1]*10}%; height: 100%; border-radius: 4px; background: {c["prog"]}"></span></span>'
        else:
            end = soft_btn(c, 'ابدأ', tint, ink)
            line = f'{opt} · +1 نجمة'
            barh = ''
        rows += f'''<div style="{top} display: flex; align-items: center; gap: 12px; padding: 12px 0">{tile}
          <span style="flex: 1; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 15px; font-weight: 600">{tname}</span><span style="font-size: 13px; color: {c['muted']}">{line}</span>{barh}</span>{end}</div>'''
    return box(c, f'''
      <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 12px">
        <span style="display: flex; flex-direction: column; gap: 6px"><span style="align-self: flex-start">{chip_("المحطة التالية", c['sea_t'], c['sea_i'])}</span><span style="font-family: {T}; font-size: 20px; font-weight: 600">{name}</span></span>
        <span style="display: flex; gap: 2px; padding-top: 4px">{html_star(26)}{html_star(26, False)}{html_star(26, False)}</span>
      </div>
      <div style="display: flex; flex-direction: column">{rows}</div>
      <div style="display: flex; align-items: center; gap: 10px; background: {c['sea_t']}; border-radius: 16px; padding: 10px 12px; color: {c['sea_i']}; font-size: 13px">
        <span style="font-family: {T}; font-weight: 600">{l} من {n}</span><span style="flex: 1; display: block; height: 8px; border-radius: 4px; background: #FFFFFF; overflow: hidden"><span style="display: block; width: {100*l/n:.0f}%; height: 100%; background: {c['prog']}; border-radius: 4px"></span></span><span>معلومة</span>
      </div>''', pad='16px', gap=10)


def chest_card():
    pct = round(100 * GOT / CHEST_AT)
    return box(c, f'''
      <div style="display: flex; align-items: center; gap: 14px">
        <span aria-hidden="true" style="width: 64px; height: 64px; border-radius: 20px; background: {c['sand_t']}; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{sicon('chest', 46, 'transform: rotate(-6deg); filter: drop-shadow(0 4px 5px rgba(20,60,90,0.28))')}</span>
        <span style="flex: 1; display: flex; flex-direction: column; gap: 2px"><span style="font-family: {T}; font-size: 17px; font-weight: 600">كنز النهاية</span><span style="font-size: 13px; color: {c['muted']}">بقيت {CHEST_AT - GOT} نجوم لتفتحه عند العلم</span></span>
      </div>
      <div style="display: flex; align-items: center; gap: 10px">
        <span style="flex: 1; display: block; height: 10px; border-radius: 5px; background: {c['sand_t']}; overflow: hidden"><span style="display: block; width: {pct}%; height: 100%; border-radius: 5px; background: #FFC93D"></span></span>
        <span style="display: flex; align-items: center; gap: 4px; font-family: {T}; font-size: 15px; font-weight: 600; color: {c['sand_i']}">{sicon('star', 20)}{GOT}/{CHEST_AT}</span>
      </div>''', pad='16px', gap=14)


def badge(title, line, on, art, tint, tilt):
    if on:
        disc = f'<span aria-hidden="true" style="width: 60px; height: 60px; border-radius: 30px; background: {tint}; box-shadow: 0 0 0 4px #FFFFFF, {STICKER}; transform: rotate({tilt}deg); display: flex; align-items: center; justify-content: center">{sicon(art, 36)}</span>'
        fg = c['ink']
    else:
        disc = f'<span aria-hidden="true" style="width: 60px; height: 60px; border-radius: 30px; background: {c["s2"]}; display: flex; align-items: center; justify-content: center">{sicon(art, 34, "opacity: 0.3; filter: grayscale(1)")}</span>'
        fg = c['faint']
    return f'''<div style="display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; padding-top: 4px">{disc}
      <span style="display: flex; flex-direction: column; gap: 0"><span style="font-size: 13px; font-weight: 600; color: {fg}; line-height: 1.4">{title}</span><span style="font-size: 13px; color: {c['faint']}; line-height: 1.4">{line}</span></span></div>'''


def badges():
    return box(c, f'''<div style="display: flex; align-items: baseline; justify-content: space-between"><span style="font-family: {T}; font-size: 17px; font-weight: 600">أوسمة الرحلة</span><span style="font-size: 13px; color: {c['faint']}">3 من 4</span></div>
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px">
        {badge("أول محطة", "18 نوفمبر", True, 'plans', c['goal_t'], -6)}
        {badge("علامة كاملة", "10 من 10", True, 'star', c['sand_t'], 5)}
        {badge("كل البطاقات", "محطتان", True, 'cards', c['sea_t'], -4)}
        {badge("نصف الطريق", "3 محطات", False, 'plans', '', 0)}
      </div>''', pad='16px', gap=14)


def board():
    head_ = f'''<div style="display: flex; align-items: center; justify-content: space-between; height: 48px">{round_b(c, "رجوع", BACK)}{round_b(c, "خيارات", DOTS)}</div>
      <div style="display: flex; flex-direction: column; gap: 8px; padding: 4px 2px">
        <div style="display: flex; gap: 6px">{chip_("الرياضيات", c['sea_t'], c['sea_i'])}{chip_("متقدّم بيومين", c['goal_t'], c['goal_i'])}</div>
        <h1 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 28px; line-height: 1.3">{PLAN}</h1>
        <span style="font-size: 15px; color: {c['muted']}; display: flex; align-items: center; gap: 6px">{icon(CAL, 16, 2)}تنتهي في 19 ديسمبر · {LEARNED} من {TOTAL} معلومة</span>
      </div>'''
    body = f'''{head_}
      {map_block()}
      <div style="height: 8px"></div>
      {quest_card()}
      <div style="display: flex; gap: 8px">{main_btn(c, "تابع البطاقات").replace('<button style="', '<button style="flex: 1; ')}{soft_btn(c, "اقرأ", c['sea_t'], c['sea_i'])}</div>
      <div style="height: 8px"></div>
      {chest_card()}
      {badges()}'''
    return sp(c, 'A · البحّار، لعبة', 2200, body)


open(os.path.join(OUT, 'PlanPageASailorGame.dc.html'), 'w', encoding='utf-8').write(board())
print('wrote PlanPageASailorGame')
