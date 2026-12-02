"""Paper cut-out, simple islands: beach and land only, a paper circle in the middle. One artboard."""
import os, sys, math
OUT = sys.argv[1]
_here = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(_here, 'plan.py'), encoding='utf-8').read()
_src = _src[:_src.index('def topics_header():')].replace("OUT = sys.argv[1]", "")
_src = _src.replace("src = open(os.path.join(os.path.dirname(__file__), 'gen.py'), encoding='utf-8').read()",
                    f"src = open({os.path.join(_here, 'gen.py')!r}, encoding='utf-8').read()")
_src = _src.replace("    H = p[-1][1] + 150  # the beach below the last stop\n", "    H = p[-1][1] + 330  # sea, then the coast with the harbour\n")
_src = _src.replace("""    finish = f\'\'\'<div style="position: absolute; top: {fy + 62}px; left: 0; right: 0; display: flex; justify-content: center">""",
                    """    finish = f\'\'\'<div style="position: absolute; top: {fy + 196}px; left: 0; right: 0; display: flex; justify-content: center; transform: translateX(-190px)">""")
_src = _src.replace("W = 770; TOP = 90; STEP = 215", "W = 770; TOP = 300; STEP = 215")  # room for the starting shore
_src = _src.replace("vfade = 'linear-gradient(to bottom, transparent 0, #000 90px, #000 100%)'", "vfade = 'linear-gradient(to bottom, #000 0, #000 100%)'")
_src = _src.replace("display: flex; justify-content: center; transform: translateX(-190px)", "display: flex; justify-content: center")
_src = _src.replace("top: {fy + 196}px; left: 0; right: 0;", "top: {fy + 70}px; left: 0; right: 0;")
_src = _src.replace("""          {gem(22)}<span style="font-family: {T}; font-size: 22px; font-weight: 600">{total}</span>
          <span style="width: 1px; height: 18px; background: {S3}"></span><span style="font-size: 13px; color: {MUTED}">جمعت {got}</span>""",
                    """          {gem(18)}<span style="font-size: 14px; color: {MUTED}">جمعت</span><span style="font-family: {T}; font-size: 18px; font-weight: 600">{got}</span>""")
_src = _src.replace("top: {fy + 70}px; left: 0; right: 0;", "top: {fy + 205}px; left: 0; right: 0;")
exec(_src)


# land and shore per island, in the themed islands' order
LANDS = [
    ('#F6E3B6', '#93CF7C'),  # tropical: sand, green
    ('#F3E2BC', '#6FB28A'),  # pine forest: sand, deep green
    ('#F1D49A', '#E6BC72'),  # desert: pale dune shore, golden dunes
    ('#F6E3B6', '#B9DE86'),  # meadow: sand, light green
    ('#E3DED6', '#9DB89A'),  # rocky: pebble shore, grey-green
    ('#DCEAF5', '#F7FBFE'),  # ice: blue-white shore, snow
]


def boulder(x, y):
    """A cluster of different rocks: a tall angular one, a round one, a small pebble."""
    return (f'<path d="M{x - 14} {y} L{x - 12} {y - 20} L{x - 4} {y - 30} L{x + 4} {y - 24} L{x + 6} {y}Z" fill="#8C96A3"></path>'
            f'<path d="M{x - 4} {y - 30} L{x + 4} {y - 24} L{x + 1} {y - 12} L{x - 6} {y - 18}Z" fill="#A9B2BD"></path>'
            f'<path d="M{x + 2} {y} Q{x + 2} {y - 14} {x + 13} {y - 15} Q{x + 24} {y - 14} {x + 24} {y}Z" fill="#A3ABB5"></path>'
            f'<path d="M{x + 8} {y - 10} q4 -3 9 -1" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="2" stroke-linecap="round"></path>'
            f'<ellipse cx="{x - 20}" cy="{y - 3}" rx="6" ry="4" fill="#9FA6AE"></ellipse>')


# one object per nature, in LANDS' order
OBJECTS = [
    lambda x, y, f: palm(x, y + 6, 1.15, f),
    lambda x, y, f: pine(x, y + 4, 1.15),
    lambda x, y, f: cactus(x, y + 8, 1.15),
    lambda x, y, f: mushroom(x, y + 8, 1.25),
    lambda x, y, f: boulder(x, y + 8),
    lambda x, y, f: igloo(x, y + 8),
]


def simple_island(x, y, r, seed, land):
    return (f'<path d="{blob(x, y + 6, r, seed, 0.12, 0.66)}" fill="{land[0]}" filter="url(#foam)"></path>'
            f'<path d="{blob(x, y + 1, r * 0.76, seed + 1, 0.14, 0.62)}" fill="{land[1]}" filter="url(#paper)"></path>')


def stop_circle(x, y, state):
    """A paper disc on the island: done violet with a check, current ink with a book, ahead white."""
    r = 24
    if state == 'done':
        disc = f'<circle cx="{x}" cy="{y}" r="{r}" fill="#7C5CFA"></circle>'
        mark = f'<path d="M{x - 9} {y} l6 6 12 -13" fill="none" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"></path>'
    elif state == 'current':
        r = 28
        disc = f'<circle cx="{x}" cy="{y}" r="{r}" fill="{INK}"></circle>'
        mark = (f'<g transform="translate({x - 12} {y - 12})" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
                f'{BOOK_OPEN}</g>')
    else:
        disc = f'<circle cx="{x}" cy="{y}" r="{r}" fill="#FFFFFF"></circle>'
        mark = f'<circle cx="{x}" cy="{y}" r="6" fill="#D5D9E2"></circle>'
    if state == 'next':  # the white disc lies flat
        return disc + mark
    return f'<g filter="url(#paper)">{disc}</g>{mark}'


def island_svg(x, y, i, state, frac, right):
    r = 62
    seed = 0.7 + i * 1.3
    o = ''
    g = simple_island(x, y, r, seed, LANDS[i % len(LANDS)])
    flip = -1 if right else 1  # the object stands away from the label
    g += f'<g filter="url(#paperS)">{OBJECTS[i % len(OBJECTS)](x + flip * r * 0.66, y, flip)}</g>'
    if state == 'done':  # only finished islands carry a disc (the violet check)
        g += stop_circle(x, y + 2, state)
    o += g  # islands ahead are solid too; the white disc says not started
    return o


# white surf under the shore instead of a dark shadow
PAPER_DEFS = PAPER_DEFS.replace('</defs>', (
    '<filter id="foam" x="-30%" y="-30%" width="160%" height="190%" color-interpolation-filters="sRGB">'
    '<feMorphology in="SourceAlpha" operator="dilate" radius="7" result="d"></feMorphology>'
    '<feOffset in="d" dy="4" result="o"></feOffset>'
    '<feFlood flood-color="#FFFFFF" flood-opacity="0.6"></feFlood><feComposite in2="o" operator="in" result="w"></feComposite>'
    '<feMerge><feMergeNode in="w"></feMergeNode><feMergeNode in="SourceGraphic"></feMergeNode></feMerge></filter></defs>'), 1)

def paper_islet(cx, cy, r, seed):
    """The small islands off the route, drawn like the stops: shore on white surf, land with a paper shadow."""
    return (f'<path d="{blob(cx, cy, r, seed, 0.12, 0.62)}" fill="{P_BEACH}" filter="url(#foam)"></path>'
            f'<path d="{blob(cx, cy - 3, r * 0.68, seed + 1, 0.14, 0.6)}" fill="{P_GREENS[0]}" filter="url(#paper)"></path>')


_world_sea_base = _world_sea
CLIFF = '#FFFFFF'
CLIFF_STEP = '#EEF2F7'


def jagged(y, rise, seed):
    """An abstract, sharp coastline across the page: straight cuts, no curves."""
    xs = [0, 110, 190, 300, 420, 520, 600, 640, 690, 780, 880, 990, 1090, 1190, 1280]
    out = []
    for k, x in enumerate(xs):
        d = ((k * 37 + seed * 11) % 7 - 3) * rise / 3
        if 560 <= x <= 720:
            d = -rise * 0.4  # a level ledge where the route meets the shore
        out.append((x, y + d))
    return out


def shore_bottom(h, y):
    pts = jagged(y, 22, 3)
    step = ' '.join(f'{x},{yy + 16:.0f}' for x, yy in pts)
    top = ' '.join(f'{x},{yy:.0f}' for x, yy in pts)
    return (f'<polygon points="{step} {FULL},{h} 0,{h}" fill="{CLIFF_STEP}" filter="url(#paper)"></polygon>'
            f'<polygon points="{top} {FULL},{h} 0,{h}" fill="{CLIFF}" filter="url(#paper)"></polygon>')


def shore_top(y):
    pts = jagged(y, 26, 5)
    edge = ' '.join(f'{x},{yy:.0f}' for x, yy in reversed(pts))
    step = ' '.join(f'{x},{yy - 16:.0f}' for x, yy in reversed(pts))
    return (f'<polygon points="0,0 {FULL},0 {edge}" fill="{CLIFF_STEP}" filter="url(#paper)"></polygon>'
            f'<polygon points="0,0 {FULL},0 {step}" fill="{CLIFF}" filter="url(#paper)"></polygon>')


def world(h):
    """The sea between two shores: the start at the top, the end at the bottom."""
    o = _world_sea_base(h)
    o += shore_top(150)
    # the route leaves the starting shore
    sx = OFF + 385
    o += f'<path d="M{sx} 140 C{sx + 120} 200 {sx - 120} {TOP - 80} {sx} {TOP}" fill="none" stroke="#7C5CFA" stroke-width="5" stroke-linecap="round" stroke-dasharray="12 9"></path>'
    o += route_dot(sx, 140)
    o += shore_bottom(h, h - 340)
    return o


def chest3d(x, b):
    """A treasure chest three-quarter on: wide, a rounded barrel lid, gold straps with studs, a keyhole plate."""
    wf, ws, hb, hl, dome = 150, 58, 58, 20, 26
    fdy, sdy = 16, -24
    Ax, Ay = x - 92, b - 4
    Bx, By = Ax + wf, Ay + fdy
    kf, ks = fdy / wf, sdy / ws
    front = f'matrix(1 {kf:.4f} 0 1 {Ax} {Ay})'
    side = f'matrix(1 {ks:.4f} 0 1 {Bx} {By})'
    wood_f, wood_s, lid_f, lid_s, lid_top = '#BE864E', '#9C6A3A', '#C99460', '#A8743F', '#D9A970'
    dark, metal, metal_d = '#7E5129', '#E3AE40', '#B9852A'
    o = f'<ellipse cx="{x + 4}" cy="{b + 12}" rx="{wf * 0.66:.0f}" ry="14" fill="rgba(60,70,90,0.16)"></ellipse>'
    studs = lambda xs, ys: ''.join(f'<circle cx="{u}" cy="{v}" r="2" fill="{metal_d}"></circle>' for u in xs for v in ys)
    straps_f = (16, wf / 2 - 6, wf - 28)
    f = (f'<g transform="{front}"><rect x="0" y="{-hb}" width="{wf}" height="{hb}" fill="{wood_f}"></rect>'
         f'<path d="M3 {-hb + 19} H{wf - 3} M3 {-hb + 38} H{wf - 3}" stroke="{dark}" stroke-width="2" opacity="0.5"></path>'
         f'<rect x="0" y="{-hb - hl}" width="{wf}" height="{hl}" fill="{lid_f}"></rect>'
         f'<rect x="-2" y="{-hb - 5}" width="{wf + 2}" height="9" fill="{dark}"></rect>'
         + ''.join(f'<rect x="{u}" y="{-hb - hl}" width="12" height="{hb + hl}" fill="{metal}"></rect>' for u in (straps_f[0], straps_f[2]))
         + studs([straps_f[0] + 6, straps_f[2] + 6], [-10, -hb + 12, -hb - hl + 7])
         + f'<path d="M0 0 h16 v-4 h-12 v-12 h-4z" fill="{metal}"></path><path d="M{wf} 0 h-16 v-4 h12 v-12 h4z" fill="{metal}"></path>'
         # the front plate: the icon and the total, the keyhole plate above it on the rim
         f'<rect x="{wf / 2 - 34}" y="{-hb + 12}" width="68" height="34" rx="8" fill="#FFF8EA" stroke="{metal}" stroke-width="3"></rect>'
         + gem_shape(wf / 2 - 16, -hb + 29, 0.72, TONES[0])
         + f'<text x="{wf / 2 + 11}" y="{-hb + 36}" text-anchor="middle" font-family="Readex Pro, sans-serif" font-size="18" font-weight="600" fill="#12141C">{GOAL["sections"][0]}</text>'
         f'<path d="M{wf / 2 - 9} {-hb - 10} h18 v14 l-9 6 l-9 -6z" fill="{metal}"></path>'
         f'<circle cx="{wf / 2}" cy="{-hb - 3}" r="2.6" fill="#5E3A1A"></circle><rect x="{wf / 2 - 1.2}" y="{-hb - 2}" width="2.4" height="5" fill="#5E3A1A"></rect></g>')
    # the side: body, lid and the rounded end of the barrel lid
    sd = (f'<g transform="{side}"><rect x="0" y="{-hb}" width="{ws}" height="{hb}" fill="{wood_s}"></rect>'
          f'<path d="M3 {-hb + 19} H{ws - 3} M3 {-hb + 38} H{ws - 3}" stroke="{dark}" stroke-width="2" opacity="0.5"></path>'
          f'<rect x="0" y="{-hb - hl}" width="{ws}" height="{hl}" fill="{lid_s}"></rect>'
          f'<rect x="0" y="{-hb - 5}" width="{ws + 2}" height="9" fill="{dark}"></rect>'
          f'<path d="M{ws} 0 h-14 v-4 h10 v-12 h4z" fill="{metal_d}"></path></g>')
    # the barrel lid: a half-cylinder along the front. Its outline is the end arc swept along the front edge.
    def at_side(u, v):
        return Bx + u, By + ks * u + v
    vx, vy = wf, fdy                                  # the front edge, left end to right end
    peak = 30
    arc_r = [at_side(ws * k / 16, -hb - hl - peak * math.sin(math.pi * k / 16)) for k in range(17)]   # right end
    arc_l = [(px - vx, py - vy) for px, py in arc_r]                                                    # left end

    def hull(pts):
        pts = sorted(set((round(px, 1), round(py, 1)) for px, py in pts))
        def cross(o, a_, b_):
            return (a_[0] - o[0]) * (b_[1] - o[1]) - (a_[1] - o[1]) * (b_[0] - o[0])
        lo, up = [], []
        for p in pts:
            while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 0: lo.pop()
            lo.append(p)
        for p in reversed(pts):
            while len(up) >= 2 and cross(up[-2], up[-1], p) <= 0: up.pop()
            up.append(p)
        return lo[:-1] + up[:-1]

    dome_pts = ' '.join(f'{px},{py}' for px, py in hull(arc_r + arc_l))
    top = f'<polygon points="{dome_pts}" fill="{lid_top}"></polygon>'
    # a soft shade along the dome's front half
    top += f'<polygon points="{" ".join(f"{px},{py}" for px, py in hull(arc_r[:7] + arc_l[:7]))}" fill="rgba(126,81,41,0.12)"></polygon>'
    # the straps over the dome
    for u in (straps_f[0] + 6, straps_f[2] + 6):
        pts = ' '.join(f'{px + vx * (u / wf - 1):.1f},{py + vy * (u / wf - 1):.1f}' for px, py in arc_r)
        top += f'<polyline points="{pts}" fill="none" stroke="{metal}" stroke-width="12" stroke-linejoin="round"></polyline>'
    # the right end of the lid, flat on the side face, with its gold rim
    end = ' '.join(f'{px:.1f},{py:.1f}' for px, py in arc_r)
    f0b, f1b = at_side(0, -hb - hl), at_side(ws, -hb - hl)
    top += f'<polygon points="{end}" fill="{lid_s}"></polygon><polyline points="{end}" fill="none" stroke="{metal_d}" stroke-width="5"></polyline>'
    coins = ''.join(f'<ellipse cx="{x + dx}" cy="{b + dy}" rx="7" ry="3.5" fill="{metal}" stroke="{metal_d}" stroke-width="1"></ellipse>' for dx, dy in ((-104, 8), (-96, 13), (78, 14)))
    return o + f'<g filter="url(#paper)">{sd}{f}{top}</g>' + f'<g filter="url(#paperS)">{coins}</g>'


def chest_open(x, b):
    """The open treasure chest, three-quarter on, full of the icons: shaded faces for depth, no label."""
    wf, ws, hb = 150, 74, 60
    fdy, sdy = 18, -32
    Ax, Ay = x - 100, b - 4
    Bx, By = Ax + wf, Ay + fdy
    kf, ks = fdy / wf, sdy / ws
    front = f'matrix(1 {kf:.4f} 0 1 {Ax} {Ay})'
    side = f'matrix(1 {ks:.4f} 0 1 {Bx} {By})'
    dark, metal, metal_d = '#6E4522', '#E8B547', '#B9852A'
    defs = ('<defs>'
            '<linearGradient id="chF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CF9A60"></stop><stop offset="1" stop-color="#A9723F"></stop></linearGradient>'
            '<linearGradient id="chS" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#93602F"></stop><stop offset="1" stop-color="#744A22"></stop></linearGradient>'
            '<linearGradient id="chL" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#8A5A2C"></stop><stop offset="1" stop-color="#B37B45"></stop></linearGradient>'
            '<linearGradient id="chM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9B8FF"></stop><stop offset="1" stop-color="#8B6CFF"></stop></linearGradient>'
            '</defs>')
    o = defs + f'<ellipse cx="{x + 10}" cy="{b + 14}" rx="{(wf + ws) * 0.56:.0f}" ry="16" fill="rgba(50,60,80,0.18)"></ellipse>'
    f0, f1 = (Ax, Ay - hb), (Bx, By - hb)
    g0, g1 = (f0[0] + ws, f0[1] + sdy), (f1[0] + ws, f1[1] + sdy)

    def on_top(u, v, lift=0.0):  # u along the front (0..1), v back (0..1), lifted by the mound
        return (f0[0] + (f1[0] - f0[0]) * u + ws * v, f0[1] + (f1[1] - f0[1]) * u + sdy * v - lift)

    # the lid, swung open behind: its inside facing us, a gold rim and straps
    up = 70
    lean = (ws * 0.28, sdy * 0.28)
    h0 = (g0[0] + lean[0], g0[1] - up + lean[1]); h1 = (g1[0] + lean[0], g1[1] - up + lean[1])
    mid = ((h0[0] + h1[0]) / 2 + 8, (h0[1] + h1[1]) / 2 - 26)
    lid = (f'<path d="M{g0[0]:.1f} {g0[1]:.1f} L{g1[0]:.1f} {g1[1]:.1f} L{h1[0]:.1f} {h1[1]:.1f} Q{mid[0]:.1f} {mid[1]:.1f} {h0[0]:.1f} {h0[1]:.1f} Z" fill="url(#chL)"></path>'
           f'<path d="M{h1[0]:.1f} {h1[1]:.1f} Q{mid[0]:.1f} {mid[1]:.1f} {h0[0]:.1f} {h0[1]:.1f}" fill="none" stroke="{metal}" stroke-width="6" stroke-linecap="round"></path>')
    for t in (0.15, 0.8):
        p = (g0[0] + (g1[0] - g0[0]) * t, g0[1] + (g1[1] - g0[1]) * t)
        q = (h0[0] + (h1[0] - h0[0]) * t, h0[1] + (h1[1] - h0[1]) * t - 26 * 4 * t * (1 - t))
        lid += f'<path d="M{p[0]:.1f} {p[1]:.1f} L{q[0]:.1f} {q[1]:.1f}" stroke="{metal_d}" stroke-width="11"></path>'
    # the side face, shaded, planks, a strap
    sd = (f'<g transform="{side}"><rect x="0" y="{-hb}" width="{ws}" height="{hb}" fill="url(#chS)"></rect>'
          f'<path d="M2 {-hb + 20} H{ws - 2} M2 {-hb + 40} H{ws - 2}" stroke="{dark}" stroke-width="2" opacity="0.55"></path>'
          f'<rect x="0" y="{-hb}" width="{ws}" height="8" fill="{dark}"></rect>'
          f'<rect x="{ws / 2 - 6}" y="{-hb}" width="12" height="{hb}" fill="{metal_d}"></rect>'
          f'<rect x="0" y="-6" width="{ws}" height="6" fill="rgba(0,0,0,0.18)"></rect></g>')
    # the inside rim (the far walls' top edges) and the mound of icons filling it
    rim = f'<polygon points="{f0[0]},{f0[1]} {f1[0]},{f1[1]} {g1[0]},{g1[1]} {g0[0]},{g0[1]}" fill="#4E2F16"></polygon>'
    mound_pts = []
    for k in range(13):
        u = k / 12
        mound_pts.append(on_top(u, 0.06, 6 + 18 * math.sin(math.pi * u)))
    for k in range(13):
        u = 1 - k / 12
        mound_pts.append(on_top(u, 0.94, 10 + 24 * math.sin(math.pi * u)))
    mound = f'<polygon points="{" ".join(f"{px:.1f},{py:.1f}" for px, py in mound_pts)}" fill="url(#chM)"></polygon>'
    gems = ''
    rows, cols = 4, 7
    for rv in range(rows):                       # back row first
        v = 0.85 - rv * 0.24
        for cu in range(cols):
            u = (cu + 0.5 + (0.5 if rv % 2 else 0)) / (cols + 0.5)
            lift = 10 + 22 * math.sin(math.pi * u) * (0.6 + 0.4 * (1 - abs(v - 0.5) * 2))
            gx, gy = on_top(u, v, lift)
            gems += gem_shape(gx, gy, 0.62 + 0.06 * ((cu + rv) % 3), TONES[(cu + rv) % 3])
    # the front face, shaded, planks, straps with studs, corners, the clasp; a light edge on the near corner and rim
    straps = (14, wf - 26)
    studs = ''.join(f'<circle cx="{u + 6}" cy="{v}" r="2" fill="{metal_d}"></circle>' for u in straps for v in (-10, -hb + 16))
    f = (f'<g transform="{front}"><rect x="0" y="{-hb}" width="{wf}" height="{hb}" fill="url(#chF)"></rect>'
         f'<path d="M2 {-hb + 20} H{wf - 2} M2 {-hb + 40} H{wf - 2}" stroke="{dark}" stroke-width="2" opacity="0.5"></path>'
         f'<rect x="0" y="{-hb}" width="{wf}" height="8" fill="{dark}"></rect>'
         + ''.join(f'<rect x="{u}" y="{-hb}" width="12" height="{hb}" fill="{metal}"></rect>' for u in straps) + studs
         + f'<path d="M0 0 h16 v-4 h-12 v-12 h-4z" fill="{metal}"></path>'
         f'<path d="M{wf / 2 - 9} {-hb} h18 v12 l-9 6 l-9 -6z" fill="{metal}"></path><circle cx="{wf / 2}" cy="{-hb + 6}" r="2.4" fill="#4E2F16"></circle>'
         f'<rect x="0" y="-6" width="{wf}" height="6" fill="rgba(0,0,0,0.14)"></rect>'
         f'<path d="M1 {-hb + 8} H{wf - 1}" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"></path>'
         f'<path d="M{wf - 1} {-hb} V0" stroke="rgba(255,236,200,0.6)" stroke-width="2"></path></g>')
    spilled = ''.join(gem_shape(x + dx, b + dy, 0.6, TONES[k % 3]) for k, (dx, dy) in enumerate(((-118, 6), (-104, 16), (96, 22))))
    return (o + f'<g filter="url(#paper)">{lid}{sd}{rim}</g>' + mound + f'<g filter="url(#paperS)">{gems}</g>'
            + f'<g filter="url(#paper)">{f}</g>' + f'<g filter="url(#paperS)">{spilled}</g>'
            + sparkle(x - 30, b - hb - 70, 0.9) + sparkle(x + 52, b - hb - 64, 0.7))


# OpenMoji "treasure chest" (1F4B0-like extra), CC BY-SA 4.0, https://openmoji.org — recoloured: violet contents, brown outlines.
OPENMOJI_CHEST = (
    '<path fill="#6a462f" d="M19.858 24.858L34 39v1h20v-1L39.858 24.858z"></path>'
    '<path fill="none" stroke="#6a462f" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m25.858 30.858l-3-3"></path>'
    '<path fill="#B9A6FF" stroke="#B9A6FF" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M46 38a5 5 0 0 0-5-5a4.94 4.94 0 0 0-2.367.622c-.696-.754-1.598-1.312-2.643-1.522c.001-.034.01-.066.01-.1a3 3 0 1 0-6 0l.003.025A4.96 4.96 0 0 0 27 31a5 5 0 0 0-5 5a3 3 0 1 0-6 0v4h30z"></path>'
    '<path fill="#a57939" d="M34 40h20v13a2 2 0 0 1-2 2H34zm7.858-17.142c1.953-1.953 4.512-2.929 7.071-2.929s5.119.976 7.071 2.929s2.93 4.512 2.93 7.071S57.952 35.048 56 37l-2 2l-14.142-14.142z"></path>'
    '<path fill="#f1b31c" d="M14 40h20v15H16a2 2 0 0 1-2-2zm7.858-17.142l-2 2h20l2-2a9.97 9.97 0 0 1 7.071-2.929h-20c-2.56 0-5.118.976-7.071 2.929"></path>'
    '<g fill="none" stroke="#4E2F16" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6">'
    '<path d="M14 40h20v15H16a2 2 0 0 1-2-2zm20 0h20v13a2 2 0 0 1-2 2H34zm7.858-17.142c1.953-1.953 4.512-2.929 7.071-2.929s5.119.976 7.071 2.929s2.93 4.512 2.93 7.071S57.952 35.048 56 37l-2 2l-14.142-14.142zm-19 5l-3-3m2-2a9.97 9.97 0 0 1 7.071-2.929m0 0h20m-29.071 4.929h20m-18-2l-2 2"></path>'
    '<path d="M16 40h30v-2a5 5 0 0 0-5-5a4.94 4.94 0 0 0-2.367.622c-.696-.754-1.598-1.312-2.643-1.522c.001-.034.01-.066.01-.1a3 3 0 1 0-6 0l.003.025A4.96 4.96 0 0 0 27 31a5 5 0 0 0-5 5a3 3 0 1 0-6 0"></path></g>'
)


def chest_open(x, b, size=190):
    """The OpenMoji chest, open, its contents recoloured to the violet icons with a few icons on top."""
    left, top = x - size / 2, b - size * 55 / 72      # the chest's feet (y 55 of 72) stand at b
    icons = ''.join(gem_shape(gx, gy, sc, TONES[k % 3]) for k, (gx, gy, sc) in
                    enumerate(((21, 35.5, 0.32), (28, 32, 0.36), (34.5, 30.5, 0.4), (40.5, 33.5, 0.34), (24.5, 37.5, 0.28))))
    shadow = f'<ellipse cx="{x + 4}" cy="{b + 2}" rx="{size * 0.36:.0f}" ry="10" fill="rgba(50,60,80,0.16)"></ellipse>'
    spilled = ''.join(gem_shape(x + dx, b + dy, 0.6, TONES[k % 3]) for k, (dx, dy) in enumerate(((-82, -2), (-68, 8), (76, 6))))
    return (shadow + f'<svg x="{left:.1f}" y="{top:.1f}" width="{size}" height="{size}" viewBox="0 0 72 72" overflow="visible" filter="url(#paperS)">'
            + OPENMOJI_CHEST + icons + '</svg>'
            + f'<g filter="url(#paperS)">{spilled}</g>' + sparkle(x - 24, b - size * 0.62, 0.9) + sparkle(x + 30, b - size * 0.56, 0.7))


def route_dot(x, y):
    """A small white dot where the route starts and ends."""
    return f'<circle cx="{x}" cy="{y}" r="8" fill="#FFFFFF" filter="url(#paperS)"></circle><circle cx="{x}" cy="{y}" r="3" fill="#7C5CFA"></circle>'


def party_island(x, y):
    """The end: the flag planted where the route ends, the chest below it on the shore."""
    flag = (f'<g filter="url(#paperS)">'
            f'<rect x="{x - 2}" y="{y - 96}" width="4" height="96" rx="2" fill="#4A5160"></rect>'
            f'<path d="M{x + 2} {y - 96} L{x + 54} {y - 80} L{x + 2} {y - 64}Z" fill="#7C5CFA"></path>'
            f'<circle cx="{x}" cy="{y - 98}" r="4" fill="#4A5160"></circle></g>')
    return chest_open(x + 6, y + 190) + flag + route_dot(x, y) + sparkle(x - 120, y + 76, 0.8) + sparkle(x + 126, y + 92, 0.65)


def island_sheet():
    """Tapping an island: what to do there. Islands can be taken in any order."""
    def action(href, ic, title, line, tint, ink, bg):
        return f'''<a href="{href}" style="min-height: 76px; border-radius: 20px; background: {bg}; padding: 14px 16px; display: flex; align-items: center; gap: 14px; color: inherit; text-decoration: none">
        <span aria-hidden="true" style="width: 48px; height: 48px; border-radius: 15px; background: {tint}; color: {ink}; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(ic, 22, 2)}</span>
        <span style="flex: 1; display: flex; flex-direction: column; gap: 3px"><span style="font-size: 16px; font-weight: 600">{title}</span><span style="font-size: 13px; color: {MUTED}">{line}</span></span>
        <span style="color: {FAINT}; display: flex">{icon(CHEV, 18, 2)}</span>
      </a>'''
    acts = (action('#', SPARK, 'تدرّب مع رفيقك', 'يسألك ويشرح لك خطوة بخطوة على معلومات القسم', '#FFFFFF', ACC, ACC_T)
            + action('#', BOOK_OPEN, 'اقرأ القسم', 'ص 78–112 · تابع من ص 86', '#FFFFFF', INK, S2)
            + action('PracticeBookScope.dc.html', HELP, 'تدرّب', 'اختبار أو بطاقات على معلومات القسم', '#FFFFFF', INK, S2))
    return f'''<div style="position: absolute; inset: 0; background: rgba(15,16,18,0.42)"></div>
  <div role="dialog" aria-label="الهندسة" style="position: absolute; top: 120px; left: 50%; transform: translateX(-50%); width: 480px; background: {S1}; border-radius: 28px; padding: 22px; box-sizing: border-box; display: flex; flex-direction: column; gap: 16px; box-shadow: 0 24px 60px -20px rgba(18,20,28,0.45)">
    <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 12px">
      <span style="display: flex; flex-direction: column; gap: 6px">
        <h2 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 24px">الهندسة</h2>
        <span style="display: inline-flex; align-items: center; gap: 6px">{gem(18)}<span style="font-family: {T}; font-size: 15px; font-weight: 600; color: {DONE_INK}">5</span><span style="font-size: 14px; color: {MUTED}">من 9</span></span>
      </span>
      <button aria-label="إغلاق" style="width: 40px; height: 40px; border: 0; border-radius: 20px; background: {S2}; color: {INK}; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(X, 18, 2.2)}</button>
    </div>
    <span style="height: 6px; border-radius: 3px; background: {S3}; position: relative; overflow: hidden"><span style="position: absolute; inset: 0 0 0 auto; width: 56%; border-radius: 3px; background: #7C5CFA"></span></span>
    <div style="display: flex; flex-direction: column; gap: 10px">{acts}</div>
  </div>'''


def neutral_route(html):
    """Islands come in any order: no 'done' colour on the route, every leg the same white dots; islands open the sheet."""
    html = html.replace('stroke="#7C5CFA" stroke-width="5" stroke-linecap="round" stroke-dasharray="12 9"',
                        'stroke="rgba(255,255,255,0.98)" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 12"')
    return html.replace('href="PlanStopOpen.dc.html"', 'href="PlanIslandSheet.dc.html"')


body, th = plan_page()
with open(os.path.join(OUT, 'PlanIslandSheet.dc.html'), 'w', encoding='utf-8') as f:
    f.write(neutral_route(page('الخطة – جزيرة مفتوحة', 1280, 980, body + island_sheet())))
body = neutral_route(body)
with open(os.path.join(OUT, 'PlanTrailSimple.dc.html'), 'w', encoding='utf-8') as f:
    f.write(page('الخطة – قص ورق، جزر بسيطة', 1280, th + 420, body))
print('ok', th + 420)
