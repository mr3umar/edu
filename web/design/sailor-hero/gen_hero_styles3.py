"""Home's welcome scene in «البحّار», a third round: one board for every style on the shortlist — crayon, gouache,
chalk, manuscript miniature, zellige, marbled paper, pixel, isometric, low-poly, puffy sticker. Same composition
each time (sky, sun, far islands, sea, boat, birds); the palette follows the style where the style demands it.
Usage: python3 gen_hero_styles3.py [canvas root]   (boards into <root>/project when given; writes preview3.html)"""
import importlib.util, math, os, sys

OUT = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('h1', os.path.join(OUT, 'gen_hero_styles.py'))
H1 = importlib.util.module_from_spec(spec)
_argv, sys.argv = sys.argv, ['gen']
spec.loader.exec_module(H1)
sys.argv = _argv

W, H, HORIZON, wave = H1.W, H1.H, H1.HORIZON, H1.wave
SKY, SUN, SUN_HI = H1.SKY, H1.SUN, H1.SUN_HI
SEA_FAR, WAVES, ISLAND, BOAT = H1.SEA_FAR, H1.WAVES, H1.ISLAND, H1.BOAT


def rnd(seed):
    state = seed

    def nxt():
        nonlocal state
        state = (state * 1103515245 + 12345) % 2147483648
        return state / 2147483648
    return nxt


def shade(col, f):
    r, g, b = (int(col[i:i + 2], 16) for i in (1, 3, 5))
    return '#%02X%02X%02X' % tuple(max(0, min(255, int(c * f))) for c in (r, g, b))


def birds(col, w=2.2, extra=''):
    return ''.join(f'<path d="M{x} {y} q7 -6 14 0 q7 -6 14 0" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round" {extra}/>'
                   for x, y in ((122, 56), (148, 42), (170, 62)))


# ── 9 · crayon ───────────────────────────────────────────────────────────────
def style_crayon():
    nxt = rnd(3)
    o = [f'<rect width="{W}" height="{H}" fill="#FFFDF4"/>']

    def scribble(x0, y0, x1, y1, col, n=26, w=7):
        """An area coloured in by going back and forth, as a child fills a shape."""
        s = ''
        for i in range(n):
            y = y0 + (y1 - y0) * i / n
            jitter = (nxt() - 0.5) * 8
            s += (f'<path d="M{x0 + jitter:.0f} {y:.1f} C{x0 + (x1 - x0) * 0.3:.0f} {y + 4:.1f} {x0 + (x1 - x0) * 0.7:.0f} {y - 4:.1f} {x1 + jitter:.0f} {y:.1f}" '
                  f'fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round" opacity="{0.3 + 0.35 * nxt():.2f}"/>')
        return f'<g filter="url(#crayon-rough)">{s}</g>'
    o.append(scribble(-10, 0, W + 10, 96, '#FFE6B0', 12, 9))
    o.append(scribble(-10, HORIZON, W + 10, H, '#5FC2EC', 30, 9))
    o.append(scribble(-10, HORIZON + 90, W + 10, H, '#2E9BDA', 16, 9))
    o.append(f'<g filter="url(#crayon-rough)"><circle cx="268" cy="74" r="32" fill="none" stroke="{SUN}" stroke-width="12" opacity="0.75"/>'
             f'<circle cx="268" cy="74" r="20" fill="{SUN_HI}" opacity="0.8"/></g>')
    for cx, w_, h_, col in ((78, 110, 46, '#8FD3A3'), (300, 120, 52, '#79C296')):
        o.append(f'<g filter="url(#crayon-rough)"><path d="M{cx - w_/2} {HORIZON} Q{cx} {HORIZON - h_} {cx + w_/2} {HORIZON}z" fill="{col}" opacity="0.85"/></g>')
    o.append(f'<g filter="url(#crayon-rough)" transform="translate(104 202)">'
             f'<path d="M0 -48 L28 -4 H0Z" fill="#9B87FF" opacity="0.9"/><path d="M-2 -44 L-22 -6 H-2Z" fill="#FFFFFF" opacity="0.9"/>'
             f'<path d="M-32 0 H34 L26 16 H-24Z" fill="#FF8A6B" opacity="0.9"/></g>')
    return ''.join(o) + birds('#7D8AA0', 3, 'filter="url(#crayon-rough)"')


# ── 10 · gouache ─────────────────────────────────────────────────────────────
def style_gouache():
    nxt = rnd(11)
    o = [f'<rect width="{W}" height="{H}" fill="#F6EFE2"/>']

    def strokes(y0, y1, cols, n=9):
        s = ''
        for i in range(n):
            y = y0 + (y1 - y0) * (i + 0.5) / n
            col = cols[i % len(cols)]
            h_ = (y1 - y0) / n * (1.1 + 0.3 * nxt())
            s += (f'<path d="M{-8 + 12 * nxt():.0f} {y:.0f} C{W * 0.3:.0f} {y - h_ * 0.5:.0f} {W * 0.7:.0f} {y + h_ * 0.5:.0f} {W + 8:.0f} {y:.0f}" '
                  f'fill="none" stroke="{col}" stroke-width="{h_:.0f}" stroke-linecap="round" opacity="{0.75 + 0.25 * nxt():.2f}"/>')
        return f'<g filter="url(#gouache-dry)">{s}</g>'
    o.append(strokes(0, 150, ['#FFE9C4', '#FBDFB4', '#F7E7D0'], 6))
    o.append(strokes(HORIZON, H, ['#63B8DE', '#4FA8D4', '#3C96C6', '#2F86B8'], 10))
    o.append(f'<g filter="url(#gouache-dry)"><circle cx="266" cy="76" r="33" fill="#F5C76B"/><path d="M248 62 a28 28 0 0 1 36 -6" stroke="#FFE2A0" stroke-width="9" fill="none" stroke-linecap="round"/></g>')
    o.append(f'<g filter="url(#gouache-dry)"><path d="M14 {HORIZON} Q80 {HORIZON - 50} 146 {HORIZON}z" fill="#7FB58C"/>'
             f'<path d="M228 {HORIZON} Q300 {HORIZON - 58} 364 {HORIZON}z" fill="#6AA87C"/></g>')
    o.append(f'<g filter="url(#gouache-dry)" transform="translate(102 204)"><path d="M0 -50 L28 -4 H0Z" fill="#8E78FF"/>'
             f'<path d="M-2 -46 L-24 -6 H-2Z" fill="#FBF7EE"/><path d="M-32 0 H34 L26 16 H-24Z" fill="#E8704F"/></g>')
    return ''.join(o) + birds('#5C6B80', 2.6, 'filter="url(#gouache-dry)"')


# ── 11 · chalk ───────────────────────────────────────────────────────────────
def style_chalk():
    ch = lambda d, col, w=3: f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" opacity="0.85" filter="url(#chalk-dust)"/>'
    o = [f'<rect width="{W}" height="{H}" fill="#1E3A3A"/>', f'<rect width="{W}" height="{H}" fill="url(#chalk-board)" opacity="0.5"/>']
    o.append(ch('M268 74 m-30 0 a30 30 0 1 0 60 0 a30 30 0 1 0 -60 0', '#FFE9A8', 3.4))
    for a in range(0, 360, 30):
        x1, y1 = 268 + 38 * math.cos(math.radians(a)), 74 + 38 * math.sin(math.radians(a))
        x2, y2 = 268 + 48 * math.cos(math.radians(a)), 74 + 48 * math.sin(math.radians(a))
        o.append(ch(f'M{x1:.0f} {y1:.0f} L{x2:.0f} {y2:.0f}', '#FFE9A8', 2.4))
    o.append(ch(f'M16 {HORIZON} Q80 {HORIZON - 46} 144 {HORIZON}', '#BFE3C9'))
    o.append(ch(f'M230 {HORIZON} Q300 {HORIZON - 54} 362 {HORIZON}', '#BFE3C9'))
    o.append(ch(f'M0 {HORIZON} H{W}', '#EAF4F2', 2))
    for i, (y, amp, length) in enumerate(((HORIZON + 26, 5, 170), (HORIZON + 62, 6, 200), (HORIZON + 100, 7, 230), (HORIZON + 140, 8, 260))):
        pts = ' L'.join(f'{x} {y + amp * math.sin(2 * math.pi * (x / length) + i):.1f}' for x in range(0, W + 1, 8))
        o.append(ch('M' + pts, '#9FD8F2' if i % 2 else '#CFEBF9', 2.6))
    o.append(f'<g transform="translate(104 206)">{ch("M0 -50 L28 -4 H0Z", "#D9CCFF", 3)}{ch("M-2 -46 L-24 -6 H-2Z", "#FFFFFF", 3)}{ch("M-32 0 H34 L26 16 H-24Z", "#FFC2AC", 3)}</g>')
    return ''.join(o) + birds('#EAF4F2', 2.4, 'opacity="0.8" filter="url(#chalk-dust)"')


# ── 12 · manuscript miniature ────────────────────────────────────────────────
def style_mini():
    GOLD, LAPIS, DEEP, CORAL, CREAM = '#D9A441', '#2B4C8C', '#1C3566', '#C45A3E', '#F4ECD8'
    o = [f'<rect width="{W}" height="{H}" fill="{CREAM}"/>',
         f'<rect x="8" y="8" width="{W - 16}" height="{H - 16}" fill="none" stroke="{GOLD}" stroke-width="3"/>',
         f'<rect x="14" y="14" width="{W - 28}" height="{H - 28}" fill="none" stroke="{DEEP}" stroke-width="1.2"/>']
    o.append(f'<rect x="16" y="16" width="{W - 32}" height="{HORIZON - 16}" fill="#EAD9B6"/>')
    # the sun as a rosette: a disc with petals round it
    petals = ''.join(f'<path d="M268 74 m0 -30 l7 -14 l7 14z" transform="rotate({a} 268 74)" fill="{GOLD}"/>' for a in range(0, 360, 30))
    o.append(petals + f'<circle cx="268" cy="74" r="24" fill="{GOLD}"/><circle cx="268" cy="74" r="16" fill="{CREAM}"/><circle cx="268" cy="74" r="7" fill="{CORAL}"/>')
    # the sea: rows of scalloped waves, flat and ornamental, dark to light
    for i, (y, col) in enumerate(zip(range(HORIZON, H, 26), [LAPIS, DEEP] * 4)):
        arcs = ''.join(f'<path d="M{x} {y + 18} a13 13 0 0 1 26 0z" fill="{col}"/>' for x in range(-13, W + 13, 26))
        o.append(f'<rect y="{y}" width="{W}" height="26" fill="{shade(col, 1.25) if i % 2 else col}"/>' + arcs)
        o.append(''.join(f'<path d="M{x + 13} {y + 10} a6 6 0 0 1 0 8" fill="none" stroke="{GOLD}" stroke-width="1.4" opacity="0.8"/>' for x in range(-13, W + 13, 52)))
    o.append(f'<path d="M24 {HORIZON} Q80 {HORIZON - 42} 136 {HORIZON}z" fill="{CORAL}"/>'
             f'<path d="M236 {HORIZON} Q298 {HORIZON - 48} 358 {HORIZON}z" fill="{CORAL}"/>'
             f'<path d="M24 {HORIZON} Q80 {HORIZON - 42} 136 {HORIZON}" fill="none" stroke="{GOLD}" stroke-width="2"/>'
             f'<path d="M236 {HORIZON} Q298 {HORIZON - 48} 358 {HORIZON}" fill="none" stroke="{GOLD}" stroke-width="2"/>')
    o.append(f'<g transform="translate(104 212)"><path d="M0 -52 L28 -6 H0Z" fill="{CREAM}" stroke="{GOLD}" stroke-width="2"/>'
             f'<path d="M-2 -48 L-24 -8 H-2Z" fill="{CORAL}" stroke="{GOLD}" stroke-width="2"/>'
             f'<path d="M-32 0 H34 L24 14 H-22Z" fill="{DEEP}" stroke="{GOLD}" stroke-width="2"/></g>')
    return ''.join(o) + birds(DEEP, 2)


# ── 13 · zellige ─────────────────────────────────────────────────────────────
def style_zellige():
    GOLD, GROUT = '#D9A441', '#F3EEE2'
    o = [f'<rect width="{W}" height="{H}" fill="{GROUT}"/>']

    def star(cx, cy, r, col, points=8):
        pts = []
        for i in range(points * 2):
            a = math.pi * i / points - math.pi / 2
            rad = r if i % 2 == 0 else r * 0.46
            pts.append(f'{cx + rad * math.cos(a):.1f},{cy + rad * math.sin(a):.1f}')
        return f'<polygon points="{" ".join(pts)}" fill="{col}"/>'
    # sky: pale stars on cream; sea: deep stars with crosses between them
    for row, y in enumerate(range(10, HORIZON, 34)):
        for i, x in enumerate(range(10, W, 34)):
            o.append(star(x + (17 if row % 2 else 0), y, 15, '#EBD9AE' if (i + row) % 2 else '#E3CF9F'))
    for row, y in enumerate(range(HORIZON, H + 30, 30)):
        for i, x in enumerate(range(0, W + 30, 30)):
            col = ['#2E7FB8', '#2569A0', '#1C5386'][(i + row) % 3]
            o.append(star(x + (15 if row % 2 else 0), y, 14, col))
            o.append(f'<circle cx="{x + (15 if row % 2 else 0)}" cy="{y}" r="3.4" fill="{GOLD}" opacity="0.9"/>')
    o.append(f'<rect y="{HORIZON - 2}" width="{W}" height="3" fill="{GOLD}"/>')
    o.append(star(268, 74, 34, GOLD, 12) + f'<circle cx="268" cy="74" r="15" fill="#F6E3B4"/>')
    for cx, w_, h_ in ((78, 112, 44), (300, 118, 50)):
        o.append(f'<path d="M{cx - w_/2} {HORIZON} Q{cx} {HORIZON - h_} {cx + w_/2} {HORIZON}z" fill="#4E9E79"/>'
                 f'<path d="M{cx - w_/2} {HORIZON} Q{cx} {HORIZON - h_} {cx + w_/2} {HORIZON}" fill="none" stroke="{GOLD}" stroke-width="2"/>')
    o.append(f'<g transform="translate(104 206)"><path d="M0 -50 L28 -4 H0Z" fill="{GROUT}" stroke="{GOLD}" stroke-width="2"/>'
             f'<path d="M-2 -46 L-24 -6 H-2Z" fill="#C45A3E" stroke="{GOLD}" stroke-width="2"/>'
             f'<path d="M-32 0 H34 L26 16 H-24Z" fill="#1C5386" stroke="{GOLD}" stroke-width="2"/></g>')
    return ''.join(o)


# ── 14 · marbled paper (ebru) ────────────────────────────────────────────────
def style_marble():
    nxt = rnd(23)
    o = [f'<rect width="{W}" height="{H}" fill="#F3EADA"/>']
    # bands of ink drawn through with a comb: each row's wave a little out of step
    cols = ['#F7C948', '#EFA14B', '#5FC2EC', '#2F7FD6', '#1C4E88', '#C45A3E']
    y = 4
    i = 0
    while y < H:
        col = cols[i % len(cols)]
        amp = 7 + 7 * nxt()
        length = 70 + 50 * nxt()
        ph = 6 * nxt()
        thick = 16 + 14 * nxt()
        pts = ' L'.join(f'{x} {y + amp * math.sin(2 * math.pi * (x / length) + ph):.1f}' for x in range(-10, W + 11, 6))
        o.append(f'<path d="M{pts}" fill="none" stroke="{col}" stroke-width="{thick:.0f}" stroke-linecap="round" opacity="0.92" filter="url(#marble-swirl)"/>')
        y += thick * 0.72
        i += 1
    # the sun: ink dropped and drawn out in a ring
    o.append(f'<g filter="url(#marble-swirl)"><circle cx="268" cy="74" r="30" fill="#FFF3D0"/><circle cx="268" cy="74" r="30" fill="none" stroke="{cols[0]}" stroke-width="9"/>'
             f'<circle cx="268" cy="74" r="16" fill="none" stroke="#C45A3E" stroke-width="5"/></g>')
    o.append(f'<g filter="url(#marble-swirl)" transform="translate(104 206)"><path d="M0 -50 L28 -4 H0Z" fill="#FBF3E2"/>'
             f'<path d="M-2 -46 L-24 -6 H-2Z" fill="#FFFFFF" opacity="0.9"/><path d="M-32 0 H34 L26 16 H-24Z" fill="#1C4E88"/></g>')
    return ''.join(o)


# ── 15 · pixel ───────────────────────────────────────────────────────────────
def style_pixel():
    P = 6
    cols = W // P + 1
    rows = H // P + 1
    sky = ['#FFE3B0', '#FFD8A0', '#CFEAF7']
    sea = ['#6FD0F2', '#49B6E4', '#2E9BDA', '#1F7FB8']
    o = [f'<rect width="{W}" height="{H}" fill="{sky[2]}"/>']
    px = lambda cx, cy, col: f'<rect x="{cx * P}" y="{cy * P}" width="{P}" height="{P}" fill="{col}"/>'
    out = []
    for r in range(rows):
        for c in range(cols):
            x, y = c * P + P / 2, r * P + P / 2
            if y < HORIZON:
                band = sky[0] if y < 54 else (sky[1] if y < 96 else sky[2])
                # dithering where two bands meet: every other block takes the one above
                if 50 < y < 58 or 92 < y < 100:
                    band = sky[0] if (r + c) % 2 else sky[1]
                col = band
                if (x - 268) ** 2 + (y - 72) ** 2 < 30 ** 2: col = SUN if (x - 268) ** 2 + (y - 72) ** 2 > 16 ** 2 else '#FFF0C0'
                for icx, iw, ih, icol in ((78, 108, 40, '#7EC79A'), (300, 116, 46, '#6ABF8B')):
                    if abs(x - icx) < iw / 2 and HORIZON - y < ih * (1 - abs(x - icx) / (iw / 2)): col = icol
            else:
                k = min(3, int((y - HORIZON) / ((H - HORIZON) / 4)))
                col = sea[k]
                if (y - HORIZON) % ((H - HORIZON) / 4) < P and (r + c) % 2 == 0 and k > 0: col = sea[k - 1]
                if 72 < x < 136 and HORIZON + 2 < y < HORIZON + 54:
                    if y < HORIZON + 44 and abs(x - 104) < (y - HORIZON) * 0.45: col = '#8E78FF'
                    elif y >= HORIZON + 44: col = '#FF8A6B'
                if abs(y - (HORIZON + 70)) < P and (c * 7) % 11 < 3: col = '#CFEFFA'
            out.append(px(c, r, col))
    return ''.join(o + out) + ''.join(
        px(cx, cy, '#5C6B80') for cx, cy in ((20, 9), (21, 8), (22, 9), (23, 8), (24, 9), (26, 7), (27, 6), (28, 7), (29, 6), (30, 7)))


# ── 16 · isometric diorama ───────────────────────────────────────────────────
def style_iso():
    """A toy island on an isometric plate, the sea a diamond under it."""
    cx, cy = W / 2, 196
    dia = lambda x, y, w_, h_, col: f'<path d="M{x} {y - h_} L{x + w_} {y} L{x} {y + h_} L{x - w_} {y}z" fill="{col}"/>'
    o = [f'<rect width="{W}" height="{H}" fill="{SKY[1]}"/>', f'<rect width="{W}" height="{HORIZON - 30}" fill="{SKY[0]}"/>']
    o.append(f'<circle cx="286" cy="60" r="26" fill="{SUN}"/>')
    o.append(dia(cx, cy + 26, 190, 96, '#2E9BDA'))      # the sea plate
    o.append(dia(cx, cy + 14, 150, 76, '#49B6E4'))      # shallows
    # the island: a top face with two sides under it, as a block
    o.append(f'<path d="M{cx} {cy - 54} L{cx + 104} {cy - 6} L{cx} {cy + 42} L{cx - 104} {cy - 6}z" fill="#E8D497"/>')
    o.append(f'<path d="M{cx - 104} {cy - 6} L{cx} {cy + 42} L{cx} {cy + 60} L{cx - 104} {cy + 12}z" fill="#C9B477"/>')
    o.append(f'<path d="M{cx + 104} {cy - 6} L{cx} {cy + 42} L{cx} {cy + 60} L{cx + 104} {cy + 12}z" fill="#B49F63"/>')
    o.append(f'<path d="M{cx} {cy - 44} L{cx + 78} {cy - 8} L{cx} {cy + 28} L{cx - 78} {cy - 8}z" fill="{ISLAND["big"]}"/>')
    o.append(f'<path d="M{cx - 20} {cy - 26} L{cx + 34} {cy - 2} L{cx - 4} {cy + 16} L{cx - 52} {cy - 8}z" fill="{ISLAND["small"]}"/>')
    # a palm as a toy: a straight trunk and three leaves
    o.append(f'<g transform="translate({cx + 28} {cy - 6})"><rect x="-2.5" y="-34" width="5" height="34" rx="2" fill="#9A6638"/>'
             f'<ellipse cx="-12" cy="-36" rx="14" ry="6" fill="#3FA35A"/><ellipse cx="12" cy="-36" rx="14" ry="6" fill="#59BA70"/>'
             f'<ellipse cx="0" cy="-42" rx="10" ry="6" fill="#69C77A"/></g>')
    # the boat, on the water at the near-left edge of the plate
    o.append(f'<g transform="translate({cx - 118} {cy + 34})"><path d="M0 -44 L22 -6 H0Z" fill="{BOAT["sail"]}"/>'
             f'<path d="M-2 -40 L-18 -8 H-2Z" fill="#FFFFFF"/><path d="M-26 0 L0 12 L26 0 L0 -6z" fill="{BOAT["hull"]}"/></g>')
    return ''.join(o) + birds('#7D8AA0', 2.2)


# ── 17 · low-poly ────────────────────────────────────────────────────────────
def style_lowpoly():
    nxt = rnd(31)
    o = []
    step = 46

    def band(y0, y1, base, light):
        s = ''
        xs = list(range(-step, W + step, step))
        for i, x in enumerate(xs[:-1]):
            top0, top1 = y0 + (nxt() - 0.5) * 16, y0 + (nxt() - 0.5) * 16
            bot0, bot1 = y1 + (nxt() - 0.5) * 12, y1 + (nxt() - 0.5) * 12
            for tri, k in (((x, top0, x + step, top1, x, bot0), 1.0), ((x + step, top1, x + step, bot1, x, bot0), light)):
                pts = f'{tri[0]} {tri[1]} {tri[2]} {tri[3]} {tri[4]} {tri[5]}'
                s += f'<polygon points="{pts}" fill="{shade(base, k * (0.92 + 0.16 * nxt()))}"/>'
        return s
    o.append(f'<rect width="{W}" height="{H}" fill="{SKY[1]}"/>')
    o.append(band(-20, 84, SKY[0], 1.04))
    o.append(band(84, HORIZON, SKY[2], 1.03))
    o.append(f'<polygon points="268,42 300,76 268,110 236,76" fill="{SUN}"/><polygon points="268,42 300,76 268,76" fill="{SUN_HI}"/>')
    for cx, w_, h_, col in ((78, 120, 48, ISLAND['left']), (300, 130, 56, ISLAND['big'])):
        o.append(f'<polygon points="{cx - w_/2},{HORIZON} {cx - w_/6},{HORIZON - h_} {cx + w_/6},{HORIZON - h_ * 0.8} {cx + w_/2},{HORIZON}" fill="{col}"/>'
                 f'<polygon points="{cx - w_/6},{HORIZON - h_} {cx + w_/6},{HORIZON - h_ * 0.8} {cx},{HORIZON}" fill="{shade(col, 0.88)}"/>')
    o.append(band(HORIZON, HORIZON + 48, SEA_FAR[0], 1.05))
    o.append(band(HORIZON + 48, HORIZON + 100, WAVES[1], 1.06))
    o.append(band(HORIZON + 100, H + 20, WAVES[3], 1.07))
    o.append(f'<g transform="translate(104 206)"><polygon points="0,-50 28,-4 0,-4" fill="{BOAT["sail"]}"/><polygon points="0,-50 14,-27 0,-4" fill="{BOAT["sailHi"]}"/>'
             f'<polygon points="-2,-46 -24,-6 -2,-6" fill="#FFFFFF"/><polygon points="-32,0 34,0 26,16 -24,16" fill="{BOAT["hull"]}"/></g>')
    return ''.join(o) + birds('#5C6B80', 2.2)


# ── 18 · puffy sticker ───────────────────────────────────────────────────────
def style_sticker():
    def st(body, dx=0, dy=0):
        return f'<g filter="url(#sticker-lift)" transform="translate({dx} {dy})">{body}</g>'
    o = [f'<rect width="{W}" height="{H}" fill="#CFEAF7"/>', f'<rect y="{HORIZON - 10}" width="{W}" height="{H - HORIZON + 10}" fill="#49B6E4"/>']
    edge = lambda d, col: f'<path d="{d}" fill="{col}" stroke="#FFFFFF" stroke-width="7" stroke-linejoin="round" paint-order="stroke"/>'
    o.append(st(f'<circle cx="268" cy="72" r="34" fill="{SUN}" stroke="#FFFFFF" stroke-width="7"/>'
                f'<path d="M250 56 a26 26 0 0 1 20 -8" stroke="#FFFFFF" stroke-width="6" fill="none" stroke-linecap="round" opacity="0.9"/>'))
    for cx, w_, h_, col in ((74, 116, 46, ISLAND['left']), (296, 124, 52, ISLAND['big'])):
        o.append(st(edge(f'M{cx - w_/2} {HORIZON} Q{cx} {HORIZON - h_} {cx + w_/2} {HORIZON}z', col)))
    for i, (y, amp, col) in enumerate(zip((HORIZON + 24, HORIZON + 74, HORIZON + 126), (8, 9, 10), (WAVES[0], WAVES[2], WAVES[3]))):
        o.append(st(f'<path d="{wave(y, amp, 160 + i * 40, i * 1.2)}" fill="{col}" stroke="#FFFFFF" stroke-width="6"/>'))
    o.append(st(f'<g transform="translate(104 202)">{edge("M0 -50 L30 -4 H0Z", BOAT["sail"])}{edge("M-2 -46 L-26 -6 H-2Z", "#FFFFFF")}'
                f'{edge("M-34 0 H36 L26 18 H-24Z", BOAT["hull"])}</g>'))
    o.append(''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#FFFFFF" opacity="0.9"/>' for x, y, r in ((60, 196, 5), (196, 236, 6), (300, 262, 5))))
    return ''.join(o) + birds('#FFFFFF', 4)


DEFS3 = f'''<defs>
<filter id="crayon-rough" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="3" seed="9" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="gouache-dry" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.05 0.12" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="6" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="chalk-dust" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="2" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G"/></filter>
<pattern id="chalk-board" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#1E3A3A"/><circle cx="8" cy="12" r="0.8" fill="#FFFFFF" opacity="0.08"/><circle cx="28" cy="30" r="0.7" fill="#FFFFFF" opacity="0.07"/></pattern>
<filter id="marble-swirl" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.05" numOctaves="3" seed="17" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="sticker-lift" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="4" stdDeviation="3" flood-color="#0E3E5E" flood-opacity="0.3"/></filter>
</defs>'''

STYLES = [('crayon', 'ألوان شمعية', 'Crayon — waxy strokes, filled in by hand', style_crayon),
          ('gouache', 'غواش', 'Gouache — brush strokes with dry edges', style_gouache),
          ('chalk', 'طباشير', 'Chalk on a board — dusty light on a dark ground', style_chalk),
          ('mini', 'منمنمة', 'Manuscript miniature — ornamental waves, gold, a border', style_mini),
          ('zellige', 'زليج', 'Zellige — the scene built from star tiling', style_zellige),
          ('marble', 'إبرو', 'Marbled paper — ink drawn through water with a comb', style_marble),
          ('pixel', 'بكسل', 'Pixel art — 6px blocks, dithering where tones meet', style_pixel),
          ('iso', 'مجسّم أيزومتري', 'Isometric diorama — a toy island on a sea plate', style_iso),
          ('lowpoly', 'منخفض الحواف', 'Low-poly — facets, each catching the light its own way', style_lowpoly),
          ('sticker', 'ملصقات لامعة', 'Puffy stickers — thick white edges, gloss, drop shadows', style_sticker)]

if __name__ == '__main__':
    H1.DEFS = DEFS3
    root = sys.argv[1] if len(sys.argv) > 1 else None
    if root:
        P = f'{root}/project'
        os.makedirs(P, exist_ok=True)
        for i, (_, ar, _, draw) in enumerate(STYLES):
            open(f'{P}/SailorHeroStyle{i + 9}.dc.html', 'w').write(H1.board(f'البحّار · ترويسة {ar}', H1.home(draw), H - H1.CARD_OVER + 190))
        print(f'boards → {P}')
    cards = ''.join(f'<section><h2>{ar}</h2><p>{en}</p>{H1.home(draw)}</section>' for _, ar, en, draw in STYLES)
    open(f'{OUT}/preview-styles3.html', 'w').write(
        '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>ترويسة البحّار ٣</title>'
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600&display=swap">'
        "<style>body{margin:0;padding:24px;background:#E7E9F1;font-family:'Readex Pro',system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start}"
        'section{width:390px}h2{font-size:17px;margin:0 0 2px}p{margin:0 0 10px;font-size:12.5px;color:#5B6072}</style>'
        f'</head><body>{cards}</body></html>')
    print(f'preview → {OUT}/preview-styles3.html')
