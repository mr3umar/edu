"""The scene over a finished practice in «البحّار», drawn with the island kit (design/kids-theme/gen_kit_single.py:
flat, three tones a surface, light from the top left, textured sand, cliff and grass) instead of the plain shapes
that were there. A banner 358×176: the island reached, its landmark on top, the boat come in to its shore.
Variants: the lighthouse, the hut, the peak. Usage: python3 gen_kit_scene.py  (writes preview.html beside it)"""
import math, os, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.join(HERE, '..', 'kids-theme', 'gen_kit_single.py')
W, H = 358, 176

# The kit's palette and pieces (everything it defines before its own board).
src = open(KIT).read()
pieces, frame = src.split('# ── the style frame ──')
tmp = tempfile.mkdtemp()
os.makedirs(f'{tmp}/project', exist_ok=True)
# The kit's helpers run a chain of generators; one of them reads this file (a clip path it doesn't need here).
open(f'{tmp}/clip.svg', 'w').write('')
sys.argv = ['x', tmp, f'{tmp}/clip.svg']
K: dict = {'__name__': 'kit', '__file__': KIT}
exec(pieces, K)
# Its defs (filters and textures) come from the board's own head; built at its size, which covers ours.
defs_src = frame.split('# white splashes on the open sea')[0]
exec(defs_src, K)
DEFS = K['svg'][1]
C = K['C']
island, tree_palm, bush, rocks, flowers = K['island'], K['tree_palm'], K['bush'], K['rocks'], K['flowers']
LANDMARK = {'lighthouse': K['lm_lighthouse'], 'hut': K['lm_hut'], 'peak': K['lm_peak']}


def splash(x, y, r=1.0):
    return (f'<g transform="translate({x} {y}) scale({r})" fill="#FFFFFF">'
            f'<path d="M-9 2 q4 -6 9 -2 q5 -4 9 2 q-9 3 -18 0z" opacity="0.85"></path>'
            f'<circle cx="-6" cy="-6" r="1.6" opacity="0.85"></circle><circle cx="0" cy="-9" r="2" opacity="0.9"></circle>'
            f'<circle cx="6" cy="-6" r="1.4" opacity="0.8"></circle></g>')


def boat(x, y, w=46):
    """Sailor's boat (components/sailor/SeaMarks), come in to the shore."""
    s = w / 30
    return (f'<g transform="translate({x} {y}) scale({s})">'
            f'<ellipse cx="15" cy="25" rx="15" ry="3" fill="#1A6FA8" opacity="0.22"></ellipse>'
            f'<path d="M16 2 V17 H5 Z" fill="#FFFFFF" stroke="#5CC3EE" stroke-width="1.6" stroke-linejoin="round"></path>'
            f'<path d="M18 5 V17 H25 Z" fill="#FFFFFF" stroke="#5CC3EE" stroke-width="1.6" stroke-linejoin="round" opacity="0.9"></path>'
            f'<path d="M16 2 L20 3.5 L16 5z" fill="#8E78FF"></path>'
            f'<path d="M2 18 H28 L24 24 H7 Z" fill="{C["wood"]}"></path>'
            f'<path d="M15 18 H28 L24 24 H15z" fill="{C["woodSh"]}"></path></g>')


def flag(x, y, h=30):
    """The route's end mark, as the plan cards fly it."""
    s = h / 22
    return (f'<g transform="translate({x} {y}) scale({s})">'
            f'<path d="M15 3 V21" stroke="{C["trunkSh"]}" stroke-width="2.2" stroke-linecap="round"></path>'
            f'<path d="M15 3 L2 7 L15 11z" fill="#8E78FF" stroke="#FFFFFF" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke"></path>'
            f'<circle cx="15" cy="2.5" r="1.8" fill="#FFC93D"></circle></g>')


def sea():
    """The kit's open water: its depth, grain and blotches, then a scatter of wave marks."""
    o = [f'<rect width="{W}" height="{H}" fill="url(#seaDepth)"></rect>',
         f'<rect width="{W}" height="{H}" fill="#0E4F7A" filter="url(#grain)" opacity="0.22"></rect>',
         f'<rect width="{W}" height="{H}" fill="#0F5E93" filter="url(#blotchDark)" opacity="0.45"></rect>',
         f'<rect width="{W}" height="{H}" fill="#7FD3F5" filter="url(#blotchLight)" opacity="0.4"></rect>']
    for i in range(14):
        x = (i * 97 + (i * i * 31) % 53) % W
        y = (i * 61 + (i * i * 17) % 89) % H
        sc = 0.6 + ((i * 37) % 7) / 9
        col, op = ('#FFFFFF', 0.45) if i % 3 else ('#1A6FA8', 0.32)
        w = 8 * sc
        o.append(f'<path d="M{x:.0f} {y:.0f} q{w:.1f} -{w * 1.1:.1f} {w * 2:.1f} 0 q-{w:.1f} -{w * 0.6:.1f} -{w * 2:.1f} 0z" fill="{col}" opacity="{op}"></path>')
    return ''.join(o)


def grass_top(topd, cx, cy, rx, ry, key):
    """The island's green top, the kit's way: one base, its texture, light from the top left."""
    return (f'<defs><clipPath id="top{key}"><path d="{topd}"></path></clipPath></defs>'
            f'<path d="{topd}" fill="{C["grass"]}"></path>'
            f'<g clip-path="url(#top{key})">'
            f'<rect x="{cx - rx:.0f}" y="{cy - ry:.0f}" width="{rx * 2:.0f}" height="{ry * 2:.0f}" fill="url(#grassTex)"></rect>'
            f'<path d="{K["blob"](cx - 8, cy - 6, rx, ry, 0.7, 0.72)}" fill="{C["grassHi"]}" opacity="0.5"></path>'
            f'<path d="{K["blob"](cx + 14, cy + 12, rx, ry, 0.7, 0.86)}" fill="{C["grassSh"]}" opacity="0.45"></path></g>')


def scene(landmark='lighthouse', key='a'):
    """The island reached: it sits at the reading side, the boat come in on the open water before it."""
    cx, cy, rx, ry, sd = 246, 150, 104, 66, 0.7
    parts, topd = island(cx, cy, rx, ry, sd, key)
    on = LANDMARK[landmark]()
    lm_y = cy - 24 if landmark != 'peak' else cy - 18
    return (sea()
            + ''.join(splash(x, y, r) for x, y, r in ((54, 54, 0.9), (118, 118, 0.7), (26, 132, 0.6), (330, 36, 0.7)))
            + '<g filter="url(#rough)">' + ''.join(parts) + '</g>'
            + grass_top(topd, cx, cy, rx, ry, key)
            + f'<g transform="translate({cx - 4} {lm_y}) scale(1.05)">{on}</g>'
            + f'<g transform="translate({cx - 72} {cy - 8})">{tree_palm(0.78)}</g>'
            + f'<g transform="translate({cx + 60} {cy - 2})">{tree_palm(0.66, flip=True)}</g>'
            + f'<g transform="translate({cx - 40} {cy + 6})">{bush(0.8)}</g>'
            + f'<g transform="translate({cx + 26} {cy + 10})">{flowers(0.9)}</g>'
            + f'<g transform="translate({cx - 96} {cy + 4})">{rocks(0.7)}</g>'
            + flag(cx + 28, lm_y - 30, 26)
            + boat(96, 104, 50))


VARIANTS = [('lighthouse', 'المنارة', 'The lighthouse on the island'),
            ('hut', 'الكوخ', 'The hut on the island'),
            ('peak', 'القمة', 'The peak on the island')]


def svg(landmark, key):
    return (f'<svg aria-hidden="true" viewBox="0 0 {W} {H}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style="display: block">'
            f'<defs>{DEFS.split("<defs>", 1)[1].rsplit("</defs>", 1)[0]}</defs>{scene(landmark, key)}</svg>')


def shell(landmark, key):
    return (f'<span style="display: block; height: 176px; overflow: hidden; border-radius: 28px">{svg(landmark, key)}</span>'
            f'<span style="display: flex; flex-direction: column; align-items: center; gap: 2px; padding-top: 8px">'
            f'<span style="font-size: 15px; color: #5B6072">أنهيت بطاقات الرياضيات</span>'
            f'<span style="font-size: 56px; font-weight: 500; line-height: 60px; letter-spacing: -1px">12</span>'
            f'<span style="font-size: 17px; font-weight: 600">بطاقة راجعتها</span></span>')


if __name__ == '__main__':
    cards = ''.join(f'<section><h2>{ar}</h2><p>{en}</p><div class="phone">{shell(name, name[:2])}</div></section>'
                    for name, ar, en in VARIANTS)
    open(f'{HERE}/preview-kit.html', 'w').write(
        '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>نهاية التمرين · الطقم</title>'
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600&display=swap">'
        "<style>body{margin:0;padding:24px;background:#E7E9F1;font-family:'Readex Pro',system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start}"
        'section{width:360px}h2{font-size:17px;margin:0 0 2px}p{margin:0 0 10px;font-size:12.5px;color:#5B6072}'
        '.phone{background:#F4F5FB;border-radius:24px;padding:16px}</style>'
        f'</head><body>{cards}</body></html>')
    print(f'preview → {HERE}/preview-kit.html')
