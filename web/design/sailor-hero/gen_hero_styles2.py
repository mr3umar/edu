"""Home's welcome scene in «البحّار», a second round of art styles (the first: gen_hero_styles.py — cut paper, line
and wash, geometric flat, soft gradient, all turned down). Same composition and the same day palette: risograph
print, mosaic tiles, woodblock sea, stitched felt. Each shown in its place on home.
Usage: python3 gen_hero_styles2.py [canvas root]   (boards into <root>/project when given; writes preview2.html)"""
import importlib.util, math, os, sys

OUT = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('h1', os.path.join(OUT, 'gen_hero_styles.py'))
H1 = importlib.util.module_from_spec(spec)
_argv, sys.argv = sys.argv, ['gen']
spec.loader.exec_module(H1)
sys.argv = _argv

W, H, HORIZON = H1.W, H1.H, H1.HORIZON
SKY, SUN, SUN_HI, GLOW = H1.SKY, H1.SUN, H1.SUN_HI, H1.GLOW
SEA_FAR, WAVES, ISLAND, BOAT, BIRD = H1.SEA_FAR, H1.WAVES, H1.ISLAND, H1.BOAT, H1.BIRD


def rnd(seed):
    """A small repeatable generator, so a board looks the same every build."""
    state = seed

    def next_float():
        nonlocal state
        state = (state * 1103515245 + 12345) % 2147483648
        return state / 2147483648
    return next_float


# ── 5 · risograph ────────────────────────────────────────────────────────────
# Three inks printed one over the other, each slightly off register, their
# overlaps darkening; the shading in halftone dots, as a riso press lays them.
def style_riso():
    ink = lambda body, dx, dy, col: (f'<g style="mix-blend-mode: multiply" transform="translate({dx} {dy})" fill="{col}">{body}</g>')
    sea_band = lambda y, amp, length, ph: f'<path d="{H1.wave(y, amp, length, ph)}"/>'
    blue = (f'{sea_band(HORIZON, 5, 170, 0)}'
            f'<path d="M20 {HORIZON} Q78 {HORIZON - 44} 136 {HORIZON}z"/>'
            f'<path d="M236 {HORIZON} Q300 {HORIZON - 52} 360 {HORIZON}z"/>')
    gold = (f'<circle cx="268" cy="74" r="34"/>'
            f'<rect x="0" y="0" width="{W}" height="96" opacity="0.5"/>')
    coral = (f'<g transform="translate(100 200)"><path d="M0 -50 L28 -4 H0Z"/><path d="M-2 -46 L-24 -6 H-2Z" opacity="0.5"/>'
             f'<path d="M-32 0 H34 L26 16 H-24Z"/></g>')
    dots = ''.join(f'<rect y="{y}" width="{W}" height="{h}" fill="url(#riso-dots)" opacity="{op}"/>'
                   for y, h, op in ((HORIZON + 28, 40, 0.5), (HORIZON + 78, 44, 0.65), (HORIZON + 128, H - HORIZON - 128, 0.8)))
    birds = ''.join(f'<path d="M{x} {y} q7 -6 14 0 q7 -6 14 0" fill="none" stroke="#2B4257" stroke-width="2.4" stroke-linecap="round" opacity="0.75"/>'
                    for x, y in ((122, 56), (148, 42), (170, 62)))
    return (f'<rect width="{W}" height="{H}" fill="#FBF4E6"/>'
            + ink(gold, -2, -1, '#F7C948') + ink(blue, 0, 0, '#2F7FD6') + ink(coral, 2, 1, '#F2614B')
            + f'<g style="mix-blend-mode: multiply" fill="#2F7FD6">{dots}</g>'
            + f'<rect width="{W}" height="{H}" fill="url(#riso-grain)" opacity="0.5" style="mix-blend-mode: multiply"/>' + birds)


# ── 6 · mosaic ───────────────────────────────────────────────────────────────
# Small tiles with the grout showing between them, as a mosaic floor or a
# window of glass: one colour per area, each tile a shade off its neighbour.
def style_mosaic():
    nxt = rnd(7)
    o = [f'<rect width="{W}" height="{H}" fill="#20394F"/>']
    T = 13

    def shade(col, k):
        r, g, b = (int(col[i:i + 2], 16) for i in (1, 3, 5))
        f = 0.88 + 0.24 * k
        return '#%02X%02X%02X' % tuple(min(255, int(c * f)) for c in (r, g, b))

    for row in range(0, H, T):
        for col in range(0, W, T):
            cx, cy = col + T / 2, row + T / 2
            if cy < 92: base = SKY[0]
            elif cy < HORIZON: base = SKY[2]
            elif cy < HORIZON + 44: base = SEA_FAR[0]
            elif cy < HORIZON + 92: base = WAVES[1]
            else: base = WAVES[3]
            # the sun, the islands and the boat take their tiles over the ground
            if (cx - 268) ** 2 + (cy - 74) ** 2 < 34 ** 2: base = SUN if (cx - 268) ** 2 + (cy - 74) ** 2 > 20 ** 2 else SUN_HI
            if cy < HORIZON and cy > HORIZON - 46 and 20 < cx < 136 and (cy - HORIZON) * -1 < 44 * (1 - abs(cx - 78) / 58): base = ISLAND['left']
            if cy < HORIZON and 236 < cx < 360 and (cy - HORIZON) * -1 < 52 * (1 - abs(cx - 298) / 62): base = ISLAND['big']
            if 70 < cx < 134 and HORIZON + 4 < cy < HORIZON + 66:
                if cy < HORIZON + 50 and abs(cx - 104) < (cy - HORIZON) * 0.5: base = BOAT['sail']
                elif cy >= HORIZON + 50: base = BOAT['hull']
            o.append(f'<rect x="{col + 1}" y="{row + 1}" width="{T - 2}" height="{T - 2}" rx="2.5" fill="{shade(base, nxt())}"/>')
    return ''.join(o)


# ── 7 · woodblock ────────────────────────────────────────────────────────────
# A printed block: few flat colours, heavy outlines, the sea in curling waves
# with white claws of foam, the sun a plain disc behind them.
def style_wood():
    line = '#15314E'
    o = [f'<rect width="{W}" height="{H}" fill="#F2E7D0"/>',
         f'<circle cx="266" cy="76" r="40" fill="#E8674B"/>',
         f'<circle cx="266" cy="76" r="40" fill="none" stroke="{line}" stroke-width="3"/>']
    # the far shore, one cut shape with its outline
    o.append(f'<path d="M0 {HORIZON} Q60 {HORIZON - 40} 120 {HORIZON - 12} Q190 {HORIZON - 44} 260 {HORIZON - 16} Q320 {HORIZON - 36} {W} {HORIZON}z" fill="{ISLAND["big"]}" stroke="{line}" stroke-width="3" stroke-linejoin="round"/>')
    # three curling waves, each a crest with claws of foam
    def curl(x, y, s, col):
        return (f'<g transform="translate({x} {y}) scale({s})">'
                f'<path d="M-90 40 C-60 -10 -10 -30 26 -6 C44 6 52 22 46 40z" fill="{col}" stroke="{line}" stroke-width="3" stroke-linejoin="round"/>'
                f'<path d="M-6 -12 c10 -8 22 -6 28 2 c-10 -2 -18 0 -24 6z" fill="#FFFFFF" stroke="{line}" stroke-width="2.4" stroke-linejoin="round"/>'
                f'<circle cx="34" cy="-4" r="3.4" fill="#FFFFFF" stroke="{line}" stroke-width="2"/>'
                f'<circle cx="22" cy="-14" r="2.6" fill="#FFFFFF" stroke="{line}" stroke-width="1.8"/></g>')
    o.append(f'<rect y="{HORIZON}" width="{W}" height="{H - HORIZON}" fill="{SEA_FAR[0]}"/>')
    o.append(curl(120, HORIZON + 36, 1.0, WAVES[1]))
    o.append(curl(300, HORIZON + 74, 1.2, WAVES[2]))
    o.append(curl(90, HORIZON + 122, 1.5, WAVES[3]))
    o.append(f'<g transform="translate(236 {HORIZON + 30})"><path d="M0 -44 L24 -4 H0Z" fill="#F7F1E2" stroke="{line}" stroke-width="3" stroke-linejoin="round"/>'
             f'<path d="M-2 -40 L-20 -4 H-2Z" fill="#E8674B" stroke="{line}" stroke-width="3" stroke-linejoin="round"/>'
             f'<path d="M-28 0 H30 L22 14 H-20Z" fill="{line}" stroke="{line}" stroke-width="3" stroke-linejoin="round"/></g>')
    for x, y in ((118, 52), (146, 40)):
        o.append(f'<path d="M{x} {y} q8 -7 16 0 q8 -7 16 0" fill="none" stroke="{line}" stroke-width="2.6" stroke-linecap="round"/>')
    return ''.join(o)


# ── 8 · stitched felt ────────────────────────────────────────────────────────
# Pieces of felt laid on cloth, each sewn down with a running stitch; the
# waves rows of stitching, the sun's rays long stitches.
def style_felt():
    st = lambda d, col, w=2.2: f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round" stroke-dasharray="5 5"/>'
    o = [f'<rect width="{W}" height="{H}" fill="#EFE3CE"/>',
         f'<rect width="{W}" height="{H}" fill="url(#felt-weave)" opacity="0.5"/>']
    o.append(f'<g filter="url(#felt-lift)"><circle cx="268" cy="74" r="34" fill="{SUN}"/></g>')
    o.append(st('M268 74 m-26 0 a26 26 0 1 0 52 0 a26 26 0 1 0 -52 0', '#E8B65A'))
    for a in range(0, 360, 45):
        x1, y1 = 268 + 42 * math.cos(math.radians(a)), 74 + 42 * math.sin(math.radians(a))
        x2, y2 = 268 + 52 * math.cos(math.radians(a)), 74 + 52 * math.sin(math.radians(a))
        o.append(st(f'M{x1:.0f} {y1:.0f} L{x2:.0f} {y2:.0f}', '#E8B65A', 2.6))
    for d, col, edge in ((f'M18 {HORIZON} Q78 {HORIZON - 46} 138 {HORIZON}z', ISLAND['left'], '#6FA98A'),
                         (f'M232 {HORIZON} Q300 {HORIZON - 54} 362 {HORIZON}z', ISLAND['big'], '#5E9B7E')):
        o.append(f'<g filter="url(#felt-lift)"><path d="{d}" fill="{col}"/></g>' + st(d, edge))
    o.append(f'<g filter="url(#felt-lift)"><path d="{H1.wave(HORIZON, 5, 170, 0)}" fill="{SEA_FAR[0]}"/></g>')
    for i, (y, amp, length, ph, col) in enumerate(zip((HORIZON + 34, HORIZON + 74, HORIZON + 114, HORIZON + 154),
                                                      (6, 7, 8, 9), (170, 200, 230, 260), (0, 1.1, 2.2, 3.3),
                                                      ('#BFE6F7', '#9FD8F2', '#86CCEE', '#6FC0EA'))):
        pts = ' L'.join(f'{x} {y + amp * math.sin(2 * math.pi * (x / length) + ph):.1f}' for x in range(0, W + 1, 8))
        o.append(st('M' + pts, col, 3))
    o.append(f'<g filter="url(#felt-lift)" transform="translate(104 206)">'
             f'<path d="M0 -50 L28 -4 H0Z" fill="{BOAT["sail"]}"/><path d="M-2 -46 L-24 -6 H-2Z" fill="#FBF7EE"/>'
             f'<path d="M-32 0 H34 L26 16 H-24Z" fill="{BOAT["hull"]}"/></g>'
             + st('M104 156 L132 202 H104Z', '#6E5CD8', 2) + st('M102 160 L82 200 H102Z', '#C9BFAC', 2))
    for x, y in ((130, 54), (156, 42)):
        o.append(st(f'M{x} {y} q8 -7 16 0 q8 -7 16 0', '#8C98AC', 2))
    return ''.join(o)


DEFS2 = f'''<defs>
<pattern id="riso-dots" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.7" fill="#2F7FD6"/></pattern>
<filter id="riso-grain-f"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.9 -0.42"/></filter>
<pattern id="riso-grain" width="{W}" height="{H}" patternUnits="userSpaceOnUse"><rect width="{W}" height="{H}" fill="#2F7FD6" filter="url(#riso-grain-f)"/></pattern>
<pattern id="felt-weave" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 4 h8 M4 0 v8" stroke="#D8C8AE" stroke-width="1.4"/></pattern>
<filter id="felt-lift" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2" stdDeviation="1.6" flood-color="#6B5A3E" flood-opacity="0.35"/></filter>
</defs>'''

STYLES = [('riso', 'طباعة ريزو', 'Risograph — three inks off register, halftone shading', style_riso),
          ('mosaic', 'فسيفساء', 'Mosaic — small tiles with the grout showing between them', style_mosaic),
          ('wood', 'حفر خشبي', 'Woodblock — few flat colours, heavy outlines, curling waves', style_wood),
          ('felt', 'لبّاد مخيط', 'Stitched felt — pieces sewn on cloth, waves as rows of stitching', style_felt)]

if __name__ == '__main__':
    H1.DEFS = DEFS2          # the frame draws with this round's filters and patterns
    root = sys.argv[1] if len(sys.argv) > 1 else None
    if root:
        P = f'{root}/project'
        os.makedirs(P, exist_ok=True)
        for i, (_, ar, _, draw) in enumerate(STYLES):
            open(f'{P}/SailorHeroStyle{i + 5}.dc.html', 'w').write(H1.board(f'البحّار · ترويسة {ar}', H1.home(draw), H - H1.CARD_OVER + 190))
        print(f'boards → {P}')
    cards = ''.join(f'<section><h2>{ar}</h2><p>{en}</p>{H1.home(draw)}</section>' for _, ar, en, draw in STYLES)
    open(f'{OUT}/preview-styles2.html', 'w').write(
        '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>ترويسة البحّار ٢</title>'
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600&display=swap">'
        "<style>body{margin:0;padding:24px;background:#E7E9F1;font-family:'Readex Pro',system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start}"
        'section{width:390px}h2{font-size:17px;margin:0 0 2px}p{margin:0 0 10px;font-size:12.5px;color:#5B6072}</style>'
        f'</head><body>{cards}</body></html>')
    print(f'preview → {OUT}/preview-styles2.html')
