"""Home's welcome scene in «البحّار», drawn in other art styles (the built one is core's lib/sailorScene: a sunrise
sea, a sun with its glow, far islands, four wave bands, the boat, birds — the painted-kit look that may not stay).
Same composition and the same day palette each time, four ways of drawing it: cut paper, line and wash, geometric
flat, soft gradient. Each in its place on home: the greeting over it, the week card overlapping its foot.
Usage: python3 gen_hero_styles.py [canvas root]   (boards into <root>/project when given; always writes preview.html)"""
import math, os, sys

OUT = os.path.dirname(os.path.abspath(__file__))
W, H = 362, 300          # the scene's own box (core's SCENE_HEIGHT)
CARD_OVER = 86           # the week card sits this far up over the scene's foot

# The scene's day colours (core's SCENE_DAY), so only the drawing changes.
SKY = ['#FFF1DA', '#E4F1FA', '#CBE9F7']
SUN, SUN_HI, GLOW = '#FFD27A', '#FFE6AE', '#FFE2A6'
SEA_FAR = ['#7FCFF0', '#4DB4E6']
WAVES = ['#5DBDE9', '#45ACE0', '#3A9FD8', '#2E9BDA']
ISLAND = dict(big='#81C19A', small='#98CFAD', left='#A8D6BA', sand='#E8D497')
BOAT = dict(mast='#8A5A2B', sail='#8E78FF', sailHi='#A996FF', jib='#FFFFFF', hull='#FF8A6B', hullSh='#E86E52')
BIRD = '#7D8AA0'
INK = '#2B4257'
HORIZON = 150            # where the sea starts


def wave(y, amp, length, phase=0.0, step=10):
    """A wavy top edge from the left to the right, then down and back: one filled band."""
    pts = []
    x = 0
    while x <= W:
        pts.append(f'{x} {y + amp * math.sin(2 * math.pi * (x / length) + phase):.1f}')
        x += step
    return 'M' + ' L'.join(pts) + f' L{W} {H} L0 {H}Z'


# ── 1 · cut paper ────────────────────────────────────────────────────────────
def style_paper():
    o = [f'<rect width="{W}" height="{H}" fill="{SKY[1]}"/>',
         f'<path d="M0 0 H{W} V96 Q{W/2} 118 0 96Z" fill="{SKY[0]}"/>']
    o.append(f'<g filter="url(#paperShadow)"><circle cx="268" cy="74" r="40" fill="{SUN_HI}"/>'
             f'<circle cx="262" cy="70" r="31" fill="{SUN}"/></g>')
    # far islands: humps of paper with a sand strip
    for cx, w, h, col in ((74, 86, 30, ISLAND['left']), (150, 64, 22, ISLAND['small']), (300, 96, 34, ISLAND['big'])):
        o.append(f'<g filter="url(#paperShadow)"><path d="M{cx - w/2} {HORIZON} Q{cx} {HORIZON - h * 2} {cx + w/2} {HORIZON}z" fill="{col}"/>'
                 f'<rect x="{cx - w/2 - 4}" y="{HORIZON - 3}" width="{w + 8}" height="6" rx="3" fill="{ISLAND["sand"]}"/></g>')
    # the sea: four sheets of paper, each a little lower, each casting on the one below
    for i, (col, y, amp) in enumerate(zip([SEA_FAR[0]] + WAVES[1:], (HORIZON, 186, 226, 266), (4, 6, 7, 8))):
        o.append(f'<g filter="url(#paperShadow)"><path d="{wave(y, amp, 150 + i * 40, i * 1.3)}" fill="{col}"/></g>')
    # the boat: pieces of paper, the sail torn square at its foot
    o.append(f'<g filter="url(#paperShadow)" transform="translate(96 196)">'
             f'<path d="M0 -46 L26 -4 H0Z" fill="{BOAT["sail"]}"/><path d="M0 -46 L10 -20 H0Z" fill="{BOAT["sailHi"]}"/>'
             f'<path d="M-2 -44 L-22 -6 H-2Z" fill="{BOAT["jib"]}"/>'
             f'<path d="M-30 0 H32 L24 16 H-22Z" fill="{BOAT["hull"]}"/><path d="M4 0 H32 L24 16 H4Z" fill="{BOAT["hullSh"]}"/></g>')
    for x, y, s in ((112, 60, 1), (136, 46, 0.8), (158, 66, 0.7)):
        o.append(f'<path d="M{x} {y} q{7*s} {-6*s} {14*s} 0 q{7*s} {-6*s} {14*s} 0" fill="none" stroke="{BIRD}" stroke-width="{2.2*s:.1f}" stroke-linecap="round"/>')
    return ''.join(o)


# ── 2 · line and wash ────────────────────────────────────────────────────────
def style_wash():
    ink = lambda d, w=1.8: f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" opacity="0.8"/>'
    o = [f'<rect width="{W}" height="{H}" fill="#FDF6EA"/>']
    # washes first, a little off their lines
    o.append(f'<g filter="url(#washEdge)" opacity="0.85">'
             f'<circle cx="266" cy="72" r="34" fill="{SUN}"/>'
             f'<path d="{wave(HORIZON + 4, 5, 170)}" fill="{SEA_FAR[0]}" opacity="0.75"/>'
             f'<path d="{wave(206, 6, 210, 1.1)}" fill="{WAVES[1]}" opacity="0.7"/>'
             f'<path d="{wave(252, 7, 240, 2.2)}" fill="{WAVES[3]}" opacity="0.65"/>'
             f'<path d="M36 {HORIZON} Q76 {HORIZON - 44} 118 {HORIZON}z" fill="{ISLAND["left"]}"/>'
             f'<path d="M248 {HORIZON} Q302 {HORIZON - 56} 352 {HORIZON}z" fill="{ISLAND["big"]}"/></g>')
    # the lines on top, drawn once, a touch loose
    o.append(ink('M232 72 a34 34 0 1 1 68 0 a34 34 0 1 1 -68 0', 2))
    o.append(ink(f'M34 {HORIZON + 2} Q74 {HORIZON - 42} 120 {HORIZON + 1}'))
    o.append(ink(f'M246 {HORIZON + 2} Q300 {HORIZON - 54} 354 {HORIZON + 1}'))
    for y, length, ph in ((HORIZON + 6, 170, 0), (208, 210, 1.1), (254, 240, 2.2)):
        pts = ' L'.join(f'{x} {y + 5 * math.sin(2 * math.pi * (x / length) + ph):.1f}' for x in range(0, W + 1, 10))
        o.append(ink('M' + pts, 1.6))
    for x, y in ((60, 196), (170, 232), (268, 214), (120, 262)):
        o.append(ink(f'M{x} {y} q7 -6 14 0 M{x + 18} {y + 6} q6 -5 12 0', 1.4))
    o.append(f'<g transform="translate(104 198)">{ink("M0 -48 L28 -4 H0Z", 2)}<path d="M0 -48 L28 -4 H0Z" fill="{BOAT["sail"]}" opacity="0.55"/>'
             f'{ink("M-2 -46 L-24 -6 H-2Z", 2)}<path d="M-2 -46 L-24 -6 H-2Z" fill="#FFFFFF" opacity="0.8"/>'
             f'{ink("M-32 0 H34 L26 16 H-24Z", 2)}<path d="M-32 0 H34 L26 16 H-24Z" fill="{BOAT["hull"]}" opacity="0.7"/></g>')
    for x, y, s in ((120, 58, 1), (146, 44, 0.8), (168, 64, 0.7)):
        o.append(ink(f'M{x} {y} q{7*s} {-6*s} {14*s} 0 q{7*s} {-6*s} {14*s} 0', 1.6))
    return ''.join(o)


# ── 3 · geometric flat ───────────────────────────────────────────────────────
def style_geo():
    o = [f'<rect width="{W}" height="{H}" fill="{SKY[1]}"/>',
         f'<rect width="{W}" height="{HORIZON}" fill="{SKY[0]}"/>']
    # the sun: one circle, rings of its light stepping out from it
    for r, op in ((78, 0.16), (60, 0.22), (44, 0.3)):
        o.append(f'<circle cx="276" cy="66" r="{r}" fill="{GLOW}" opacity="{op}"/>')
    o.append(f'<circle cx="276" cy="66" r="30" fill="{SUN}"/>')
    # islands as half-discs and a triangle
    o.append(f'<path d="M24 {HORIZON} a52 36 0 0 1 104 0z" fill="{ISLAND["left"]}"/>')
    o.append(f'<path d="M196 {HORIZON} L236 {HORIZON - 46} L276 {HORIZON}z" fill="{ISLAND["big"]}"/>')
    o.append(f'<path d="M286 {HORIZON} a34 22 0 0 1 68 0z" fill="{ISLAND["small"]}"/>')
    # the sea: flat stripes, one row of half-circle crests between two of them
    bands = ((HORIZON, 36, SEA_FAR[0]), (HORIZON + 36, 34, WAVES[1]), (HORIZON + 70, 38, WAVES[2]), (HORIZON + 108, H - HORIZON - 108, WAVES[3]))
    for y, h, col in bands:
        o.append(f'<rect y="{y}" width="{W}" height="{h}" fill="{col}"/>')
    crests = ''.join(f'<path d="M{x} {HORIZON + 36} a11 11 0 0 1 22 0z" fill="{SEA_FAR[1]}"/>' for x in range(0, W, 44))
    o.append(crests)
    o.append(f'<g opacity="0.55">' + ''.join(f'<rect x="{x}" y="{HORIZON + 86}" width="26" height="4" rx="2" fill="#FFFFFF"/>' for x in (40, 96, 210, 290)) + '</g>')
    # the boat: a triangle, a half-disc, a straight mast
    o.append(f'<g transform="translate(104 206)"><rect x="-1.5" y="-54" width="3" height="54" fill="{BOAT["mast"]}"/>'
             f'<path d="M2 -52 L30 -6 H2Z" fill="{BOAT["sail"]}"/><path d="M-4 -46 L-26 -6 H-4Z" fill="{BOAT["sailHi"]}"/>'
             f'<path d="M-34 0 a34 14 0 0 0 68 0z" fill="{BOAT["hull"]}"/></g>')
    for x, y in ((126, 54), (150, 40), (172, 60)):
        o.append(f'<path d="M{x} {y} l8 -7 l8 7" fill="none" stroke="{BIRD}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>')
    return ''.join(o)


# ── 4 · soft gradient ────────────────────────────────────────────────────────
def style_soft():
    o = [f'<rect width="{W}" height="{H}" fill="url(#softSky)"/>',
         f'<circle cx="268" cy="78" r="96" fill="url(#softGlow)"/>',
         f'<circle cx="268" cy="78" r="34" fill="url(#softSun)"/>']
    o.append(f'<g filter="url(#softBlur)" opacity="0.9">'
             f'<path d="M20 {HORIZON} Q78 {HORIZON - 42} 136 {HORIZON}z" fill="{ISLAND["left"]}"/>'
             f'<path d="M232 {HORIZON} Q300 {HORIZON - 54} 362 {HORIZON}z" fill="{ISLAND["big"]}"/></g>')
    o.append(f'<rect y="{HORIZON}" width="{W}" height="{H - HORIZON}" fill="url(#softSea)"/>')
    # the sun's light on the water, as a soft column
    o.append(f'<g filter="url(#softBlur)" opacity="0.5">' + ''.join(
        f'<rect x="{268 - (12 + i * 7)}" y="{HORIZON + 6 + i * 22}" width="{(12 + i * 7) * 2}" height="{9 - i}" rx="5" fill="{SUN_HI}"/>' for i in range(6)) + '</g>')
    for i, (y, amp, col, op) in enumerate(zip((HORIZON + 30, HORIZON + 72, HORIZON + 116), (6, 7, 8), WAVES[1:], (0.55, 0.6, 0.75))):
        o.append(f'<path d="{wave(y, amp, 190 + i * 40, i * 1.4)}" fill="{col}" opacity="{op}" filter="url(#softBlur)"/>')
    o.append(f'<g transform="translate(100 200)" filter="url(#softLift)">'
             f'<path d="M0 -50 Q16 -26 28 -4 H0Z" fill="{BOAT["sail"]}"/><path d="M-2 -46 Q-14 -24 -24 -6 H-2Z" fill="#FFFFFF" opacity="0.92"/>'
             f'<path d="M-32 0 Q0 20 32 0 Q24 16 -24 16Z" fill="{BOAT["hull"]}"/></g>')
    for x, y, s in ((128, 52, 1), (152, 40, 0.8), (174, 60, 0.7)):
        o.append(f'<path d="M{x} {y} q{7*s} {-6*s} {14*s} 0 q{7*s} {-6*s} {14*s} 0" fill="none" stroke="{BIRD}" stroke-width="{2*s:.1f}" stroke-linecap="round" opacity="0.7"/>')
    return ''.join(o)


DEFS = f'''<defs>
<filter id="paperShadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="2.4" flood-color="#1B3A52" flood-opacity="0.18"/></filter>
<filter id="washEdge" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="6" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="softBlur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="softLift" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#14497A" flood-opacity="0.25"/></filter>
<linearGradient id="softSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{SKY[0]}"/><stop offset="0.55" stop-color="{SKY[1]}"/><stop offset="1" stop-color="{SKY[2]}"/></linearGradient>
<radialGradient id="softGlow"><stop offset="0" stop-color="{GLOW}" stop-opacity="0.95"/><stop offset="1" stop-color="{GLOW}" stop-opacity="0"/></radialGradient>
<radialGradient id="softSun"><stop offset="0" stop-color="#FFF0C8"/><stop offset="1" stop-color="{SUN}"/></radialGradient>
<linearGradient id="softSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{SEA_FAR[0]}"/><stop offset="1" stop-color="{WAVES[3]}"/></linearGradient>
</defs>'''

STYLES = [('paper', 'ورق مقصوص', 'Cut paper — flat sheets, soft shadows between them', style_paper),
          ('wash', 'خط وألوان', 'Line and wash — ink outlines, colour a little off them', style_wash),
          ('geo', 'هندسي', 'Geometric flat — circles, stripes, triangles, no gradients', style_geo),
          ('soft', 'تدرّج ناعم', 'Soft gradient — no outlines, blurred light and water', style_soft)]


def scene_svg(draw):
    return f'<svg viewBox="0 0 {W} {H}" width="100%" style="display: block">{DEFS}{draw()}</svg>'


def home(draw):
    """The scene where it sits on home: the greeting and the picture over it, the week card over its foot."""
    return (f'<div style="position: relative; height: {H - CARD_OVER + 150}px; overflow: hidden; border-radius: 28px; background: #F4F5FB">'
            f'<div style="position: absolute; inset-inline: 0; top: 0">{scene_svg(draw)}</div>'
            f'<div style="position: relative; display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 20px 16px 0">'
            f'<span style="display: flex; flex-direction: column; gap: 10px">'
            f'<span style="display: flex; flex-direction: column"><span style="font-size: 15px; color: #3C4A5E">أهلاً بك</span>'
            f'<span style="font-size: 28px; font-weight: 600; line-height: 1.25; color: #12141C">عمر</span></span>'
            f'<span style="align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 12px; border-radius: 999px; background: #FFFFFF; font-size: 16px; font-weight: 600; color: #12141C">💎 136</span></span>'
            f'<span style="width: 48px; height: 48px; border-radius: 999px; background: #1D77B2; color: #FFFFFF; display: inline-flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 600; box-shadow: 0 0 0 3px #FFFFFF">ع</span></div>'
            f'<div style="position: absolute; inset-inline: 14px; top: {H - CARD_OVER}px; border-radius: 24px; background: #FFFFFF; padding: 14px; box-shadow: 0 10px 28px -14px rgba(18,20,28,0.3)">'
            f'<span style="display: block; font-size: 17px; font-weight: 600; color: #12141C">أيام التعلّم هذا الأسبوع</span>'
            f'<span style="display: block; padding-top: 4px; font-size: 13px; color: #5B6072">يوم واحد · استمر، بقي يومان لهدف الأسبوع</span></div></div>')


def board(title, inner, h):
    return (f'<!doctype html>\n<html lang="ar" dir="rtl">\n<head>\n<meta charset="utf-8">\n<title>{title}</title>\n'
            f'<script src="./support.js"></script>\n</head>\n<body>\n<x-dc>\n<helmet>\n'
            f'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600&amp;display=swap">\n'
            f'<style>\nbody{{margin:0}}\n</style>\n</helmet>\n'
            f'<div dir="rtl" style="width: 390px; height: {h}px; box-sizing: border-box; background: #F4F5FB; '
            f"font-family: 'Readex Pro', system-ui, sans-serif; color: #12141C; padding: 16px\">{inner}</div>\n</x-dc>\n</body>\n</html>\n")


if __name__ == '__main__':
    root = sys.argv[1] if len(sys.argv) > 1 else None
    if root:
        P = f'{root}/project'
        os.makedirs(P, exist_ok=True)
        for i, (key, ar, _, draw) in enumerate(STYLES):
            open(f'{P}/SailorHeroStyle{i + 1}.dc.html', 'w').write(board(f'البحّار · ترويسة {ar}', home(draw), H - CARD_OVER + 190))
        print(f'boards → {P}')
    cards = ''.join(f'<section><h2>{ar}</h2><p>{en}</p>{home(draw)}</section>' for _, ar, en, draw in STYLES)
    open(f'{OUT}/preview-styles.html', 'w').write(
        '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>ترويسة البحّار</title>'
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600&display=swap">'
        "<style>body{margin:0;padding:24px;background:#E7E9F1;font-family:'Readex Pro',system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start}"
        'section{width:390px}h2{font-size:17px;margin:0 0 2px}p{margin:0 0 10px;font-size:12.5px;color:#5B6072}</style>'
        f'</head><body>{cards}</body></html>')
    print(f'preview → {OUT}/preview-styles.html')
