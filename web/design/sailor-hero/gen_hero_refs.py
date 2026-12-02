"""Home's welcome scene in «البحّار» drawn after three references the user sent:
  A (image copy 2) — flat sunset: shards of light across a hot sky, a coral disc, a dark headland, the sea in bold
    flat bands with lens-shaped glints, a warm sand corner with a cream foam edge;
  B (image copy 3) — minimal: one soft gradient, a big flat disc, a black headland, pale shallows, and the sun's
    light as a few coral zigzags, with a great deal of nothing;
  C (image copy 4) — flat editorial: a pale disc behind a teal headland, a blue sea with foam arcs, a sand curve,
    and stylised plants along the foreground, in pink, mustard, teal and navy.
Sailor's own pieces are kept in each: the sun, its light on the water, the boat, and the room the greeting and the
week card need. Usage: python3 gen_hero_refs.py   (writes preview-refs.html beside it)"""
import math, os

OUT = os.path.dirname(os.path.abspath(__file__))
U, HEIGHT, OVER = 362, 300, 86


def tri(x0, y0, x1, y1, x2, y2, fill, op=1.0):
    return f'<path d="M{x0:.0f} {y0:.0f} L{x1:.0f} {y1:.0f} L{x2:.0f} {y2:.0f}z" fill="{fill}" opacity="{op}"/>'


# ── A · flat sunset with shards ──────────────────────────────────────────────
A = dict(ink='#1A1430', sub='#4A3A62', pill='#FFFFFF', page='#F7E9DE', card='#FFE3CE', cardInk='#5A2A2A', cardSub='#8A4A3A', night=False)


def scene_a(idp):
    sky = [('0', '#F2709C'), ('0.45', '#F98B86'), ('1', '#FDB07A')]
    sea = ['#3B2E8C', '#4433A3', '#5A3FB8', '#3E59C0', '#2F6FD0']
    o = [f'<defs><linearGradient id="skyA{idp}" x1="0" y1="0" x2="0" y2="1">'
         + ''.join(f'<stop offset="{a}" stop-color="{c}"/>' for a, c in sky) + '</linearGradient></defs>',
         f'<rect width="{U}" height="{HEIGHT}" fill="url(#skyA{idp})"/>']
    # shards of light, thrown from beyond the top corner on the sea's side
    ox, oy = U * 1.02, -30
    for i, (ang, w, col, op) in enumerate((
            (196, 16, '#F05A93', 0.75), (205, 10, '#FF86A8', 0.55), (212, 20, '#E8458A', 0.6),
            (221, 8, '#FF9DB4', 0.5), (228, 16, '#F05A93', 0.45), (236, 11, '#FF86A8', 0.38), (245, 18, '#E8458A', 0.3))):
        a1, a2 = math.radians(ang - w / 2), math.radians(ang + w / 2)
        o.append(tri(ox, oy, ox + 640 * math.cos(a1), oy - 640 * math.sin(a1), ox + 640 * math.cos(a2), oy - 640 * math.sin(a2), col, op))
    o.append(f'<circle cx="{U*0.3:.0f}" cy="62" r="29" fill="#F2614B"/>')
    horizon = 150
    # the headland: angular, dark, running in from the greeting's side and ending in a point
    o.append(f'<path d="M{U} {horizon} L{U} 104 L{U*0.86:.0f} 96 L{U*0.74:.0f} 110 L{U*0.6:.0f} 100 L{U*0.46:.0f} 124 '
             f'L{U*0.3:.0f} 132 L{U*0.12:.0f} 142 L0 {horizon}z" fill="#241A4A"/>')
    o.append(f'<rect y="{horizon}" width="{U}" height="{HEIGHT - horizon}" fill="{sea[0]}"/>')
    for i, (y, h, col) in enumerate(zip((horizon, 168, 190, 216, 248), (18, 22, 26, 32, 52), sea)):
        o.append(f'<rect y="{y}" width="{U}" height="{h}" fill="{col}"/>')
    # the glints: flat lens shapes in rows, wider and sparser as they come forward
    glint = lambda x, y, w, h, col, op=1: f'<path d="M{x-w:.0f} {y:.0f} Q{x:.0f} {y-h:.0f} {x+w:.0f} {y:.0f} Q{x:.0f} {y+h:.0f} {x-w:.0f} {y:.0f}z" fill="{col}" opacity="{op}"/>'
    rows = ((158, 10, 2.2, '#8E7BE0'), (172, 14, 2.6, '#A78BEA'), (188, 20, 3, '#C79BE8'), (206, 26, 3.4, '#8E7BE0'),
            (226, 32, 4, '#A78BEA'), (250, 40, 4.6, '#C79BE8'), (276, 48, 5, '#8E7BE0'))
    for k, (y, w, h, col) in enumerate(rows):
        for j in range(5):
            x = (j * 97 + k * 43) % U
            o.append(glint(x, y + (j % 3) * 3, w * (0.6 + 0.5 * ((j + k) % 3)), h, col, 0.8 - 0.06 * k))
    # the shore: sand in the near corner with its cream foam edge
    o.append(f'<path d="M{U} {HEIGHT} L{U} 196 Q{U*0.62:.0f} 236 {U*0.5:.0f} {HEIGHT}z" fill="#FFE2B0"/>')
    o.append(f'<path d="M{U} 196 Q{U*0.62:.0f} 236 {U*0.5:.0f} {HEIGHT}" fill="none" stroke="#FFF3DA" stroke-width="7"/>')
    o.append(f'<path d="M{U} {HEIGHT} L{U} 214 Q{U*0.7:.0f} 250 {U*0.6:.0f} {HEIGHT}z" fill="#F79A3C"/>')
    # the boat, dark against the lit water
    o.append(f'<g transform="translate({U*0.2:.0f} 196)"><path d="M14 -30 V0" stroke="#241A4A" stroke-width="2"/>'
             f'<path d="M16 -30 V-2 H36 Q31 -16 16 -30z" fill="#FFE2B0"/><path d="M12 -26 V-2 H-2 Q3 -14 12 -26z" fill="#F2614B"/>'
             f'<path d="M-6 0 H38 L31 10 H1z" fill="#241A4A"/></g>')
    return ''.join(o)


# ── B · minimal ──────────────────────────────────────────────────────────────
B = dict(ink='#17323A', sub='#4C6B72', pill='#FFFFFF', page='#EFEFEA', card='#FFFFFF', cardInk='#17323A', cardSub='#6A8188', night=False)


def scene_b(idp):
    o = [f'<defs><linearGradient id="skyB{idp}" x1="0" y1="0" x2="0" y2="1">'
         f'<stop offset="0" stop-color="#2E8F95"/><stop offset="0.5" stop-color="#9FB9B4"/><stop offset="1" stop-color="#F0BBB0"/></linearGradient>'
         f'<linearGradient id="shallowB{idp}" x1="0" y1="0" x2="0.2" y2="1">'
         f'<stop offset="0" stop-color="#39A7A5"/><stop offset="0.55" stop-color="#BFE2DC"/><stop offset="1" stop-color="#EDEDE6"/></linearGradient></defs>',
         f'<rect width="{U}" height="{HEIGHT}" fill="url(#skyB{idp})"/>']
    o.append(f'<circle cx="{U*0.56:.0f}" cy="96" r="38" fill="#F2714F"/>')
    horizon = 162
    o.append(f'<rect y="{horizon}" width="{U}" height="{HEIGHT - horizon}" fill="#2E9B9B"/>')
    # one headland, soft and black, coming in from the end side
    o.append(f'<path d="M0 60 Q44 72 58 104 Q78 120 104 128 Q140 136 168 {horizon} L0 {horizon}z" fill="#101418"/>')
    # the shallows and the sand, two long curves and nothing else
    o.append(f'<path d="M0 {horizon + 4} Q120 {horizon + 10} 196 {HEIGHT} L0 {HEIGHT}z" fill="url(#shallowB{idp})"/>')
    o.append(f'<path d="M0 240 Q78 246 126 {HEIGHT} L0 {HEIGHT}z" fill="#D9D9D2"/>')
    # the sun's light: a few coral zigzags under it
    zz = ''
    for i, (y, w, h) in enumerate(((176, 22, 5), (188, 30, 6), (200, 24, 5), (212, 32, 7), (226, 20, 5))):
        x = U * 0.56
        zz += (f'<path d="M{x - w:.0f} {y} L{x + w:.0f} {y - h} L{x + w*0.6:.0f} {y + h*0.6:.0f} L{x - w*0.7:.0f} {y + h*0.2:.0f}z" '
               f'fill="#E88468" opacity="{0.9 - i*0.08:.2f}"/>')
    o.append(zz)
    o.append(f'<g transform="translate({U*0.78:.0f} 206)"><path d="M10 -26 V0" stroke="#101418" stroke-width="1.8"/>'
             f'<path d="M12 -26 V-2 H28 Q24 -14 12 -26z" fill="#FFFFFF"/><path d="M8 -22 V-2 H-2 Q2 -12 8 -22z" fill="#F2714F"/>'
             f'<path d="M-6 0 H30 L25 8 H-1z" fill="#101418"/></g>')
    return ''.join(o)


# ── C · flat editorial with a plant foreground ───────────────────────────────
C = dict(ink='#1E3A4A', sub='#4D6B7A', pill='#FFFFFF', page='#FBF3E6', card='#FFF0D8', cardInk='#4A3B22', cardSub='#7A6540', night=False)


def scene_c(idp):
    o = [f'<rect width="{U}" height="{HEIGHT}" fill="#F7C77E"/>',
         f'<circle cx="{U*0.52:.0f}" cy="78" r="66" fill="#FBE3D2"/>']
    horizon = 118
    o.append(f'<rect y="{horizon}" width="{U}" height="{HEIGHT - horizon}" fill="#3FA8CC"/>')
    # the headland, dark teal, with a few white marks on it
    o.append(f'<path d="M0 54 Q46 58 74 84 Q104 108 150 118 L0 118z" fill="#1F5F73"/>')
    o.append(''.join(f'<path d="M{x} {y} q4 -5 8 0" fill="none" stroke="#BFE4EE" stroke-width="1.6" stroke-linecap="round" opacity="0.7"/>'
                     for x, y in ((30, 86), (56, 98), (88, 108))))
    # the sea: flat blue with long foam arcs
    o.append(''.join(f'<path d="M{x} {y} q{w} {-h} {2*w} 0" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" opacity="0.85"/>'
                     for x, y, w, h in ((196, 132, 42, 7), (264, 150, 34, 6), (168, 158, 30, 5), (276, 176, 40, 7), (214, 192, 26, 5))))
    # the sand: one long pale curve sweeping in from the near corner
    o.append(f'<path d="M0 {HEIGHT} Q70 212 162 168 Q220 140 {U*0.62:.0f} {horizon} L0 {horizon}z" fill="#FBEBD2" opacity="0.0"/>')
    o.append(f'<path d="M0 {HEIGHT} Q96 236 196 176 Q244 148 290 {horizon + 2} L0 {horizon}z" fill="#F6E7CD"/>')
    o.append(f'<path d="M0 {HEIGHT} Q92 246 186 188 Q232 162 276 {horizon + 4}" fill="none" stroke="#FFFFFF" stroke-width="3" opacity="0.8"/>')
    o.append(f'<g transform="translate({U*0.78:.0f} 150)"><path d="M10 -24 V0" stroke="#1F5F73" stroke-width="1.8"/>'
             f'<path d="M12 -24 V-2 H26 Q22 -13 12 -24z" fill="#FFFFFF"/><path d="M8 -20 V-2 H-2 Q2 -11 8 -20z" fill="#F2866B"/>'
             f'<path d="M-6 0 H28 L23 8 H-1z" fill="#1F5F73"/></g>')
    # the foreground: stylised plants along the foot, where the week card sits over them
    def fan(x, base, s, col, vein):
        blades = ''.join(f'<path d="M0 0 Q{math.sin(math.radians(a))*26:.0f} {-18 - abs(a)/6:.0f} {math.sin(math.radians(a))*34:.0f} {-34 + abs(a)/4:.0f}" '
                         f'fill="none" stroke="{col}" stroke-width="5" stroke-linecap="round"/>' for a in range(-60, 61, 24))
        dots = ''.join(f'<circle cx="{math.sin(math.radians(a))*20:.0f}" cy="{-26 + abs(a)/5:.0f}" r="1.6" fill="{vein}"/>' for a in range(-48, 49, 24))
        return f'<g transform="translate({x} {base}) scale({s})">{blades}{dots}</g>'

    def frond(x, base, s, col):
        leaves = ''.join(f'<ellipse cx="{dx}" cy="{dy}" rx="5.5" ry="11" fill="{col}" transform="rotate({rot} {dx} {dy})"/>'
                         for dx, dy, rot in ((-12, -22, -28), (0, -34, 0), (12, -24, 26), (-6, -10, -14), (8, -8, 16)))
        return f'<g transform="translate({x} {base}) scale({s})"><path d="M0 0 V-30" stroke="{col}" stroke-width="3" stroke-linecap="round"/>{leaves}</g>'
    o.append(fan(26, HEIGHT - 2, 1.25, '#1F5F73', '#FBE3D2') + fan(92, HEIGHT + 4, 1.0, '#E9728C', '#FFF0D8')
             + frond(150, HEIGHT + 2, 1.1, '#E4A93C') + fan(226, HEIGHT + 6, 1.15, '#2E8F95', '#FBE3D2')
             + frond(300, HEIGHT - 4, 1.25, '#E9728C') + fan(340, HEIGHT + 2, 1.0, '#E4A93C', '#FFF0D8'))
    return ''.join(o)


def frame(px, p, draw, idp, card_right=False):
    h = round(HEIGHT * (px / 390)) if card_right else HEIGHT
    card = 'inset-inline-start: auto; inset-inline-end: 24px; width: 420px' if card_right else 'inset-inline: 18px'
    return (f'<div style="position: relative; width: {px}px; max-width: 100%; height: {h - OVER + 150}px; overflow: hidden; '
            f'border-radius: 28px; background: {p["page"]}">'
            f'<div style="position: absolute; inset-inline: 0; top: 0; height: {h}px">'
            f'<svg viewBox="0 0 {U} {HEIGHT}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style="display: block">{draw(idp)}</svg></div>'
            f'<div style="position: relative; display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 20px 20px 0">'
            f'<span style="display: flex; flex-direction: column; gap: 10px">'
            f'<span style="display: flex; flex-direction: column"><span style="font-size: 15px; color: {p["sub"]}">أهلاً بك</span>'
            f'<span style="font-size: 28px; font-weight: 600; line-height: 1.25; color: {p["ink"]}">عمر</span></span>'
            f'<span style="align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 12px; '
            f'border-radius: 999px; background: {p["pill"]}; font-size: 16px; font-weight: 600; color: {p["ink"]}">136 💎</span></span>'
            f'<span style="width: 48px; height: 48px; border-radius: 999px; background: #1D77B2; color: #FFFFFF; display: inline-flex; '
            f'align-items: center; justify-content: center; font-size: 18px; font-weight: 600; box-shadow: 0 0 0 3px {p["card"]}">ع</span></div>'
            f'<div style="position: absolute; {card}; top: {h - OVER}px; border-radius: 24px; background: {p["card"]}; padding: 14px 16px; '
            f'box-shadow: 0 10px 28px -14px rgba(18,20,28,0.3)">'
            f'<span style="display: block; font-size: 17px; font-weight: 600; color: {p["cardInk"]}">أيام التعلّم هذا الأسبوع</span>'
            f'<span style="display: block; padding-top: 4px; font-size: 13px; color: {p["cardSub"]}">يوم واحد · استمر، بقي يومان لهدف الأسبوع</span>'
            f'<span style="display: flex; gap: 10px; padding-top: 10px">'
            + ''.join(f'<span style="font-size: 20px; color: {"#F0B429" if i == 0 else "#E6D5B4"}">★</span>' for i in range(7))
            + '</span></div></div>')


STYLES = [('أ · غروب مسطّح بشظايا ضوء', 'A — flat sunset with shards (image copy 2)', A, scene_a, 'a'),
          ('ب · أقلّ ما يمكن', 'B — minimal (image copy 3)', B, scene_b, 'b'),
          ('ج · مسطّح بنباتات في المقدّمة', 'C — flat editorial with plants (image copy 4)', C, scene_c, 'c')]

if __name__ == '__main__':
    rows = ''.join(f'<section><h2>{ar}</h2><div style="display:flex;flex-wrap:wrap;gap:16px">'
                   f'{frame(1180, p, draw, idp + "w", True)}{frame(390, p, draw, idp + "p")}</div></section>'
                   for ar, _, p, draw, idp in STYLES)
    open(f'{OUT}/preview-refs.html', 'w').write(
        '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>ترويسة البحّار · مراجع</title>'
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600&display=swap">'
        "<style>body{margin:0;padding:24px;background:#E7E9F1;font-family:'Readex Pro',system-ui,sans-serif;display:flex;flex-direction:column;gap:26px}"
        'h2{font-size:18px;margin:0 0 10px}</style></head><body>' + rows + '</body></html>')
    print(f'preview → {OUT}/preview-refs.html')
