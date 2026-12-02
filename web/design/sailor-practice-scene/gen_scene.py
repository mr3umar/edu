"""The scene over a finished practice in «البحّار» (the web's ArrivalScene, the phone's): the built one reads as
noise at 176 tall, so these are clearer takes on «أنهيتَ التمرين». Boards: 1 what's built (the companion's face
already removed), 2 the island reached — fewer, bigger things, 3 the flag planted, close up, 4 the route finished,
in the plans' own language (a dotted route ending at the flag).
Usage: python3 gen_scene.py [canvas root]   (boards into <root>/project when given; always writes preview.html)"""
import sys, os

OUT = os.path.dirname(os.path.abspath(__file__))
W, H = 358, 176
L = dict(skyFrom='#BDE7F7', skyTo='#E3F4FC', sand='#F4D58D', sandHi='#FBE7B5', grass='#7ACB5A', grassSh='#5DB048',
         w1='#B5E8FA', w2='#5CC3EE', w3='#2E9BDA', violet='#8E78FF', pole='#7A4E29', hull='#C98F55', sail='#FFFFFF',
         edge='#5CC3EE', star='#FFC93D', surface='#FFFFFF', route='rgba(70,110,150,0.55)')


def flag(x, y, h=22, T=L):
    s = h / 22
    return (f'<g transform="translate({x} {y}) scale({s})">'
            f'<path d="M15 3 V21" stroke="{T["pole"]}" stroke-width="2.2" stroke-linecap="round"/>'
            f'<path d="M15 3 L2 7 L15 11z" fill="{T["violet"]}" stroke="{T["surface"]}" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke"/>'
            f'<circle cx="15" cy="2.5" r="1.8" fill="{T["star"]}"/></g>')


def boat(x, y, w=30, T=L):
    s = w / 30
    return (f'<g transform="translate({x} {y}) scale({s})">'
            f'<path d="M16 2 V17 H5 Z" fill="{T["sail"]}" stroke="{T["edge"]}" stroke-width="1.6" stroke-linejoin="round"/>'
            f'<path d="M18 5 V17 H25 Z" fill="{T["sail"]}" stroke="{T["edge"]}" stroke-width="1.6" stroke-linejoin="round" opacity="0.9"/>'
            f'<path d="M16 2 L20 3.5 L16 5z" fill="{T["violet"]}"/>'
            f'<path d="M2 18 H28 L24 24 H7 Z" fill="{T["hull"]}"/></g>')


def star(x, y, size=16, turn=0, T=L):
    r, ri = size / 2, size / 4.6
    import math
    pts = []
    for i in range(10):
        a = math.radians(-90 + i * 36)
        rad = r if i % 2 == 0 else ri
        pts.append(f'{rad * math.cos(a):.1f},{rad * math.sin(a):.1f}')
    return f'<g transform="translate({x} {y}) rotate({turn})"><polygon points="{" ".join(pts)}" fill="{T["star"]}"/></g>'


def waves(top, T=L, calm=False):
    """Two or three bands of sea from `top` to the foot."""
    h = H - top
    b = (f'<path d="M0 {top + 10} C60 {top} 110 {top + 22} 170 {top + 12} S270 {top} 320 {top + 14} S352 {top + 18} 358 {top + 10} V{H} H0Z" fill="{T["w2"]}"/>'
         f'<path d="M0 {top + 32} C70 {top + 22} 120 {top + 44} 190 {top + 32} S290 {top + 22} 340 {top + 36} S354 {top + 38} 358 {top + 32} V{H} H0Z" fill="{T["w3"]}"/>')
    if not calm and h > 56:
        b = f'<path d="M0 {top - 8} C50 {top - 18} 100 {top + 4} 160 {top - 8} S250 {top - 18} 300 {top - 4} S344 {top} 358 {top - 8} V{H} H0Z" fill="{T["w1"]}"/>' + b
    return b


def island(cx, base, w=120, tall=42, T=L):
    """A sand hump with grass on it, sitting on the water line."""
    hw = w / 2
    return (f'<path d="M{cx - hw} {base} Q{cx} {base - tall} {cx + hw} {base}z" fill="{T["sand"]}"/>'
            f'<path d="M{cx - hw * 0.62} {base} Q{cx} {base - tall * 0.72} {cx + hw * 0.62} {base}z" fill="{T["grass"]}"/>'
            f'<path d="M{cx - hw * 0.3} {base} Q{cx - hw * 0.1} {base - tall * 0.44} {cx + hw * 0.18} {base}z" fill="{T["grassSh"]}" opacity="0.55"/>')


def scene_now(T=L):
    """What's built: stars, a small island with its flag, the boat, the waves."""
    return (''.join(star(x, y, s, t, T) for x, y, s, t in [(300, 26, 26, -12), (246, 54, 18, 10), (190, 22, 20, 6), (140, 66, 14, -8)])
            + island(255, 122, 112, 38, T) + flag(246, 70, 30, T) + boat(170, 112, 52, T) + waves(106, T))


def scene_arrival(T=L):
    """2 · The island reached: one big island, the flag planted on it, the boat come to its shore."""
    return (island(206, 136, 210, 72, T)
            + flag(196, 54, 50, T)
            + boat(96, 112, 56, T)
            + waves(130, T, calm=True))


def scene_flag(T=L):
    """3 · The flag planted, close up: the sand in front, one big flag, the sea a band behind it."""
    return (waves(74, T, calm=True)
            + f'<path d="M-20 176 Q179 92 378 176z" fill="{T["sand"]}"/>'
            + f'<path d="M40 176 Q179 118 318 176z" fill="{T["sandHi"]}" opacity="0.75"/>'
            + flag(160, 34, 96, T)
            + star(286, 40, 20, -10, T) + star(64, 52, 16, 8, T))


def scene_route(T=L):
    """4 · The route finished: the plans' dotted route across the sea, ending at the flag; the boat on its last stop."""
    dots = ''.join(f'<circle cx="{x}" cy="{y}" r="3.2" fill="{T["route"]}"/>' for x, y in
                   [(36, 128), (66, 120), (96, 115), (126, 113), (156, 114), (186, 112), (216, 106), (246, 96)])
    return (waves(96, T, calm=True)
            + island(292, 126, 118, 46, T)
            + flag(282, 62, 42, T)
            + dots
            + boat(238, 72, 44, T))


SCENES = [('الآن', '1 · What is built (the face already gone)', scene_now),
          ('الوصول إلى الجزيرة', '2 · The island reached — fewer, bigger things', scene_arrival),
          ('الراية مغروزة', '3 · The flag planted, close up', scene_flag),
          ('المسار اكتمل', '4 · The route finished, in the plans’ own language', scene_route)]


def svg(make, T=L):
    return (f'<svg viewBox="0 0 {W} {H}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style="display: block">'
            f'<defs><linearGradient id="sky-{make.__name__}" x1="0" y1="0" x2="0" y2="1">'
            f'<stop offset="0" stop-color="{T["skyFrom"]}"/><stop offset="1" stop-color="{T["skyTo"]}"/></linearGradient></defs>'
            f'<rect width="{W}" height="{H}" fill="url(#sky-{make.__name__})"/>{make(T)}</svg>')


def board(title, inner, h):
    return f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600&amp;display=swap">
<style>
body{{margin:0}}
</style>
</helmet>
<div dir="rtl" style="width: 390px; height: {h}px; box-sizing: border-box; background: #F4F5FB; font-family: 'Readex Pro', system-ui, sans-serif; color: #12141C; padding: 16px; display: flex; flex-direction: column; gap: 12px">
  {inner}
</div>
</x-dc>
</body>
</html>
'''


def shell(make):
    """The scene as the sheet shows it: the rounded box, then the sheet's own first words under it."""
    return (f'<span style="display: block; height: 176px; overflow: hidden; border-radius: 28px">{svg(make)}</span>'
            f'<span style="display: flex; flex-direction: column; align-items: center; gap: 2px; padding-top: 6px">'
            f'<span style="font-size: 15px; color: #5B6072">أنهيت بطاقات الرياضيات</span>'
            f'<span style="font-size: 56px; font-weight: 500; line-height: 60px; letter-spacing: -1px">12</span>'
            f'<span style="font-size: 17px; font-weight: 600">بطاقة راجعتها</span></span>')


root = sys.argv[1] if len(sys.argv) > 1 else None
if root:
    P = f'{root}/project'
    os.makedirs(P, exist_ok=True)
    for i, (ar, en, make) in enumerate(SCENES):
        open(f'{P}/SailorDone{i + 1}.dc.html', 'w').write(board(f'البحّار · نهاية التمرين {i + 1}', shell(make), 360))
    print(f'boards → {P}')

cards = ''.join(f'<section><h2>{ar}</h2><p>{en}</p><div class="phone">{shell(make)}</div></section>' for ar, en, make in SCENES)
open(f'{OUT}/preview.html', 'w').write(
    '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>نهاية التمرين</title>'
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600&display=swap">'
    "<style>body{margin:0;padding:24px;background:#E7E9F1;font-family:'Readex Pro',system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start}"
    'section{width:360px}h2{font-size:17px;margin:0 0 2px}p{margin:0 0 10px;font-size:12.5px;color:#5B6072}'
    '.phone{background:#F4F5FB;border-radius:24px;padding:16px}</style>'
    f'</head><body>{cards}</body></html>')
print(f'preview → {OUT}/preview.html')
