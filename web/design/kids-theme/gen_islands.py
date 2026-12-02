"""I5 knowledge map, islands concept: an explorer's chart. A subject = an island, a topic = a place on it.
Learned places are clear (with gems by level); places not started are under fog; a subject not started is a fogged island.
The plans' boats are moored at their islands. Same sticker / paper look as I5; AI only on the deck; the icon has no word."""
import json, math, sys, os
ROOT, CLIPF = sys.argv[1], sys.argv[2]
STYLE = sys.argv[3] if len(sys.argv) > 3 else 'flat'  # 'paper': the plan trail's cut-out look
here = os.path.dirname(os.path.abspath(__file__))
src = open(f'{here}/gen_ivar.py').read().split('# ═════════════ I2')[0]
g = {'__file__': f'{here}/gen_ivar.py', '__name__': 'helpers'}
sys.argv = ['x', ROOT, CLIPF]
exec(src, g)
DECK, page = g['DECK'], g['page']

PAPER = 'filter: drop-shadow(0 6px 6px rgba(30,60,90,0.28))'
CUT = 'M6 3h12l4 6-10 12L2 9z'; FACETS = 'M2 9h20M9 3l3 18 3-18'
ROUGH = 'M5 10 L9 4 L16 5 L21 11 L15 20 L7 18z'
SPARK = 'M20 0c.3 1.7 1.3 2.7 3 3-1.7.3-2.7 1.3-3 3-.3-1.7-1.3-2.7-3-3 1.7-.3 2.7-1.3 3-3z'

def gem_inner(kind):
    if kind == 'rough': return f'<path d="{ROUGH}" fill="#B9B3D6" stroke="#FFFFFF" stroke-width="2.5" paint-order="stroke"></path>'
    s = f'<path d="{CUT}" fill="#7C5CF0" stroke="#FFFFFF" stroke-width="2.5" paint-order="stroke"></path><path d="{FACETS}" stroke="#FFFFFF" stroke-width="1.2" fill="none" opacity="0.55"></path>'
    return s + (f'<path d="{SPARK}" fill="#FFC93D"></path>' if kind == 'spark' else '')
def gem(kind, size=16):
    return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" style="vertical-align: -3px; overflow: visible">{gem_inner(kind)}</svg>'
def sgem(kind, x, y, s=0.62):
    return f'<g transform="translate({x} {y}) scale({s})">{gem_inner(kind)}</g>'

def blob(cx, cy, rx, ry, seed, k=1.0, n=28):
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        r = 1 + 0.09 * math.cos(2 * t + seed) + 0.07 * math.cos(3 * t + seed * 1.7) + 0.05 * math.sin(5 * t + seed * 2.3)
        pts.append((cx + rx * k * r * math.cos(t), cy + ry * k * r * math.sin(t)))
    d = f'M{pts[0][0]:.1f} {pts[0][1]:.1f}'
    for i in range(n):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f' C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]:.1f} {p2[1]:.1f}'
    return d + 'Z'

# landmarks (drawn around 0,0 = their foot)
LM = {
  'palm': '<path d="M0 0 C0 -12 2 -22 5 -30" stroke="#8A5A2B" stroke-width="3.5" fill="none" stroke-linecap="round"></path><path d="M5 -30 c-10 -5 -18 -2 -20 4 c7 -3 13 -3 20 -4z M5 -30 c8 -6 16 -4 18 2 c-6 -2 -12 -2 -18 -2z M5 -30 c-2 -8 3 -13 9 -14 c-4 3 -6 8 -9 14z" fill="#2F9E5B"></path>',
  'pine': '<path d="M0 -36 L12 -14 H5 L14 0 H-14 L-5 -14 H-12z" fill="#2E7D4F"></path><rect x="-2" y="0" width="4" height="5" fill="#8A5A2B"></rect>',
  'peak': '<path d="M-20 2 L-4 -30 L4 -18 L10 -26 L24 2z" fill="#9AA5B4"></path><path d="M-9 -20 L-4 -30 L1 -22 L-2 -19z M6 -22 L10 -26 L14 -19z" fill="#FFFFFF"></path>',
  'light': '<path d="M-6 2 L-4 -26 H4 L6 2z" fill="#FFFFFF"></path><path d="M-5.4 -6 H5.4 M-4.8 -16 H4.8" stroke="#FF7A59" stroke-width="5"></path><rect x="-6" y="-34" width="12" height="9" rx="3" fill="#FFC93D"></rect><path d="M-7 -35 L0 -41 L7 -35z" fill="#FF7A59"></path>',
  'hut': '<path d="M-12 0 V-13 H12 V0z" fill="#E0A464"></path><path d="M-16 -12 L0 -26 L16 -12z" fill="#C4874A"></path><rect x="-3" y="-8" width="6" height="8" rx="1.5" fill="#8A5A2B"></rect>',
  'cactus': '<path d="M0 2 V-26 M0 -14 H-8 V-22 M0 -10 H8 V-18" stroke="#3E9E5E" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>',
  'dune': '<path d="M-22 2 Q-8 -16 6 2z M-2 2 Q10 -10 22 2z" fill="#E3BF7A"></path>',
  'rocks': '<path d="M-14 2 Q-14 -10 -4 -10 Q4 -10 4 2z" fill="#9AA5B4"></path><path d="M2 2 Q2 -6 9 -6 Q16 -6 16 2z" fill="#B8C1CC"></path>',
  'flower': '<path d="M0 2 V-12" stroke="#3E9E5E" stroke-width="2.5"></path><circle cx="0" cy="-16" r="6" fill="#FF8FB1"></circle><circle cx="0" cy="-16" r="2.5" fill="#FFC93D"></circle><path d="M-10 2 V-8" stroke="#3E9E5E" stroke-width="2.5"></path><circle cx="-10" cy="-11" r="4.5" fill="#FFFFFF"></circle>',
}
def fog(x, y, w=1.0):
    puffs = [(-18, 0, 15), (0, -8, 19), (18, -1, 15), (6, 7, 14), (-8, 8, 13)]
    c = ''.join(f'<circle cx="{x + dx * w:.1f}" cy="{y + dy * w:.1f}" r="{r * w:.1f}" fill="#FFFFFF"></circle>' for dx, dy, r in puffs)
    return f'<g opacity="0.94" style="filter: drop-shadow(0 4px 6px rgba(30,60,90,0.18))">{c}</g>'

ISLANDS = [
  # subject, centre, radii, seed, sand, land, rim, banner pos (x, y offsets), topics: (name, learned, total, landmark, dx, dy, gems[spark,cut,rough])
  dict(name='الرياضيات', count=76, cx=184, cy=250, rx=142, ry=150, seed=0.7, sand='#F3DFAE', land='#8ED47D', rim='#6FBF63',
       topics=[('الكسور', 18, 20, 'palm', -60, -54, (2, 1, 0)), ('الهندسة', 22, 24, 'peak', 34, -70, (2, 1, 0)), ('الجبر', 14, 22, 'hut', -72, 30, (1, 1, 1)),
               ('الإحصاء', 12, 18, 'light', 74, 12, (0, 2, 1)), ('الأعداد', 10, 16, 'flower', 0, 64, (0, 1, 2)), ('الاحتمالات', 0, 14, 'rocks', 26, -10, None)]),
  dict(name='العلوم', count=47, cx=120, cy=650, rx=108, ry=114, seed=2.1, sand='#EFE3C2', land='#6FB57E', rim='#559E66',
       topics=[('الخلية', 15, 18, 'pine', -36, -40, (1, 2, 0)), ('الطاقة', 12, 20, 'light', 44, -24, (0, 2, 1)), ('المادة', 11, 16, 'rocks', -40, 40, (0, 1, 2)),
               ('الكائنات', 9, 14, 'pine', 30, 46, (0, 1, 1)), ('الفضاء', 0, 12, 'peak', 0, 2, None)]),
  dict(name='الجغرافيا', count=13, cx=262, cy=930, rx=92, ry=84, seed=3.4, sand='#F6E2B0', land='#E9CC86', rim='#D9B66A',
       topics=[('الخرائط', 8, 10, 'cactus', -30, -20, (1, 1, 1)), ('المناخ', 5, 12, 'dune', 30, 6, (0, 1, 1)), ('السكان', 0, 9, 'hut', -14, 40, None)]),
]

RAMP = {'الرياضيات': ('#DDF3D3', '#3E9E5E'), 'العلوم': ('#D4EDD8', '#2E7D4F'), 'الجغرافيا': ('#F6E9C6', '#D19A3E')}
def mix(a, b, t):
    pa, pb = [int(a[i:i + 2], 16) for i in (1, 3, 5)], [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return '#' + ''.join(f'{round(x + (y - x) * t):02X}' for x, y in zip(pa, pb))

W, H_MAP = 362, 1260
svg = [f'<svg aria-hidden="true" width="{W}" height="{H_MAP}" viewBox="0 0 {W} {H_MAP}" style="display: block">']
if STYLE == 'sticker':
    svg.append('<defs><pattern id="waves" width="44" height="30" patternUnits="userSpaceOnUse"><path d="M4 14 q5 -6 10 0 q5 6 10 0" stroke="#FFFFFF" stroke-width="2.5" fill="none" stroke-linecap="round" opacity="0.45"></path><path d="M26 28 q4 -4 8 0" stroke="#FFFFFF" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.3"></path></pattern></defs>')
    svg.append(f'<rect width="{W}" height="{H_MAP}" fill="url(#waves)"></rect>')
    def sfish(x, y, c, flip=False):
        t = f'translate({x} {y})' + (' scale(-1 1)' if flip else '')
        return (f'<g transform="{t}" style="filter: drop-shadow(0 4px 4px rgba(30,60,110,0.3))"><path d="M2 11 Q16 -2 30 11 Q16 24 2 11z M30 11 L39 3 V19z" fill="{c}" stroke="#FFFFFF" stroke-width="4" stroke-linejoin="round" paint-order="stroke"></path><circle cx="9" cy="9" r="2" fill="#12141C"></circle></g>')
    svg.append(sfish(300, 470, '#FFC93D')); svg.append(sfish(20, 830, '#FF8FB1', True)); svg.append(sfish(290, 1100, '#8E78FF'))
# sea marks
for i, (x, y) in enumerate([] if STYLE == 'sticker' else [(40, 70), (300, 120), (320, 470), (30, 380), (300, 690), (40, 900), (150, 1080), (320, 1180), (230, 560), (60, 1210)]):
    svg.append(f'<path d="M{x} {y} q8 -6 16 0 q8 6 16 0" stroke="#FFFFFF" stroke-width="2.5" fill="none" stroke-linecap="round" opacity="0.8"></path>')
# compass
svg.append('<g transform="translate(318 44)" style="filter: drop-shadow(0 3px 4px rgba(30,60,90,0.25))"><circle r="22" fill="#FFFFFF"></circle><path d="M0 -17 L5 0 L0 17 L-5 0z" fill="#FF7A59"></path><path d="M0 -17 L5 0 L-5 0z" fill="#12141C"></path><path d="M-17 0 L0 4 L17 0 L0 -4z" fill="#C9CCDA"></path><text x="0" y="-26" text-anchor="middle" font-size="10" font-weight="700" fill="#12141C" font-family="Readex Pro, sans-serif">N</text></g>')
pills = []
for isl in ISLANDS:
    cx, cy, rx, ry, sd = isl['cx'], isl['cy'], isl['rx'], isl['ry'], isl['seed']
    if STYLE == 'sticker':
        svg.append(f'<path d="{blob(cx, cy, rx, ry, sd + 0.6, 1.34)}" fill="#A9DEF6"></path>')
        svg.append(f'<path d="{blob(cx, cy, rx, ry, sd + 0.3, 1.24)}" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-dasharray="10 9" opacity="0.9"></path>')
        svg.append(f'<g style="filter: drop-shadow(0 8px 8px rgba(30,60,110,0.28))"><path d="{blob(cx, cy, rx, ry, sd, 1.15)}" fill="#FFFFFF"></path></g>')
        svg.append(f'<path d="{blob(cx, cy, rx, ry, sd, 1.07)}" fill="{isl["sand"]}"></path>')
    elif STYLE == 'paper':
        for kk, col in ((1.62, '#A8D8F2'), (1.44, '#BDE3F6'), (1.28, '#D2EDF9')):
            svg.append(f'<g style="filter: drop-shadow(0 3px 3px rgba(30,70,110,0.16))"><path d="{blob(cx, cy, rx, ry, sd + kk, kk)}" fill="{col}"></path></g>')
        svg.append(f'<path d="{blob(cx, cy + 4, rx, ry, sd, 1.13)}" fill="#FFFFFF" opacity="0.6"></path>')
        svg.append(f'<g style="{PAPER}"><path d="{blob(cx, cy, rx, ry, sd, 1.08)}" fill="{isl["sand"]}"></path><path d="{blob(cx, cy - 1, rx, ry, sd, 0.99)}" fill="{mix(isl["sand"], "#C9A974", 0.38)}"></path></g>')
    else:
        svg.append(f'<path d="{blob(cx, cy + 4, rx, ry, sd, 1.16)}" fill="#FFFFFF" opacity="0.6"></path>')
        svg.append(f'<g style="{PAPER}"><path d="{blob(cx, cy, rx, ry, sd, 1.08)}" fill="{isl["sand"]}"></path></g>')
    # topics as neighbouring regions: organic cells around a point per topic (Voronoi), wobbly shared edges, dotted borders.
    # Borders meet in scattered three-way joins, never all at one centre (the user rejected the pizza look).
    landd = blob(cx, cy - 6, rx, ry, sd, 0.88)
    key = f'i{int(cx)}{int(cy)}'
    pale, deep = RAMP[isl['name']]
    tops = isl['topics']
    seeds = [(cx + dx + 6 * math.sin(j * 2.3 + sd), cy + dy + 6 * math.cos(j * 1.7 + sd)) for j, (_, _, _, _, dx, dy, _) in enumerate(tops)]
    box = [(cx - 2 * rx, cy - 2 * ry), (cx + 2 * rx, cy - 2 * ry), (cx + 2 * rx, cy + 2 * ry), (cx - 2 * rx, cy + 2 * ry)]
    def clip_half(poly, A, B):
        mx, my = (A[0] + B[0]) / 2, (A[1] + B[1]) / 2; nx, ny = B[0] - A[0], B[1] - A[1]
        side = lambda P: (P[0] - mx) * nx + (P[1] - my) * ny
        out = []
        for i in range(len(poly)):
            P, Q = poly[i], poly[(i + 1) % len(poly)]
            sp, sq = side(P), side(Q)
            if sp <= 0: out.append(P)
            if (sp <= 0) != (sq <= 0):
                t = sp / (sp - sq); out.append((P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])))
        return out
    cells = []
    for i, A in enumerate(seeds):
        poly = box
        for j, B in enumerate(seeds):
            if i != j: poly = clip_half(poly, A, B)
        cells.append(poly)
    def wob(x, y):  # one displacement field, so a shared edge bends the same way for both cells
        return (6 * math.sin(y * 0.09 + x * 0.04 + sd), 6 * math.cos(x * 0.08 - y * 0.05 + sd))
    def k(P): return (round(P[0], 1), round(P[1], 1))
    def sub(P, Q, n=8):
        flip = k(P) > k(Q)
        a_, b_ = (Q, P) if flip else (P, Q)
        pts = []
        for t in range(n + 1):
            x = a_[0] + (b_[0] - a_[0]) * t / n; y = a_[1] + (b_[1] - a_[1]) * t / n
            if 0 < t < n:
                w = wob(x, y); x += w[0]; y += w[1]
            pts.append((x, y))
        return pts[::-1] if flip else pts
    defs, fills, borders, extras, seen = [f'<clipPath id="{key}"><path d="{landd}"></path></clipPath>'], [], [], [], set()
    for j, ((name, learned, total, lm, dx, dy, gm), poly) in enumerate(zip(tops, cells)):
        pts = []
        for i in range(len(poly)):
            P, Q = poly[i], poly[(i + 1) % len(poly)]
            seg = sub(P, Q); pts.extend(seg[:-1])
            ek = tuple(sorted((k(P), k(Q))))
            if ek not in seen:
                seen.add(ek)
                borders.append('M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in seg))
        d = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + 'Z'
        rid = f'{key}r{j}'
        defs.append(f'<clipPath id="{rid}"><path d="{d}"></path></clipPath>')
        fill = mix(pale, deep, 0.25 + 0.75 * learned / total) if learned else '#EEF2F5'
        fills.append(f'<path d="{d}" fill="{fill}"></path>')
        lx, ly = seeds[j]
        if learned:
            extras.append(f'<g transform="translate({lx:.1f} {ly - 2:.1f}) scale(0.72)">{LM[lm]}</g>')
            gx = lx - (sum(gm) * 9) / 2 + 4
            for kind, cnt in zip(('spark', 'cut', 'rough'), gm):
                for _ in range(cnt):
                    extras.append(sgem(kind, gx - 7, ly + 30, 0.55)); gx += 9
            pills.append((lx, ly + 4, f'{name} · {learned}', False))
        else:
            extras.append(f'<g clip-path="url(#{rid})"><g clip-path="url(#{key})">{fog(lx, ly - 4, 1.25)}</g></g>')
            pills.append((lx, ly + 4, name, True))
    svg.append('<defs>' + ''.join(defs) + '</defs>')
    land_style = '' if STYLE == 'sticker' else PAPER
    svg.append(f'<g style="{land_style}"><path d="{blob(cx, cy - 2, rx, ry, sd, 0.92)}" fill="{isl["rim"]}"></path><path d="{landd}" fill="#FFFFFF"></path></g>')
    tiers = ''
    if STYLE == 'sticker':
        tuft = mix(isl['land'], deep, 0.55)
        for t in range(14):
            tx = cx + rx * 0.75 * math.cos(t * 2.4 + sd) * ((t * 37 % 10) / 10 + 0.15)
            ty = cy + ry * 0.75 * math.sin(t * 2.4 + sd) * ((t * 53 % 10) / 10 + 0.15)
            tiers += f'<path d="M{tx - 5:.1f} {ty:.1f} l2.5 -5 l2.5 5 l2.5 -5 l2.5 5" stroke="{tuft}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="0.55"></path>'
    if STYLE == 'paper':
        tiers = (f'<g style="filter: drop-shadow(0 4px 4px rgba(20,60,30,0.22))"><path d="{blob(cx - rx * 0.12, cy - ry * 0.12, rx * 0.62, ry * 0.55, sd + 1.3, 1.0)}" fill="#FFFFFF" opacity="0.16"></path></g>'
                 f'<g style="filter: drop-shadow(0 3px 3px rgba(20,60,30,0.2))"><path d="{blob(cx - rx * 0.2, cy - ry * 0.22, rx * 0.32, ry * 0.28, sd + 2.6, 1.0)}" fill="#FFFFFF" opacity="0.16"></path></g>')
    svg.append(f'<g clip-path="url(#{key})">' + ''.join(fills) + tiers +
               f'<path d="{" ".join(borders)}" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-dasharray="0.1 7"></path></g>')
    svg.extend(extras)
    pills.append((cx, cy - ry - 26, None, isl))
# the plans' boats, moored at their islands
def boat(x, y, flip=False):
    t = f'translate({x} {y})' + (' scale(-1 1)' if flip else '')
    return (f'<g transform="{t}" style="filter: drop-shadow(0 4px 4px rgba(30,60,90,0.3))"><path d="M15 2 V22" stroke="#8A5A2B" stroke-width="2"></path>'
            f'<path d="M17 4 V20 H30 Q26 10 17 4z" fill="#8E78FF" stroke="#FFFFFF" stroke-width="2"></path><path d="M2 21 H32 L27 29 H7z" fill="#FF8A6B" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"></path></g>')
svg.append(boat(30, 360)); svg.append(boat(236, 640, True))
# a subject not started: a whole island in fog
fx, fy = 110, 1140
if STYLE == 'sticker':
    svg.append(f'<path d="{blob(fx, fy, 84, 70, 4.8, 1.3)}" fill="#A9DEF6"></path>')
    svg.append(f'<path d="{blob(fx, fy, 84, 70, 4.5, 1.2)}" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-dasharray="10 9" opacity="0.9"></path>')
if STYLE == 'paper':
    for kk, col in ((1.55, '#A8D8F2'), (1.32, '#BDE3F6')):
        svg.append(f'<g style="filter: drop-shadow(0 3px 3px rgba(30,70,110,0.16))"><path d="{blob(fx, fy, 84, 70, 4.2 + kk, kk)}" fill="{col}"></path></g>')
svg.append(f'<path d="{blob(fx, fy, 84, 70, 4.2, 1.1)}" fill="#FFFFFF" opacity="0.5"></path>')
svg.append(fog(fx - 30, fy - 6, 1.5)); svg.append(fog(fx + 28, fy + 8, 1.4)); svg.append(fog(fx + 4, fy - 26, 1.2))
if STYLE == 'paper':
    for x, y, w in ((24, 120, 60), (250, 450, 70), (40, 470, 50), (210, 800, 64), (30, 960, 56), (230, 1220, 70), (280, 300, 40)):
        svg.append(f'<path d="M{x} {y} q{w * 0.3:.0f} -9 {w * 0.55:.0f} -2 t{w * 0.45:.0f} -3" stroke="#FFFFFF" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.55"></path>')
    svg.append('<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"></feTurbulence><feColorMatrix values="0 0 0 0 0.2  0 0 0 0 0.3  0 0 0 0 0.4  0 0 0 0.5 0"></feColorMatrix></filter>')
    svg.append(f'<rect width="{W}" height="{H_MAP}" filter="url(#grain)" opacity="0.10"></rect>')
svg.append('</svg>')

def pill_html(x, y, text, faint):
    st = ('color: #555A6E; background: rgba(255,255,255,0.85); border: 1.5px dashed #B9C9DA' if faint
          else 'color: #12141C; background: #FFFFFF; box-shadow: 0 4px 10px -6px rgba(30,60,90,0.45)')
    return f'<a href="TopicView.dc.html" style="position: absolute; top: {y}px; left: {x}px; transform: translateX(-50%); white-space: nowrap; text-decoration: none; font-size: 12px; font-weight: 600; padding: 3px 9px; border-radius: 999px; {st}">{text}</a>'
def banner_html(x, y, isl):
    return (f'<a href="SubjectTop.dc.html" style="position: absolute; top: {y}px; left: {x}px; transform: translateX(-50%); white-space: nowrap; text-decoration: none; color: #12141C; '
            f'display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 14px; border-radius: 20px; border: 3px solid #FFFFFF; background: #FFFFFF; box-shadow: 0 8px 16px -10px rgba(30,60,90,0.5); font-size: 15px; font-weight: 600">'
            f'{isl["name"]}<span style="display: inline-flex; align-items: center; gap: 4px; font-weight: 600; color: #2E1A78">{gem("cut", 15)}{isl["count"]}</span></a>')
over = ''.join(banner_html(x, y, t) if text is None else pill_html(x, y, text, t) for x, y, text, t in pills)
over += (f'<span style="position: absolute; top: {fy - 14}px; left: {fx}px; transform: translateX(-50%); display: inline-flex; flex-direction: column; align-items: center; gap: 6px">'
         '<span style="font-size: 15px; font-weight: 600; color: #4F5468">لغتي</span>'
         '<a href="HPanelBar.dc.html" style="height: 44px; padding: 0 18px; border-radius: 16px; background: #12141C; color: #FFFFFF; font-size: 14px; font-weight: 600; text-decoration: none; display: inline-flex; align-items: center">استكشفيها</a></span>')

SEA = '#8FD3F4' if STYLE == 'sticker' else 'linear-gradient(180deg, #9CD1EF 0%, #8AC6EA 100%)' if STYLE == 'paper' else 'linear-gradient(180deg, #D6EEFA 0%, #BFE3F6 50%, #A9D7F1 100%)'
body = f'''
  <div style="position: relative; padding: 16px 16px 14px; background: linear-gradient(180deg, #ECE7FF 0%, #E3F3FB 100%)">
    <div style="display: flex; align-items: center; justify-content: space-between">
      <a href="KidsMixGems.dc.html" aria-label="رجوع" style="width: 44px; height: 44px; border-radius: 22px; background: #FFFFFF; display: flex; align-items: center; justify-content: center; color: #12141C; box-shadow: 0 0 0 1px #E1E6F2"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"></path></svg></a>
      <button aria-label="خيارات" style="width: 44px; height: 44px; border-radius: 22px; border: 0; background: #FFFFFF; display: flex; align-items: center; justify-content: center; color: #12141C; box-shadow: 0 0 0 1px #E1E6F2"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"></circle><circle cx="12" cy="12" r="2"></circle><circle cx="19" cy="12" r="2"></circle></svg></button>
    </div>
    <h1 style="margin: 16px 4px 4px; font-size: 30px; font-weight: 600">خريطة معرفتي</h1>
    <div style="display: flex; align-items: center; gap: 10px; padding: 0 4px">
      <span style="display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 14px; border-radius: 20px; background: #FFFFFF; font-size: 18px; font-weight: 600; box-shadow: 0 8px 16px -10px rgba(40,30,90,0.45)">{gem('spark', 20)}136</span>
      <span style="font-size: 14px; color: #4F5468">معلومة · 3 جزر من 4</span>
    </div>
    <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; padding: 0 2px">
      <span style="display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px; border-radius: 17px; background: rgba(255,255,255,0.8); font-size: 13px; font-weight: 500">{gem('rough', 15)}مبتدئ</span>
      <span style="display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px; border-radius: 17px; background: rgba(255,255,255,0.8); font-size: 13px; font-weight: 500">{gem('cut', 15)}متوسط</span>
      <span style="display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px; border-radius: 17px; background: rgba(255,255,255,0.8); font-size: 13px; font-weight: 500">{gem('spark', 15)}متقن</span>
      <span style="display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px; border-radius: 17px; background: rgba(255,255,255,0.8); font-size: 13px; font-weight: 500"><svg aria-hidden="true" width="18" height="14" viewBox="0 0 36 28"><circle cx="10" cy="16" r="9" fill="#FFFFFF" stroke="#C9CCDA" stroke-width="2"></circle><circle cx="20" cy="11" r="10" fill="#FFFFFF" stroke="#C9CCDA" stroke-width="2"></circle><circle cx="27" cy="17" r="8" fill="#FFFFFF" stroke="#C9CCDA" stroke-width="2"></circle></svg>لم يبدأ</span>
    </div>
  </div>
  <div style="position: relative; margin: 0 14px; border-radius: 30px; overflow: hidden; background: {SEA}; box-shadow: 0 0 0 1px #D3E4F1">
    {''.join(svg)}
    {over}
  </div>
''' + DECK

H = 1720
html = page('خريطة معرفتي – جزر', 'background: #F4F5FB; padding: 0 0 132px; display: flex; flex-direction: column', body, '    return {};', H)
html = html.replace('__H__', f'min-height: {H}px').replace('__PH__', str(H))
P = f'{ROOT}/project'
if STYLE == 'sticker':
    open(f'{P}/KidsKnowledgeIslandsSticker.dc.html', 'w').write(html.replace('خريطة معرفتي – جزر', 'خريطة معرفتي – جزر ملصقات', 1))
    c = json.load(open(f'{P}/canvas.json'))
    old = c['boards'].pop('KidsKnowledgeIslandsPaper.dc.html', None)
    if 'KidsKnowledgeIslandsPaper.dc.html' in c['order']: c['order'].remove('KidsKnowledgeIslandsPaper.dc.html')
    if os.path.exists(f'{P}/KidsKnowledgeIslandsPaper.dc.html'): os.remove(f'{P}/KidsKnowledgeIslandsPaper.dc.html')
    c['boards']['KidsKnowledgeIslandsSticker.dc.html'] = {"x": 3760, "y": 260, "w": 390, "h": H, "title": "I5 · Knowledge map – sticker islands: die-cut white edge, flat colours, foam line, wave pattern", "radius": 28, "page": "kids"}
    if 'KidsKnowledgeIslandsSticker.dc.html' not in c['order']: c['order'].append('KidsKnowledgeIslandsSticker.dc.html')
    json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
    print('sticker ok'); sys.exit(0)
if STYLE == 'paper':
    open(f'{P}/KidsKnowledgeIslandsPaper.dc.html', 'w').write(html.replace('خريطة معرفتي – جزر', 'خريطة معرفتي – جزر ورقية', 1))
    c = json.load(open(f'{P}/canvas.json'))
    if 'KidsKnowledgeIslandsPaper.dc.html' not in c['boards']:
        for k in ('KidsShapesHome', 'KidsShapesScreen', 'KidsShapesSoft', 'KidsShapesSky', 'KidsShapesMosaic'):
            c['boards'][k + '.dc.html']['x'] += 470
        c['notes']['kidsM']['x'] += 470; c['notes']['kidsMvar']['x'] += 470; c['notes']['kidsI']['maxW'] = 4150
        c['order'].append('KidsKnowledgeIslandsPaper.dc.html')
    c['boards']['KidsKnowledgeIslandsPaper.dc.html'] = {"x": 3760, "y": 260, "w": 390, "h": H, "title": "I5 · Knowledge map – paper cut-out islands: depth bands, surf edge, wet sand, hill layers", "radius": 28, "page": "kids"}
    json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
    print('paper ok'); sys.exit(0)
open(f'{P}/KidsKnowledgeIslands.dc.html', 'w').write(html)

# the islands take the reef's place on the canvas (the reef was rejected)
c = json.load(open(f'{P}/canvas.json'))
old = c['boards'].pop('KidsKnowledgeMap.dc.html', None)
if 'KidsKnowledgeMap.dc.html' in c['order']: c['order'].remove('KidsKnowledgeMap.dc.html')
if os.path.exists(f'{P}/KidsKnowledgeMap.dc.html'): os.remove(f'{P}/KidsKnowledgeMap.dc.html')
c['boards']['KidsKnowledgeIslands.dc.html'] = {"x": 3290, "y": 260, "w": 390, "h": H, "title": "I5 · Knowledge map – islands: a subject per island, a region per topic, fog where not started", "radius": 28, "page": "kids"}
if 'KidsKnowledgeIslands.dc.html' not in c['order']: c['order'].append('KidsKnowledgeIslands.dc.html')
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok', bool(old))
