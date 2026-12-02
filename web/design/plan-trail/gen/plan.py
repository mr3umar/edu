import os, sys, math
OUT = sys.argv[1]
src = open(os.path.join(os.path.dirname(__file__), 'gen.py'), encoding='utf-8').read()
exec(src[:src.index('files = {')].replace('OUT = sys.argv[1]', ''))

DONE_FILL = '#7C5CFA'; DONE_INK = '#5B2BD0'
FLAG_I = '<path d="M5 21V4"></path><path d="M5 4h11l-2 4 2 4H5"></path>'

# A stop: name, state ('done' | 'current' | 'next'), line, level, progress (current), group (its section, for topic stops)
SECTION_STOPS = [
    ('الكسور', 'done', 'مكتملة', 3, 1, None),
    ('الكسور العشرية', 'done', 'مكتملة', 2, 1, None),
    ('الهندسة', 'current', '5 من 9 معلومات', 1, 0.56, None),
    ('القياس', 'next', '', 0, 0, None),
    ('الإحصاء', 'next', '', 0, 0, None),
    ('الاحتمالات', 'next', '', 0, 0, None),
]
# a plan over two sections: its topics are the stops
TOPIC_STOPS = [
    ('الكسور المتكافئة', 'done', 'مكتملة', 3, 1, 'الكسور'),
    ('جمع الكسور وطرحها', 'done', 'مكتملة', 2, 1, 'الكسور'),
    ('ضرب الكسور', 'current', '4 من 8 معلومات', 1, 0.5, 'الكسور'),
    ('قسمة الكسور', 'next', '', 0, 0, 'الكسور'),
    ('القيمة المكانية', 'next', '', 0, 0, 'الكسور العشرية'),
    ('مقارنة الكسور العشرية', 'next', '', 0, 0, 'الكسور العشرية'),
    ('العمليات على الكسور العشرية', 'next', '', 0, 0, 'الكسور العشرية'),
]
W = 770; TOP = 90; STEP = 215
XS = [385, 560, 385, 210, 385, 560, 385, 210, 385]


def blob(cx, cy, r, seed, k=0.18, squash=0.78):
    ps = []
    for i in range(48):
        a = i / 48 * 2 * math.pi
        rr = r * (1 + k * math.sin(3 * a + seed) + k * 0.6 * math.sin(5 * a + seed * 1.7))
        ps.append((cx + rr * math.cos(a), cy + rr * squash * math.sin(a)))
    return 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in ps) + 'Z'


MEADOW = 'rgba(132,201,118,0.26)'
MEADOW2 = 'rgba(182,222,140,0.30)'
WATER = 'rgba(118,182,236,0.30)'
SAND = 'rgba(244,212,140,0.32)'
TREE = 'rgba(78,166,104,0.34)'
HILL = 'rgba(168,150,214,0.20)'


def nature_bg(h):
    """A soft, see-through landscape: meadows, a lake and river, sand, hills, trees."""
    o = ''
    # meadows and sand
    for (cx, cy, r, s, c) in [(110, 140, 170, 1.1, MEADOW), (680, 420, 190, 2.3, MEADOW2), (90, 760, 160, 0.4, SAND),
                              (690, 1010, 170, 3.0, MEADOW), (160, 1250, 180, 1.9, MEADOW2), (640, 160, 120, 0.8, SAND),
                              (600, 1400, 140, 2.6, SAND)]:
        if cy - r < h:
            o += f'<path d="{blob(cx, cy, r, s)}" fill="{c}"></path>'
    # a lake and the river leaving it
    o += f'<path d="{blob(650, 700, 80, 1.4, 0.12, 0.6)}" fill="{WATER}"></path>'
    o += f'<path d="M650 700 C560 760 520 840 600 900 C690 960 760 980 800 1060" fill="none" stroke="{WATER}" stroke-width="22" stroke-linecap="round"></path>'
    o += f'<path d="M-20 300 C120 340 160 420 90 500 C40 560 60 620 -20 660" fill="none" stroke="{WATER}" stroke-width="18" stroke-linecap="round"></path>'
    # hills
    for (x, y, s) in [(520, 250, 1), (560, 268, 0.7), (150, 1050, 1.1), (200, 1070, 0.75)]:
        if y < h:
            w = 90 * s; ht = 54 * s
            o += f'<path d="M{x - w/2:.0f} {y:.0f} Q{x:.0f} {y - ht*1.6:.0f} {x + w/2:.0f} {y:.0f}Z" fill="{HILL}"></path>'
    # tree clusters
    for (x, y) in [(70, 420), (96, 436), (60, 448), (700, 560), (724, 578), (690, 590), (260, 900), (284, 914),
                   (720, 1200), (742, 1186), (60, 1400), (86, 1414), (470, 70), (494, 84)]:
        if y < h:
            o += f'<circle cx="{x}" cy="{y}" r="11" fill="{TREE}"></circle>'
    return o


def curve(a, b):
    (x1, y1), (x2, y2) = a, b
    my = (y1 + y2) / 2
    return f'M{x1} {y1} C{x1} {my} {x2} {my} {x2} {y2}'


def ring(cx, cy, r, frac, w=6):
    """A progress ring: the track all round, the arc from the top, clockwise (RTL reads the same)."""
    c = 2 * math.pi * r
    return (f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="rgba(255,255,255,0.95)" stroke-width="{w + 6}"></circle>'
            f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{S3}" stroke-width="{w}"></circle>'
            f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{LIVE}" stroke-width="{w}" stroke-linecap="round" '
            f'stroke-dasharray="{c * frac:.1f} {c:.1f}" transform="rotate(-90 {cx} {cy})"></circle>')


def stop_node(x, y, name, state, line, frac):
    if state == 'done':
        r = 32
        return r, f'<a href="PlanStopOpen.dc.html" aria-label="{name}، {line}" style="position: absolute; left: {x-r}px; top: {y-r}px; width: {2*r}px; height: {2*r}px; border-radius: 50%; background: linear-gradient(160deg, #9B82FF, #6D45F0); color: #FFFFFF; box-shadow: 0 0 0 5px rgba(255,255,255,0.95), 0 10px 22px -8px rgba(91,43,208,0.55); display: flex; align-items: center; justify-content: center">{icon(CHECK, 28, 3)}</a>'
    if state == 'current':
        r = 40
        svg = f'<svg aria-hidden="true" width="{2*r+20}" height="{2*r+20}" style="position: absolute; left: {x-r-10}px; top: {y-r-10}px">{ring(r+10, r+10, r+2, frac)}</svg>'
        inner = f'<a href="PlanStopOpen.dc.html" aria-label="{name}، {line}" style="position: absolute; left: {x-r+8}px; top: {y-r+8}px; width: {2*r-16}px; height: {2*r-16}px; border-radius: 50%; background: {INK}; color: #FFFFFF; box-shadow: 0 12px 24px -10px rgba(18,20,28,0.6); display: flex; align-items: center; justify-content: center">{icon(BOOK_OPEN, 26, 2)}</a>'
        return r + 4, svg + inner
    r = 28
    return r, f'<a href="PlanStopOpen.dc.html" aria-label="{name}" style="position: absolute; left: {x-r}px; top: {y-r}px; width: {2*r}px; height: {2*r}px; border-radius: 50%; background: #FFFFFF; box-shadow: 0 0 0 5px rgba(255,255,255,0.7), 0 0 0 1px #DADDE6, 0 8px 18px -10px rgba(18,20,28,0.35); display: flex; align-items: center; justify-content: center"><span style="width: 14px; height: 14px; border-radius: 7px; background: #DADDE6"></span></a>'


def stop_label(x, y, r, right, name, state, line, lvl):
    pos = f'left: {x + r + 14}px;' if right else f'right: {W - x + r + 14}px;'
    align = 'flex-start' if right else 'flex-end'
    pill = 'background: rgba(255,255,255,0.88); border-radius: 8px; padding: 1px 6px'
    if state == 'done':
        foot = f'<span style="display: flex; align-items: center; gap: 6px; {pill}">{meter(lvl)}<span style="font-size: 12px; color: {DONE_INK}; font-weight: 500">مكتملة</span></span>'
    elif state == 'current':
        foot = f'<span style="font-size: 12.5px; color: {LIVE_INK}; font-weight: 500; {pill}">{line}</span>'
    else:
        foot = ''
    tag = ''  # no 'you are here': islands are taken in any order
    top = y - (40 if state == 'current' else 26 if state == 'done' else 13)
    color = INK if state != 'next' else MUTED
    size = 17 if state == 'current' else 15
    return f'''<div dir="rtl" style="position: absolute; top: {top}px; {pos} max-width: 220px; display: flex; flex-direction: column; gap: 4px; align-items: {align}">
          {tag}
          <span style="font-size: {size}px; font-weight: 600; color: {color}; {pill}">{name}</span>
          {foot}
        </div>'''


def trail(stops):
    p = [(XS[i], TOP + i * STEP) for i in range(len(stops) + 1)]
    cur = next(i for i, s in enumerate(stops) if s[1] == 'current')
    H = p[-1][1] + 150
    segs = ''
    for i in range(len(p) - 1):
        d = curve(p[i], p[i + 1])
        if i < cur:
            segs += f'<path d="{d}" fill="none" stroke="#7C5CFA" stroke-width="5" stroke-linecap="round"></path>'
        else:
            segs += f'<path d="{d}" fill="none" stroke="rgba(18,20,28,0.22)" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 12"></path>'
    nodes = ''
    groups = []
    if stops[0][5]:
        for i, s in enumerate(stops):
            if not groups or groups[-1][0] != s[5]:
                groups.append([s[5], i])
    for (g, i0) in groups:
        x, y = p[i0]
        side = 'right: 30px' if x <= 385 else 'left: 30px'
        nodes += f'<span style="position: absolute; top: {y - 70}px; {side}; font-family: {T}; font-size: 13px; font-weight: 600; color: {INK}; background: rgba(255,255,255,0.92); border-radius: 999px; padding: 5px 14px; box-shadow: 0 4px 12px -6px rgba(18,20,28,0.25)">{g}</span>'
    for i, (name, state, line, lvl, frac, group) in enumerate(stops):
        x, y = p[i]
        right = x < 385 or (x == 385 and i % 4 == 2)
        r, node = stop_node(x, y, name, state, line, frac)
        nodes += node + stop_label(x, y, r, right, name, state, line, lvl)
    fx, fy = p[-1]
    finish = f'''<span aria-hidden="true" style="position: absolute; left: {fx - 32}px; top: {fy - 32}px; width: 64px; height: 64px; border-radius: 22px; background: #FFFFFF; box-shadow: 0 0 0 5px rgba(255,255,255,0.7), 0 10px 22px -10px rgba(18,20,28,0.35); display: flex; align-items: center; justify-content: center; color: {INK}">{icon(FLAG_I, 28, 2)}</span>
      <div style="position: absolute; top: {fy + 42}px; left: 0; right: 0; display: flex; justify-content: center"><span style="display: flex; flex-direction: column; align-items: center; gap: 2px; background: rgba(255,255,255,0.88); border-radius: 10px; padding: 4px 10px"><span style="font-size: 15px; font-weight: 600">خط النهاية</span><span style="font-size: 12px; color: {MUTED}">30 نوفمبر · بعد 25 يوماً</span></span></div>'''
    return f'''<div style="position: relative; width: {W}px; height: {H}px; background: #FBFCF8; border-radius: 28px; overflow: hidden">
      <svg aria-hidden="true" width="{W}" height="{H}" style="position: absolute; inset: 0">{nature_bg(H)}{segs}</svg>
      {nodes}
      {finish}
    </div>''', H


# A game-like world behind the trail: full page width, fading out at the sides.
FULL = 1280
OFF = (FULL - W) // 2  # the trail column's offset in the world

GRASS = 'rgba(150,208,120,0.34)'
GRASS2 = 'rgba(190,226,140,0.40)'
WATER_ = 'rgba(110,178,236,0.42)'
WATER_EDGE = 'rgba(255,255,255,0.55)'
SAND_ = 'rgba(244,214,150,0.42)'
ROAD = 'rgba(238,218,176,0.85)'
CROWN = 'rgba(86,170,96,0.62)'
CROWN2 = 'rgba(122,196,110,0.62)'
PINE = 'rgba(64,140,104,0.58)'
TRUNK = 'rgba(146,104,68,0.55)'
ROCK = 'rgba(150,154,168,0.40)'


def tree(x, y, s=1.0):
    return (f'<rect x="{x - 3*s:.0f}" y="{y:.0f}" width="{6*s:.0f}" height="{14*s:.0f}" rx="{2*s:.0f}" fill="{TRUNK}"></rect>'
            f'<circle cx="{x}" cy="{y - 4*s:.0f}" r="{15*s:.0f}" fill="{CROWN}"></circle>'
            f'<circle cx="{x - 5*s:.0f}" cy="{y - 9*s:.0f}" r="{8*s:.0f}" fill="{CROWN2}"></circle>')


def pine(x, y, s=1.0):
    return (f'<rect x="{x - 2.5*s:.0f}" y="{y:.0f}" width="{5*s:.0f}" height="{10*s:.0f}" fill="{TRUNK}"></rect>'
            f'<path d="M{x - 16*s:.0f} {y + 2:.0f} L{x} {y - 22*s:.0f} L{x + 16*s:.0f} {y + 2:.0f}Z" fill="{PINE}"></path>'
            f'<path d="M{x - 12*s:.0f} {y - 10*s:.0f} L{x} {y - 32*s:.0f} L{x + 12*s:.0f} {y - 10*s:.0f}Z" fill="{PINE}"></path>')


def bush(x, y):
    return ''.join(f'<circle cx="{x + dx}" cy="{y + dy}" r="{r}" fill="{CROWN2}"></circle>' for dx, dy, r in [(-9, 2, 8), (0, -3, 10), (10, 2, 8)])


def rock(x, y, s=1.0):
    return f'<ellipse cx="{x}" cy="{y}" rx="{12*s:.0f}" ry="{8*s:.0f}" fill="{ROCK}"></ellipse><ellipse cx="{x - 3*s:.0f}" cy="{y - 3*s:.0f}" rx="{5*s:.0f}" ry="{3*s:.0f}" fill="rgba(255,255,255,0.45)"></ellipse>'


def flowers(x, y):
    cols = ['rgba(244,128,160,0.7)', 'rgba(250,196,70,0.75)', 'rgba(255,255,255,0.9)']
    return ''.join(f'<circle cx="{x + dx}" cy="{y + dy}" r="3" fill="{cols[i % 3]}"></circle>' for i, (dx, dy) in enumerate([(0, 0), (9, 4), (-7, 6), (4, 11), (14, -4)]))


def cloud(x, y, s=1.0):
    return ''.join(f'<circle cx="{x + dx*s:.0f}" cy="{y + dy*s:.0f}" r="{r*s:.0f}" fill="rgba(255,255,255,0.95)"></circle>' for dx, dy, r in [(0, 0, 18), (20, -8, 22), (42, 0, 17), (20, 6, 16)])


def world(h):
    o = ''
    # ground: meadows and sand, wide across the page
    for (cx, cy, r, s, c) in [(200, 160, 260, 1.1, GRASS), (1080, 380, 280, 2.3, GRASS2), (640, 120, 200, 0.6, GRASS2),
                              (170, 720, 240, 0.4, SAND_), (1100, 980, 260, 3.0, GRASS), (300, 1180, 280, 1.9, GRASS2),
                              (640, 640, 230, 2.0, GRASS), (980, 1420, 240, 2.6, SAND_), (640, 1320, 220, 1.2, GRASS)]:
        if cy - r < h:
            o += f'<path d="{blob(cx, cy, r, s, 0.16, 0.7)}" fill="{c}"></path>'
    # a lake on the side, its river running off the page
    o += f'<path d="{blob(1060, 700, 120, 1.4, 0.12, 0.55)}" fill="{WATER_}"></path>'
    o += f'<path d="{blob(1046, 690, 70, 1.4, 0.12, 0.45)}" fill="{WATER_EDGE}" opacity="0.35"></path>'
    o += f'<path d="M1060 700 C1180 760 1200 860 1300 900" fill="none" stroke="{WATER_}" stroke-width="26" stroke-linecap="round"></path>'
    o += f'<path d="M-20 360 C120 400 180 470 150 560 C120 640 60 680 -20 720" fill="none" stroke="{WATER_}" stroke-width="22" stroke-linecap="round"></path>'
    # forests at the sides, a few trees and bushes inside
    for (x, y, s) in [(120, 120, 1.2), (160, 150, 1.0), (90, 170, 0.9), (1150, 260, 1.2), (1190, 290, 1.0), (1120, 300, 0.9),
                      (230, 860, 1.1), (270, 890, 0.9), (1150, 1120, 1.2), (1110, 1150, 1.0), (120, 1300, 1.1), (160, 1330, 0.9),
                      (420, 240, 0.8), (880, 820, 0.8), (430, 1060, 0.8)]:
        if y < h:
            o += tree(x, y, s)
    for (x, y, s) in [(60, 480, 1.1), (90, 500, 0.9), (1220, 560, 1.1), (1190, 590, 0.9), (60, 1000, 1.0), (1220, 1300, 1.0)]:
        if y < h:
            o += pine(x, y, s)
    for (x, y) in [(330, 420, ), (930, 300), (900, 1240), (340, 760), (960, 1000)]:
        if y < h:
            o += bush(x, y)
    for (x, y, s) in [(980, 560, 1.0), (300, 560, 0.8), (980, 1340, 1.1), (300, 1440, 0.9)]:
        if y < h:
            o += rock(x, y, s)
    for (x, y) in [(360, 330), (900, 640), (360, 980), (920, 1160), (520, 30), (760, 1420)]:
        if y < h:
            o += flowers(x, y)
    for (x, y, s) in [(260, 40, 1.0), (980, 120, 1.2), (180, 600, 0.8), (1060, 1240, 0.9)]:
        if y < h:
            o += cloud(x, y, s)
    return o


def trail(stops):
    p = [(XS[i], TOP + i * STEP) for i in range(len(stops) + 1)]
    cur = next(i for i, s in enumerate(stops) if s[1] == 'current')
    H = p[-1][1] + 150
    road = ''.join(f'<path d="{curve(p[i], p[i + 1])}" fill="none" stroke="{ROAD}" stroke-width="30" stroke-linecap="round"></path>' for i in range(len(p) - 1))
    segs = ''
    for i in range(len(p) - 1):
        d = curve(p[i], p[i + 1])
        if i < cur:
            segs += f'<path d="{d}" fill="none" stroke="#7C5CFA" stroke-width="5" stroke-linecap="round"></path>'
        else:
            segs += f'<path d="{d}" fill="none" stroke="rgba(120,92,52,0.35)" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 12"></path>'
    nodes = ''
    groups = []
    if stops[0][5]:
        for i, s in enumerate(stops):
            if not groups or groups[-1][0] != s[5]:
                groups.append([s[5], i])
    for (g, i0) in groups:
        x, y = p[i0]
        side = 'right: 30px' if x <= 385 else 'left: 30px'
        nodes += f'<span style="position: absolute; top: {y - 72}px; {side}; font-family: {T}; font-size: 13px; font-weight: 600; color: {INK}; background: rgba(255,255,255,0.94); border-radius: 999px; padding: 5px 14px; box-shadow: 0 4px 12px -6px rgba(18,20,28,0.25)">{g}</span>'
    for i, (name, state, line, lvl, frac, group) in enumerate(stops):
        x, y = p[i]
        right = x < 385 or (x == 385 and i % 4 == 2)
        r, node = stop_node(x, y, name, state, line, frac)
        nodes += node + stop_label(x, y, r, right, name, state, line, lvl)
    fx, fy = p[-1]
    finish = f'''<span aria-hidden="true" style="position: absolute; left: {fx - 32}px; top: {fy - 32}px; width: 64px; height: 64px; border-radius: 22px; background: #FFFFFF; box-shadow: 0 0 0 5px rgba(255,255,255,0.7), 0 10px 22px -10px rgba(18,20,28,0.35); display: flex; align-items: center; justify-content: center; color: {INK}">{icon(FLAG_I, 28, 2)}</span>
      <div style="position: absolute; top: {fy + 42}px; left: 0; right: 0; display: flex; justify-content: center"><span style="display: flex; flex-direction: column; align-items: center; gap: 2px; background: rgba(255,255,255,0.9); border-radius: 10px; padding: 4px 10px"><span style="font-size: 15px; font-weight: 600">خط النهاية</span><span style="font-size: 12px; color: {MUTED}">30 نوفمبر · بعد 25 يوماً</span></span></div>'''
    fade = 'linear-gradient(to right, transparent 0%, #000 24%, #000 76%, transparent 100%)'
    vfade = 'linear-gradient(to bottom, transparent 0, #000 70px, #000 calc(100% - 70px), transparent 100%)'
    return f'''<div style="position: relative; width: {FULL}px; height: {H}px; margin-inline: -{OFF}px">
      <svg aria-hidden="true" width="{FULL}" height="{H}" style="position: absolute; inset: 0; -webkit-mask-image: {fade}, {vfade}; mask-image: {fade}, {vfade}; -webkit-mask-composite: source-in; mask-composite: intersect">{world(H)}</svg>
      <div style="position: absolute; top: 0; left: {OFF}px; width: {W}px; height: {H}px">
        <svg aria-hidden="true" width="{W}" height="{H}" style="position: absolute; inset: 0">{road}{segs}</svg>
        {nodes}
        {finish}
      </div>
    </div>''', H


# Sea and islands: the trail is a sea route, each stop an island.
SEA = 'rgba(120,190,236,0.30)'
SEA_DEEP = 'rgba(86,160,226,0.22)'
SHALLOW = 'rgba(170,224,236,0.55)'
BEACH = 'rgba(246,222,166,0.95)'
ISLE = 'rgba(132,200,112,0.85)'
ISLE2 = 'rgba(168,218,124,0.85)'
PALM_LEAF = 'rgba(70,160,96,0.9)'
PALM_TRUNK = 'rgba(160,116,72,0.85)'
WAVE = 'rgba(255,255,255,0.85)'


def palm(x, y, s=1.0, flip=1):
    t = f'<path d="M{x} {y} Q{x + 4*s*flip:.0f} {y - 16*s:.0f} {x + 2*s*flip:.0f} {y - 30*s:.0f}" fill="none" stroke="{PALM_TRUNK}" stroke-width="{3.5*s:.1f}" stroke-linecap="round"></path>'
    tx, ty = x + 2*s*flip, y - 30*s
    leaves = ''.join(f'<path d="M{tx:.0f} {ty:.0f} Q{tx + dx*0.5*s:.0f} {ty + dy*0.5*s - 8*s:.0f} {tx + dx*s:.0f} {ty + dy*s:.0f}" fill="none" stroke="{PALM_LEAF}" stroke-width="{4*s:.1f}" stroke-linecap="round"></path>' for dx, dy in [(-16, 6), (16, 6), (-10, -4), (10, -4), (0, -12)])
    return t + leaves


def waves(x, y, n=2):
    return ''.join(f'<path d="M{x + i*16} {y + (i % 2) * 6} q4 -5 8 0 t8 0" fill="none" stroke="{WAVE}" stroke-width="2" stroke-linecap="round"></path>' for i in range(n))


def gull(x, y, s=1.0):
    return f'<path d="M{x - 9*s:.0f} {y:.0f} q{4.5*s:.1f} {-6*s:.1f} {9*s:.0f} 0 q{4.5*s:.1f} {-6*s:.1f} {9*s:.0f} 0" fill="none" stroke="rgba(90,100,120,0.45)" stroke-width="1.8" stroke-linecap="round"></path>'


def boat(x, y, s=1.0):
    return (f'<path d="M{x - 18*s:.0f} {y:.0f} L{x + 18*s:.0f} {y:.0f} L{x + 12*s:.0f} {y + 8*s:.0f} L{x - 12*s:.0f} {y + 8*s:.0f}Z" fill="rgba(170,110,70,0.75)"></path>'
            f'<path d="M{x:.0f} {y - 2:.0f} L{x:.0f} {y - 30*s:.0f} L{x + 15*s:.0f} {y - 6*s:.0f}Z" fill="rgba(255,255,255,0.95)"></path>'
            f'<path d="M{x - 2:.0f} {y - 4:.0f} L{x - 2:.0f} {y - 24*s:.0f} L{x - 12*s:.0f} {y - 6*s:.0f}Z" fill="rgba(255,255,255,0.8)"></path>')


def islet(cx, cy, r, seed):
    return (f'<path d="{blob(cx, cy, r + 10, seed, 0.14, 0.62)}" fill="{SHALLOW}"></path>'
            f'<path d="{blob(cx, cy, r, seed, 0.14, 0.62)}" fill="{BEACH}"></path>'
            f'<path d="{blob(cx, cy - 3, r * 0.68, seed + 1, 0.16, 0.6)}" fill="{ISLE}"></path>')


def world(h):
    o = f'<rect x="0" y="0" width="{FULL}" height="{h}" fill="{SEA}"></rect>'
    for (cx, cy, r, s) in [(220, 260, 260, 1.1), (1060, 700, 300, 2.3), (300, 1200, 280, 0.4), (1000, 1500, 240, 1.7)]:
        if cy - r < h:
            o += f'<path d="{blob(cx, cy, r, s, 0.16, 0.7)}" fill="{SEA_DEEP}"></path>'
    # little islands off the route, mostly at the sides
    for (cx, cy, r, s) in [(150, 180, 44, 1.2), (1120, 300, 58, 2.0), (110, 820, 50, 0.7), (1170, 1080, 46, 2.9), (200, 1420, 40, 1.5)]:
        if cy < h:
            o += islet(cx, cy, r, s)
            o += palm(cx + 8, cy - 4, 0.9)
    for (x, y) in [(330, 120), (960, 220), (300, 560), (940, 480), (980, 900), (320, 980), (900, 1300), (360, 1500), (620, 40)]:
        if y < h:
            o += waves(x, y, 3)
    for (x, y, s) in [(1000, 980, 1.0), (260, 640, 0.8)]:
        if y < h:
            o += boat(x, y, s)
    for (x, y, s) in [(420, 60, 1.0), (446, 76, 0.8), (880, 140, 1.0), (1040, 560, 0.9), (240, 1050, 1.0), (262, 1064, 0.75)]:
        if y < h:
            o += gull(x, y, s)
    return o


def stop_island(x, y, i, big=False, right=False):
    r = 74 if big else 64
    seed = 0.7 + i * 1.3
    flip = -1 if right else 1  # palms away from the label
    return (f'<path d="{blob(x, y + 6, r + 14, seed, 0.12, 0.66)}" fill="{SHALLOW}"></path>'
            f'<path d="{blob(x, y + 6, r, seed, 0.12, 0.66)}" fill="{BEACH}"></path>'
            f'<path d="{blob(x, y + 2, r * 0.74, seed + 1, 0.14, 0.62)}" fill="{ISLE2 if i % 2 else ISLE}"></path>'
            + palm(x + flip * (r * 0.62), y + 10, 1.0, flip) + palm(x + flip * (r * 0.38), y + 22, 0.75, flip))


def trail(stops):
    p = [(XS[i], TOP + i * STEP) for i in range(len(stops) + 1)]
    cur = next(i for i, s in enumerate(stops) if s[1] == 'current')
    H = p[-1][1] + 170
    isles = ''.join(stop_island(x, y, i, big=(i == len(p) - 1), right=(x < 385 or (x == 385 and i % 4 == 2))) for i, (x, y) in enumerate(p))
    segs = ''
    for i in range(len(p) - 1):
        d = curve(p[i], p[i + 1])
        if i < cur:
            segs += f'<path d="{d}" fill="none" stroke="#7C5CFA" stroke-width="4" stroke-linecap="round" stroke-dasharray="10 9"></path>'
        else:
            segs += f'<path d="{d}" fill="none" stroke="rgba(255,255,255,0.95)" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 12"></path>'
    nodes = ''
    groups = []
    if stops[0][5]:
        for i, s in enumerate(stops):
            if not groups or groups[-1][0] != s[5]:
                groups.append([s[5], i])
    for (g, i0) in groups:
        x, y = p[i0]
        side = 'right: 20px' if x <= 385 else 'left: 20px'
        nodes += f'<span style="position: absolute; top: {y - 88}px; {side}; font-family: {T}; font-size: 13px; font-weight: 600; color: {INK}; background: rgba(255,255,255,0.95); border-radius: 999px; padding: 5px 14px; box-shadow: 0 4px 12px -6px rgba(18,20,28,0.25)">{g}</span>'
    for i, (name, state, line, lvl, frac, group) in enumerate(stops):
        x, y = p[i]
        right = x < 385 or (x == 385 and i % 4 == 2)
        r, node = stop_node(x, y, name, state, line, frac)
        nodes += node + stop_label(x, y, max(r, 72), right, name, state, line, lvl)
    fx, fy = p[-1]
    finish = f'''<span aria-hidden="true" style="position: absolute; left: {fx - 32}px; top: {fy - 32}px; width: 64px; height: 64px; border-radius: 22px; background: #FFFFFF; box-shadow: 0 10px 22px -10px rgba(18,20,28,0.35); display: flex; align-items: center; justify-content: center; color: {INK}">{icon(FLAG_I, 28, 2)}</span>
      <div style="position: absolute; top: {fy + 62}px; left: 0; right: 0; display: flex; justify-content: center"><span style="display: flex; flex-direction: column; align-items: center; gap: 2px; background: rgba(255,255,255,0.92); border-radius: 10px; padding: 4px 10px"><span style="font-size: 15px; font-weight: 600">خط النهاية</span><span style="font-size: 12px; color: {MUTED}">30 نوفمبر · بعد 25 يوماً</span></span></div>'''
    fade = 'linear-gradient(to right, transparent 0%, #000 24%, #000 76%, transparent 100%)'
    vfade = 'linear-gradient(to bottom, transparent 0, #000 70px, #000 calc(100% - 70px), transparent 100%)'
    mask = f'-webkit-mask-image: {fade}, {vfade}; mask-image: {fade}, {vfade}; -webkit-mask-composite: source-in; mask-composite: intersect'
    return f'''<div style="position: relative; width: {FULL}px; height: {H}px; margin-inline: -{OFF}px">
      <svg aria-hidden="true" width="{FULL}" height="{H}" style="position: absolute; inset: 0; {mask}">{brush_defs("paintW", 0.022, 14)}<g filter="url(#paintW)">{world(H)}{swashes(H)}</g></svg>
      <div style="position: absolute; top: 0; left: {OFF}px; width: {W}px; height: {H}px">
        <svg aria-hidden="true" width="{W}" height="{H}" style="position: absolute; inset: 0; overflow: visible">{isles}{segs}</svg>
        {nodes}
        {finish}
      </div>
    </div>''', H



def brush_defs(pfx, freq, scale, grain=True):
    """Paint: wobbly edges (displacement) and a dry-brush grain (alpha from noise)."""
    g = (f'<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="11" result="grain"></feTurbulence>'
         f'<feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.75" result="mask"></feColorMatrix>'
         f'<feComposite in="rough" in2="mask" operator="in"></feComposite>') if grain else ''
    return (f'<defs><filter id="{pfx}" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">'
            f'<feTurbulence type="fractalNoise" baseFrequency="{freq}" numOctaves="3" seed="4" result="noise"></feTurbulence>'
            f'<feDisplacementMap in="SourceGraphic" in2="noise" scale="{scale}" xChannelSelector="R" yChannelSelector="G" result="rough"></feDisplacementMap>'
            f'{g}</filter></defs>')


def swashes(h):
    """Broad, dry brush strokes across the water."""
    o = ''
    for (y, w, a) in [(200, 46, 0.30), (520, 34, 0.24), (860, 52, 0.26), (1180, 38, 0.22), (1500, 44, 0.26)]:
        if y < h:
            o += f'<path d="M-40 {y} C300 {y - 60} 520 {y + 50} 820 {y - 10} S1180 {y - 50} 1320 {y + 20}" fill="none" stroke="rgba(255,255,255,{a})" stroke-width="{w}" stroke-linecap="round"></path>'
            o += f'<path d="M-40 {y + 40} C260 {y + 10} 560 {y + 80} 900 {y + 30}" fill="none" stroke="rgba(80,150,220,0.10)" stroke-width="{w * 0.6:.0f}" stroke-linecap="round"></path>'
    return o

# Adventure: islands are the stops (tap the island), state drawn on the island itself.
GOLD = 'rgba(240,184,60,1)'
GOLD_SAND = 'rgba(250,226,150,1)'
FOG = 'rgba(255,255,255,0.72)'


def flag_on(x, y, color, h=34):
    return (f'<path d="M{x} {y} L{x} {y - h}" stroke="rgba(90,70,50,0.85)" stroke-width="2.5" stroke-linecap="round"></path>'
            f'<path d="M{x} {y - h} L{x + 20} {y - h + 7} L{x} {y - h + 14}Z" fill="{color}"></path>')


def chest(x, y):
    return (f'<rect x="{x - 15}" y="{y - 12}" width="30" height="18" rx="3" fill="rgba(150,96,52,1)"></rect>'
            f'<path d="M{x - 15} {y - 12} Q{x} {y - 30} {x + 15} {y - 12}Z" fill="rgba(178,116,62,1)"></path>'
            f'<rect x="{x - 15}" y="{y - 14}" width="30" height="4" fill="{GOLD}"></rect>'
            f'<rect x="{x - 3}" y="{y - 12}" width="6" height="8" rx="1.5" fill="{GOLD}"></rect>'
            f'<circle cx="{x - 6}" cy="{y - 20}" r="3" fill="{GOLD}"></circle><circle cx="{x + 4}" cy="{y - 22}" r="3.5" fill="{GOLD}"></circle><circle cx="{x + 10}" cy="{y - 18}" r="2.5" fill="{GOLD}"></circle>')


def sparkle(x, y, s=1.0):
    return f'<path d="M{x} {y - 8*s:.0f} L{x + 2*s:.1f} {y - 2*s:.1f} L{x + 8*s:.0f} {y} L{x + 2*s:.1f} {y + 2*s:.1f} L{x} {y + 8*s:.0f} L{x - 2*s:.1f} {y + 2*s:.1f} L{x - 8*s:.0f} {y} L{x - 2*s:.1f} {y - 2*s:.1f}Z" fill="{GOLD}"></path>'


def compass(x, y):
    pts = lambda r1, r2, rot: ' '.join(f'{x + (r1 if k % 2 == 0 else r2) * math.cos(math.radians(rot + k * 45)):.1f},{y + (r1 if k % 2 == 0 else r2) * math.sin(math.radians(rot + k * 45)):.1f}' for k in range(8))
    return (f'<circle cx="{x}" cy="{y}" r="40" fill="none" stroke="rgba(70,110,150,0.35)" stroke-width="1.5"></circle>'
            f'<circle cx="{x}" cy="{y}" r="33" fill="none" stroke="rgba(70,110,150,0.25)" stroke-width="1" stroke-dasharray="2 4"></circle>'
            f'<polygon points="{pts(36, 9, -90)}" fill="rgba(70,110,150,0.38)"></polygon>'
            f'<polygon points="{pts(22, 6, -45)}" fill="rgba(70,110,150,0.22)"></polygon>'
            f'<text x="{x}" y="{y - 46}" text-anchor="middle" font-family="Readex Pro, sans-serif" font-size="13" font-weight="600" fill="rgba(70,110,150,0.6)">ش</text>')


def lighthouse(x, y):
    return (f'<path d="M{x - 9} {y} L{x - 6} {y - 46} L{x + 6} {y - 46} L{x + 9} {y}Z" fill="rgba(255,255,255,0.98)"></path>'
            f'<path d="M{x - 8} {y - 12} L{x + 8} {y - 12} L{x + 7.4} {y - 22} L{x - 7.4} {y - 22}Z" fill="rgba(226,92,84,0.85)"></path>'
            f'<path d="M{x - 6.8} {y - 32} L{x + 6.8} {y - 32} L{x + 6.2} {y - 40} L{x - 6.2} {y - 40}Z" fill="rgba(226,92,84,0.85)"></path>'
            f'<rect x="{x - 7}" y="{y - 54}" width="14" height="8" rx="2" fill="rgba(250,206,90,0.95)"></rect>'
            f'<path d="M{x - 9} {y - 54} L{x} {y - 62} L{x + 9} {y - 54}Z" fill="rgba(226,92,84,0.9)"></path>'
            f'<path d="M{x + 8} {y - 52} L{x + 70} {y - 72} L{x + 70} {y - 34}Z" fill="rgba(250,220,120,0.22)"></path>')


def whale(x, y):
    return (f'<path d="M{x - 34} {y} Q{x - 20} {y - 26} {x + 10} {y - 22} Q{x + 34} {y - 18} {x + 36} {y} Z" fill="rgba(90,130,180,0.55)"></path>'
            f'<path d="M{x + 34} {y - 2} L{x + 50} {y - 14} L{x + 46} {y + 2} Z" fill="rgba(90,130,180,0.55)"></path>'
            f'<circle cx="{x - 18}" cy="{y - 10}" r="2" fill="rgba(255,255,255,0.9)"></circle>'
            f'<path d="M{x - 6} {y - 24} q-6 -14 -14 -16 M{x - 6} {y - 24} q0 -16 0 -20 M{x - 6} {y - 24} q6 -14 14 -16" fill="none" stroke="rgba(150,200,240,0.9)" stroke-width="2" stroke-linecap="round"></path>')


def world(h):
    o = f'<rect x="0" y="0" width="{FULL}" height="{h}" fill="{SEA}"></rect>'
    for (cx, cy, r, s) in [(220, 260, 260, 1.1), (1060, 700, 300, 2.3), (300, 1200, 280, 0.4), (1000, 1500, 240, 1.7)]:
        if cy - r < h:
            o += f'<path d="{blob(cx, cy, r, s, 0.16, 0.7)}" fill="{SEA_DEEP}"></path>'
    o += compass(170, 420)
    for (cx, cy, r, s) in [(1120, 300, 58, 2.0), (1170, 1080, 46, 2.9), (200, 1420, 40, 1.5)]:
        if cy < h:
            o += islet(cx, cy, r, s) + palm(cx + 8, cy - 4, 0.9)
    o += islet(130, 900, 46, 0.7) + lighthouse(134, 900)
    o += whale(1060, 820)
    for (x, y) in [(330, 120), (960, 220), (300, 560), (940, 480), (980, 960), (320, 1060), (900, 1300), (360, 1500), (620, 40)]:
        if y < h:
            o += waves(x, y, 3)
    o += boat(300, 680, 0.8)
    for (x, y, s) in [(420, 60, 1.0), (446, 76, 0.8), (880, 140, 1.0), (1040, 560, 0.9), (240, 1150, 1.0), (262, 1164, 0.75)]:
        if y < h:
            o += gull(x, y, s)
    return o


def island_svg(x, y, i, state, frac, right):
    r = 64
    seed = 0.7 + i * 1.3
    flip = -1 if right else 1  # decorations away from the label
    o = ''
    if state == 'current':
        rx, ry = r + 22, (r + 22) * 0.66
        o += f'<ellipse cx="{x}" cy="{y + 6}" rx="{rx}" ry="{ry:.0f}" fill="none" stroke="rgba(255,255,255,0.9)" stroke-width="10"></ellipse>'
        o += f'<ellipse cx="{x}" cy="{y + 6}" rx="{rx}" ry="{ry:.0f}" fill="none" stroke="{LIVE}" stroke-width="6" stroke-linecap="round" pathLength="100" stroke-dasharray="{frac * 100:.0f} 100" transform="rotate(-90 {x} {y + 6})"></ellipse>'
    g = (f'<path d="{blob(x, y + 6, r + 14, seed, 0.12, 0.66)}" fill="{SHALLOW}"></path>'
         f'<path d="{blob(x, y + 6, r, seed, 0.12, 0.66)}" fill="{BEACH}"></path>'
         f'<path d="{blob(x, y + 2, r * 0.74, seed + 1, 0.14, 0.62)}" fill="{ISLE2 if i % 2 else ISLE}"></path>'
         + palm(x + flip * (r * 0.6), y + 10, 1.0, flip) + palm(x + flip * (r * 0.36), y + 22, 0.75, flip))
    if state == 'next':
        o += f'<g opacity="0.55">{g}</g>'
        o += f'<path d="{blob(x - 10, y - 4, r * 0.9, seed + 2, 0.2, 0.45)}" fill="{FOG}"></path>'
        o += f'<path d="{blob(x + 22, y + 10, r * 0.6, seed + 3, 0.2, 0.42)}" fill="{FOG}"></path>'
    else:
        o += g
    if state == 'done':
        o += flag_on(x - flip * 8, y - 2, '#7C5CFA')
    if state == 'current':
        o += boat(x - flip * (r + 30), y + 30, 1.1)
    return o


def treasure_island(x, y):
    r = 96
    o = (f'<ellipse cx="{x}" cy="{y + 10}" rx="{r + 60}" ry="{(r + 60) * 0.6:.0f}" fill="rgba(250,220,120,0.28)"></ellipse>'
         f'<path d="{blob(x, y + 10, r + 18, 4.2, 0.12, 0.62)}" fill="{SHALLOW}"></path>'
         f'<path d="{blob(x, y + 10, r, 4.2, 0.12, 0.62)}" fill="{GOLD_SAND}"></path>'
         f'<path d="{blob(x + 6, y + 2, r * 0.7, 5.0, 0.14, 0.6)}" fill="{ISLE}"></path>'
         + palm(x - 56, y + 14, 1.3, -1) + palm(x - 34, y + 26, 1.0, -1) + palm(x + 60, y + 18, 1.15, 1)
         + chest(x + 4, y + 18)
         + f'<path d="M{x + 30} {y + 30} l10 10 m0 -10 l-10 10" stroke="rgba(200,70,60,0.85)" stroke-width="3.5" stroke-linecap="round"></path>'
         + flag_on(x + 24, y - 6, GOLD, 58)
         + sparkle(x - 20, y - 30, 1.1) + sparkle(x + 52, y - 40, 0.8) + sparkle(x - 70, y - 20, 0.7) + sparkle(x + 84, y - 4, 0.9))
    return o


def trail(stops):
    p = [(XS[i], TOP + i * STEP) for i in range(len(stops) + 1)]
    p[-1] = (p[-1][0], p[-1][1] + 40)
    cur = next(i for i, s in enumerate(stops) if s[1] == 'current')
    H = p[-1][1] + 210
    sides = [(x < 385 or (x == 385 and i % 4 == 2)) for i, (x, y) in enumerate(p)]
    isles = ''.join(island_svg(p[i][0], p[i][1], i, s[1], s[4], sides[i]) for i, s in enumerate(stops))
    isles += treasure_island(*p[-1])
    segs = ''
    for i in range(len(p) - 1):
        d = curve(p[i], p[i + 1])
        if i < cur:
            segs += f'<path d="{d}" fill="none" stroke="#7C5CFA" stroke-width="4" stroke-linecap="round" stroke-dasharray="10 9"></path>'
        else:
            segs += f'<path d="{d}" fill="none" stroke="rgba(255,255,255,0.95)" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 12"></path>'
    nodes = ''
    groups = []
    if stops[0][5]:
        for i, s in enumerate(stops):
            if not groups or groups[-1][0] != s[5]:
                groups.append([s[5], i])
    for (g, i0) in groups:
        x, y = p[i0]
        side = 'right: 10px' if x <= 385 else 'left: 10px'
        nodes += f'<span style="position: absolute; top: {y - 92}px; {side}; font-family: {T}; font-size: 13px; font-weight: 600; color: {INK}; background: rgba(255,255,255,0.95); border-radius: 999px; padding: 5px 14px; box-shadow: 0 4px 12px -6px rgba(18,20,28,0.25)">{g}</span>'
    for i, (name, state, line, lvl, frac, group) in enumerate(stops):
        x, y = p[i]
        label_line = line if state != 'next' else ''
        aria = f'{name}، {line}' if state == 'current' else f'{name}، {line or "لم تبدأ"}'
        nodes += f'<a href="PlanStopOpen.dc.html" aria-label="{aria}" style="position: absolute; left: {x - 80}px; top: {y - 50}px; width: 160px; height: 110px; border-radius: 50%"></a>'
        nodes += stop_label(x, y, 84, sides[i], name, state, label_line, lvl)
    fx, fy = p[-1]
    goal_total = GOAL['topics' if stops[0][5] else 'sections'][0]
    nodes += f'<a href="#" aria-label="خط النهاية، {goal_total} معلومة" style="position: absolute; left: {fx - 110}px; top: {fy - 70}px; width: 220px; height: 150px; border-radius: 50%"></a>'
    finish = f'''<div style="position: absolute; top: {fy + 92}px; left: 0; right: 0; display: flex; justify-content: center"><span style="display: flex; flex-direction: column; align-items: center; gap: 2px; background: rgba(255,255,255,0.94); border-radius: 12px; padding: 6px 14px; box-shadow: 0 6px 16px -8px rgba(160,110,20,0.4)"><span style="font-family: {T}; font-size: 17px; font-weight: 600">جزيرة الكنز</span><span style="font-size: 12px; color: {MUTED}">خط النهاية · 30 نوفمبر · بعد 25 يوماً</span></span></div>'''
    fade = 'linear-gradient(to right, transparent 0%, #000 36%, #000 64%, transparent 100%)'
    vfade = 'linear-gradient(to bottom, transparent 0, #000 90px, #000 calc(100% - 90px), transparent 100%)'
    mask = f'-webkit-mask-image: {fade}, {vfade}; mask-image: {fade}, {vfade}; -webkit-mask-composite: source-in; mask-composite: intersect'
    return f'''<div style="position: relative; width: {FULL}px; height: {H}px; margin-inline: -{OFF}px">
      <svg aria-hidden="true" width="{FULL}" height="{H}" style="position: absolute; inset: 0; {mask}">{brush_defs("paintW", 0.022, 14)}<g filter="url(#paintW)">{world(H)}{swashes(H)}</g></svg>
      <div style="position: absolute; top: 0; left: {OFF}px; width: {W}px; height: {H}px">
        <svg aria-hidden="true" width="{W}" height="{H}" style="position: absolute; inset: 0; overflow: visible">{brush_defs("paintR", 0.06, 4, False)}{brush_defs("paintI", 0.035, 9)}<g filter="url(#paintR)">{segs}</g><g filter="url(#paintI)">{isles}</g></svg>
        {nodes}
        {finish}
      </div>
    </div>''', H


# Round 4: clear brush look (no grain), gems for knowledge, a festive finish.
GEMS = {  # got, total
    'الكسور': (12, 12), 'الكسور العشرية': (10, 10), 'الهندسة': (5, 9), 'القياس': (0, 7), 'الإحصاء': (0, 6), 'الاحتمالات': (0, 5),
    'الكسور المتكافئة': (9, 9), 'جمع الكسور وطرحها': (12, 12), 'ضرب الكسور': (4, 8), 'قسمة الكسور': (0, 7),
    'القيمة المكانية': (0, 6), 'مقارنة الكسور العشرية': (0, 5), 'العمليات على الكسور العشرية': (0, 10),
}


def gem(size=16, on=True):
    if on:
        return (f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24">'
                f'<path d="M6 3h12l4 6-10 13L2 9z" fill="#8B6CFF"></path>'
                f'<path d="M2 9h20L12 22z" fill="#6D45F0"></path>'
                f'<path d="M6 3l3 6h6l3-6z" fill="#B9A6FF"></path>'
                f'<path d="M9 9l3 13 3-13z" fill="#5B2BD0" opacity="0.5"></path></svg>')
    return (f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="#9AA0B2" stroke-width="1.8" stroke-linejoin="round">'
            f'<path d="M6 3h12l4 6-10 13L2 9z"></path><path d="M2 9h20M9 9l3 13 3-13M6 3l3 6h6l3-6"></path></svg>')


def gem_label(x, y, r, right, name, state):
    got, total = GEMS.get(name, (0, 0))
    pos = f'left: {x + r + 14}px;' if right else f'right: {W - x + r + 14}px;'
    align = 'flex-start' if right else 'flex-end'
    pill = 'background: rgba(255,255,255,0.92); border-radius: 8px; padding: 2px 7px'
    tag = ''  # no 'you are here': islands are taken in any order
    if state == 'next':
        count = f'<span style="display: inline-flex; align-items: center; gap: 5px; {pill}">{gem(15, False)}<span style="font-size: 12.5px; color: {FAINT}">{total}</span></span>'
    else:
        count = f'<span style="display: inline-flex; align-items: center; gap: 5px; {pill}">{gem(16)}<span style="font-family: {T}; font-size: 13px; font-weight: 600; color: {DONE_INK}">{got}</span><span style="font-size: 12.5px; color: {MUTED}">من {total}</span></span>'
    top = y - (44 if state == 'current' else 28)
    color = INK if state != 'next' else MUTED
    size = 17 if state == 'current' else 15
    return f'''<div dir="rtl" style="position: absolute; top: {top}px; {pos} max-width: 220px; display: flex; flex-direction: column; gap: 4px; align-items: {align}">
          {tag}
          <span style="font-size: {size}px; font-weight: 600; color: {color}; {pill}">{name}</span>
          {count}
        </div>'''


EDGE_SAND = 'rgba(206,160,84,0.75)'
EDGE_GREEN = 'rgba(56,140,72,0.7)'


def painted_island(x, y, r, seed, green):
    """Beach and green top with darker painted edges and a few brush highlights."""
    o = (f'<path d="{blob(x, y + 6, r + 14, seed, 0.12, 0.66)}" fill="{SHALLOW}"></path>'
         f'<path d="{blob(x, y + 6, r, seed, 0.12, 0.66)}" fill="{BEACH}" stroke="{EDGE_SAND}" stroke-width="3"></path>'
         f'<path d="{blob(x, y + 2, r * 0.74, seed + 1, 0.14, 0.62)}" fill="{green}" stroke="{EDGE_GREEN}" stroke-width="2.5"></path>')
    for k in range(3):
        sx = x - r * 0.4 + k * r * 0.28
        sy = y - r * 0.18 + (k % 2) * 8
        o += f'<path d="M{sx:.0f} {sy:.0f} q{r*0.12:.0f} -6 {r*0.24:.0f} -2" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="4" stroke-linecap="round"></path>'
    o += f'<path d="M{x - r*0.7:.0f} {y + r*0.42:.0f} q{r*0.5:.0f} 10 {r*1.2:.0f} 2" fill="none" stroke="rgba(255,255,255,0.7)" stroke-width="3" stroke-linecap="round"></path>'
    return o


def island_svg(x, y, i, state, frac, right):
    r = 64
    seed = 0.7 + i * 1.3
    flip = -1 if right else 1
    o = ''
    if state == 'current':
        rx, ry = r + 22, (r + 22) * 0.66
        o += f'<ellipse cx="{x}" cy="{y + 6}" rx="{rx}" ry="{ry:.0f}" fill="none" stroke="rgba(255,255,255,0.9)" stroke-width="10"></ellipse>'
        o += f'<ellipse cx="{x}" cy="{y + 6}" rx="{rx}" ry="{ry:.0f}" fill="none" stroke="{LIVE}" stroke-width="6" stroke-linecap="round" pathLength="100" stroke-dasharray="{frac * 100:.0f} 100" transform="rotate(-90 {x} {y + 6})"></ellipse>'
    g = painted_island(x, y, r, seed, ISLE2 if i % 2 else ISLE) + palm(x + flip * (r * 0.6), y + 10, 1.0, flip) + palm(x + flip * (r * 0.36), y + 22, 0.75, flip)
    o += f'<g opacity="0.5">{g}</g>' if state == 'next' else g
    if state == 'current':
        o += boat(x - flip * (r + 30), y + 30, 1.1)
    return o


def balloon(x, y, color, s=1.0):
    return (f'<path d="M{x} {y + 18*s:.0f} q-4 14 2 26" fill="none" stroke="rgba(90,90,110,0.5)" stroke-width="1.2"></path>'
            f'<ellipse cx="{x}" cy="{y}" rx="{12*s:.0f}" ry="{15*s:.0f}" fill="{color}"></ellipse>'
            f'<ellipse cx="{x - 4*s:.0f}" cy="{y - 5*s:.0f}" rx="{3*s:.0f}" ry="{5*s:.0f}" fill="rgba(255,255,255,0.55)"></ellipse>')


def party_island(x, y):
    """The finish: a festive beach — bunting between palms, a hammock, an umbrella, balloons."""
    r = 96
    o = (f'<ellipse cx="{x}" cy="{y + 10}" rx="{r + 60}" ry="{(r + 60) * 0.6:.0f}" fill="rgba(255,236,170,0.35)"></ellipse>'
         + painted_island(x, y + 4, r, 4.2, ISLE))
    lx, rx_ = x - 64, x + 58
    o += palm(lx, y + 18, 1.35, -1) + palm(rx_, y + 18, 1.35, 1)
    # bunting between the palm tops
    tlx, tly, trx, try_ = lx - 3, y + 18 - 40, rx_ + 3, y + 18 - 40
    o += f'<path d="M{tlx} {tly} Q{x} {tly + 26} {trx} {try_}" fill="none" stroke="rgba(110,90,70,0.7)" stroke-width="1.5"></path>'
    cols = ['#F25C78', '#FFC23D', '#4CC3B5', '#8B6CFF', '#5AA9F0']
    for k in range(9):
        t = (k + 1) / 10
        bx = (1 - t) ** 2 * tlx + 2 * (1 - t) * t * x + t ** 2 * trx
        by = (1 - t) ** 2 * tly + 2 * (1 - t) * t * (tly + 26) + t ** 2 * try_
        o += f'<path d="M{bx - 6:.0f} {by:.0f} L{bx + 6:.0f} {by:.0f} L{bx:.0f} {by + 12:.0f}Z" fill="{cols[k % 5]}"></path>'
    # hammock under the bunting
    o += f'<path d="M{lx + 6} {y + 4} Q{x} {y + 30} {rx_ - 6} {y + 4}" fill="none" stroke="rgba(242,92,120,0.85)" stroke-width="6" stroke-linecap="round"></path>'
    # beach umbrella
    ux, uy = x + 16, y + 36
    o += f'<path d="M{ux} {uy} L{ux - 6} {uy - 40}" stroke="rgba(110,90,70,0.8)" stroke-width="2.5"></path>'
    o += f'<path d="M{ux - 34} {uy - 34} Q{ux - 6} {uy - 66} {ux + 22} {uy - 46} Z" fill="#FFC23D"></path>'
    o += f'<path d="M{ux - 20} {uy - 40} Q{ux - 8} {uy - 62} {ux + 2} {uy - 50} Z" fill="#F25C78"></path>'
    # balloons rising
    return o


def trail(stops):
    p = [(XS[i], TOP + i * STEP) for i in range(len(stops) + 1)]
    p[-1] = (p[-1][0], p[-1][1] + 40)
    cur = next(i for i, s in enumerate(stops) if s[1] == 'current')
    H = p[-1][1] + 150  # the beach below the last stop
    sides = [(x < 385 or (x == 385 and i % 4 == 2)) for i, (x, y) in enumerate(p)]
    isles = ''.join(island_svg(p[i][0], p[i][1], i, s[1], s[4], sides[i]) for i, s in enumerate(stops))
    isles += party_island(*p[-1])
    segs = ''
    for i in range(len(p) - 1):
        d = curve(p[i], p[i + 1])
        if i < cur:
            segs += f'<path d="{d}" fill="none" stroke="#7C5CFA" stroke-width="5" stroke-linecap="round" stroke-dasharray="12 9"></path>'
        else:
            segs += f'<path d="{d}" fill="none" stroke="rgba(255,255,255,0.98)" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 12"></path>'
    nodes = ''
    groups = []
    if stops[0][5]:
        for i, s in enumerate(stops):
            if not groups or groups[-1][0] != s[5]:
                groups.append([s[5], i])
    for (g, i0) in groups:
        x, y = p[i0]
        side = 'right: 10px' if x <= 385 else 'left: 10px'
        nodes += f'<span style="position: absolute; top: {y - 92}px; {side}; font-family: {T}; font-size: 13px; font-weight: 600; color: {INK}; background: rgba(255,255,255,0.95); border-radius: 999px; padding: 5px 14px; box-shadow: 0 4px 12px -6px rgba(18,20,28,0.25)">{g}</span>'
    for i, (name, state, line, lvl, frac, group) in enumerate(stops):
        x, y = p[i]
        got, total = GEMS.get(name, (0, 0))
        aria = f'{name}، {got} من {total} معلومة' if state == 'current' else f'{name}، {got} من {total} معلومة'
        nodes += f'<a href="PlanStopOpen.dc.html" aria-label="{aria}" style="position: absolute; left: {x - 80}px; top: {y - 50}px; width: 160px; height: 110px; border-radius: 50%"></a>'
        nodes += gem_label(x, y, 84, sides[i], name, state)
    fx, fy = p[-1]
    goal_total = GOAL['topics' if stops[0][5] else 'sections'][0]
    nodes += f'<a href="#" aria-label="خط النهاية، {goal_total} معلومة" style="position: absolute; left: {fx - 110}px; top: {fy - 100}px; width: 220px; height: 110px; border-radius: 50% 50% 0 0"></a>'
    total, got = GOAL['topics' if stops[0][5] else 'sections']
    finish = f'''<div style="position: absolute; top: {fy + 62}px; left: 0; right: 0; display: flex; justify-content: center">
        <span style="background: rgba(255,255,255,0.96); border-radius: 999px; padding: 8px 18px; box-shadow: 0 6px 16px -8px rgba(28,58,96,0.35); display: flex; align-items: center; gap: 8px">
          {gem(22)}<span style="font-family: {T}; font-size: 22px; font-weight: 600">{total}</span>
          <span style="width: 1px; height: 18px; background: {S3}"></span><span style="font-size: 13px; color: {MUTED}">جمعت {got}</span>
        </span>
      </div>'''
    fade = 'linear-gradient(to right, transparent 0%, #000 36%, #000 64%, transparent 100%)'
    vfade = 'linear-gradient(to bottom, transparent 0, #000 90px, #000 100%)'
    mask = f'-webkit-mask-image: {fade}, {vfade}; mask-image: {fade}, {vfade}; -webkit-mask-composite: source-in; mask-composite: intersect'
    return f'''<div style="position: relative; width: {FULL}px; height: {H}px; margin-inline: -{OFF}px">
      <svg aria-hidden="true" width="{FULL}" height="{H}" style="position: absolute; inset: 0; {mask}">{brush_defs("paintW", 0.02, 22, False)}<g filter="url(#paintW)">{world(H)}{swashes(H)}</g></svg>
      <div style="position: absolute; top: 0; left: {OFF}px; width: {W}px; height: {H}px">
        <svg aria-hidden="true" width="{W}" height="{H}" style="position: absolute; inset: 0; overflow: visible">{brush_defs("paintR", 0.05, 5, False)}{brush_defs("paintI", 0.03, 12, False)}<g filter="url(#paintR)">{segs}</g><g filter="url(#paintI)">{isles}</g></svg>
        {nodes}
        {finish}
      </div>
    </div>''', H


# Round 6: a different nature per island, a curvier route, a clearer progress ring.
STEP = 300


def curve(a, b):
    """Swing out to the side between two islands (alternating), not a plain S."""
    (x1, y1), (x2, y2) = a, b
    idx = int(round((y1 - TOP) / STEP))
    s = 210 if idx % 2 == 0 else -210
    h = y2 - y1
    return f'M{x1} {y1} C{x1 + s} {y1 + h * 0.45:.0f} {x2 + s} {y2 - h * 0.45:.0f} {x2} {y2}'


def cactus(x, y, s=1.0):
    c = 'rgba(74,160,96,0.95)'
    return (f'<rect x="{x - 4*s:.0f}" y="{y - 26*s:.0f}" width="{8*s:.0f}" height="{26*s:.0f}" rx="{4*s:.0f}" fill="{c}"></rect>'
            f'<path d="M{x - 4*s:.0f} {y - 14*s:.0f} h-6 v-8" fill="none" stroke="{c}" stroke-width="{5*s:.0f}" stroke-linecap="round"></path>'
            f'<path d="M{x + 4*s:.0f} {y - 10*s:.0f} h6 v-9" fill="none" stroke="{c}" stroke-width="{5*s:.0f}" stroke-linecap="round"></path>')


def mushroom(x, y, s=1.0):
    return (f'<rect x="{x - 3*s:.0f}" y="{y - 10*s:.0f}" width="{6*s:.0f}" height="{10*s:.0f}" rx="2" fill="rgba(250,240,224,1)"></rect>'
            f'<path d="M{x - 11*s:.0f} {y - 9*s:.0f} Q{x} {y - 26*s:.0f} {x + 11*s:.0f} {y - 9*s:.0f}Z" fill="rgba(232,82,72,0.95)"></path>'
            f'<circle cx="{x - 4*s:.0f}" cy="{y - 15*s:.0f}" r="{2*s:.1f}" fill="#FFFFFF"></circle><circle cx="{x + 4*s:.0f}" cy="{y - 13*s:.0f}" r="{1.6*s:.1f}" fill="#FFFFFF"></circle>')


def igloo(x, y):
    return (f'<path d="M{x - 20} {y} A20 20 0 0 1 {x + 20} {y}Z" fill="rgba(250,252,255,1)" stroke="rgba(150,180,210,0.9)" stroke-width="1.5"></path>'
            f'<path d="M{x - 6} {y} A6 7 0 0 1 {x + 6} {y}Z" fill="rgba(90,120,160,0.75)"></path>'
            f'<path d="M{x - 17} {y - 8} H{x + 17} M{x - 11} {y - 15} H{x + 11}" stroke="rgba(150,180,210,0.7)" stroke-width="1"></path>')


def volcano(x, y):
    return (f'<path d="M{x - 30} {y + 8} L{x - 8} {y - 30} L{x + 8} {y - 30} L{x + 30} {y + 8}Z" fill="rgba(150,108,84,0.95)"></path>'
            f'<path d="M{x - 8} {y - 30} L{x + 8} {y - 30} L{x + 4} {y - 24} L{x - 4} {y - 24}Z" fill="rgba(250,140,60,0.95)"></path>'
            f'<path d="M{x - 6} {y - 28} q-2 8 -6 14 M{x + 5} {y - 28} q2 10 5 16" fill="none" stroke="rgba(250,140,60,0.85)" stroke-width="2.5" stroke-linecap="round"></path>'
            f'<circle cx="{x - 2}" cy="{y - 42}" r="7" fill="rgba(200,200,210,0.85)"></circle><circle cx="{x + 8}" cy="{y - 52}" r="9" fill="rgba(210,210,220,0.8)"></circle><circle cx="{x + 2}" cy="{y - 64}" r="7" fill="rgba(220,220,228,0.7)"></circle>')


def waterfall(x, y):
    return (f'<path d="M{x - 26} {y + 6} L{x - 16} {y - 22} L{x} {y - 30} L{x + 18} {y - 18} L{x + 26} {y + 6}Z" fill="rgba(140,146,164,0.95)"></path>'
            f'<path d="M{x - 10} {y - 18} L{x + 8} {y - 26} L{x + 16} {y - 12}Z" fill="rgba(176,182,198,0.95)"></path>'
            f'<rect x="{x - 3}" y="{y - 24}" width="7" height="32" rx="3" fill="rgba(130,196,240,0.95)"></rect>'
            f'<ellipse cx="{x}" cy="{y + 9}" rx="12" ry="4" fill="rgba(255,255,255,0.85)"></ellipse>')


THEMES = [
    # name, ground (top), edge, decorate(x, y, r, flip)
    ('tropic', 'rgba(132,200,112,0.95)', EDGE_GREEN,
     lambda x, y, r, f: palm(x + f * r * 0.55, y + 8, 1.05, f) + palm(x + f * r * 0.28, y + 20, 0.8, f)),
    ('pine', 'rgba(96,164,112,0.95)', 'rgba(46,112,70,0.8)',
     lambda x, y, r, f: pine(x + f * r * 0.5, y + 4, 1.0) + pine(x + f * r * 0.22, y + 14, 0.85) + pine(x + f * r * 0.7, y + 18, 0.75)),
    ('desert', 'rgba(242,200,124,0.95)', 'rgba(204,150,70,0.8)',
     lambda x, y, r, f: f'<path d="M{x - r*0.5:.0f} {y + 6:.0f} q{r*0.25:.0f} -12 {r*0.5:.0f} 0 q{r*0.25:.0f} -12 {r*0.5:.0f} 0" fill="none" stroke="rgba(214,160,80,0.8)" stroke-width="2.5" stroke-linecap="round"></path>'
                        + cactus(x + f * r * 0.5, y + 10, 1.0) + cactus(x + f * r * 0.22, y + 18, 0.75)),
    ('volcano', 'rgba(120,186,104,0.95)', EDGE_GREEN,
     lambda x, y, r, f: volcano(x + f * r * 0.38, y + 6)),
    ('meadow', 'rgba(176,222,128,0.95)', 'rgba(110,170,80,0.8)',
     lambda x, y, r, f: flowers(x - r * 0.3, y - 4) + flowers(x + r * 0.15, y + 8) + mushroom(x + f * r * 0.5, y + 14, 1.0) + mushroom(x + f * r * 0.28, y + 20, 0.75)),
    ('rocky', 'rgba(150,196,128,0.95)', 'rgba(96,140,90,0.8)',
     lambda x, y, r, f: waterfall(x + f * r * 0.4, y + 4) + bush(x - f * r * 0.1, y + 18)),
    ('ice', 'rgba(232,242,252,1)', 'rgba(150,186,220,0.9)',
     lambda x, y, r, f: igloo(x + f * r * 0.42, y + 16) + f'<ellipse cx="{x - f * r * 0.05:.0f}" cy="{y + 14:.0f}" rx="14" ry="5" fill="rgba(255,255,255,0.95)"></ellipse>'),
]


def themed_island(x, y, r, seed, theme, flip):
    name, ground, edge, deco = theme
    beach = 'rgba(214,232,246,1)' if name == 'ice' else BEACH
    beach_edge = 'rgba(150,186,220,0.8)' if name == 'ice' else EDGE_SAND
    o = (f'<path d="{blob(x, y + 6, r + 14, seed, 0.12, 0.66)}" fill="{SHALLOW}"></path>'
         f'<path d="{blob(x, y + 6, r, seed, 0.12, 0.66)}" fill="{beach}" stroke="{beach_edge}" stroke-width="3"></path>'
         f'<path d="{blob(x, y + 2, r * 0.74, seed + 1, 0.14, 0.62)}" fill="{ground}" stroke="{edge}" stroke-width="2.5"></path>')
    o += f'<path d="M{x - r*0.7:.0f} {y + r*0.42:.0f} q{r*0.5:.0f} 10 {r*1.2:.0f} 2" fill="none" stroke="rgba(255,255,255,0.7)" stroke-width="3" stroke-linecap="round"></path>'
    o += f'<path d="M{x - r*0.42:.0f} {y - r*0.12:.0f} q{r*0.14:.0f} -6 {r*0.28:.0f} -2" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="4" stroke-linecap="round"></path>'
    return o + deco(x, y, r, flip)


def island_svg(x, y, i, state, frac, right):
    r = 66
    seed = 0.7 + i * 1.3
    flip = -1 if right else 1
    o = ''
    if state == 'current':  # a white ring round the shallows marks where you are
        rx, ry = r + 26, (r + 26) * 0.66
        o += f'<ellipse cx="{x}" cy="{y + 6}" rx="{rx}" ry="{ry:.0f}" fill="none" stroke="rgba(255,255,255,0.98)" stroke-width="12" filter="url(#paperS)"></ellipse>'
    g = themed_island(x, y, r, seed, THEMES[i % len(THEMES)], flip)
    if state == 'next':
        # faded by a sea-tinted veil over the solid island, so the route doesn't show through
        o += g + f'<path d="{blob(x, y + 8, r + 16, seed, 0.12, 0.66)}" fill="rgba(214,236,248,0.6)"></path>'
    else:
        o += g
    if state == 'current':
        o += boat(x - flip * (r + 40), y + 34, 1.1)
    return o



_world_base = world


def world(h):
    """The sea's scenery, repeated down a long trail ."""
    o = _world_base(h)
    if h > 1500:
        o += f'<g transform="translate(0 1500)">{_world_base(h - 1500)}</g>'
    return o


# Round 7: paper cut-out. Opaque paper layers, each lifted by a soft shadow; no wobble.
P_SEA = ['#D9EEF8', '#CBE7F5', '#BCDFF2', '#AED7EE']
P_SHALLOW = '#E4F5F3'
P_BEACH = '#F6E3B6'
P_GREENS = ['#93CF7C', '#7FC08A', '#A9D985']
SHADOW = 'rgba(28,58,96,0.30)'

PAPER_DEFS = (
    '<defs>'
    '<filter id="paper" x="-20%" y="-20%" width="140%" height="160%" color-interpolation-filters="sRGB">'
    f'<feDropShadow dx="0" dy="3" stdDeviation="2.4" flood-color="{SHADOW}" flood-opacity="1"></feDropShadow></filter>'
    '<filter id="paperS" x="-30%" y="-30%" width="160%" height="180%" color-interpolation-filters="sRGB">'
    f'<feDropShadow dx="0" dy="1.6" stdDeviation="1.2" flood-color="{SHADOW}" flood-opacity="0.9"></feDropShadow></filter>'
    '<filter id="paperGrain" x="0" y="0" width="100%" height="100%">'
    '<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7"></feTurbulence>'
    '<feColorMatrix type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.32  0 0 0 0 0.28  0 0 0 0.10 0"></feColorMatrix></filter>'
    '</defs>')


def brush_defs(pfx, *args, **kwargs):
    """Paper replaces the brush: the paper filters (once) and a no-op filter under the old ids."""
    extra = PAPER_DEFS if pfx == 'paintW' else ''
    return extra + f'<defs><filter id="{pfx}"><feOffset dx="0" dy="0"></feOffset></filter></defs>'


def swashes(h):
    return ''  # paper bands replace the brush swashes


def sea_bands(h):
    """Bands of paper sea, deeper as they go down, each casting a shadow on the one above."""
    o = f'<rect x="0" y="0" width="{FULL}" height="{h}" fill="{P_SEA[0]}"></rect>'
    y, k = 140, 0
    while y < h:
        col = P_SEA[min(1 + k % 3, 3)]
        a1, a2 = 40 + (k % 3) * 14, 30 + (k % 2) * 18
        d = f'M0 {y} C{FULL*0.18:.0f} {y - a1} {FULL*0.32:.0f} {y + a2} {FULL*0.5:.0f} {y} S{FULL*0.82:.0f} {y - a1} {FULL} {y + 10} L{FULL} {h} L0 {h}Z'
        o += f'<path d="{d}" fill="{col}" filter="url(#paper)" opacity="0.9"></path>'
        y += 260; k += 1
    return o


def paper_islet(cx, cy, r, seed):
    return (f'<path d="{blob(cx, cy, r + 10, seed, 0.12, 0.62)}" fill="{P_SHALLOW}" filter="url(#paper)"></path>'
            f'<path d="{blob(cx, cy, r, seed, 0.12, 0.62)}" fill="{P_BEACH}" filter="url(#paper)"></path>'
            f'<path d="{blob(cx, cy - 3, r * 0.68, seed + 1, 0.14, 0.6)}" fill="{P_GREENS[0]}" filter="url(#paper)"></path>')


def _scenery(h):
    o = ''
    o += f'<g filter="url(#paperS)">{compass(170, 420)}</g>'
    for (cx, cy, r, s) in [(1120, 300, 58, 2.0), (1170, 1080, 46, 2.9), (200, 1420, 40, 1.5)]:
        if cy < h:
            o += paper_islet(cx, cy, r, s) + f'<g filter="url(#paperS)">{palm(cx + 8, cy - 4, 0.9)}</g>'
    if 900 < h:
        o += paper_islet(130, 900, 46, 0.7) + f'<g filter="url(#paperS)">{lighthouse(134, 900)}</g>'
    if 820 < h:
        o += f'<g filter="url(#paperS)">{whale(1060, 820)}</g>'
    for (x, y) in [(330, 120), (960, 220), (300, 560), (940, 480), (980, 960), (320, 1060), (900, 1300), (360, 1500)]:
        if y < h:
            o += waves(x, y, 3)
    if 680 < h:
        o += f'<g filter="url(#paperS)">{boat(300, 680, 0.8)}</g>'
    for (x, y, s) in [(420, 60, 1.0), (446, 76, 0.8), (880, 140, 1.0), (1040, 560, 0.9), (240, 1150, 1.0), (262, 1164, 0.75)]:
        if y < h:
            o += gull(x, y, s)
    return o


def world(h):
    o = sea_bands(h) + _scenery(h)
    if h > 1500:
        o += f'<g transform="translate(0 1500)">{_scenery(h - 1500)}</g>'
    o += f'<rect x="0" y="0" width="{FULL}" height="{h}" filter="url(#paperGrain)"></rect>'
    return o


def themed_island(x, y, r, seed, theme, flip):
    name, ground, edge, deco = theme
    ground = ground.replace('0.95)', '1)')
    beach = '#E3EEF8' if name == 'ice' else P_BEACH
    o = (f'<path d="{blob(x, y + 8, r + 16, seed, 0.12, 0.66)}" fill="{P_SHALLOW}" filter="url(#paper)"></path>'
         f'<path d="{blob(x, y + 6, r, seed, 0.12, 0.66)}" fill="{beach}" filter="url(#paper)"></path>'
         f'<path d="{blob(x, y + 1, r * 0.76, seed + 1, 0.14, 0.62)}" fill="{ground}" filter="url(#paper)"></path>'
         f'<path d="{blob(x - r*0.08, y - 4, r * 0.46, seed + 2, 0.16, 0.6)}" fill="rgba(255,255,255,0.22)" filter="url(#paperS)"></path>')
    return o + f'<g filter="url(#paperS)">{deco(x, y, r, flip)}</g>'


def painted_island(x, y, r, seed, green):
    return (f'<path d="{blob(x, y + 8, r + 16, seed, 0.12, 0.66)}" fill="{P_SHALLOW}" filter="url(#paper)"></path>'
            f'<path d="{blob(x, y + 6, r, seed, 0.12, 0.66)}" fill="{P_BEACH}" filter="url(#paper)"></path>'
            f'<path d="{blob(x, y + 1, r * 0.74, seed + 1, 0.14, 0.62)}" fill="{P_GREENS[0]}" filter="url(#paper)"></path>')


# Round 8: the trail ends on a beach (the whole width), the finish label is the goal.
GEMS.update({'الهندسة': (5, 9), 'القياس': (0, 8), 'الإحصاء': (0, 7), 'الاحتمالات': (0, 7)})  # 12+10+9+8+7+7 = 53
GOAL = {'sections': (53, 27), 'topics': (57, 25)}  # total, got

_world_sea = world


def world(h):
    """Sea, then a shoreline across the page: shallows, wet sand, beach."""
    o = _world_sea(h)
    y = h - 200
    sh = f'M0 {y} C{FULL*0.2:.0f} {y - 36} {FULL*0.36:.0f} {y + 26} {FULL*0.5:.0f} {y - 6} S{FULL*0.82:.0f} {y - 40} {FULL} {y} L{FULL} {h} L0 {h}Z'
    y2 = y + 22
    sand = f'M0 {y2} C{FULL*0.2:.0f} {y2 - 30} {FULL*0.36:.0f} {y2 + 22} {FULL*0.5:.0f} {y2 - 4} S{FULL*0.82:.0f} {y2 - 34} {FULL} {y2} L{FULL} {h} L0 {h}Z'
    y3 = y2 + 16
    dry = f'M0 {y3} C{FULL*0.2:.0f} {y3 - 26} {FULL*0.36:.0f} {y3 + 20} {FULL*0.5:.0f} {y3} S{FULL*0.82:.0f} {y3 - 30} {FULL} {y3 + 4} L{FULL} {h} L0 {h}Z'
    o += f'<path d="{sh}" fill="{P_SHALLOW}" filter="url(#paper)"></path>'
    o += f'<path d="{sand}" fill="#EED7A2" filter="url(#paper)"></path>'
    o += f'<path d="{dry}" fill="{P_BEACH}" filter="url(#paper)"></path>'
    # shells and starfish along the beach
    for (x, dy) in [(180, 70), (330, 110), (900, 90), (1080, 120), (560, 150)]:
        o += f'<g filter="url(#paperS)"><path d="M{x} {y3 + dy - 7} l2 5 5 .4 -4 3 1.5 5 -4.5 -3 -4.5 3 1.5 -5 -4 -3 5 -.4z" fill="#F2A07B"></path></g>'
    for (x, dy) in [(260, 140), (760, 120), (1000, 160)]:
        o += f'<g filter="url(#paperS)"><path d="M{x - 6} {y3 + dy} a6 6 0 0 1 12 0z" fill="#FBE9E1"></path></g>'
    return o


def party_island(x, y):
    """The finish on the beach: bunting between two palms, a hammock, an umbrella."""
    o = ''
    lx, rx_ = x - 70, x + 64
    o += f'<g filter="url(#paperS)">{palm(lx, y + 20, 1.4, -1)}{palm(rx_, y + 20, 1.4, 1)}</g>'
    tlx, tly, trx, try_ = lx - 3, y + 20 - 42, rx_ + 3, y + 20 - 42
    o += f'<path d="M{tlx} {tly} Q{x} {tly + 26} {trx} {try_}" fill="none" stroke="rgba(110,90,70,0.7)" stroke-width="1.5"></path>'
    cols = ['#F25C78', '#FFC23D', '#4CC3B5', '#8B6CFF', '#5AA9F0']
    flags = ''
    for k in range(9):
        t = (k + 1) / 10
        bx = (1 - t) ** 2 * tlx + 2 * (1 - t) * t * x + t ** 2 * trx
        by = (1 - t) ** 2 * tly + 2 * (1 - t) * t * (tly + 26) + t ** 2 * try_
        flags += f'<path d="M{bx - 6:.0f} {by:.0f} L{bx + 6:.0f} {by:.0f} L{bx:.0f} {by + 12:.0f}Z" fill="{cols[k % 5]}"></path>'
    o += f'<g filter="url(#paperS)">{flags}</g>'
    ux, uy = x + 18, y + 40
    o += (f'<g filter="url(#paperS)"><path d="M{ux} {uy} L{ux - 6} {uy - 40}" stroke="rgba(110,90,70,0.85)" stroke-width="2.5"></path>'
          f'<path d="M{ux - 34} {uy - 34} Q{ux - 6} {uy - 66} {ux + 22} {uy - 46} Z" fill="#FFC23D"></path>'
          f'<path d="M{ux - 20} {uy - 40} Q{ux - 8} {uy - 62} {ux + 2} {uy - 50} Z" fill="#F25C78"></path></g>')
    return o


# Round 9: the finish is a pile of gems on the beach, labelled with the total.
def gem_shape(x, y, s, tone):
    top, mid, low, deep = tone
    return (f'<g transform="translate({x - 12*s:.1f} {y - 12*s:.1f}) scale({s})">'
            f'<path d="M6 3h12l4 6-10 13L2 9z" fill="{mid}"></path>'
            f'<path d="M2 9h20L12 22z" fill="{low}"></path>'
            f'<path d="M6 3l3 6h6l3-6z" fill="{top}"></path>'
            f'<path d="M9 9l3 13 3-13z" fill="{deep}" opacity="0.5"></path></g>')


TONES = [('#B9A6FF', '#8B6CFF', '#6D45F0', '#5B2BD0'), ('#D4C8FF', '#A48CFF', '#8B6CFF', '#6D45F0'),
         ('#C9B8FF', '#9B82FF', '#7C5CFA', '#5B2BD0')]


def party_island(x, y):
    """A heap of gems on the sand, and the beach umbrella beside it."""
    o = f'<ellipse cx="{x}" cy="{y + 30}" rx="78" ry="16" fill="rgba(200,160,90,0.35)"></ellipse>'
    heap = [(-52, 26, 1.3), (-26, 30, 1.6), (4, 32, 1.7), (34, 28, 1.5), (58, 26, 1.2),
            (-38, 8, 1.5), (-10, 10, 1.8), (22, 8, 1.6), (46, 10, 1.2),
            (-22, -12, 1.6), (8, -14, 1.9), (32, -10, 1.3), (-4, -36, 2.1)]
    gems = ''.join(gem_shape(x + dx, y + dy, s / 1.2, TONES[k % 3]) for k, (dx, dy, s) in enumerate(heap))
    o += f'<g filter="url(#paperS)">{gems}</g>'
    o += sparkle(x - 40, y - 48, 1.0) + sparkle(x + 46, y - 40, 0.8) + sparkle(x + 4, y - 70, 0.9) + sparkle(x - 70, y - 4, 0.7)
    ux, uy = x + 150, y + 44
    o += (f'<g filter="url(#paperS)"><path d="M{ux} {uy} L{ux - 6} {uy - 40}" stroke="rgba(110,90,70,0.85)" stroke-width="2.5"></path>'
          f'<path d="M{ux - 34} {uy - 34} Q{ux - 6} {uy - 66} {ux + 22} {uy - 46} Z" fill="#FFC23D"></path>'
          f'<path d="M{ux - 20} {uy - 40} Q{ux - 8} {uy - 62} {ux + 2} {uy - 50} Z" fill="#F25C78"></path></g>')
    return o


def header():
    return f'''{topbar()}
    <div style="padding: 4px 4px 0; display: flex; flex-direction: column; gap: 10px">
      <span style="font-size: 14px; color: {FAINT}">خطة · الصفحات 1–148</span>
      <h1 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 28px; line-height: 1.35">{BOOK}</h1>
      <span style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap"><span style="border-radius: 999px; background: {LIVE_T}; color: {LIVE_INK}; padding: 3px 10px; font-size: 13px; font-weight: 500">على المسار</span><span style="font-size: 14px; color: {MUTED}">تنتهي 30 نوفمبر · بعد 25 يوماً</span></span>
    </div>
    <div style="display: grid; grid-template-columns: 1fr 1fr auto; gap: 12px; align-items: stretch">
      <span style="background: {S1}; border-radius: 20px; padding: 14px 16px; display: flex; flex-direction: column; gap: 4px"><span style="font-size: 13px; color: {MUTED}">المحطات</span><span style="display: flex; align-items: baseline; gap: 6px"><span style="font-family: {T}; font-size: 28px; font-weight: 500; line-height: 1">2</span><span style="font-size: 14px; color: {MUTED}">من 6</span></span></span>
      <span style="background: {S1}; border-radius: 20px; padding: 14px 16px; display: flex; flex-direction: column; gap: 4px"><span style="font-size: 13px; color: {MUTED}">المعلومات</span><span style="display: flex; align-items: center; gap: 6px">{gem(22)}<span style="font-family: {T}; font-size: 28px; font-weight: 500; line-height: 1">27</span><span style="font-size: 14px; color: {MUTED}">من 53</span></span></span>
      <a href="#" style="align-self: center; height: 52px; padding: 0 24px; border-radius: 26px; background: {INK}; color: #FFFFFF; text-decoration: none; display: inline-flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 500">{icon(BOOK_OPEN, 18, 2)}أكمل من ص 86</a>
    </div>'''

def plan_page(stops=SECTION_STOPS, hdr=None):
    t, th = trail(stops)
    return f'''<div style="width: 770px; margin: 0 auto; padding-top: 16px; display: flex; flex-direction: column; gap: 14px">
    {hdr or header()}
    {t}
  </div>''', th

def stop_sheet():
    topics = [('المضلّعات', 2, '4 معلومات'), ('المحيط', 1, '3 معلومات'), ('المساحة', 0, 'معلومتان')]
    rows = ''.join(f'''<a href="TopicView.dc.html" style="{'' if i == 0 else f'border-top: 1px solid {S3};'} min-height: 52px; display: flex; align-items: center; gap: 12px; color: inherit; text-decoration: none">
          <span style="flex: 1; display: flex; flex-direction: column"><span style="font-size: 15px; font-weight: 600">{n}</span><span style="font-size: 12px; color: {MUTED}">{c}</span></span>
          {meter(l)}<span style="font-size: 12px; color: {MUTED}; min-width: 44px">{LEVEL[l]}</span>
          <span style="color: {FAINT}; display: flex">{icon(CHEV, 16, 2)}</span>
        </a>''' for i, (n, l, c) in enumerate(topics))
    return f'''<div style="position: absolute; inset: 0; background: rgba(15,16,18,0.42)"></div>
  <div role="dialog" aria-label="الهندسة" style="position: absolute; top: 90px; left: 50%; transform: translateX(-50%); width: 520px; background: {S1}; border-radius: 28px; padding: 22px; box-sizing: border-box; display: flex; flex-direction: column; gap: 16px; box-shadow: 0 24px 60px -20px rgba(18,20,28,0.45)">
    <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 12px">
      <span style="display: flex; flex-direction: column; gap: 4px"><span style="font-size: 13px; color: {FAINT}">المحطة 3 من 6</span><h2 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 24px">الهندسة</h2></span>
      <button aria-label="إغلاق" style="width: 40px; height: 40px; border: 0; border-radius: 20px; background: {S2}; color: {INK}; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(X, 18, 2.2)}</button>
    </div>
    <span style="align-self: flex-start; border-radius: 999px; background: {LIVE_T}; color: {LIVE_INK}; padding: 3px 10px; font-size: 13px; font-weight: 500">جارية</span>
    <div style="background: {S2}; border-radius: 20px; padding: 16px; display: flex; flex-direction: column; gap: 12px">
      <span style="display: flex; align-items: baseline; justify-content: space-between; gap: 10px"><span style="display: inline-flex; align-items: center; gap: 6px; font-size: 15px; font-weight: 600">{gem(18)}5 من 9 معلومات وصلت</span><span style="font-size: 13px; color: {MUTED}">بقيت 4</span></span>
      <span style="position: relative; height: 10px; border-radius: 5px; background: {S3}"><span style="position: absolute; inset: 0 0 0 auto; width: 56%; border-radius: 5px; background: {LIVE}"></span></span>
      <span style="font-size: 13px; color: {MUTED}; line-height: 1.6">تكتمل المحطة حين يصل متوسط مستوى معلوماتها إلى «متوسط». المتوسط الآن: {meter(1)} مبتدئ</span>
    </div>
    <div style="display: flex; flex-direction: column">
      <span style="font-size: 14px; font-weight: 600; color: {MUTED}; padding-bottom: 4px">المواضيع</span>
      {rows}
    </div>
    <div style="display: flex; gap: 8px">
      <a href="PracticeBookScope.dc.html" style="flex: 1; height: 48px; border-radius: 24px; background: {ACC_T}; color: {ACC}; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; gap: 8px; font-size: 15px; font-weight: 500">{icon(HELP, 18, 2)}تدرّب على المحطة</a>
      <a href="#" style="flex: 1; height: 48px; border-radius: 24px; background: {INK}; color: #FFFFFF; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; gap: 8px; font-size: 15px; font-weight: 500">{icon(BOOK_OPEN, 18, 2)}افتح ص 86</a>
    </div>
  </div>'''

def topics_header():
    h = header()
    h = h.replace('خطة · الصفحات 1–148', 'خطة · الصفحات 8–77')
    h = h.replace('من 6</span>', 'من 7</span>', 1)
    h = h.replace('line-height: 1">27</span>', 'line-height: 1">25</span>').replace('من 53', 'من 57').replace('أكمل من ص 86', 'أكمل من ص 30')
    return h

body, th = plan_page()
tbody, tth = plan_page(TOPIC_STOPS, topics_header())
files = {
    'PlanTrail.dc.html': ('الخطة – المسار، محطة لكل قسم', 1280, th + 420, body),
    'PlanTrailTopics.dc.html': ('الخطة – قسمان أو أقل: محطة لكل موضوع', 1280, tth + 420, tbody),
    'PlanStopOpen.dc.html': ('الخطة – محطة مفتوحة', 1280, 1000, body + stop_sheet()),
}
for name, (title, w, h, b) in files.items():
    with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
        f.write(page(title, w, h, b))
print('ok', th + 420, tth + 420)
