"""Home's welcome scene in «البحّار», round two on the two the user kept:
  ج — the flat editorial one (image copy 4). Shapes and colours stay; the line work is redrawn. Every line that was
      a stroke of even thickness (foam, sand edge, the plants' blades and veins, the marks on the headland) is now
      a filled shape that tapers to a point at both ends — the way an illustrator draws a line — so it reads sharp
      at any size instead of looking like a pen set to 2.4. A second board drops the lines altogether.
  ب — the minimal one (image copy 3). Same drawing, four colourways; and a second composition in the same
      language, with the sun sinking behind the headland.
Usage: python3 gen_hero_refs2.py   (writes preview-refs2.html beside it)"""
import importlib.util, math, os, sys

OUT = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('r1', os.path.join(OUT, 'gen_hero_refs.py'))
R1 = importlib.util.module_from_spec(spec)
_argv, sys.argv = sys.argv, ['gen']
spec.loader.exec_module(R1)
sys.argv = _argv
U, HEIGHT, OVER = R1.U, R1.HEIGHT, R1.OVER


# ── line work: a line is a shape, not a stroke ───────────────────────────────
def lens(x, y, w, h, t):
    """A long mark that tapers to a point at both ends: an arc of height `h`, at most `t` thick in the middle."""
    return (f'M{x:.1f} {y:.1f} Q{x + w/2:.1f} {y - h:.1f} {x + w:.1f} {y:.1f} '
            f'Q{x + w/2:.1f} {y - h + t:.1f} {x:.1f} {y:.1f}Z')


def taper(pts, t0, t1):
    """A tapering band along a run of points (a shore's edge): thick at one end, nothing at the other."""
    top, bottom = [], []
    n = len(pts) - 1
    for i, (x, y) in enumerate(pts):
        t = t0 + (t1 - t0) * (i / n)
        top.append((x, y - t / 2))
        bottom.append((x, y + t / 2))
    d = f'M{top[0][0]:.1f} {top[0][1]:.1f}'
    for x, y in top[1:]:
        d += f' L{x:.1f} {y:.1f}'
    for x, y in reversed(bottom):
        d += f' L{x:.1f} {y:.1f}'
    return d + 'Z'


def curve_pts(x0, y0, x1, y1, x2, y2, n=18):
    return [((1 - t) ** 2 * x0 + 2 * (1 - t) * t * x1 + t * t * x2,
             (1 - t) ** 2 * y0 + 2 * (1 - t) * t * y1 + t * t * y2) for t in (i / n for i in range(n + 1))]


def leaf(cx, cy, length, width, angle, col):
    """One blade: two curves meeting at a point, not a stroke with a round cap."""
    a = math.radians(angle)
    tx, ty = cx + length * math.sin(a), cy - length * math.cos(a)
    px, py = math.cos(a) * width, math.sin(a) * width
    mx, my = (cx + tx) / 2, (cy + ty) / 2
    return (f'<path d="M{cx:.1f} {cy:.1f} Q{mx + px:.1f} {my + py:.1f} {tx:.1f} {ty:.1f} '
            f'Q{mx - px:.1f} {my - py:.1f} {cx:.1f} {cy:.1f}Z" fill="{col}"/>')


# ── ج · the flat editorial scene, its lines redrawn ──────────────────────────
C_PAL = dict(sky='#F7C77E', sun='#FBE3D2', head='#1F5F73', headHi='#BFE4EE', sea='#3FA8CC', foam='#FFFFFF',
             sand='#F6E7CD', sandHi='#FFFFFF', boatHull='#1F5F73', boatSail='#FFFFFF', boatJib='#F2866B',
             plants=('#1F5F73', '#E9728C', '#E4A93C', '#2E8F95'), seed='#FBE3D2')


def scene_c2(idp, lines=True):
    p = C_PAL
    horizon = 118
    o = [f'<rect width="{U}" height="{HEIGHT}" fill="{p["sky"]}"/>',
         f'<circle cx="{U*0.52:.0f}" cy="78" r="66" fill="{p["sun"]}"/>',
         f'<rect y="{horizon}" width="{U}" height="{HEIGHT - horizon}" fill="{p["sea"]}"/>',
         f'<path d="M0 54 Q46 58 74 84 Q104 108 150 118 L0 118z" fill="{p["head"]}"/>']
    if lines:
        # foam: long tapered crescents, thicker in the middle, pointed at both ends
        o += [f'<path d="{lens(x, y, w, h, t)}" fill="{p["foam"]}" opacity="{op}"/>' for x, y, w, h, t, op in
              ((186, 136, 92, 7, 6.5, 0.95), (258, 154, 74, 6, 5.5, 0.85), (150, 164, 64, 5, 5, 0.8),
               (250, 180, 86, 6, 5.5, 0.85), (176, 196, 58, 5, 4.5, 0.75))]
    # the beach: a band along the foot, its edge sweeping down from the end side to the near corner
    shore = curve_pts(-6, 196, 120, 228, U + 6, 268, 26)
    beach = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in shore) + f' L{U + 6} {HEIGHT + 6} L-6 {HEIGHT + 6}Z'
    o.append(f'<path d="{beach}" fill="{p["sand"]}"/>')
    if lines:
        # the water's edge on it: a band thick where the water runs up, thinning as it goes
        o.append(f'<path d="{taper(shore, 7, 1.6)}" fill="{p["sandHi"]}" opacity="0.9"/>')
    o.append(f'<g transform="translate({U*0.78:.0f} 150)"><path d="M10 -24 V0" stroke="{p["boatHull"]}" stroke-width="1.8"/>'
             f'<path d="M12 -24 V-2 H26 Q22 -13 12 -24z" fill="{p["boatSail"]}"/>'
             f'<path d="M8 -20 V-2 H-2 Q2 -11 8 -20z" fill="{p["boatJib"]}"/>'
             f'<path d="M-6 0 H28 L23 8 H-1z" fill="{p["boatHull"]}"/></g>')

    def fan(x, base, s, col, seed_col):
        blades = ''.join(leaf(0, 0, 34 + (abs(a) % 13), 7.5, a, col) for a in range(-66, 67, 22))
        seeds = '' if not lines else ''.join(
            f'<ellipse cx="{math.sin(math.radians(a))*9:.1f}" cy="{-13 - abs(a)/10:.1f}" rx="1.7" ry="3" '
            f'fill="{seed_col}" opacity="0.85" transform="rotate({a} {math.sin(math.radians(a))*9:.1f} {-13 - abs(a)/10:.1f})"/>'
            for a in range(-44, 45, 22))
        return f'<g transform="translate({x} {base}) scale({s})">{blades}{seeds}</g>'

    def frond(x, base, s, col):
        stem = f'<path d="{taper(curve_pts(0, 0, -3, -18, -2, -34, 10), 3.4, 1.2)}" fill="{col}"/>'
        leaves = ''.join(leaf(dx, dy, 15, 5.5, rot, col) for dx, dy, rot in
                         ((-9, -20, -52), (-2, -31, -10), (7, -22, 44), (-5, -9, -34), (6, -7, 38)))
        return f'<g transform="translate({x} {base}) scale({s})">{stem}{leaves}</g>'
    pl = p['plants']
    o.append(fan(26, HEIGHT - 2, 1.25, pl[0], p['seed']) + fan(92, HEIGHT + 4, 1.0, pl[1], '#FFF0D8')
             + frond(150, HEIGHT + 2, 1.15, pl[2]) + fan(226, HEIGHT + 6, 1.15, pl[3], p['seed'])
             + frond(300, HEIGHT - 4, 1.3, pl[1]) + fan(340, HEIGHT + 2, 1.0, pl[2], '#FFF0D8'))
    return ''.join(o)


# ── ب · the minimal scene, in four colourways, and a second composition ──────
B_WAYS = [
    ('كما هو', 'As drawn', dict(sky=('#2E8F95', '#9FB9B4', '#F0BBB0'), sun='#F2714F', head='#101418', sea='#2E9B9B',
                                shallow=('#39A7A5', '#BFE2DC', '#EDEDE6'), sand='#D9D9D2', glint='#E88468',
                                ink='#17323A', sub='#4C6B72', card='#FFFFFF', page='#EFEFEA')),
    ('ألوان البحّار', 'Sailor’s own colours', dict(sky=('#CBE9F7', '#E4F1FA', '#FFF1DA'), sun='#FFC95C', head='#1F5F73',
                                                 sea='#2E9BDA', shallow=('#4DB4E6', '#BFE6F5', '#F2F7EC'), sand='#E8D497',
                                                 glint='#FFD98A', ink='#12141C', sub='#3C4A5E', card='#FBEBD2', page='#F4F5FB')),
    ('غروب دافئ', 'Warm sunset', dict(sky=('#F79A5E', '#F6C39A', '#F7DCC8'), sun='#E8453F', head='#3A2350',
                                     sea='#2D6FA6', shallow=('#3E86B8', '#C9E2EC', '#F3E9DC'), sand='#EBD6B8',
                                     glint='#F0785A', ink='#2B1736', sub='#5B4066', card='#FFF0DC', page='#FBF0E4')),
    ('ليل', 'Night', dict(sky=('#101C3A', '#22365C', '#3C4E74'), sun='#E7ECF6', head='#070B12', sea='#16365B',
                          shallow=('#1E4874', '#3C6B94', '#63829C'), sand='#49566B', glint='#CBD8EE',
                          ink='#EEF1FA', sub='#AEBBD4', card='#1E2A48', page='#0F1A2E')),
]


def scene_b2(pal, idp, sunk=False):
    """`sunk`: the second composition — the sun half behind the headland, the headland on the other side."""
    sky, sun, head, sea, shallow, sand, glint = (pal['sky'], pal['sun'], pal['head'], pal['sea'], pal['shallow'], pal['sand'], pal['glint'])
    horizon = 162
    sx = U * 0.32 if sunk else U * 0.56
    o = [f'<defs><linearGradient id="sB{idp}" x1="0" y1="0" x2="0" y2="1">'
         f'<stop offset="0" stop-color="{sky[0]}"/><stop offset="0.5" stop-color="{sky[1]}"/><stop offset="1" stop-color="{sky[2]}"/></linearGradient>'
         f'<linearGradient id="shB{idp}" x1="0" y1="0" x2="0.2" y2="1">'
         f'<stop offset="0" stop-color="{shallow[0]}"/><stop offset="0.55" stop-color="{shallow[1]}"/><stop offset="1" stop-color="{shallow[2]}"/></linearGradient></defs>',
         f'<rect width="{U}" height="{HEIGHT}" fill="url(#sB{idp})"/>',
         f'<circle cx="{sx:.0f}" cy="{104 if sunk else 96}" r="{42 if sunk else 38}" fill="{sun}"/>',
         f'<rect y="{horizon}" width="{U}" height="{HEIGHT - horizon}" fill="{sea}"/>']
    if sunk:
        # the headland comes in from the greeting's side and swallows the sun's foot
        o.append(f'<path d="M{U} 44 Q{U*0.76:.0f} 58 {U*0.62:.0f} 96 Q{U*0.5:.0f} 124 {U*0.36:.0f} 132 '
                 f'Q{U*0.2:.0f} 140 {U*0.1:.0f} {horizon} L{U} {horizon}z" fill="{head}"/>')
        o.append(f'<path d="M0 {horizon + 2} Q120 {horizon + 16} {U*0.9:.0f} {HEIGHT} L0 {HEIGHT}z" fill="url(#shB{idp})"/>')
        o.append(f'<path d="M0 252 Q96 258 168 {HEIGHT} L0 {HEIGHT}z" fill="{sand}"/>')
    else:
        o.append(f'<path d="M0 60 Q44 72 58 104 Q78 120 104 128 Q140 136 168 {horizon} L0 {horizon}z" fill="{head}"/>')
        o.append(f'<path d="M0 {horizon + 4} Q120 {horizon + 10} 196 {HEIGHT} L0 {HEIGHT}z" fill="url(#shB{idp})"/>')
        o.append(f'<path d="M0 240 Q78 246 126 {HEIGHT} L0 {HEIGHT}z" fill="{sand}"/>')
    # the light on the water: flat zigzag slivers under the sun, fading as they come forward
    for i, (y, w, h) in enumerate(((176, 22, 5), (188, 30, 6), (200, 24, 5), (212, 32, 7), (226, 20, 5), (240, 26, 6))):
        o.append(f'<path d="M{sx - w:.0f} {y} L{sx + w:.0f} {y - h} L{sx + w*0.6:.0f} {y + h*0.6:.0f} L{sx - w*0.7:.0f} {y + h*0.2:.0f}z" '
                 f'fill="{glint}" opacity="{0.92 - i*0.1:.2f}"/>')
    bx = U * 0.74 if not sunk else U * 0.64
    o.append(f'<g transform="translate({bx:.0f} {206 if not sunk else 214})"><path d="M10 -26 V0" stroke="{head}" stroke-width="1.8"/>'
             f'<path d="M12 -26 V-2 H28 Q24 -14 12 -26z" fill="#FFFFFF"/><path d="M8 -22 V-2 H-2 Q2 -12 8 -22z" fill="{sun}"/>'
             f'<path d="M-6 0 H30 L25 8 H-1z" fill="{head}"/></g>')
    return ''.join(o)


def chrome(pal):
    return dict(ink=pal['ink'], sub=pal['sub'], pill='rgba(255,255,255,0.16)' if pal['card'].startswith('#1') else '#FFFFFF',
                page=pal['page'], card=pal['card'], cardInk=pal['ink'], cardSub=pal['sub'], night=False)


if __name__ == '__main__':
    parts = []
    parts.append(f'<section><h2>ج · الخطوط مرسومة شكلًا</h2>'
                 f'{R1.frame(1180, R1.C, lambda i: scene_c2(i, True), "c2w", True)}'
                 f'{R1.frame(390, R1.C, lambda i: scene_c2(i, True), "c2p")}</section>')
    parts.append(f'<section><h2>ج · بلا خطوط</h2>'
                 f'{R1.frame(390, R1.C, lambda i: scene_c2(i, False), "c3p")}</section>')
    for k, (ar, en, pal) in enumerate(B_WAYS):
        parts.append(f'<section><h2>ب · {ar}</h2>{R1.frame(390, chrome(pal), lambda i, p=pal: scene_b2(p, i), f"b{k}")}</section>')
    parts.append(f'<section><h2>ب٢ · الشمس خلف الرأس</h2>'
                 f'{R1.frame(390, chrome(B_WAYS[1][2]), lambda i: scene_b2(B_WAYS[1][2], i, True), "bs")}</section>')
    open(f'{OUT}/preview-refs2.html', 'w').write(
        '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>ترويسة البحّار · ٢</title>'
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600&display=swap">'
        "<style>body{margin:0;padding:24px;background:#E7E9F1;font-family:'Readex Pro',system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:22px}"
        'section{display:flex;flex-direction:column;gap:10px}h2{font-size:17px;margin:0}</style></head><body>' + ''.join(parts) + '</body></html>')
    print(f'preview → {OUT}/preview-refs2.html')
