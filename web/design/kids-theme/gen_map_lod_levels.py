"""Sailor map · the three detail levels (the user, 2026-11-17: placeholder art for the illustrator brief, beside a 3D
sample): the same spot of an island (a topic by the cliff edge, the river going over it to the sea) drawn far, mid and
close, each with what an illustrator draws at that level. The close level is the redraw the user asked for: a cliff
of stone blocks lit from one side, a river with a bed, banks and a waterfall, layered trees.
Usage: python3 gen_map_lod_levels.py <canvas root>"""
import json, math, sys
ROOT = sys.argv[1]
P = f'{ROOT}/project'
W, H = 1440, 1040
PW, PH = 440, 760

def rnd(i, k=0.0):
    return (math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1

def gem_svg(fill, s=1.0):
    CROWN = [((4, 20), (18, 6), (22, 20)), ((18, 6), (32, 20), (22, 20)), ((18, 6), (46, 6), (32, 20)), ((46, 6), (42, 20), (32, 20)), ((46, 6), (60, 20), (42, 20))]
    PAV = [((4, 20), (22, 20), (32, 54)), ((22, 20), (32, 20), (32, 54)), ((32, 20), (42, 20), (32, 54)), ((42, 20), (60, 20), (32, 54))]
    CC = ['#9B82FF', '#B9A6FF', '#D9CFFF', '#A890FF', '#7C5CF0']; PC = ['#6A48E6', '#8E74FF', '#5B3BD6', '#4A2DB8']
    poly = lambda pts, c, st: f'<path d="M{" L".join(f"{x} {y}" for x, y in pts)}Z" fill="{c}" stroke="{st}" stroke-width="1.4" stroke-linejoin="round"></path>'
    if fill == 'full':
        body = ''.join(poly(f, c, '#3B2391') for f, c in zip(CROWN, CC)) + ''.join(poly(f, c, '#3B2391') for f, c in zip(PAV, PC))
        body += '<path d="M40 7 l1.4 3.6 3.6 1.4 -3.6 1.4 -1.4 3.6 -1.4 -3.6 -3.6 -1.4 3.6 -1.4z" fill="#FFFFFF"></path>'
    elif fill == 'half':
        body = ''.join(poly(f, 'rgba(255,255,255,0.55)', '#4A2DB8') for f in CROWN) + ''.join(poly(f, c, '#4A2DB8') for f, c in zip(PAV, PC))
    else:
        body = ''.join(poly(f, 'rgba(255,255,255,0.55)', '#8E84B8') for f in CROWN + PAV)
    return f'<g transform="scale({s})">{body}</g>'

# ── the close level: the redraw ──
def close_panel(u):
    o = [f'<defs>'
         f'<linearGradient id="{u}sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FD3EA"></stop><stop offset="1" stop-color="#2E9BDA"></stop></linearGradient>'
         f'<linearGradient id="{u}sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3DDAA"></stop><stop offset="0.7" stop-color="#E9CB8E"></stop><stop offset="1" stop-color="#CFAE72"></stop></linearGradient>'
         f'<linearGradient id="{u}grass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8CCB74"></stop><stop offset="1" stop-color="#6CAF5E"></stop></linearGradient>'
         f'<linearGradient id="{u}fall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFEBFB"></stop><stop offset="1" stop-color="#EAF9FF"></stop></linearGradient>'
         f'<linearGradient id="{u}water" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8FD6F5"></stop><stop offset="0.5" stop-color="#3FA9DD"></stop><stop offset="1" stop-color="#8FD6F5"></stop></linearGradient>'
         f'<clipPath id="{u}clip"><rect width="{PW}" height="{PH}" rx="20"></rect></clipPath></defs><g clip-path="url(#{u}clip)">']
    EDGE = 330      # where the grass ends and the cliff begins
    FOOT = 560      # the cliff's foot, the beach
    SHORE = 640     # the water's edge
    o.append(f'<rect width="{PW}" height="{PH}" fill="url(#{u}sea)"></rect>')
    # beach: dry sand, wet sand, foam
    o.append(f'<path d="M0 {FOOT - 10} H{PW} V{SHORE + 10} Q{PW * 0.75} {SHORE + 24} {PW / 2} {SHORE + 8} Q{PW / 4} {SHORE - 6} 0 {SHORE + 14}Z" fill="url(#{u}sand)"></path>')
    o.append(f'<path d="M0 {SHORE + 14} Q{PW / 4} {SHORE - 6} {PW / 2} {SHORE + 8} Q{PW * 0.75} {SHORE + 24} {PW} {SHORE + 10}" stroke="#FFFFFF" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.9"></path>')
    o.append(f'<path d="M0 {SHORE + 30} Q{PW / 4} {SHORE + 12} {PW / 2} {SHORE + 26} Q{PW * 0.75} {SHORE + 40} {PW} {SHORE + 28}" stroke="#FFFFFF" stroke-width="2" fill="none" opacity="0.5"></path>')
    for i in range(40):
        x, y = rnd(i, 1) * PW, FOOT + 6 + rnd(i, 2) * (SHORE - FOOT - 10)
        o.append(f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{1 + rnd(i, 3) * 2:.1f}" ry="1" fill="#C9A774" opacity="0.6"></ellipse>')
    # the cliff: a dark ground, stone blocks in courses, each lit from the top left
    o.append(f'<rect x="0" y="{EDGE}" width="{PW}" height="{FOOT - EDGE + 6}" fill="#4A2E18"></rect>')
    rows = [(EDGE + 6, 40, '#B98A5E'), (EDGE + 48, 44, '#A87650'), (EDGE + 94, 42, '#99683F'), (EDGE + 138, 46, '#8B5E3C'), (EDGE + 186, 44, '#7A4E2E')]
    for r_, (y0, hh, col) in enumerate(rows):
        x = -20 + rnd(r_, 5) * 30
        k = 0
        while x < PW + 20:
            w = 54 + rnd(r_ * 10 + k, 6) * 46
            j = lambda q: (rnd(r_ * 31 + k * 7 + q, 7) - 0.5) * 5
            pts = [(x + 2 + j(1), y0 + 2 + j(2)), (x + w - 2 + j(3), y0 + 2 + j(4)), (x + w - 2 + j(5), y0 + hh - 2 + j(6)), (x + 2 + j(7), y0 + hh - 2 + j(8))]
            d = 'M' + ' L'.join(f'{a:.1f} {b:.1f}' for a, b in pts) + 'Z'
            shade = (rnd(r_ * 13 + k, 9) - 0.5) * 0.08
            o.append(f'<path d="{d}" fill="{col}" stroke="#5E3C22" stroke-width="1" stroke-linejoin="round"></path>')
            # light along its top and left, shadow along its bottom and right
            o.append(f'<path d="M{pts[3][0]:.1f} {pts[3][1]:.1f} L{pts[0][0]:.1f} {pts[0][1]:.1f} L{pts[1][0]:.1f} {pts[1][1]:.1f}" stroke="#E2B98C" stroke-width="3" fill="none" stroke-linecap="round" opacity="{0.55 + shade:.2f}"></path>')
            o.append(f'<path d="M{pts[1][0]:.1f} {pts[1][1]:.1f} L{pts[2][0]:.1f} {pts[2][1]:.1f} L{pts[3][0]:.1f} {pts[3][1]:.1f}" stroke="#4A2E18" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.45"></path>')
            if rnd(r_ * 17 + k, 10) > 0.6:   # a crack
                cx_ = x + w * (0.3 + 0.4 * rnd(k, r_))
                o.append(f'<path d="M{cx_:.1f} {y0 + 6} l{4 * (rnd(k, 11) - 0.5):.1f} {hh * 0.35:.1f} l{-3:.1f} {hh * 0.3:.1f}" stroke="#4A2E18" stroke-width="1.4" fill="none" stroke-linecap="round" opacity="0.7"></path>')
            if r_ < 3 and rnd(r_ * 19 + k, 12) > 0.72:   # moss on its top
                o.append(f'<path d="M{x + 8:.1f} {y0 + 3} q{w * 0.25:.1f} -5 {w * 0.5:.1f} 0 q-{w * 0.2:.1f} 4 -{w * 0.5:.1f} 0z" fill="#6FA35A"></path>')
            x += w; k += 1
    # the cliff foot: a shadow and fallen stones
    o.append(f'<rect x="0" y="{FOOT - 6}" width="{PW}" height="10" fill="#3A2412" opacity="0.35"></rect>')
    for i in range(14):
        x = rnd(i, 13) * PW; s = 5 + rnd(i, 14) * 9
        o.append(f'<path d="M{x - s:.0f} {FOOT + 8} q{s * 0.3:.0f} -{s:.0f} {s:.0f} -{s * 0.9:.0f} q{s * 0.8:.0f} 0 {s:.0f} {s * 0.9:.0f}z" fill="#9AA3AE"></path>'
                 f'<path d="M{x - s * 0.6:.0f} {FOOT + 8 - s * 0.6:.0f} q{s * 0.3:.0f} -{s * 0.3:.0f} {s * 0.7:.0f} -{s * 0.3:.0f}" stroke="#D5DBE2" stroke-width="1.6" fill="none" stroke-linecap="round"></path>')
    # the grass top and its lip hanging over the cliff
    o.append(f'<rect x="0" y="0" width="{PW}" height="{EDGE + 4}" fill="url(#{u}grass)"></rect>')
    lip = f'M0 {EDGE - 4}'
    for i in range(23):
        x0 = i * 20
        lip += f' Q{x0 + 10} {EDGE + 10 + rnd(i, 15) * 10:.0f} {x0 + 20} {EDGE - 2 + rnd(i, 16) * 4:.0f}'
    o.append(f'<path d="{lip} V{EDGE - 30} H0Z" fill="#4E9A4F"></path>')
    o.append(f'<path d="{lip}" stroke="#3D7F3E" stroke-width="2" fill="none"></path>')
    for i in range(60):   # blades
        x, y = rnd(i, 17) * PW, 20 + rnd(i, 18) * (EDGE - 60)
        o.append(f'<path d="M{x:.0f} {y:.0f} l-2 -7 M{x + 3:.0f} {y:.0f} l1 -9 M{x + 6:.0f} {y:.0f} l3 -6" stroke="#4E9A4F" stroke-width="1.6" stroke-linecap="round" opacity="0.65"></path>')
    # the river: banks, a shallow edge, a deep middle, light on it; then over the cliff as a waterfall into a pool
    RX = 352
    course = f'M60 -10 C120 60 220 90 260 150 S{RX - 6} 250 {RX} {EDGE}'
    o.append(f'<path d="{course}" stroke="#CDB07A" stroke-width="66" fill="none" stroke-linecap="round"></path>')
    for i in range(22):
        t = i / 21
        x = 60 + (RX - 60) * t + 22 * math.sin(t * 6); y = -10 + (EDGE + 10) * t
        for side in (-1, 1):
            o.append(f'<ellipse cx="{x + side * 31:.0f}" cy="{y:.0f}" rx="{4 + rnd(i, side + 20) * 4:.1f}" ry="3" fill="#A9B2BD"></ellipse>')
    o.append(f'<path d="{course}" stroke="#8FD6F5" stroke-width="50" fill="none" stroke-linecap="round"></path>')
    o.append(f'<path d="{course}" stroke="#4FB7E8" stroke-width="34" fill="none" stroke-linecap="round"></path>')
    o.append(f'<path d="{course}" stroke="#2E8FCB" stroke-width="14" fill="none" stroke-linecap="round"></path>')
    o.append(f'<path d="{course}" stroke="#FFFFFF" stroke-width="2" stroke-dasharray="14 22 6 30" fill="none" stroke-linecap="round" opacity="0.8" transform="translate(-9 0)"></path>')
    o.append(f'<path d="{course}" stroke="#E9F8FF" stroke-width="1.6" stroke-dasharray="8 26" fill="none" stroke-linecap="round" opacity="0.7" transform="translate(10 4)"></path>')
    o.append(f'<path d="M{RX - 24} {EDGE - 6} Q{RX} {EDGE + 6} {RX + 24} {EDGE - 6} L{RX + 30} {FOOT} H{RX - 30}Z" fill="url(#{u}fall)"></path>')
    for i in range(7):
        x = RX - 22 + i * 7.3
        o.append(f'<path d="M{x:.1f} {EDGE + 4} C{x + 2:.1f} {EDGE + 80} {x - 2:.1f} {EDGE + 150} {x + 3:.1f} {FOOT - 4}" stroke="#7FCDEF" stroke-width="1.6" fill="none" opacity="0.7"></path>')
    o.append(f'<ellipse cx="{RX}" cy="{FOOT + 18}" rx="56" ry="16" fill="#8FD6F5"></ellipse>')
    for i in range(9):
        a = i / 9 * math.pi * 2
        o.append(f'<circle cx="{RX + math.cos(a) * 30:.0f}" cy="{FOOT + 10 + math.sin(a) * 8:.0f}" r="{5 + rnd(i, 22) * 5:.1f}" fill="#FFFFFF" opacity="0.9"></circle>')
    o.append(f'<path d="M{RX} {FOOT + 30} Q{RX + 10} {SHORE} {RX + 30} {SHORE + 20}" stroke="#8FD6F5" stroke-width="22" fill="none" stroke-linecap="round"></path>')
    # reeds by the river
    for x, y in ((214, 120), (300, 228), (196, 168), (318, 300)):
        o.append(f'<path d="M{x} {y} l-3 -16 M{x + 4} {y} l0 -20 M{x + 8} {y} l4 -14" stroke="#3D7F3E" stroke-width="2" stroke-linecap="round"></path><ellipse cx="{x + 4}" cy="{y - 20}" rx="2" ry="5" fill="#7A4E29"></ellipse>')
    # trees: layered crowns lit from the top left, a rim of light, bark
    def tree(x, y, s):
        t = (f'<g transform="translate({x} {y}) scale({s})"><ellipse cx="6" cy="2" rx="34" ry="9" fill="#24502A" opacity="0.28"></ellipse>'
             f'<path d="M-6 0 C-5 -20 -4 -34 -3 -44 H5 C6 -34 7 -20 8 0Z" fill="#7A4E29"></path><path d="M3 -44 H5 C6 -34 7 -20 8 0 H4Z" fill="#5E3A1E"></path>'
             f'<path d="M-3 -8 v-10 M0 -22 v-9 M2 -12 v-6" stroke="#5E3A1E" stroke-width="1.2" stroke-linecap="round"></path>')
        for cx, cy, r, col in ((14, -58, 22, '#2C7A44'), (-16, -56, 20, '#2C7A44'), (0, -74, 26, '#2F8A57'), (-12, -66, 18, '#3FA35A'), (12, -70, 19, '#3FA35A'), (-4, -84, 17, '#4FAE5E')):
            t += f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{col}"></circle>'
        t += '<path d="M-26 -62 A24 24 0 0 1 -6 -96" stroke="#9FDB8F" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.8"></path>'
        for cx, cy in ((-8, -86), (-18, -70), (4, -78), (-2, -64), (10, -88)):
            t += f'<path d="M{cx - 4} {cy} q4 -4 8 0" stroke="#2C7A44" stroke-width="1.4" fill="none" stroke-linecap="round"></path>'
        return t + '</g>'
    for x, y, s in ((60, 300, 0.95), (150, 260, 0.75), (410, 150, 0.85), (28, 170, 0.7), (420, 300, 0.7)):
        o.append(tree(x, y, s))
    # the topic's gem on its stone, its card over it
    gx, gy = 168, 230
    o.append(f'<ellipse cx="{gx}" cy="{gy + 4}" rx="30" ry="9" fill="#A99E86"></ellipse><ellipse cx="{gx - 1}" cy="{gy + 1}" rx="27" ry="7" fill="#D4CCB8"></ellipse>')
    o.append(f'<g transform="translate({gx - 27} {gy - 52})">{gem_svg("full", 0.85)}</g>')
    for i, (x, y) in enumerate(((120, 300), (140, 282), (160, 266), (190, 210), (205, 188))):
        o.append(f'<ellipse cx="{x}" cy="{y}" rx="9" ry="5.5" fill="#A99E86"></ellipse><ellipse cx="{x - 0.5}" cy="{y - 1.5}" rx="8" ry="4.5" fill="#D4CCB8"></ellipse>')
    o.append('</g>')
    card = (f'<div style="position: absolute; left: {gx - 90}px; top: {gy - 140}px; width: 180px; box-sizing: border-box; padding: 10px 12px; border-radius: 16px; background: #FFFFFF; '
            f'box-shadow: 0 10px 18px -10px rgba(30,40,20,0.55); display: flex; flex-direction: column; gap: 5px">'
            f'<span style="align-self: flex-start; padding: 1px 7px; border-radius: 7px; background: #E3F4FC; color: #0D3346; font-size: 12.5px; font-weight: 700">مصطلح</span>'
            f'<span style="font-size: 15px; font-weight: 600; color: #12141C">البسط والمقام</span></div>')
    return ''.join(o), card

# ── the mid level: the same spot farther off, the kit's simpler pieces ──
def mid_panel(u):
    o = [f'<defs><clipPath id="{u}clip"><rect width="{PW}" height="{PH}" rx="20"></rect></clipPath></defs><g clip-path="url(#{u}clip)">',
         f'<rect width="{PW}" height="{PH}" fill="#2E9BDA"></rect>']
    # island edge: a curve across the panel
    edge = 'M-10 420 C120 470 260 440 460 500'
    o.append(f'<path d="{edge} V-10 H-10Z" fill="#E9CB8E" transform="translate(0 70)"></path>')
    o.append(f'<path d="M-10 488 C120 538 260 508 460 568" stroke="#FFFFFF" stroke-width="4" fill="none" opacity="0.85"></path>')
    o.append(f'<path d="{edge} L460 540 C260 480 120 510 -10 460Z" fill="#8B5E3C"></path>')
    o.append(f'<path d="{edge} L460 520 C260 462 120 492 -10 442Z" fill="#A87650"></path>')
    o.append(f'<path d="M30 452 v18 M110 470 v20 M210 466 v18 M330 478 v22" stroke="#5E3C22" stroke-width="2" stroke-linecap="round"></path>')
    o.append(f'<path d="{edge} V-10 H-10Z" fill="#78BC69"></path>')
    # the main trail round the rim, the river with its banks to the edge
    o.append('<path d="M-10 380 C120 430 260 400 460 455" stroke="#8A6536" stroke-width="18" fill="none" opacity="0.6"></path><path d="M-10 380 C120 430 260 400 460 455" stroke="#D9B47C" stroke-width="13" fill="none"></path>')
    river = 'M70 -10 C120 90 250 130 300 260 S330 400 346 452'
    for w, c in ((34, '#C9A774'), (24, '#5CC3EE'), (8, '#2E8FCB')):
        o.append(f'<path d="{river}" stroke="{c}" stroke-width="{w}" fill="none" stroke-linecap="round"></path>')
    o.append('<path d="M334 452 h24 l6 70 h-36z" fill="#CFEFFC"></path>')
    # the kit's trees
    def kit_tree(x, y, s=1.0):
        return (f'<g transform="translate({x} {y}) scale({s})"><ellipse cx="2" cy="1" rx="11" ry="3.5" fill="#000" opacity="0.12"></ellipse><path d="M-2 0 L-1.5 -10 L1.5 -10 L2 0z" fill="#9A6638"></path>'
                f'<circle cx="0" cy="-18" r="11" fill="#3FA35A"></circle><circle cx="-7" cy="-13" r="7" fill="#3FA35A"></circle><circle cx="7" cy="-13" r="7.5" fill="#3FA35A"></circle>'
                f'<circle cx="-4" cy="-22" r="4.5" fill="#69C77A"></circle></g>')
    for i in range(22):
        x, y = 20 + rnd(i, 30) * 400, 40 + rnd(i, 31) * 300
        if abs(x - (70 + (y / 452) * 280)) < 50 or (110 < x < 240 and 150 < y < 330): continue
        o.append(kit_tree(round(x), round(y), 1.3))
    # the topic's footpath and gems (no cards at this level)
    for i, (x, y) in enumerate(((60, 380), (80, 362), (100, 346), (122, 332), (150, 318), (178, 300), (196, 278), (206, 252), (210, 226))):
        o.append(f'<ellipse cx="{x}" cy="{y}" rx="6" ry="4" fill="#D4CCB8" stroke="#A99E86" stroke-width="1"></ellipse>')
    for (x, y), f in (((122, 318), 'full'), ((178, 286), 'full'), ((206, 238), 'half'), ((214, 200), None)):
        o.append(f'<g transform="translate({x - 16} {y - 30})">{gem_svg(f, 0.5)}</g>')
    o.append('</g>')
    label = ('<div style="position: absolute; left: 150px; top: 140px; transform: translateX(-50%); padding: 6px 14px; border-radius: 999px; background: rgba(255,255,255,0.95); '
             'font-size: 15px; font-weight: 700; color: #12141C; box-shadow: 0 6px 14px -8px rgba(30,60,90,0.5); white-space: nowrap">الكسور <span style="color: #2E1A78">◆ 18</span></div>')
    return ''.join(o), label

# ── the far level: the island, forests as masses, no single trees ──
def far_panel(u):
    o = [f'<defs><clipPath id="{u}clip"><rect width="{PW}" height="{PH}" rx="20"></rect></clipPath></defs><g clip-path="url(#{u}clip)">',
         f'<rect width="{PW}" height="{PH}" fill="#2E9BDA"></rect>']
    def blob(cx, cy, r, sd, k=1.0, n=40):
        pts = []
        for i in range(n):
            t = 2 * math.pi * i / n
            rr = 1 + 0.09 * math.cos(2 * t + sd) + 0.07 * math.cos(3 * t + sd * 1.7) + 0.05 * math.sin(5 * t + sd * 2.3)
            pts.append((cx + r * k * rr * math.cos(t), cy + r * k * rr * 1.05 * math.sin(t)))
        return 'M' + ' L'.join(f'{a:.1f} {b:.1f}' for a, b in pts) + 'Z'
    cx, cy, r = 220, 360, 170
    o.append(f'<path d="{blob(cx, cy + 6, r, 0.7, 1.32)}" fill="#7FD3EA" opacity="0.8"></path>')
    o.append(f'<path d="{blob(cx, cy + 6, r, 0.7, 1.14)}" fill="#F1D8A0"></path>')
    o.append(f'<path d="{blob(cx, cy + 14, r, 0.7, 0.98)}" fill="#8B5E3C"></path>')
    o.append(f'<path d="{blob(cx, cy, r, 0.7, 0.98)}" fill="#78BC69"></path>')
    # forests as soft masses (an illustrator paints these as one shape each, not tree by tree)
    for i, (fx, fy, fr, col) in enumerate(((140, 270, 46, '#4E9A55'), (300, 300, 40, '#4E9A55'), (180, 440, 38, '#5FA662'), (300, 430, 30, '#2F8A57'))):
        o.append(f'<path d="{blob(fx, fy, fr, i * 1.3, 1.0, 24)}" fill="{col}"></path>')
        for k in range(7):
            a = k / 7 * math.pi * 2
            o.append(f'<circle cx="{fx + math.cos(a) * fr * 0.9:.0f}" cy="{fy + math.sin(a) * fr * 0.9:.0f}" r="{fr * 0.22:.0f}" fill="{col}"></circle>')
    o.append(f'<path d="M200 220 C230 260 270 280 300 300 S340 360 368 380" stroke="#5CC3EE" stroke-width="6" fill="none" stroke-linecap="round"></path>')
    o.append(f'<path d="{blob(cx, cy, r, 0.7, 0.82)}" stroke="#D9B47C" stroke-width="6" fill="none" stroke-dasharray="1 0"></path>')
    o.append('<path d="M150 210 l14 -26 l14 26z" fill="#9C8A7A"></path>')
    o.append('</g>')
    labels = ''.join(f'<div style="position: absolute; left: {x}px; top: {y}px; transform: translate(-50%, -50%); padding: 5px 12px; border-radius: 999px; background: rgba(255,255,255,0.95); '
                     f'font-size: 14px; font-weight: 700; color: #12141C; box-shadow: 0 6px 14px -8px rgba(30,60,90,0.5); white-space: nowrap">{n}</div>'
                     for n, x, y in (('الكسور', 220, 350), ('الهندسة', 300, 270), ('الجبر', 130, 330), ('الإحصاء', 300, 420), ('الأعداد', 190, 470)))
    labels += ('<div style="position: absolute; left: 220px; top: 120px; transform: translateX(-50%); padding: 6px 14px; border-radius: 16px; background: #FFF8E7; color: #5A3A12; '
               'font-size: 14px; font-weight: 700; box-shadow: 0 6px 12px -8px rgba(30,60,90,0.5); white-space: nowrap">الوحدة 1 · الأعداد والهندسة</div>')
    return ''.join(o), labels

PANELS = [
    ('بعيد', 'الجزر', far_panel, ['الجزيرة كلّها: الشاطئ وحافة الجرف والأرض بلون واحد لكل طبيعة.', 'الغابات كتل مرسومة كقطعة واحدة، لا أشجار مفردة.', 'النهر خطّ واحد، والدرب خطّ بعرض ثابت.', 'أسماء المواضيع ولافتة الوحدة فقط.']),
    ('متوسط', 'المواضيع', mid_panel, ['قطع العُدّة الحالية: شجرة مفردة، جرف بلونين وشقوق قليلة.', 'النهر بضفّتيه، والدرب الرئيسي ودرب الحجارة.', 'الأحجار الكريمة على الدرب، بلا بطاقات.', 'اسم الموضوع فوق أرضه.']),
    ('قريب', 'المعلومات', close_panel, ['الجرف حجارة مرصوفة بإضاءة من جهة واحدة وظلّ، وشقوق وطحالب، وحجارة ساقطة عند قدمه.', 'حافة عشب تتدلّى فوق الجرف.', 'النهر بقاع: ضحل فاتح عند الضفّتين، عميق في الوسط، حصى وقصب، ثم شلال إلى بركة ورغوة.', 'أشجار بطبقات وضوء على الحافة ولحاء.', 'الحجر الكريم وبطاقته فوقه.']),
]
cols = ''
for i, (name, lvl, fn, notes) in enumerate(PANELS):
    art, overlay = fn(f'p{i}')
    cols += (f'<div style="display: flex; flex-direction: column; gap: 14px; width: {PW}px">'
             f'<div style="display: flex; align-items: baseline; gap: 10px"><span style="font-size: 26px; font-weight: 700; color: #12141C">{name}</span>'
             f'<span style="font-size: 14px; color: #5B6072">مستوى «{lvl}» على مقياس التكبير</span></div>'
             f'<div style="position: relative; width: {PW}px; height: {PH}px; border-radius: 20px; overflow: hidden; box-shadow: 0 16px 32px -20px rgba(20,40,70,0.55)">'
             f'<svg aria-hidden="true" width="{PW}" height="{PH}" viewBox="0 0 {PW} {PH}" style="position: absolute; inset: 0">{art}</svg>{overlay}</div>'
             f'<ul style="margin: 0; padding: 0 18px 0 0; display: flex; flex-direction: column; gap: 6px; font-size: 14px; line-height: 1.55; color: #3A3F4F">'
             + ''.join(f'<li>{n}</li>' for n in notes) + '</ul></div>')
html = f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>البحّار – مستويات تفاصيل الخريطة</title>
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
<div dir="rtl" style="width: {W}px; height: {H}px; box-sizing: border-box; padding: 40px 48px; display: flex; flex-direction: column; gap: 28px; background: #F4F6FA; font-family: 'Readex Pro', system-ui, sans-serif; color: #12141C">
  <div style="display: flex; flex-direction: column; gap: 6px">
    <span style="font-size: 30px; font-weight: 700">المكان نفسه على ثلاث مسافات</span>
    <span style="font-size: 15px; color: #5B6072">رسم مؤقت يوضّح ما يرسمه الرسّام لكل مستوى؛ في التطبيق تظهر كل مجموعة صور عند مستواها من التكبير، والأحجار الكريمة والبطاقات والأسماء فوقها كعناصر عادية.</span>
  </div>
  <div style="display: flex; gap: 32px; align-items: flex-start">{cols}</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{W},"height":{H}}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
name = 'SailorMapDetailLevels.dc.html'
open(f'{P}/{name}', 'w').write(html)
print('ok', len(html))
