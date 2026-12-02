"""The sun's light on the water in «البحّار»'s welcome scene. Everything here is the scene as it is built (ported
from core's lib/sailorScene and the web's components/sailor/WelcomeScene: the same sky, sun, islands, wave bands
and boat, at the same places) — only the reflection changes.

Built today: five flat dashes under the sun at y 158…216, half-widths 16, 22, 14, 20, 12, opacity .5→.22. They
start 12 below the horizon, so they float free of the sun; their widths wander instead of widening; and five even
ticks read as marks on the water rather than light on it.

Drawn here: a glitter path. It starts where the sun meets the sea and opens toward the viewer (the farther from
the horizon, the wider the light spreads); its dashes are short, uneven and denser near the sun, each row a
little thicker and a little dimmer as it comes forward, side flecks dimmer than the middle, all over a very faint
cone that ties them together. By night it is the moon's: narrower, cooler, quieter.
Usage: python3 gen_reflection.py   (writes preview-reflection.html beside it)"""
import math, os

OUT = os.path.dirname(os.path.abspath(__file__))
HEIGHT, PHONE_UNITS, SEA_TOP = 300, 362, 146

DAY = dict(sky=['#FFF1DA', '#E4F1FA', '#CBE9F7'], sun='#FFD27A', sunHi='#FFE6AE', glow='#FFE2A6', glowOp=0.95,
           craters=None, birds='#7D8AA0', seaFar=['#7FCFF0', '#4DB4E6'],
           waves=['#5DBDE9', '#45ACE0', '#3A9FD8', '#2E9BDA'], wavesOp=[0.9, 1, 1, 1],
           islands=dict(big='#81C19A', small='#98CFAD', left='#A8D6BA', sand='#E8D497'),
           boat=dict(mast='#8A5A2B', sail='#8E78FF', sailHi='#A996FF', jib='#FFFFFF', hull='#FF8A6B', hullSh='#E86E52'),
           reflection='#FFE6AE', night=False)
NIGHT = dict(sky=['#0E1630', '#1A2A4F', '#24406C'], sun='#ECEDF0', sunHi=None, glow='#DCE6FF', glowOp=0.45,
             craters='#C9D0D8', birds=None, seaFar=['#2A5B8C', '#1F4A78'],
             waves=['#22507F', '#1C4672', '#173D66', '#13355B'], wavesOp=[0.9, 1, 1, 1],
             islands=dict(big='#2B564B', small='#2F5C52', left='#2F5855', sand='#71868C'),
             boat=dict(mast='#8A5A2B', sail='#7A68D8', sailHi='#8E7EE6', jib='#FFFFFF', hull='#C8664F', hullSh='#A85441'),
             reflection='#ECEDF0', night=True)

WAVES = [(160, 35, 5), (176, 45, 6), (198, 55, 7), (222, 65, 8)]
PHONE_STARS = [(196, 40, 1.6, 0), (230, 70, 1.2, 0), (262, 34, 1.8, 1), (300, 62, 1.3, 0), (330, 30, 1.1, 0),
               (160, 96, 1.2, 0), (40, 50, 1.4, 0), (20, 100, 1.1, 0), (150, 30, 1.0, 0), (280, 108, 1.2, 1)]


def wave_path(units, y, segment, amplitude):
    n = math.ceil((units + 40) / (2 * segment)) + 1
    return f'M-20 {y} ' + f'q{segment/2} -{amplitude} {segment} 0 t{segment} 0 ' * n + 'V310 H-20Z'


def layout(wide):
    """core's sceneLayout, for a phone and for a wide web screen (Arabic)."""
    if not wide:
        return dict(units=PHONE_UNITS, sun=(92, 118), boat=(170, 150),
                    islands=[('big', 214), ('small', 292), ('left', 18)], birds=(196, 60),
                    stars=[(x, y, r, g) for x, y, r, g in PHONE_STARS])
    units = 1024
    return dict(units=units, sun=(units / 2, 118), boat=(300, 150),
                islands=[('big', units * 0.64), ('small', units * 0.83), ('left', 30), ('big', units * 0.86)],
                birds=(units * 0.25, 60),
                stars=[(x, [40, 72, 104][i % 3], 1.2, i % 5 == 2) for i, x in enumerate(range(12, units - 10, 30))])


# ── the reflection: what is built, and what it should be ─────────────────────
def reflection_built(sx, p):
    return ''.join(f'<path d="M{sx - w} {y} h{2*w}" stroke="{p["reflection"]}" stroke-width="2" stroke-linecap="round" opacity="{o}"/>'
                   for y, w, o in ((158, 16, 0.5), (168, 22, 0.4), (182, 14, 0.35), (198, 20, 0.28), (216, 12, 0.22)))


def reflection_glitter(sx, p, idp):
    """A path of light from the sun's foot to the front of the water: it opens as it comes toward the viewer, its
    flecks short and uneven, denser and brighter near the horizon, each row thicker and dimmer than the last."""
    col = p['reflection']
    near, far = (0.5, 0.06) if p['night'] else (0.8, 0.1)
    spread = 0.38 if p['night'] else 0.5          # moonlight lies in a narrower path than the sun's
    o = [f'<defs><linearGradient id="cone{idp}" x1="0" y1="0" x2="0" y2="1">'
         f'<stop offset="0" stop-color="{col}" stop-opacity="{0.28 if not p["night"] else 0.16}"/>'
         f'<stop offset="1" stop-color="{col}" stop-opacity="0"/></linearGradient>'
         f'<filter id="glint{idp}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.1"/></filter></defs>']
    hw = lambda y: 11 + (y - SEA_TOP) * spread     # the light opens toward the viewer
    bottom = 262
    # the faint cone that holds the flecks together, and the bright patch where the sun meets the sea
    o.append(f'<path d="M{sx - hw(SEA_TOP):.0f} {SEA_TOP} L{sx + hw(SEA_TOP):.0f} {SEA_TOP} L{sx + hw(bottom):.0f} {bottom} L{sx - hw(bottom):.0f} {bottom}z" fill="url(#cone{idp})"/>')
    o.append(f'<ellipse cx="{sx:.0f}" cy="{SEA_TOP + 2}" rx="{13 if not p["night"] else 9}" ry="3.4" fill="{col}" opacity="{near}" filter="url(#glint{idp})"/>')
    rows, y, i = [], SEA_TOP + 6, 0
    while y < bottom:
        rows.append((y, i))
        y += 7 + (i % 3) * 3.5                      # closer together near the horizon, farther apart in front
        i += 1
    n = len(rows)
    for k, (y, i) in enumerate(rows):
        t = k / (n - 1)
        w = hw(y)
        fade = near + (far - near) * (t ** 0.85)
        thick = 1.7 + 1.6 * t
        # the middle fleck, on the centre line, its length a little different each row
        half = w * (0.34 + 0.3 * ((i * 7) % 5) / 4)
        o.append(f'<path d="M{sx - half:.1f} {y:.1f} h{2*half:.1f}" stroke="{col}" stroke-width="{thick:.1f}" stroke-linecap="round" opacity="{fade:.2f}"/>')
        # flecks to either side, shorter and dimmer, scattered within the path
        for side in (-1, 1):
            if (i + (0 if side < 0 else 2)) % 3 == 0:
                continue
            off = w * (0.45 + 0.4 * ((i * 11 + (0 if side < 0 else 5)) % 4) / 3)
            ln = w * (0.1 + 0.16 * ((i * 5 + (0 if side < 0 else 3)) % 4) / 3)
            o.append(f'<path d="M{sx + side*off - ln:.1f} {y:.1f} h{2*ln:.1f}" stroke="{col}" stroke-width="{thick*0.8:.1f}" '
                     f'stroke-linecap="round" opacity="{fade*0.55:.2f}"/>')
    return ''.join(o)


# ── the scene as built, with one reflection or the other ─────────────────────
def scene(wide, p, fixed, idp):
    L = layout(wide)
    U = L['units']
    sx, sy = L['sun']
    bx, by = L['boat']
    b = p['boat']
    o = [f'<defs>'
         f'<linearGradient id="sky{idp}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{p["sky"][0]}"/>'
         f'<stop offset="0.6" stop-color="{p["sky"][1]}"/><stop offset="1" stop-color="{p["sky"][2]}"/></linearGradient>'
         f'<radialGradient id="glow{idp}"><stop offset="0" stop-color="{p["glow"]}" stop-opacity="{p["glowOp"]}"/>'
         f'<stop offset="1" stop-color="{p["glow"]}" stop-opacity="0"/></radialGradient>'
         f'<linearGradient id="sea{idp}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{p["seaFar"][0]}"/>'
         f'<stop offset="1" stop-color="{p["seaFar"][1]}"/></linearGradient></defs>',
         f'<rect y="-200" width="{U}" height="{HEIGHT + 200}" fill="url(#sky{idp})"/>']
    if p['night']:
        o += [f'<circle cx="{x}" cy="{y}" r="{r}" fill="{"#FFE07A" if g else "#FFFFFF"}"/>' for x, y, r, g in L['stars']]
    o.append(f'<g transform="translate({sx} {sy})"><circle r="64" fill="url(#glow{idp})"/><circle r="27" fill="{p["sun"]}"/>'
             + (f'<circle cx="-7" cy="-7" r="9" fill="{p["sunHi"]}" opacity="0.8"/>' if p['sunHi'] else '')
             + (f'<circle cx="9" cy="-8" r="6" fill="{p["craters"]}"/><circle cx="-8" cy="8" r="4.5" fill="{p["craters"]}"/>'
                f'<circle cx="7" cy="13" r="2.6" fill="{p["craters"]}"/>' if p['craters'] else '') + '</g>')
    if p['birds']:
        bxx, byy = L['birds']
        o.append(''.join(f'<path d="M{bxx + dx - 10} {byy + dy} q5 -5 10 2 q5 -5 10 -2" fill="none" stroke="{p["birds"]}" stroke-width="1.6" stroke-linecap="round"/>'
                         for dx, dy in ((0, 0), (34, 18))))
    o.append(f'<rect x="0" y="146" width="{U}" height="154" fill="url(#sea{idp})"/>')
    for kind, x in L['islands']:
        if kind == 'big':
            o.append(f'<g transform="translate({x:.0f} 0)"><path d="M0 148 q14 -16 30 -10 q10 -12 22 -2 q10 0 14 12z" fill="{p["islands"]["big"]}"/>'
                     f'<path d="M0 148 h66" stroke="{p["islands"]["sand"]}" stroke-width="3"/></g>')
        elif kind == 'small':
            o.append(f'<g transform="translate({x:.0f} 0)"><path d="M0 148 q8 -9 16 -5 q8 -4 12 5z" fill="{p["islands"]["small"]}"/></g>')
        else:
            o.append(f'<g transform="translate({x:.0f} 0)"><path d="M0 148 q10 -8 20 -4 q8 -6 14 4z" fill="{p["islands"]["left"]}"/></g>')
    for i, (y, seg, amp) in enumerate(WAVES):
        o.append(f'<path d="{wave_path(U, y, seg, amp)}" fill="{p["waves"][i]}" opacity="{p["wavesOp"][i]}"/>')
    o.append(reflection_glitter(sx, p, idp) if fixed else reflection_built(sx, p))
    o.append(f'<g transform="translate({bx:.0f} {by})"><path d="M18 -6 V30" stroke="{b["mast"]}" stroke-width="2.4"/>'
             f'<path d="M21 -3 V27 H44 Q38 10 21 -3z" fill="{b["sail"]}"/><path d="M21 -3 V27 H31 Q29 10 21 -3z" fill="{b["sailHi"]}"/>'
             f'<path d="M15 2 V27 H2 Q6 14 15 2z" fill="{b["jib"]}"/>'
             f'<path d="M0 28 H46 L39 40 H8z" fill="{b["hull"]}"/><path d="M24 28 H46 L39 40 H24z" fill="{b["hullSh"]}"/></g>')
    return U, ''.join(o)


def view(wide, p, fixed, idp, px=None):
    U, body = scene(wide, p, fixed, idp)
    px = px or (1180 if wide else 390)
    h = round(HEIGHT * px / (U * (390 / 362)) if wide else HEIGHT)
    return (f'<div style="width: {px}px; max-width: 100%; border-radius: 24px; overflow: hidden; background: #F4F5FB">'
            f'<svg viewBox="0 0 {U} {HEIGHT}" width="100%" style="display: block">{body}</svg></div>')


def closeup(p, fixed, idp, scale=2.4):
    """The light alone, enlarged: the only way to see what changed."""
    U, body = scene(False, p, fixed, idp)
    sx = layout(False)['sun'][0]
    w, h = 150, 130
    return (f'<div style="width: {round(w*scale)}px; border-radius: 18px; overflow: hidden; background: #F4F5FB">'
            f'<svg viewBox="{sx - w/2} {SEA_TOP - 16} {w} {h}" width="100%" style="display: block">{body}</svg></div>')


if __name__ == '__main__':
    rows = ''
    for ar, wide, p, idp in (('عرض كامل · نهار', True, DAY, 'wd'), ('هاتف · نهار', False, DAY, 'pd'),
                             ('عرض كامل · ليل', True, NIGHT, 'wn'), ('هاتف · ليل', False, NIGHT, 'pn')):
        rows += (f'<section><h2>{ar}</h2><div class="pair"><div><h3>الآن</h3>{view(wide, p, False, idp + "a")}</div>'
                 f'<div><h3>المقترح</h3>{view(wide, p, True, idp + "b")}</div></div></section>')
    open(f'{OUT}/preview-reflection.html', 'w').write(
        '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>انعكاس الشمس</title>'
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600&display=swap">'
        "<style>body{margin:0;padding:24px;background:#E7E9F1;font-family:'Readex Pro',system-ui,sans-serif;display:flex;flex-direction:column;gap:24px}"
        'h2{font-size:18px;margin:0 0 10px}h3{font-size:13px;margin:0 0 6px;color:#5B6072}.pair{display:flex;flex-wrap:wrap;gap:16px}</style>'
        '</head><body>' + rows + '</body></html>')
    print(f'preview → {OUT}/preview-reflection.html')
