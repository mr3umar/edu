"""Home's welcome scene in «البحّار», drawn in the style of the user's reference (tmp/image copy.png): the sea as
overlapping paper ribbons, each a long smooth S with its own soft gradient and a shadow on the one below, over a
pastel sky with a low sun and flat rounded clouds. Sailor's own pieces are kept — the sun's light on the water,
the far island, the boat — so it is the app's scene in that style, not the reference redrawn.
Usage: python3 gen_hero_ribbons.py   (writes preview-ribbons.html beside it)"""
import math, os

OUT = os.path.dirname(os.path.abspath(__file__))
U, HEIGHT = 362, 300          # the scene's box, as core's (the week card overlaps its foot by 86)

# Day: the reference's ramp — periwinkle far, through blue and teal, to mint in front.
DAY = dict(
    sky=['#BFE6EF', '#EBD9E4', '#F8D9CE', '#FBE7D4'],
    sun='#FFF4D8', sunGlow='#FFE6B8', cloud='#F7DCDF', cloudHi='#FDEFF0',
    ribbons=['#A9B8E4', '#8FA8DE', '#6F93D6', '#4F8FCB', '#3D96C4', '#36A6BE', '#39B6B6', '#4FC6B5', '#79D7BE', '#A9E6CE'],
    light='#FFF0CF', island='#8FB6D8', boat=dict(sail='#FFFFFF', sailHi='#E9F2FF', hull='#F2866B', mast='#8A5A2B'),
    ink='#12141C', sub='#3C4A5E', pill='#FFFFFF', page='#F4F5FB', card='#FBEBD2', cardInk='#4A3B22', cardSub='#7A6540',
    night=False)
# Night: the same build, the night's colours (core's SCENE_NIGHT hues).
NIGHT = dict(
    sky=['#0B1226', '#152043', '#243A63', '#33507E'],
    sun='#E7ECF6', sunGlow='#A9BEE6', cloud='#243A63', cloudHi='#2E4874',
    ribbons=['#2B4A74', '#27456E', '#223E66', '#1E3A60', '#1B3758', '#183352', '#16304C', '#132B46', '#112740', '#0E2239'],
    light='#D9E4F7', island='#20405F', boat=dict(sail='#E9EEFA', sailHi='#C9D6F0', hull='#C8664F', mast='#8A5A2B'),
    ink='#EEF1FA', sub='#AEBBD4', pill='rgba(255,255,255,0.14)', page='#0F1A2E', card='#1E2A48', cardInk='#EEF1FA', cardSub='#9FB0CE',
    night=True)

HORIZON = 132


def mix(a, b, t):
    pa, pb = [int(a[i:i + 2], 16) for i in (1, 3, 5)], [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return '#%02X%02X%02X' % tuple(round(x + (y - x) * t) for x, y in zip(pa, pb))


def crest(y, amp, freq, phase, lift=0.0):
    """One ribbon's top edge: a long smooth S across the width, sampled and rounded."""
    pts = []
    x = -24
    while x <= U + 24:
        t = x / U
        v = (math.sin(2 * math.pi * (freq * t + phase)) + 0.45 * math.sin(2 * math.pi * (freq * 1.7 * t + phase * 2.3))) / 1.45
        pts.append((x, y + amp * v - lift))
        x += 14
    d = f'M{pts[0][0]:.0f} {pts[0][1]:.1f}'
    for i in range(1, len(pts) - 1):
        (x0, y0), (x1, y1) = pts[i], pts[i + 1]
        d += f' Q{x0:.0f} {y0:.1f} {(x0 + x1) / 2:.0f} {(y0 + y1) / 2:.1f}'
    d += f' L{pts[-1][0]:.0f} {pts[-1][1]:.1f}'
    return d


def ribbon(i, y, amp, freq, phase, col, p, idp):
    """A sheet of paper laid over the one behind: its gradient, its shadow, and a lighter band along its edge."""
    top = crest(y, amp, freq, phase)
    body = f'{top} L{U + 24} {HEIGHT + 10} L-24 {HEIGHT + 10}Z'
    deep = mix(col, '#0B1F3A' if not p['night'] else '#05101F', 0.3)
    pale = mix(col, '#FFFFFF' if not p['night'] else '#8FA8CE', 0.3)
    o = [f'<defs><linearGradient id="r{idp}{i}" x1="0" y1="0" x2="0.15" y2="1">'
         f'<stop offset="0" stop-color="{pale}"/><stop offset="0.35" stop-color="{col}"/><stop offset="1" stop-color="{deep}"/></linearGradient>'
         f'<clipPath id="c{idp}{i}"><path d="{body}"/></clipPath></defs>']
    # the shadow the sheet casts on the sea behind it
    o.append(f'<path d="{body}" fill="#0A2238" opacity="{0.2 if not p["night"] else 0.34}" filter="url(#blur{idp})" transform="translate(0 -3)"/>')
    o.append(f'<path d="{body}" fill="url(#r{idp}{i})"/>')
    # a lighter band just under the edge, as the reference's folded paper
    o.append(f'<g clip-path="url(#c{idp}{i})"><path d="{crest(y + 7 + i * 0.4, amp * 0.94, freq, phase)} L{U + 24} {HEIGHT + 10} L-24 {HEIGHT + 10}Z" '
             f'fill="{pale}" opacity="{0.28 if not p["night"] else 0.16}"/></g>')
    return ''.join(o)


def clouds(p, idp):
    """Flat rounded clouds: bumps on a straight base, the bumps on the sunward side a shade lighter."""
    def puff(cx, cy, s, flip=1):
        # the bumps, biggest in the middle, and a flat foot under them
        lumps = ((-30, 2, 13), (-12, -8, 18), (10, -4, 15), (28, 4, 11))
        body = ''.join(f'<circle cx="{x*flip}" cy="{y}" r="{r}"/>' for x, y, r in lumps)
        # one light shape over the top bumps, not two discs, so it reads as light on the cloud
        hi = f'<ellipse cx="{-4*flip}" cy="-8" rx="22" ry="9"/>'
        return (f'<g transform="translate({cx} {cy}) scale({s})">'
                f'<g fill="{p["cloud"]}">{body}<rect x="{-42*flip if flip>0 else -42}" y="2" width="84" height="12" rx="6"/></g>'
                f'<g fill="{p["cloudHi"]}" opacity="0.75">{hi}</g></g>')
    streak = lambda x, y, w, t: (f'<path d="M{x} {y} Q{x + w/2} {y - t} {x + w} {y} Q{x + w/2} {y + t} {x} {y}Z" '
                                 f'fill="{p["cloud"]}" opacity="0.5"/>')
    return (puff(292, 84, 1.0) + puff(44, 104, 0.74, -1) + puff(178, 60, 0.52)
            + streak(222, 116, 64, 3) + streak(298, 126, 44, 2.4) + streak(78, 124, 38, 2.2))


def scene(p, idp, boat=True):
    sx = U * 0.45
    o = [f'<defs>'
         f'<linearGradient id="sky{idp}" x1="0" y1="0" x2="0" y2="1">'
         + ''.join(f'<stop offset="{k/(len(p["sky"])-1):.2f}" stop-color="{c}"/>' for k, c in enumerate(p['sky']))
         + f'</linearGradient>'
         f'<radialGradient id="glow{idp}"><stop offset="0" stop-color="{p["sunGlow"]}" stop-opacity="{0.95 if not p["night"] else 0.5}"/>'
         f'<stop offset="1" stop-color="{p["sunGlow"]}" stop-opacity="0"/></radialGradient>'
         f'<linearGradient id="beam{idp}" x1="0" y1="0" x2="0" y2="1">'
         f'<stop offset="0" stop-color="{p["light"]}" stop-opacity="{0.8 if not p["night"] else 0.45}"/>'
         f'<stop offset="1" stop-color="{p["light"]}" stop-opacity="0"/></linearGradient>'
         f'<filter id="blur{idp}" x="-20%" y="-30%" width="140%" height="170%"><feGaussianBlur stdDeviation="4"/></filter>'
         f'<filter id="soft{idp}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>'
         f'</defs>',
         f'<rect width="{U}" height="{HEIGHT}" fill="url(#sky{idp})"/>']
    if p['night']:
        o += [f'<circle cx="{x}" cy="{y}" r="{r}" fill="#FFFFFF" opacity="{op}"/>' for x, y, r, op in
              ((34, 30, 1.4, 0.8), (88, 56, 1.1, 0.6), (140, 26, 1.6, 0.9), (196, 48, 1.2, 0.7),
               (248, 24, 1.3, 0.8), (312, 52, 1.5, 0.85), (340, 20, 1.1, 0.6), (64, 84, 1.0, 0.5))]
    # the sun low on the horizon, its glow bleeding into the sky
    o.append(f'<circle cx="{sx:.0f}" cy="{HORIZON - 4}" r="74" fill="url(#glow{idp})"/>')
    o.append(f'<circle cx="{sx:.0f}" cy="{HORIZON - 4}" r="34" fill="{p["sun"]}" filter="url(#soft{idp})" opacity="0.9"/>')
    o.append(f'<circle cx="{sx:.0f}" cy="{HORIZON - 4}" r="26" fill="{p["sun"]}"/>')
    o.append(clouds(p, idp))
    # the far water and the island sitting in the haze on it
    o.append(f'<rect y="{HORIZON}" width="{U}" height="{HEIGHT - HORIZON}" fill="{mix(p["ribbons"][0], p["sky"][2], 0.45)}"/>')
    o.append(f'<path d="M{U*0.78:.0f} {HORIZON} q16 -17 34 -9 q12 -12 26 9z" fill="{p["island"]}" opacity="0.85"/>')
    o.append(f'<path d="M{U*0.1:.0f} {HORIZON} q12 -10 24 -4 q9 -6 16 4z" fill="{p["island"]}" opacity="0.6"/>')
    # the sun's light on the far water, before the ribbons cover it
    o.append(f'<path d="M{sx-16:.0f} {HORIZON} L{sx+16:.0f} {HORIZON} L{sx+60:.0f} {HEIGHT} L{sx-60:.0f} {HEIGHT}z" fill="url(#beam{idp})" filter="url(#soft{idp})"/>')
    # the ribbons: flat and close together far off, taller and more open as they come forward
    rows = [(138, 5, 1.5, 0.10), (146, 7, 1.4, 0.55), (155, 9, 1.3, 0.92), (165, 12, 1.25, 0.30),
            (177, 15, 1.15, 0.72), (191, 18, 1.05, 0.12), (207, 22, 0.95, 0.60), (226, 26, 0.85, 0.22),
            (248, 30, 0.75, 0.68), (272, 34, 0.65, 0.40)]
    for i, (y, amp, freq, phase) in enumerate(rows):
        o.append(ribbon(i, y, amp, freq, phase, p['ribbons'][i], p, idp))
        if boat and i == 4:
            b = p['boat']
            by = y + amp * math.sin(2 * math.pi * (freq * 0.26 + phase)) - 2
            o.append(f'<g transform="translate({U*0.26:.0f} {by:.0f})">'
                     f'<path d="M14 -34 V2" stroke="{b["mast"]}" stroke-width="2.2" stroke-linecap="round"/>'
                     f'<path d="M16 -32 V-2 H38 Q33 -16 16 -32z" fill="{b["sail"]}"/>'
                     f'<path d="M12 -28 V-2 H0 Q4 -14 12 -28z" fill="{b["sailHi"]}"/>'
                     f'<path d="M-4 0 H40 L33 11 H3z" fill="{b["hull"]}"/></g>')
    return ''.join(o)


def frame(px, p, idp, card_right=False, boat=True):
    over = 86
    card = 'inset-inline-start: auto; inset-inline-end: 24px; width: 420px' if card_right else 'inset-inline: 18px'
    h = round(HEIGHT * (px / 390)) if card_right else HEIGHT
    return (f'<div style="position: relative; width: {px}px; max-width: 100%; height: {h - over + 150}px; overflow: hidden; '
            f'border-radius: 28px; background: {p["page"]}">'
            f'<div style="position: absolute; inset-inline: 0; top: 0; height: {h}px">'
            f'<svg viewBox="0 0 {U} {HEIGHT}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style="display: block">{scene(p, idp, boat)}</svg></div>'
            f'<div style="position: relative; display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 20px 20px 0">'
            f'<span style="display: flex; flex-direction: column; gap: 10px">'
            f'<span style="display: flex; flex-direction: column"><span style="font-size: 15px; color: {p["sub"]}">أهلاً بك</span>'
            f'<span style="font-size: 28px; font-weight: 600; line-height: 1.25; color: {p["ink"]}">عمر</span></span>'
            f'<span style="align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 12px; '
            f'border-radius: 999px; background: {p["pill"]}; font-size: 16px; font-weight: 600; color: {p["ink"]}">136 💎</span></span>'
            f'<span style="width: 48px; height: 48px; border-radius: 999px; background: #1D77B2; color: #FFFFFF; display: inline-flex; '
            f'align-items: center; justify-content: center; font-size: 18px; font-weight: 600; box-shadow: 0 0 0 3px {p["card"]}">ع</span></div>'
            f'<div style="position: absolute; {card}; top: {h - over}px; border-radius: 24px; background: {p["card"]}; padding: 14px 16px; '
            f'box-shadow: 0 10px 28px -14px rgba(18,20,28,0.3)">'
            f'<span style="display: block; font-size: 17px; font-weight: 600; color: {p["cardInk"]}">أيام التعلّم هذا الأسبوع</span>'
            f'<span style="display: block; padding-top: 4px; font-size: 13px; color: {p["cardSub"]}">يوم واحد · استمر، بقي يومان لهدف الأسبوع</span>'
            f'<span style="display: flex; gap: 10px; padding-top: 10px">'
            + ''.join(f'<span style="font-size: 20px; color: {"#F0B429" if i == 0 else ("#33406A" if p["night"] else "#E6D5B4")}">★</span>' for i in range(7))
            + '</span></div></div>')


VIEWS = [('عرض كامل · نهار', 1180, DAY, 'wd', True, True),
         ('هاتف · نهار', 390, DAY, 'pd', False, True),
         ('هاتف · نهار، بلا قارب', 390, DAY, 'pb', False, False),
         ('عرض كامل · ليل', 1180, NIGHT, 'wn', True, True),
         ('هاتف · ليل', 390, NIGHT, 'pn', False, True)]

if __name__ == '__main__':
    rows = ''.join(f'<section><h2>{ar}</h2>{frame(px, p, idp, right, boat)}</section>' for ar, px, p, idp, right, boat in VIEWS)
    open(f'{OUT}/preview-ribbons.html', 'w').write(
        '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>ترويسة البحّار · شرائط</title>'
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600&display=swap">'
        "<style>body{margin:0;padding:24px;background:#E7E9F1;font-family:'Readex Pro',system-ui,sans-serif;display:flex;flex-direction:column;gap:24px}"
        'h2{font-size:18px;margin:0 0 10px}</style></head><body>' + rows + '</body></html>')
    print(f'preview → {OUT}/preview-ribbons.html')
