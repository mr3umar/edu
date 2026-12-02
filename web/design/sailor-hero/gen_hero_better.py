"""Home's welcome scene in «البحّار», the same scene drawn better (not a different style). What changed, and why:
 1 the world scales with the screen instead of spreading — a fixed viewBox drawn with `slice`, so a desktop shows
   the same picture bigger, not phone-sized specks a thousand pixels apart (the old rule made the middle empty);
 2 the sun's light on the water is one soft column, not a stack of little dashes floating in open sea;
 3 a band of haze at the horizon, so it isn't one hard line from edge to edge;
 4 one island that means something — big, with palms and a beach — on the greeting's side, plus one far islet in
   the haze for depth; the two cropped specks are gone;
 5 the sky carries more colour at the top, so the hero parts from the white page, and the sun sits off-centre
   between the greeting and the profile picture rather than under either;
 6 the sea deepens as it comes forward (four bands, each a little taller and a little darker) with faint light
   streaks far off, and the boat is big enough to read, sailing toward the island.
Night follows core's SCENE_NIGHT: stars, the moon and its path, no birds.
Usage: python3 gen_hero_better.py   (writes preview-better.html beside it)"""
import math, os

OUT = os.path.dirname(os.path.abspath(__file__))
U = 362                      # the scene's width in units at any screen width (it is drawn, then cropped)

DAY = dict(sky=['#FFE9C4', '#E9F3FB', '#CDEAF7'], sun='#FFD27A', sunHi='#FFE6AE', glow='#FFE2A6', glowOp=0.95,
           haze='#DCEEF9', seaFar='#7FCFF0', waves=['#5DBDE9', '#45ACE0', '#3A9FD8', '#2E9BDA'],
           land='#81C19A', landSh='#6CAF86', far='#A8D6BA', sand='#E8D497', beam='#FFE6AE',
           sail='#8E78FF', sailHi='#A996FF', jib='#FFFFFF', hull='#FF8A6B', hullSh='#E86E52', mast='#8A5A2B',
           birds='#7D8AA0', streak='#BFE8F8', night=False)
NIGHT = dict(sky=['#0E1630', '#1A2A4F', '#24406C'], sun='#ECEDF0', sunHi='#FFFFFF', glow='#DCE6FF', glowOp=0.45,
             haze='#2A4472', seaFar='#2A5B8C', waves=['#22507F', '#1C4672', '#173D66', '#13355B'],
             land='#2B564B', landSh='#23463E', far='#2F5855', sand='#71868C', beam='#ECEDF0',
             sail='#7A68D8', sailHi='#8E7EE6', jib='#FFFFFF', hull='#C8664F', hullSh='#A85441', mast='#8A5A2B',
             birds=None, streak='#3E6B9C', night=True)


def waves_path(y, amp, length, phase, bottom):
    pts = []
    x = -12
    while x <= U + 12:
        pts.append(f'{x} {y + amp * math.sin(2 * math.pi * (x / length) + phase):.1f}')
        x += 10
    return 'M' + ' L'.join(pts) + f' L{U + 12} {bottom} L-12 {bottom}Z'


def palm(x, base, s, p):
    return (f'<g transform="translate({x} {base}) scale({s})">'
            f'<path d="M0 0 C0 -12 2 -22 5 -30" stroke="{p["mast"]}" stroke-width="3.2" fill="none" stroke-linecap="round"/>'
            f'<ellipse cx="-8" cy="-32" rx="12" ry="4.6" fill="{p["land"] if p["night"] else "#3FA35A"}" transform="rotate(-18 -8 -32)"/>'
            f'<ellipse cx="17" cy="-32" rx="12" ry="4.6" fill="{p["landSh"] if p["night"] else "#59BA70"}" transform="rotate(16 17 -32)"/>'
            f'<ellipse cx="5" cy="-38" rx="9" ry="4.4" fill="{p["land"] if p["night"] else "#69C77A"}"/></g>')


def boat(x, y, s, p):
    return (f'<g transform="translate({x} {y}) scale({s})">'
            f'<path d="M15 1 V19" stroke="{p["mast"]}" stroke-width="1.8" stroke-linecap="round"/>'
            f'<path d="M16 2 V17 H4 Z" fill="{p["sail"]}"/><path d="M18 5 V17 H26 Z" fill="{p["jib"]}" opacity="0.95"/>'
            f'<path d="M16 2 V10 H10 Z" fill="{p["sailHi"]}" opacity="0.8"/>'
            f'<path d="M1 18 H29 L25 25 H6 Z" fill="{p["hull"]}"/><path d="M15 18 H29 L25 25 H15z" fill="{p["hullSh"]}"/></g>')


def scene(height, p, idp):
    horizon = height * 0.46
    o = [f'<defs>'
         f'<linearGradient id="sky{idp}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{p["sky"][0]}"/>'
         f'<stop offset="0.52" stop-color="{p["sky"][1]}"/><stop offset="1" stop-color="{p["sky"][2]}"/></linearGradient>'
         f'<radialGradient id="glow{idp}"><stop offset="0" stop-color="{p["glow"]}" stop-opacity="{p["glowOp"]}"/>'
         f'<stop offset="1" stop-color="{p["glow"]}" stop-opacity="0"/></radialGradient>'
         f'<linearGradient id="beam{idp}" x1="0" y1="0" x2="0" y2="1">'
         f'<stop offset="0" stop-color="{p["beam"]}" stop-opacity="{0.4 if p["night"] else 0.7}"/>'
         f'<stop offset="1" stop-color="{p["beam"]}" stop-opacity="0"/></linearGradient>'
         f'<filter id="soft{idp}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="5"/></filter>'
         f'</defs>',
         f'<rect width="{U}" height="{height}" fill="url(#sky{idp})"/>']
    # 5 · the sun (the moon by night) sits between the greeting and the profile picture, clear of both
    sx, sy, sr = U * 0.44, height * 0.27, height * 0.105
    if p['night']:
        stars = [(28, 0.22, 1.6), (72, 0.12, 1.1), (118, 0.3, 1.4), (166, 0.1, 1.2), (214, 0.26, 1.7),
                 (252, 0.14, 1.1), (296, 0.22, 1.3), (334, 0.1, 1.5), (190, 0.36, 1.1), (56, 0.38, 1.2)]
        o += [f'<circle cx="{x}" cy="{height * k:.0f}" r="{r}" fill="#FFFFFF" opacity="{0.55 + 0.4 * (r - 1.1):.2f}"/>' for x, k, r in stars]
    o.append(f'<circle cx="{sx:.0f}" cy="{sy:.0f}" r="{sr * 3.4:.0f}" fill="url(#glow{idp})"/>')
    o.append(f'<circle cx="{sx:.0f}" cy="{sy:.0f}" r="{sr:.0f}" fill="{p["sun"]}"/>')
    if p['night']:
        o.append(f'<circle cx="{sx - sr*0.3:.0f}" cy="{sy - sr*0.25:.0f}" r="{sr*0.22:.0f}" fill="#C9D0D8"/>'
                 f'<circle cx="{sx + sr*0.3:.0f}" cy="{sy + sr*0.2:.0f}" r="{sr*0.16:.0f}" fill="#C9D0D8"/>')
    else:
        o.append(f'<circle cx="{sx - sr*0.32:.0f}" cy="{sy - sr*0.32:.0f}" r="{sr*0.33:.0f}" fill="{p["sunHi"]}" opacity="0.85"/>')
        o.append(''.join(f'<path d="M{U*0.2 + dx} {height*0.2 + dy} q5 -4.5 10 0 q5 -4.5 10 0" fill="none" stroke="{p["birds"]}" '
                         f'stroke-width="1.8" stroke-linecap="round" opacity="0.75"/>' for dx, dy in ((0, 0), (20, -11), (38, 4))))
    # 3 · haze at the horizon, so it isn't one hard line; 4 · a far islet in it, for depth
    o.append(f'<ellipse cx="{U*0.14:.0f}" cy="{horizon:.0f}" rx="34" ry="9" fill="{p["far"]}" opacity="0.55" filter="url(#soft{idp})"/>')
    o.append(f'<rect y="{horizon - 12:.0f}" width="{U}" height="24" fill="{p["haze"]}" opacity="0.75" filter="url(#soft{idp})"/>')
    # 4 · one island that means something, on the greeting's side
    icx, iw, ih = U * 0.8, U * 0.42, height * 0.2
    o.append(f'<path d="M{icx - iw/2:.0f} {horizon:.0f} Q{icx - iw*0.2:.0f} {horizon - ih:.0f} {icx + iw*0.04:.0f} {horizon - ih*0.86:.0f} '
             f'Q{icx + iw*0.3:.0f} {horizon - ih*1.1:.0f} {icx + iw/2:.0f} {horizon:.0f}z" fill="{p["land"]}"/>')
    o.append(f'<path d="M{icx + iw*0.04:.0f} {horizon - ih*0.86:.0f} Q{icx + iw*0.3:.0f} {horizon - ih*1.1:.0f} {icx + iw/2:.0f} {horizon:.0f} '
             f'L{icx + iw*0.1:.0f} {horizon:.0f}z" fill="{p["landSh"]}" opacity="0.7"/>')
    o.append(palm(icx + iw * 0.1, horizon - ih * 0.58, 0.9, p) + palm(icx - iw * 0.16, horizon - ih * 0.42, 0.72, p))
    o.append(f'<rect x="{icx - iw/2 - 4:.0f}" y="{horizon - 3:.0f}" width="{iw + 8:.0f}" height="6" rx="3" fill="{p["sand"]}"/>')
    # the sea, deepening as it comes forward
    o.append(f'<rect y="{horizon:.0f}" width="{U}" height="{height - horizon:.0f}" fill="{p["seaFar"]}"/>')
    o.append(''.join(f'<rect x="{x}" y="{horizon + 10 + (i % 3) * 7:.0f}" width="{18 + (i % 4) * 9}" height="2.4" rx="1.2" '
                     f'fill="{p["streak"]}" opacity="0.6"/>' for i, x in enumerate((24, 96, 150, 228, 300, 338))))
    # 2 · one soft column of light, from the sun down to the foot
    o.append(f'<path d="M{sx - sr*0.55:.0f} {horizon:.0f} L{sx + sr*0.55:.0f} {horizon:.0f} L{sx + sr*2.8:.0f} {height} L{sx - sr*2.8:.0f} {height}z" '
             f'fill="url(#beam{idp})" filter="url(#soft{idp})"/>')
    for i, (at, amp, length) in enumerate(((0.16, 4.5, 0.46), (0.37, 6, 0.56), (0.6, 8, 0.68), (0.84, 10, 0.82))):
        y = horizon + (height - horizon) * at
        o.append(f'<path d="{waves_path(y, amp, U * length, i * 1.35, height)}" fill="{p["waves"][i]}" opacity="{0.72 + 0.09 * i:.2f}"/>')
    # 6 · the boat, big enough to read, sailing toward the island
    o.append(boat(U * 0.2, horizon + (height - horizon) * 0.3, height / 150, p))
    return ''.join(o)


def frame(px, height, p, idp, card_right=False):
    """The scene in its place on home: the greeting over it, the week card overlapping its foot."""
    over = 86
    card = ('inset-inline-start: auto; inset-inline-end: 24px; width: 420px' if card_right else 'inset-inline: 18px')
    ink, sub = ('#EEF1FA', '#AEBBD4') if p['night'] else ('#12141C', '#3C4A5E')
    pill = 'rgba(255,255,255,0.14)' if p['night'] else '#FFFFFF'
    cardbg, cardink, cardsub = ('#1E2A48', '#EEF1FA', '#9FB0CE') if p['night'] else ('#FBEBD2', '#4A3B22', '#7A6540')
    return (f'<div style="position: relative; width: {px}px; max-width: 100%; height: {height - over + 150}px; overflow: hidden; '
            f'border-radius: 28px; background: {"#0F1A2E" if p["night"] else "#F4F5FB"}">'
            f'<div style="position: absolute; inset-inline: 0; top: 0; height: {height}px">'
            f'<svg viewBox="0 0 {U} {height}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style="display: block">{scene(height, p, idp)}</svg></div>'
            f'<div style="position: relative; display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 20px 20px 0">'
            f'<span style="display: flex; flex-direction: column; gap: 10px">'
            f'<span style="display: flex; flex-direction: column"><span style="font-size: 15px; color: {sub}">أهلاً بك</span>'
            f'<span style="font-size: 28px; font-weight: 600; line-height: 1.25; color: {ink}">عمر</span></span>'
            f'<span style="align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 12px; '
            f'border-radius: 999px; background: {pill}; font-size: 16px; font-weight: 600; color: {ink}">136 💎</span></span>'
            f'<span style="width: 48px; height: 48px; border-radius: 999px; background: #1D77B2; color: #FFFFFF; display: inline-flex; '
            f'align-items: center; justify-content: center; font-size: 18px; font-weight: 600; box-shadow: 0 0 0 3px {"#1E2A48" if p["night"] else "#FFFFFF"}">ع</span></div>'
            f'<div style="position: absolute; {card}; top: {height - over}px; border-radius: 24px; background: {cardbg}; padding: 14px 16px; '
            f'box-shadow: 0 10px 28px -14px rgba(18,20,28,0.3)">'
            f'<span style="display: block; font-size: 17px; font-weight: 600; color: {cardink}">أيام التعلّم هذا الأسبوع</span>'
            f'<span style="display: block; padding-top: 4px; font-size: 13px; color: {cardsub}">يوم واحد · استمر، بقي يومان لهدف الأسبوع</span>'
            f'<span style="display: flex; gap: 10px; padding-top: 10px">' + ''.join(
                f'<span style="font-size: 20px; color: {"#F0B429" if i == 0 else ("#33406A" if p["night"] else "#E6D5B4")}">★</span>' for i in range(7))
            + '</span></div></div>')


VIEWS = [('عرض كامل · نهار', 'Wide, day', 1180, 360, DAY, 'wd', True),
         ('هاتف · نهار', 'Phone, day', 390, 300, DAY, 'pd', False),
         ('عرض كامل · ليل', 'Wide, night', 1180, 360, NIGHT, 'wn', True),
         ('هاتف · ليل', 'Phone, night', 390, 300, NIGHT, 'pn', False)]

if __name__ == '__main__':
    rows = ''.join(f'<section><h2>{ar}</h2>{frame(px, h, p, idp, right)}</section>' for ar, _, px, h, p, idp, right in VIEWS)
    open(f'{OUT}/preview-better.html', 'w').write(
        '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>ترويسة البحّار · أفضل</title>'
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600&display=swap">'
        "<style>body{margin:0;padding:24px;background:#E7E9F1;font-family:'Readex Pro',system-ui,sans-serif;display:flex;flex-direction:column;gap:24px}"
        'h2{font-size:18px;margin:0 0 10px}</style></head><body>' + rows + '</body></html>')
    print(f'preview → {OUT}/preview-better.html')
