"""The three scenes the user kept (ج الشاطئ، ب الأقل، ب٢ الشمس خلف الرأس), each with a little joy added for
children — without turning them into another scene. The base drawings are the ones in the app (core's
lib/sailorSceneStyles, mirrored here by gen_hero_refs2.py); joy is a layer over them, so each keeps its own
character:
  · a warm ring of light around the sun (never covering it);
  · a few birds, drawn as tapering shapes;
  · one dolphin leaping where the water is clear;
  · the shore's sand gets shells and a starfish, its headland a little flag, one plant comes into flower;
  · a handful of sparkles where the light meets the water.
Usage: python3 gen_joyful.py   (writes preview-joyful.html beside it)"""
import importlib.util, math, os, sys

OUT = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('r2', os.path.join(OUT, 'gen_hero_refs2.py'))
R2 = importlib.util.module_from_spec(spec)
_argv, sys.argv = sys.argv, ['gen']
spec.loader.exec_module(R2)
sys.argv = _argv
R1, U, H = R2.R1, R2.U, R2.HEIGHT


# ── the joyful layer, piece by piece ──
def rays(cx, cy, r, col, n=10, length=11, op=0.75):
    """Short petals set off from the sun, as a child draws it; they never touch the disc, which stays flat."""
    out = []
    for i in range(n):
        a = 2 * math.pi * i / n
        dx, dy, px, py = math.cos(a), math.sin(a), -math.sin(a), math.cos(a)
        bx, by = cx + dx * (r + 5), cy + dy * (r + 5)
        tx, ty = cx + dx * (r + 5 + length), cy + dy * (r + 5 + length)
        w = 3.2
        out.append(f'<path d="M{bx + px*w:.1f} {by + py*w:.1f} Q{tx + px*w*0.4:.1f} {ty + py*w*0.4:.1f} {tx:.1f} {ty:.1f} '
                   f'Q{tx - px*w*0.4:.1f} {ty - py*w*0.4:.1f} {bx - px*w:.1f} {by - py*w:.1f}Z" fill="{col}" opacity="{op}"/>')
    return ''.join(out)


def bird(x, y, s, col):
    """Two tapering strokes meeting at the body: a bird that keeps its shape at any size."""
    w, t = 9 * s, 2.6 * s
    return (f'<path d="M{x - 2*w:.1f} {y} Q{x - w:.1f} {y - w*0.8:.1f} {x:.1f} {y - w*0.1:.1f} '
            f'Q{x - w:.1f} {y - w*0.8 + t:.1f} {x - 2*w:.1f} {y}Z" fill="{col}"/>'
            f'<path d="M{x + 2*w:.1f} {y} Q{x + w:.1f} {y - w*0.8:.1f} {x:.1f} {y - w*0.1:.1f} '
            f'Q{x + w:.1f} {y - w*0.8 + t:.1f} {x + 2*w:.1f} {y}Z" fill="{col}"/>')


def birds(x, y, s, col):
    return bird(x, y, s, col) + bird(x + 26 * s, y - 13 * s, s * 0.78, col) + bird(x + 48 * s, y + 5 * s, s * 0.62, col)


def dolphin(x, y, s, body, belly):
    return (f'<g transform="translate({x} {y}) scale({s})">'
            f'<path d="M22 -2 C14 -16 -6 -20 -18 -10 C-12 -14 2 -12 8 -2 C2 6 -10 8 -20 4 C-6 12 14 10 22 -2Z" fill="{body}"/>'
            f'<path d="M14 2 C6 8 -6 9 -16 5 C-6 6 4 3 10 -2Z" fill="{belly}"/>'
            f'<path d="M-2 -13 C0 -19 5 -21 9 -19 C4 -17 1 -15 -1 -11Z" fill="{body}"/>'
            f'<path d="M-18 -10 C-26 -14 -30 -12 -32 -6 C-27 -9 -23 -9 -19 -7Z" fill="{body}"/>'
            f'<path d="M-20 4 C-28 6 -31 10 -30 15 C-27 10 -23 8 -19 7Z" fill="{body}"/></g>')


def sparkle(x, y, r, col, op=0.9):
    return (f'<path d="M{x} {y - r} L{x + r*0.32:.1f} {y - r*0.32:.1f} L{x + r} {y} L{x + r*0.32:.1f} {y + r*0.32:.1f} '
            f'L{x} {y + r} L{x - r*0.32:.1f} {y + r*0.32:.1f} L{x - r} {y} L{x - r*0.32:.1f} {y - r*0.32:.1f}Z" '
            f'fill="{col}" opacity="{op}"/>')


def starfish(x, y, r, col):
    pts = []
    for i in range(10):
        a = math.radians(-90 + i * 36)
        rad = r if i % 2 == 0 else r * 0.44
        pts.append(f'{x + rad*math.cos(a):.1f},{y + rad*math.sin(a):.1f}')
    return f'<polygon points="{" ".join(pts)}" fill="{col}"/>'


def shell(x, y, r, col, line):
    ribs = ''.join(f'<path d="M{x} {y} L{x + r*math.cos(math.radians(-150 + i*30)):.1f} {y + r*math.sin(math.radians(-150 + i*30)):.1f}" '
                   f'stroke="{line}" stroke-width="0.9" opacity="0.5"/>' for i in range(1, 5))
    return f'<path d="M{x - r} {y} a{r} {r} 0 0 1 {2*r} 0z" fill="{col}"/>{ribs}'


def flag(x, base, h, pole, cloth):
    return (f'<path d="M{x} {base} V{base - h}" stroke="{pole}" stroke-width="1.8" stroke-linecap="round"/>'
            f'<path d="M{x} {base - h} L{x + h*0.5:.1f} {base - h*0.78:.1f} L{x} {base - h*0.56:.1f}Z" fill="{cloth}"/>')


# ── ج · the shore, with joy ──
def shore_joy(idp):
    base = R2.scene_c2(idp, True)
    p = R2.C_PAL
    o = [base]
    o.append(birds(56, 50, 1, '#1F5F73'))
    o.append(flag(96, 104, 22, '#1F5F73', '#E9728C'))        # on the headland's shoulder
    o.append(dolphin(round(U * 0.34), 184, 0.9, '#1F5F73', '#CFEFF2'))
    # on the sand: a starfish and two shells, flat shapes with no outline
    o.append(starfish(72, 262, 9, '#E9728C') + shell(124, 276, 8, '#FBE3D2', '#E4A93C') + shell(196, 290, 7, '#FFF0D8', '#E9728C'))
    # one plant in flower, and sparkles where the light sits on the water
    o.append(''.join(f'<circle cx="{92 + dx}" cy="{H - 34 + dy}" r="3.2" fill="{c}"/>'
                     for dx, dy, c in ((-12, -6, '#FFD54A'), (0, -14, '#FFF0D8'), (13, -5, '#FFD54A'))))
    o.append(sparkle(238, 146, 5, '#FFFFFF') + sparkle(300, 168, 4, '#FFFFFF', 0.8) + sparkle(168, 186, 4.5, '#FFFFFF', 0.75))
    return ''.join(o)


# ── ب / ب٢ · the minimal ones, with joy (three touches only, so they stay minimal) ──
def minimal_joy(way, idp, sunk=False):
    pal = dict(R2.B_WAYS[way][2])
    base = R2.scene_b2(pal, idp, sunk)
    sx = U * 0.32 if sunk else U * 0.56
    sy = 104 if sunk else 96
    r = 42 if sunk else 38
    o = [base]
    o.append(rays(round(sx), sy, r, pal['sun'], 10, 10, 0.7))
    o.append(birds(U * 0.72 if sunk else U * 0.2, 66, 0.9, pal['head']))
    # clear of the light on the water and of the shallows, out in the open blue
    o.append(dolphin(round(U * (0.52 if sunk else 0.74)), 264 if sunk else 268, 0.85, pal['head'], pal['shallow'][1]))
    o.append(sparkle(sx + 44, 172, 4.5, pal['glint']) + sparkle(sx - 52, 196, 4, pal['glint'], 0.75))
    return ''.join(o)


WAYS = [(1, 'ألوان البحّار'), (2, 'غروب دافئ')]
VIEWS = [('ج · الشاطئ', 'Shore', lambda i: R2.scene_c2(i, True), lambda i: shore_joy(i), R1.C),
         ('ب · الأقل (ألوان البحّار)', 'Minimal, Sailor colours', lambda i: R2.scene_b2(R2.B_WAYS[1][2], i),
          lambda i: minimal_joy(1, i), None),
         ('ب · الأقل (غروب دافئ)', 'Minimal, warm sunset', lambda i: R2.scene_b2(R2.B_WAYS[2][2], i),
          lambda i: minimal_joy(2, i), None),
         ('ب٢ · الشمس خلف الرأس', 'Sun behind the headland', lambda i: R2.scene_b2(R2.B_WAYS[1][2], i, True),
          lambda i: minimal_joy(1, i, True), None)]


def chrome_for(k):
    return R1.C if k == 0 else R2.chrome(R2.B_WAYS[1 if k != 2 else 2][2])


if __name__ == '__main__':
    rows = ''
    for k, (ar, en, plain, joy, _) in enumerate(VIEWS):
        c = chrome_for(k)
        rows += (f'<section><h2>{ar}</h2><div class="pair">'
                 f'<figure><figcaption>كما هو</figcaption>{R1.frame(390, c, plain, f"p{k}")}</figure>'
                 f'<figure><figcaption>+ مرح</figcaption>{R1.frame(390, c, joy, f"j{k}")}</figure></div></section>')
    open(f'{OUT}/preview-joyful.html', 'w').write(
        '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>مرح</title>'
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600&display=swap">'
        "<style>body{margin:0;padding:24px;background:#E7E9F1;font-family:'Readex Pro',system-ui,sans-serif;display:flex;flex-direction:column;gap:24px}"
        'h2{font-size:18px;margin:0 0 10px}.pair{display:flex;flex-wrap:wrap;gap:16px}figure{margin:0}'
        'figcaption{font-size:12.5px;color:#5B6072;padding-bottom:6px}</style></head><body>' + rows + '</body></html>')
    print(f'preview → {OUT}/preview-joyful.html')
