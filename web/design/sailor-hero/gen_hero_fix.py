"""Home's welcome scene in «البحّار», redrawn for wide screens. The built one keeps phone-sized pieces and shows
more world as the screen grows (core's lib/sailorScene), so on a desktop the boat and the islands are specks with
a thousand pixels of empty sea between them, the horizon a dead straight line, and the sun's light a column of
stray dashes. Same drawing language, three ways out: scale the world, shorten the band, or compose for width.
Usage: python3 gen_hero_fix.py   (writes preview-fix.html beside it)"""
import math, os

OUT = os.path.dirname(os.path.abspath(__file__))
SKY = ['#FFF1DA', '#E4F1FA', '#CBE9F7']
SUN, SUN_HI, GLOW = '#FFD27A', '#FFE6AE', '#FFE2A6'
SEA_FAR = ['#7FCFF0', '#4DB4E6']
WAVES = ['#5DBDE9', '#45ACE0', '#3A9FD8', '#2E9BDA']
ISLAND = dict(big='#81C19A', small='#98CFAD', left='#A8D6BA', sand='#E8D497')
BOAT = dict(mast='#8A5A2B', sail='#8E78FF', sailHi='#A996FF', jib='#FFFFFF', hull='#FF8A6B', hullSh='#E86E52')
BIRD = '#7D8AA0'


def wave_band(y, amp, length, phase, bottom, units):
    pts = []
    x = -10
    while x <= units + 10:
        pts.append(f'{x} {y + amp * math.sin(2 * math.pi * (x / length) + phase):.1f}')
        x += 12
    return 'M' + ' L'.join(pts) + f' L{units + 10} {bottom} L-10 {bottom}Z'


def boat(x, y, s=1.0):
    return (f'<g transform="translate({x} {y}) scale({s})">'
            f'<path d="M16 2 V17 H5 Z" fill="{BOAT["sail"]}"/><path d="M18 5 V17 H25 Z" fill="{BOAT["sailHi"]}" opacity="0.92"/>'
            f'<path d="M15 2 V18" stroke="{BOAT["mast"]}" stroke-width="1.6"/>'
            f'<path d="M2 18 H28 L24 24 H7 Z" fill="{BOAT["hull"]}"/><path d="M15 18 H28 L24 24 H15z" fill="{BOAT["hullSh"]}"/></g>')


def island(cx, base, w, h, col, sand=True):
    o = f'<path d="M{cx - w/2} {base} Q{cx - w*0.18} {base - h} {cx} {base - h*0.82} Q{cx + w*0.26} {base - h*1.06} {cx + w/2} {base}z" fill="{col}"/>'
    if sand:
        o += f'<rect x="{cx - w/2 - 3}" y="{base - 2.5}" width="{w + 6}" height="5" rx="2.5" fill="{ISLAND["sand"]}"/>'
    return o


def palm(x, base, s=1.0):
    return (f'<g transform="translate({x} {base}) scale({s})"><path d="M0 0 C0 -10 2 -18 4 -24" stroke="#8A5A2B" stroke-width="3" fill="none" stroke-linecap="round"/>'
            f'<ellipse cx="-7" cy="-26" rx="10" ry="4" fill="#3FA35A" transform="rotate(-18 -7 -26)"/>'
            f'<ellipse cx="14" cy="-26" rx="10" ry="4" fill="#59BA70" transform="rotate(16 14 -26)"/>'
            f'<ellipse cx="4" cy="-31" rx="8" ry="4" fill="#69C77A"/></g>')


def birds(x, y, s=1.0):
    return ''.join(f'<path d="M{x + dx} {y + dy} q{5*s} {-4.5*s} {10*s} 0 q{5*s} {-4.5*s} {10*s} 0" fill="none" stroke="{BIRD}" stroke-width="{1.8*s:.1f}" stroke-linecap="round" opacity="0.8"/>'
                   for dx, dy in ((0, 0), (18 * s, -10 * s), (34 * s, 4 * s)))


def scene(units, height, horizon, *, sun, isle, ship, light='column', extra_isle=None, bird_at=None, idp='a'):
    """One scene in Sailor's own language; every piece's size and place is given, so each variant composes its own."""
    o = [f'<defs>'
         f'<linearGradient id="sky{idp}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{SKY[0]}"/>'
         f'<stop offset="0.55" stop-color="{SKY[1]}"/><stop offset="1" stop-color="{SKY[2]}"/></linearGradient>'
         f'<radialGradient id="glow{idp}"><stop offset="0" stop-color="{GLOW}" stop-opacity="0.95"/><stop offset="1" stop-color="{GLOW}" stop-opacity="0"/></radialGradient>'
         f'<linearGradient id="beam{idp}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{SUN_HI}" stop-opacity="0.75"/><stop offset="1" stop-color="{SUN_HI}" stop-opacity="0"/></linearGradient>'
         f'<filter id="soft{idp}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="{max(3, units/90):.1f}"/></filter>'
         f'</defs>',
         f'<rect width="{units}" height="{height}" fill="url(#sky{idp})"/>']
    sx, sy, sr = sun
    o.append(f'<circle cx="{sx}" cy="{sy}" r="{sr*3.1:.0f}" fill="url(#glow{idp})"/>')
    o.append(f'<circle cx="{sx}" cy="{sy}" r="{sr}" fill="{SUN}"/><circle cx="{sx - sr*0.3:.0f}" cy="{sy - sr*0.3:.0f}" r="{sr*0.34:.0f}" fill="{SUN_HI}" opacity="0.85"/>')
    if bird_at:
        o.append(birds(*bird_at))
    # the far haze, so the horizon isn't one hard line edge to edge
    o.append(f'<rect y="{horizon - 10}" width="{units}" height="20" fill="#CFEAF7" opacity="0.7" filter="url(#soft{idp})"/>')
    if extra_isle:
        o.append(island(*extra_isle, ISLAND['small']))
    cx, base, iw, ih = isle
    o.append(island(cx, base, iw, ih, ISLAND['big']))
    if iw > 150:
        o.append(palm(cx + iw * 0.12, base - ih * 0.62, iw / 260))
        o.append(palm(cx - iw * 0.16, base - ih * 0.5, iw / 320))
    o.append(f'<rect y="{horizon}" width="{units}" height="{height - horizon}" fill="{SEA_FAR[0]}"/>')
    # the sun's light on the water: one soft column, not a stack of dashes
    if light == 'column':
        o.append(f'<path d="M{sx - sr*0.5:.0f} {horizon} L{sx + sr*0.5:.0f} {horizon} L{sx + sr*2.6:.0f} {height} L{sx - sr*2.6:.0f} {height}z" fill="url(#beam{idp})" filter="url(#soft{idp})"/>')
    elif light == 'dashes':   # what is built today, for the comparison board
        o.append(''.join(f'<rect x="{sx - (6 + i*4)}" y="{horizon + 8 + i*16}" width="{(6 + i*4)*2}" height="3" rx="1.5" fill="{SUN_HI}" opacity="0.85"/>' for i in range(6)))
    bands = ((0.12, 6, 0.55), (0.34, 8, 0.78), (0.58, 10, 1.0), (0.82, 12, 1.0))
    for i, (at, amp, op) in enumerate(bands):
        y = horizon + (height - horizon) * at
        o.append(f'<path d="{wave_band(y, amp * units / 390, units * (0.42 + i * 0.1), i * 1.3, height, units)}" fill="{WAVES[i]}" opacity="{op}"/>')
    bx, by, bs = ship
    o.append(boat(bx, by, bs))
    return ''.join(o)


# ── the three ways out, each with its own layout at a width ──────────────────
def built(units, height):
    """What is built today: phone-sized pieces, more world as the screen grows."""
    horizon = height * 0.5
    return scene(units, height, horizon, sun=(units * 0.52, height * 0.33, 22), isle=(units * 0.88, horizon, 70, 20),
                 extra_isle=(units * 0.99, horizon, 48, 14), ship=(units * 0.08, horizon + 14, 1.1),
                 light='dashes', bird_at=(units * 0.3, height * 0.2, 1), idp='built')


def scaled(units, height):
    """1 · The world scales with the screen: the same picture, drawn bigger, not spread thinner."""
    horizon = height * 0.46
    return scene(units, height, horizon, sun=(units * 0.6, height * 0.26, height * 0.13),
                 isle=(units * 0.86, horizon, units * 0.3, height * 0.17),
                 ship=(units * 0.16, horizon + height * 0.07, height / 150),
                 bird_at=(units * 0.36, height * 0.16, height / 180), idp='scaled')


def strip(units, height):
    """2 · A shorter band on a wide screen: pieces keep their size, the emptiness above and below is cut away."""
    horizon = height * 0.42
    return scene(units, height, horizon, sun=(units * 0.66, height * 0.3, 26),
                 isle=(units * 0.88, horizon, 180, 42), extra_isle=(units * 0.07, horizon, 90, 22),
                 ship=(units * 0.3, horizon + height * 0.22, 1.5),
                 bird_at=(units * 0.46, height * 0.2, 1.1), idp='strip')


def anchored(units, height):
    """3 · Composed for the width: one big island anchoring the greeting's side, the boat sailing towards it."""
    horizon = height * 0.44
    return scene(units, height, horizon, sun=(units * 0.46, height * 0.26, height * 0.11),
                 isle=(units * 0.84, horizon, units * 0.34, height * 0.26),
                 ship=(units * 0.3, horizon + height * 0.16, height / 130),
                 bird_at=(units * 0.14, height * 0.2, height / 200), idp='anchored')


VARIANTS = [('built', 'المبني الآن', 'What is built today — phone-sized pieces spread over the width', built),
            ('scaled', '١ · عالم يكبر', 'The world scales with the screen: the same picture, drawn bigger', scaled),
            ('strip', '٢ · شريط أقصر', 'A shorter band: the pieces keep their size, the emptiness is cut', strip),
            ('anchored', '٣ · تكوين للعرض', 'Composed for the width: one island anchors the greeting’s side', anchored)]
# How tall the scene is at each width (the week card overlaps its foot by 86).
HEIGHT = {'built': (300, 300), 'scaled': (300, 420), 'strip': (300, 210), 'anchored': (300, 360)}


def frame(key, draw, wide):
    """The scene in its place on home: the greeting over it, the week card overlapping its foot."""
    px = 1180 if wide else 390
    h = HEIGHT[key][1 if wide else 0]
    units = round(362 * (px / 390)) if key in ('built', 'strip') else 362
    ratio = '' if key in ('built', 'strip') else ' preserveAspectRatio="xMidYMid slice"'
    over = 86
    card_w = 'inset-inline: 18px' if not wide else 'inset-inline-start: auto; inset-inline-end: 24px; width: 420px'
    return (f'<div style="position: relative; width: {px}px; max-width: 100%; height: {h - over + 150}px; overflow: hidden; '
            f'border-radius: 28px; background: #F4F5FB">'
            f'<div style="position: absolute; inset-inline: 0; top: 0; height: {h}px">'
            f'<svg viewBox="0 0 {units} {HEIGHT[key][1] if wide else 300}" width="100%" height="100%"{ratio} style="display: block">{draw(units, HEIGHT[key][1] if wide else 300)}</svg></div>'
            f'<div style="position: relative; display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 20px 20px 0">'
            f'<span style="display: flex; flex-direction: column; gap: 10px">'
            f'<span style="display: flex; flex-direction: column"><span style="font-size: 15px; color: #3C4A5E">أهلاً بك</span>'
            f'<span style="font-size: 28px; font-weight: 600; line-height: 1.25; color: #12141C">عمر</span></span>'
            f'<span style="align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 12px; border-radius: 999px; background: #FFFFFF; font-size: 16px; font-weight: 600; color: #12141C">136 💎</span></span>'
            f'<span style="width: 48px; height: 48px; border-radius: 999px; background: #1D77B2; color: #FFFFFF; display: inline-flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 600; box-shadow: 0 0 0 3px #FFFFFF">ع</span></div>'
            f'<div style="position: absolute; {card_w}; top: {h - over}px; border-radius: 24px; background: #FBEBD2; padding: 14px 16px; box-shadow: 0 10px 28px -14px rgba(18,20,28,0.3)">'
            f'<span style="display: block; font-size: 17px; font-weight: 600; color: #4A3B22">أيام التعلّم هذا الأسبوع</span>'
            f'<span style="display: block; padding-top: 4px; font-size: 13px; color: #7A6540">يوم واحد · استمر، بقي يومان لهدف الأسبوع</span>'
            f'<span style="display: flex; gap: 10px; padding-top: 10px">' + ''.join(
                f'<span style="font-size: 20px; color: {"#F0B429" if i == 0 else "#E6D5B4"}">★</span>' for i in range(7)) + '</span></div></div>')


if __name__ == '__main__':
    rows = ''.join(
        f'<section><h2>{ar}</h2><p>{en}</p><div class="wide">{frame(key, draw, True)}</div>'
        f'<div class="phone">{frame(key, draw, False)}</div></section>'
        for key, ar, en, draw in VARIANTS)
    open(f'{OUT}/preview-fix.html', 'w').write(
        '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>ترويسة البحّار · التكوين</title>'
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600&display=swap">'
        "<style>body{margin:0;padding:24px;background:#E7E9F1;font-family:'Readex Pro',system-ui,sans-serif;display:flex;flex-direction:column;gap:28px}"
        'section{display:flex;flex-direction:column;gap:10px}h2{font-size:19px;margin:0}p{margin:0;font-size:13px;color:#5B6072}'
        '.phone{width:390px}</style></head><body>' + rows + '</body></html>')
    print(f'preview → {OUT}/preview-fix.html')
