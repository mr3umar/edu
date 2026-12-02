"""I5 knowledge map, 'growing world': a cartoon game map in flat vector (style reference: the user's /workspace/tmp images,
not copied). The map starts as one island for the first subject; each new subject raises a neighbour island, joined by a
wooden bridge or a narrow neck of shared land. Topics are regions inside an island; their borders are footpaths with
white dots. Learned share deepens a region's grass; not started = fog. AI only on the deck; the icon has no word."""
import json, math, sys, os
ROOT, CLIPF = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
src = open(f'{here}/gen_ivar.py').read().split('# ═════════════ I2')[0]
g = {'__file__': f'{here}/gen_ivar.py', '__name__': 'helpers'}
sys.argv = ['x', ROOT, CLIPF]
exec(src, g)
DECK, page = g['DECK'], g['page']

# ── shared bits ──
CUT = 'M6 3h12l4 6-10 12L2 9z'; FACETS = 'M2 9h20M9 3l3 18 3-18'
ROUGH = 'M5 10 L9 4 L16 5 L21 11 L15 20 L7 18z'
SPARK = 'M20 0c.3 1.7 1.3 2.7 3 3-1.7.3-2.7 1.3-3 3-.3-1.7-1.3-2.7-3-3 1.7-.3 2.7-1.3 3-3z'
def gem_inner(kind):
    if kind == 'rough': return f'<path d="{ROUGH}" fill="#B9B3D6" stroke="#FFFFFF" stroke-width="2.5" paint-order="stroke"></path>'
    s = f'<path d="{CUT}" fill="#7C5CF0" stroke="#FFFFFF" stroke-width="2.5" paint-order="stroke"></path><path d="{FACETS}" stroke="#FFFFFF" stroke-width="1.2" fill="none" opacity="0.55"></path>'
    return s + (f'<path d="{SPARK}" fill="#FFC93D"></path>' if kind == 'spark' else '')
def gem(kind, size=16):
    return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" style="vertical-align: -3px; overflow: visible">{gem_inner(kind)}</svg>'
def sgem(kind, x, y, s=0.6):
    return f'<g transform="translate({x:.1f} {y:.1f}) scale({s})">{gem_inner(kind)}</g>'
def mix(a, b, t):
    pa, pb = [int(a[i:i + 2], 16) for i in (1, 3, 5)], [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return '#' + ''.join(f'{round(x + (y - x) * t):02X}' for x, y in zip(pa, pb))

def blob_pts(cx, cy, rx, ry, seed, k=1.0, n=30):
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        r = 1 + 0.09 * math.cos(2 * t + seed) + 0.07 * math.cos(3 * t + seed * 1.7) + 0.05 * math.sin(5 * t + seed * 2.3)
        pts.append((cx + rx * k * r * math.cos(t), cy + ry * k * r * math.sin(t)))
    return pts
def smooth(pts):
    n = len(pts); d = f'M{pts[0][0]:.1f} {pts[0][1]:.1f}'
    for i in range(n):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        d += f' C{p1[0] + (p2[0] - p0[0]) / 6:.1f} {p1[1] + (p2[1] - p0[1]) / 6:.1f} {p2[0] - (p3[0] - p1[0]) / 6:.1f} {p2[1] - (p3[1] - p1[1]) / 6:.1f} {p2[0]:.1f} {p2[1]:.1f}'
    return d + 'Z'
def blob(cx, cy, rx, ry, seed, k=1.0): return smooth(blob_pts(cx, cy, rx, ry, seed, k))
def neck(a, b, w, k=1.0):  # a narrow strip of land between two points, as a smooth closed shape
    (x1, y1), (x2, y2) = a, b
    L = math.hypot(x2 - x1, y2 - y1); ux, uy = (x2 - x1) / L, (y2 - y1) / L; nx, ny = -uy, ux
    pts = []
    for i in range(9):
        t = i / 8; x = x1 + (x2 - x1) * t; y = y1 + (y2 - y1) * t
        ww = w * k * (1.0 - 0.35 * math.sin(math.pi * t))  # thinner in the middle
        pts.append((x + nx * ww, y + ny * ww))
    for i in range(9):
        t = 1 - i / 8; x = x1 + (x2 - x1) * t; y = y1 + (y2 - y1) * t
        ww = w * k * (1.0 - 0.35 * math.sin(math.pi * t))
        pts.append((x - nx * ww, y - ny * ww))
    return smooth(pts)

# landmarks and trees (foot at 0,0), two-tone flat
LM = {
  'palm': '<path d="M0 0 C0 -12 2 -22 5 -30" stroke="#8A5A2B" stroke-width="3.5" fill="none" stroke-linecap="round"></path><path d="M5 -30 c-10 -5 -18 -2 -20 4 c7 -3 13 -3 20 -4z M5 -30 c8 -6 16 -4 18 2 c-6 -2 -12 -2 -18 -2z M5 -30 c-2 -8 3 -13 9 -14 c-4 3 -6 8 -9 14z" fill="#2F9E5B"></path>',
  'peak': '<path d="M-22 2 L-5 -32 L4 -19 L11 -28 L26 2z" fill="#8E7A69"></path><path d="M-22 2 L-5 -32 L-2 2z" fill="#A8927E"></path><path d="M-10 -22 L-5 -32 L0 -24 L-3 -21z M7 -23 L11 -28 L15 -21z" fill="#FFFFFF"></path>',
  'light': '<path d="M-6 2 L-4 -26 H4 L6 2z" fill="#FFFFFF"></path><path d="M-5.4 -6 H5.4 M-4.8 -16 H4.8" stroke="#FF7A59" stroke-width="5"></path><rect x="-6" y="-34" width="12" height="9" rx="3" fill="#FFC93D"></rect><path d="M-7 -35 L0 -41 L7 -35z" fill="#FF7A59"></path>',
  'hut': '<path d="M-12 0 V-13 H12 V0z" fill="#E0A464"></path><path d="M-16 -12 L0 -26 L16 -12z" fill="#C4874A"></path><path d="M-16 -12 L0 -26 L0 -12z" fill="#D69A5A"></path><rect x="-3" y="-8" width="6" height="8" rx="1.5" fill="#8A5A2B"></rect>',
  'flower': '<path d="M0 2 V-12" stroke="#3E9E5E" stroke-width="2.5"></path><circle cx="0" cy="-16" r="6" fill="#FF8FB1"></circle><circle cx="0" cy="-16" r="2.5" fill="#FFC93D"></circle><path d="M-10 2 V-8" stroke="#3E9E5E" stroke-width="2.5"></path><circle cx="-10" cy="-11" r="4.5" fill="#FFFFFF"></circle>',
  'rocks': '<path d="M-14 2 Q-14 -12 -4 -12 Q4 -12 4 2z" fill="#9AA5B4"></path><path d="M2 2 Q2 -7 9 -7 Q16 -7 16 2z" fill="#B8C1CC"></path>',
  'cactus': '<path d="M0 2 V-26 M0 -14 H-8 V-22 M0 -10 H8 V-18" stroke="#3E9E5E" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>',
  'dune': '<path d="M-22 2 Q-8 -16 6 2z M-2 2 Q10 -10 22 2z" fill="#E3BF7A"></path>',
  'tent': '<path d="M-14 2 L0 -22 L14 2z" fill="#FF8A6B"></path><path d="M0 -22 L14 2 H0z" fill="#E86E52"></path><path d="M-3 2 L0 -8 L3 2z" fill="#8A5A2B"></path>',
  'well': '<rect x="-9" y="-10" width="18" height="12" rx="3" fill="#9AA5B4"></rect><path d="M-11 -10 L0 -22 L11 -10z" fill="#C4874A"></path><path d="M-8 -10 V-18 M8 -10 V-18" stroke="#8A5A2B" stroke-width="2"></path>',
}
TREE = {
  'round': '<circle cx="0" cy="-12" r="10" fill="#3FA463"></circle><circle cx="-3" cy="-15" r="5" fill="#5CC27F"></circle><rect x="-1.5" y="-3" width="3" height="5" fill="#8A5A2B"></rect>',
  'pine': '<path d="M0 -26 L9 -10 H4 L10 0 H-10 L-4 -10 H-9z" fill="#2E7D4F"></path><path d="M0 -26 L9 -10 H4 L10 0 H0z" fill="#276B43"></path>',
  'palm': '<path d="M0 0 C0 -8 1 -14 3 -20" stroke="#8A5A2B" stroke-width="2.5" fill="none" stroke-linecap="round"></path><path d="M3 -20 c-7 -3 -12 -1 -13 3 c5 -2 9 -2 13 -3z M3 -20 c5 -4 11 -3 12 1 c-4 -1 -8 -1 -12 -1z" fill="#2F9E5B"></path>',
  'bush': '<circle cx="-4" cy="-4" r="5" fill="#4DB873"></circle><circle cx="4" cy="-5" r="6" fill="#3FA463"></circle>',
  'cactus': '<path d="M0 0 V-16 M0 -8 H-5 V-13" stroke="#3E9E5E" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>',
}
def fog(x, y, w=1.0):
    puffs = [(-18, 0, 15), (0, -8, 19), (18, -1, 15), (6, 7, 14), (-8, 8, 13)]
    c = ''.join(f'<circle cx="{x + dx * w:.1f}" cy="{y + dy * w:.1f}" r="{r * w:.1f}" fill="#FFFFFF"></circle>' for dx, dy, r in puffs)
    return f'<g opacity="0.95" style="filter: drop-shadow(0 4px 6px rgba(30,60,90,0.2))">{c}</g>'

def voronoi(seeds, cx, cy, rx, ry):
    box = [(cx - 2 * rx, cy - 2 * ry), (cx + 2 * rx, cy - 2 * ry), (cx + 2 * rx, cy + 2 * ry), (cx - 2 * rx, cy + 2 * ry)]
    def clip_half(poly, A, B):
        mx, my = (A[0] + B[0]) / 2, (A[1] + B[1]) / 2; nx, ny = B[0] - A[0], B[1] - A[1]
        side = lambda P: (P[0] - mx) * nx + (P[1] - my) * ny
        out = []
        for i in range(len(poly)):
            P, Q = poly[i], poly[(i + 1) % len(poly)]; sp, sq = side(P), side(Q)
            if sp <= 0: out.append(P)
            if (sp <= 0) != (sq <= 0):
                t = sp / (sp - sq); out.append((P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])))
        return out
    cells = []
    for i, A in enumerate(seeds):
        poly = box
        for j, B in enumerate(seeds):
            if i != j: poly = clip_half(poly, A, B)
        cells.append(poly)
    return cells

# ── the world ──
GRASS = {'الرياضيات': ('#CDEFB8', '#4FAE4A'), 'العلوم': ('#C9E9C8', '#2F8F55'), 'الجغرافيا': ('#F1E2AE', '#CF9E45')}
ISL = {
  'maths': dict(name='الرياضيات', count=76, cx=192, cy=250, rx=150, ry=140, seed=0.7,
                topics=[('الكسور', 18, 20, 'palm', -66, -50, (2, 1, 0)), ('الهندسة', 22, 24, 'peak', 40, -66, (2, 1, 0)), ('الجبر', 14, 22, 'hut', -78, 34, (1, 1, 1)),
                        ('الإحصاء', 12, 18, 'light', 84, 20, (0, 2, 1)), ('الأعداد', 10, 16, 'flower', -6, 72, (0, 1, 2)), ('الاحتمالات', 0, 14, 'rocks', 26, -6, None)],
                trees='round palm'),
  'science': dict(name='العلوم', count=47, cx=112, cy=610, rx=104, ry=108, seed=2.1,
                  topics=[('الخلية', 15, 18, 'well', -36, -42, (1, 2, 0)), ('الطاقة', 12, 20, 'light', 46, -26, (0, 2, 1)), ('المادة', 11, 16, 'rocks', -42, 40, (0, 1, 2)),
                          ('الكائنات', 9, 14, 'tent', 34, 46, (0, 1, 1)), ('الفضاء', 0, 12, 'peak', 2, 2, None)],
                  trees='pine round'),
  'geo': dict(name='الجغرافيا', count=13, cx=262, cy=880, rx=90, ry=84, seed=3.4,
              topics=[('الخرائط', 8, 10, 'cactus', -30, -20, (1, 1, 1)), ('المناخ', 5, 12, 'dune', 32, 8, (0, 1, 1)), ('السكان', 0, 9, 'hut', -12, 42, None)],
              trees='cactus palm'),
}

def bridge(a, b):
    (x1, y1), (x2, y2) = a, b
    L = math.hypot(x2 - x1, y2 - y1); ux, uy = (x2 - x1) / L, (y2 - y1) / L; nx, ny = -uy, ux
    ang = math.degrees(math.atan2(uy, ux))
    out = [f'<g style="filter: drop-shadow(0 5px 4px rgba(20,50,90,0.3))">']
    out.append(f'<path d="M{x1 + nx * 9:.1f} {y1 + ny * 9:.1f} Q{(x1 + x2) / 2 + nx * 9 + ux * 0:.1f} {(y1 + y2) / 2 + ny * 9 + 6:.1f} {x2 + nx * 9:.1f} {y2 + ny * 9:.1f} M{x1 - nx * 9:.1f} {y1 - ny * 9:.1f} Q{(x1 + x2) / 2 - nx * 9:.1f} {(y1 + y2) / 2 - ny * 9 + 6:.1f} {x2 - nx * 9:.1f} {y2 - ny * 9:.1f}" stroke="#6B4A2B" stroke-width="2" fill="none"></path>')
    steps = int(L / 8)
    for i in range(1, steps):
        t = i / steps; sag = 6 * math.sin(math.pi * t)
        x = x1 + (x2 - x1) * t; y = y1 + (y2 - y1) * t + sag
        col = '#C98F55' if i % 2 else '#B57D47'
        out.append(f'<rect x="{x - 3:.1f}" y="{y - 9:.1f}" width="6" height="18" rx="1.5" fill="{col}" transform="rotate({ang:.1f} {x:.1f} {y:.1f})"></rect>')
    for (x, y) in (a, b):
        for s in (1, -1):
            out.append(f'<rect x="{x + nx * 10 * s - 2.5:.1f}" y="{y + ny * 10 * s - 10:.1f}" width="5" height="12" rx="2" fill="#6B4A2B"></rect>')
    out.append('</g>')
    return ''.join(out)

def world(keys, links, fog_next=None, W=362, H=1260, labels=True, sea_marks=True):
    """keys: islands to draw; links: ('bridge'|'neck', key_a, key_b, point_a, point_b); fog_next: (x, y) of the next island."""
    isl = [ISL[k] for k in keys]
    svg = [f'<svg aria-hidden="true" width="{W}" height="{H}" viewBox="0 0 {W} {H}" style="display: block">']
    svg.append('<defs><filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"></feGaussianBlur></filter></defs>')
    if sea_marks:
        for x, y in ((40, 70), (300, 130), (320, 470), (24, 380), (300, 690), (40, 860), (150, 1040), (320, 1180), (240, 560), (70, 1220), (330, 300)):
            if y < H: svg.append(f'<path d="M{x} {y} q6 -5 12 0 q6 5 12 0" stroke="#FFFFFF" stroke-width="2.5" fill="none" stroke-linecap="round" opacity="0.7"></path>')
    shapes = [(i['cx'], i['cy'], i['rx'], i['ry'], i['seed']) for i in isl]
    necks = [(ISL[a], ISL[b], pa, pb) for kind, a, b, pa, pb in links if kind == 'neck']
    def layer(k, dy, fill, extra=''):
        out = ''.join(f'<path d="{blob(cx, cy + dy, rx, ry, sd, k)}" fill="{fill}" {extra}></path>' for cx, cy, rx, ry, sd in shapes)
        out += ''.join(f'<path d="{neck((pa[0], pa[1] + dy), (pb[0], pb[1] + dy), 26, k)}" fill="{fill}" {extra}></path>' for _, _, pa, pb in necks)
        return out
    # shallows (soft turquoise), foam, beach, cliff, grass
    svg.append(f'<g filter="url(#soft)">{layer(1.32, 6, "#7FE0EC")}</g>')
    svg.append(layer(1.12, 4, 'none', 'stroke="#FFFFFF" stroke-width="3.5" opacity="0.85"'))
    svg.append(f'<g style="filter: drop-shadow(0 6px 5px rgba(20,60,100,0.25))">{layer(1.06, 4, "#F6D892")}</g>')
    svg.append(layer(1.06, 9, '#E8C27A'))
    svg.append(layer(1.06, 4, '#F6D892'))
    svg.append(layer(0.9, 10, '#9C7A57'))  # the cliff face under the grass
    svg.append(layer(0.9, 6, '#B08B64'))
    pills, banners = [], []
    for n_i, (key, I) in enumerate(zip(keys, isl)):
        cx, cy, rx, ry, sd = I['cx'], I['cy'], I['rx'], I['ry'], I['seed']
        grass = blob(cx, cy, rx, ry, sd, 0.9)
        pale, deep = GRASS[I['name']]
        cid = f'g{key}'
        svg.append(f'<defs><clipPath id="{cid}"><path d="{grass}"></path></clipPath></defs>')
        svg.append(f'<path d="{grass}" fill="{pale}"></path>')
        tops = I['topics']
        seeds = [(cx + dx + 6 * math.sin(j * 2.3 + sd), cy + dy + 6 * math.cos(j * 1.7 + sd)) for j, (_, _, _, _, dx, dy, _) in enumerate(tops)]
        cells = voronoi(seeds, cx, cy, rx, ry)
        def wob(x, y): return (6 * math.sin(y * 0.09 + x * 0.04 + sd), 6 * math.cos(x * 0.08 - y * 0.05 + sd))
        def kk(P): return (round(P[0], 1), round(P[1], 1))
        def sub(P, Q, n=8):
            flip = kk(P) > kk(Q); a_, b_ = (Q, P) if flip else (P, Q); pts = []
            for t in range(n + 1):
                x = a_[0] + (b_[0] - a_[0]) * t / n; y = a_[1] + (b_[1] - a_[1]) * t / n
                if 0 < t < n: w = wob(x, y); x += w[0]; y += w[1]
                pts.append((x, y))
            return pts[::-1] if flip else pts
        fills, paths, extras, seen = [], [], [], set()
        for j, ((name, learned, total, lm, dx, dy, gm), poly) in enumerate(zip(tops, cells)):
            pts = []
            for i in range(len(poly)):
                P, Q = poly[i], poly[(i + 1) % len(poly)]
                seg = sub(P, Q); pts.extend(seg[:-1])
                ek = tuple(sorted((kk(P), kk(Q))))
                if ek not in seen:
                    seen.add(ek); paths.append('M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in seg))
            d = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + 'Z'
            rid = f'{cid}r{j}'
            fills.append(f'<defs><clipPath id="{rid}"><path d="{d}"></path></clipPath></defs>')
            fills.append(f'<path d="{d}" fill="{mix(pale, deep, 0.2 + 0.8 * learned / total) if learned else "#E4EAE0"}"></path>')
            lx, ly = seeds[j]
            if learned:
                # trees scattered in the region (fewer where the label sits)
                kinds = I['trees'].split()
                for t in range(4):
                    ax = lx + 34 * math.cos(t * 1.9 + j) ; ay = ly + 26 * math.sin(t * 1.9 + j) - 6
                    extras.append(f'<g transform="translate({ax:.1f} {ay:.1f}) scale(0.9)">{TREE[kinds[t % len(kinds)]]}</g>')
                extras.append(f'<g transform="translate({lx:.1f} {ly - 4:.1f}) scale(0.8)">{LM[lm]}</g>')
                gx = lx - (sum(gm) * 9) / 2 - 3
                for kind, cnt in zip(('spark', 'cut', 'rough'), gm):
                    for _ in range(cnt):
                        extras.append(sgem(kind, gx, ly + 28, 0.55)); gx += 9
                pills.append((lx, ly + 2, f'{name} · {learned}', False))
            else:
                extras.append(f'<g clip-path="url(#{rid})"><g clip-path="url(#{cid})">{fog(lx, ly - 4, 1.3)}</g></g>')
                pills.append((lx, ly + 2, name, True))
        allp = ' '.join(paths)
        svg.append(f'<g clip-path="url(#{cid})">' + ''.join(fills) +
                   f'<path d="{allp}" fill="none" stroke="#E7C893" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"></path>'
                   f'<path d="{allp}" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="0.1 7"></path></g>')
        svg.extend(extras)
        banners.append((cx, cy - ry - 30, I))
    # necks: plain grass on top so the land reads as one
    for A, B, pa, pb in necks:
        svg.append(f'<path d="{neck(pa, pb, 26, 0.86)}" fill="{GRASS[B["name"]][0]}"></path>')
        mx, my = (pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2
        svg.append(f'<g transform="translate({mx - 8:.1f} {my + 2:.1f})">{TREE["palm"]}</g><g transform="translate({mx + 10:.1f} {my - 6:.1f}) scale(0.8)">{TREE["bush"]}</g>')
    for kind, a, b, pa, pb in links:
        if kind == 'bridge': svg.append(bridge(pa, pb))
    # a moored boat per plan
    def boat(x, y, flip=False):
        t = f'translate({x} {y})' + (' scale(-1 1)' if flip else '')
        return (f'<g transform="{t}" style="filter: drop-shadow(0 4px 4px rgba(30,60,90,0.3))"><path d="M15 2 V22" stroke="#8A5A2B" stroke-width="2"></path>'
                f'<path d="M17 4 V20 H30 Q26 10 17 4z" fill="#8E78FF" stroke="#FFFFFF" stroke-width="2"></path><path d="M2 21 H32 L27 29 H7z" fill="#FF8A6B" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"></path></g>')
    if 'maths' in keys: svg.append(boat(18, 330))
    if 'science' in keys: svg.append(boat(232, 600, True))
    over = ''
    if fog_next:
        fx, fy = fog_next
        svg.append(f'<path d="{blob(fx, fy, 70, 56, 4.2, 1.0)}" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-dasharray="8 8" opacity="0.9"></path>')
        svg.append(fog(fx - 26, fy - 4, 1.4)); svg.append(fog(fx + 26, fy + 8, 1.3)); svg.append(fog(fx + 2, fy - 22, 1.1))
    svg.append('</svg>')
    if labels:
        for x, y, text, faint in pills:
            st = ('color: #555A6E; background: rgba(255,255,255,0.88); border: 1.5px dashed #B9C9DA' if faint
                  else 'color: #12141C; background: #FFFFFF; box-shadow: 0 4px 10px -6px rgba(30,60,90,0.45)')
            over += f'<a href="TopicView.dc.html" style="position: absolute; top: {y:.0f}px; left: {x:.0f}px; transform: translateX(-50%); white-space: nowrap; text-decoration: none; font-size: 12px; font-weight: 600; padding: 3px 9px; border-radius: 999px; {st}">{text}</a>'
        for x, y, I in banners:
            over += (f'<a href="SubjectTop.dc.html" style="position: absolute; top: {y:.0f}px; left: {x:.0f}px; transform: translateX(-50%); white-space: nowrap; text-decoration: none; color: #12141C; '
                     f'display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 14px; border-radius: 20px; border: 3px solid #FFFFFF; background: #FFFFFF; box-shadow: 0 8px 16px -10px rgba(30,60,90,0.5); font-size: 15px; font-weight: 600">'
                     f'{I["name"]}<span style="display: inline-flex; align-items: center; gap: 4px; color: #2E1A78">{gem("cut", 15)}{I["count"]}</span></a>')
        if fog_next:
            fx, fy = fog_next
            over += (f'<span style="position: absolute; top: {fy - 22}px; left: {fx}px; transform: translateX(-50%); display: inline-flex; flex-direction: column; align-items: center; gap: 6px">'
                     '<span style="font-size: 15px; font-weight: 600; color: #3B4256">لغتي</span>'
                     '<a href="HPanelBar.dc.html" style="height: 44px; padding: 0 18px; border-radius: 16px; background: #12141C; color: #FFFFFF; font-size: 14px; font-weight: 600; text-decoration: none; display: inline-flex; align-items: center">استكشفيها</a></span>')
    return ''.join(svg), over

LINKS = [('bridge', 'maths', 'science', (120, 372), (126, 494)), ('neck', 'science', 'geo', (186, 690), (214, 806))]
map_svg, map_over = world(['maths', 'science', 'geo'], LINKS, fog_next=(110, 1110), H=1240)

SEA = 'linear-gradient(180deg, #4FB8E8 0%, #3AA6DF 100%)'
header = f'''
  <div style="position: relative; padding: 16px 16px 14px; background: linear-gradient(180deg, #ECE7FF 0%, #E3F3FB 100%)">
    <div style="display: flex; align-items: center; justify-content: space-between">
      <a href="KidsMixGems.dc.html" aria-label="رجوع" style="width: 44px; height: 44px; border-radius: 22px; background: #FFFFFF; display: flex; align-items: center; justify-content: center; color: #12141C; box-shadow: 0 0 0 1px #E1E6F2"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"></path></svg></a>
      <button aria-label="خيارات" style="width: 44px; height: 44px; border-radius: 22px; border: 0; background: #FFFFFF; display: flex; align-items: center; justify-content: center; color: #12141C; box-shadow: 0 0 0 1px #E1E6F2"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"></circle><circle cx="12" cy="12" r="2"></circle><circle cx="19" cy="12" r="2"></circle></svg></button>
    </div>
    <h1 style="margin: 16px 4px 4px; font-size: 30px; font-weight: 600">خريطة معرفتي</h1>
    <div style="display: flex; align-items: center; gap: 10px; padding: 0 4px">
      <span style="display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 14px; border-radius: 20px; background: #FFFFFF; font-size: 18px; font-weight: 600; box-shadow: 0 8px 16px -10px rgba(40,30,90,0.45)">{gem('spark', 20)}136</span>
      <span style="font-size: 14px; color: #4F5468">معلومة · عالمك فيه 3 جزر</span>
    </div>
    <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; padding: 0 2px">
      <span style="display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px; border-radius: 17px; background: rgba(255,255,255,0.8); font-size: 13px; font-weight: 500">{gem('rough', 15)}مبتدئ</span>
      <span style="display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px; border-radius: 17px; background: rgba(255,255,255,0.8); font-size: 13px; font-weight: 500">{gem('cut', 15)}متوسط</span>
      <span style="display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px; border-radius: 17px; background: rgba(255,255,255,0.8); font-size: 13px; font-weight: 500">{gem('spark', 15)}متقن</span>
    </div>
  </div>'''
body = header + f'''
  <div style="position: relative; margin: 0 14px; border-radius: 30px; overflow: hidden; background: {SEA}; box-shadow: 0 0 0 1px #CFE3F1">
    {map_svg}
    {map_over}
  </div>
''' + DECK
H = 1700
html = page('خريطة معرفتي – عالم ينمو', 'background: #F4F5FB; padding: 0 0 132px; display: flex; flex-direction: column', body, '    return {};', H)
html = html.replace('__H__', f'min-height: {H}px').replace('__PH__', str(H))
P = f'{ROOT}/project'
open(f'{P}/KidsKnowledgeWorld.dc.html', 'w').write(html)

# the growth story: one subject → a bridge to the second → a shared neck to the third
def frame(title, keys, links, vb, h):
    s, _ = world(keys, links, labels=False, sea_marks=False)
    n = len(keys)
    s = s.replace('id="', f'id="f{n}').replace('url(#', f'url(#f{n}')
    s = s.replace('viewBox="0 0 362 1260"', f'viewBox="{vb}"').replace('width="362" height="1260"', f'width="330" height="{h}"')
    return (f'<div style="display: flex; flex-direction: column; gap: 8px"><span style="font-size: 15px; font-weight: 600; padding: 0 4px">{title}</span>'
            f'<div style="border-radius: 24px; overflow: hidden; background: {SEA}">{s}</div></div>')
growth = f'''
  <div style="display: flex; flex-direction: column; gap: 18px; padding: 20px">
    <h1 style="margin: 0; font-size: 22px; font-weight: 600">العالم ينمو مع كل مادة</h1>
    {frame('1 · مادة واحدة: جزيرة واحدة', ['maths'], [], '12 70 360 360', 330)}
    {frame('2 · مادة ثانية: جزيرة جديدة وجسر', ['maths', 'science'], LINKS[:1], '0 70 362 680', 620)}
    {frame('3 · مادة ثالثة: أرض مشتركة من طرف ضيّق', ['maths', 'science', 'geo'], LINKS, '0 70 362 920', 838)}
  </div>'''
GH = 1980
ghtml = page('العالم ينمو', 'background: #F4F5FB; display: flex; flex-direction: column', growth, '    return {};', GH)
ghtml = ghtml.replace('__H__', f'min-height: {GH}px').replace('__PH__', str(GH))
open(f'{P}/KidsWorldGrowth.dc.html', 'w').write(ghtml)

c = json.load(open(f'{P}/canvas.json'))
for f in ('KidsKnowledgeIslandsSticker.dc.html', 'KidsKnowledgeIslandsPaper.dc.html'):
    c['boards'].pop(f, None)
    if f in c['order']: c['order'].remove(f)
    if os.path.exists(f'{P}/{f}'): os.remove(f'{P}/{f}')
new = {'KidsKnowledgeWorld.dc.html': (3760, H, 'I5 · Knowledge map – a growing world: an island per subject, joined by a bridge or a shared neck; topics as regions, footpath borders'),
       'KidsWorldGrowth.dc.html': (4230, GH, 'I5 · How the world grows: 1 subject → bridge → shared neck')}
first = 'KidsWorldGrowth.dc.html' not in c['boards']
for f, (x, h, t) in new.items():
    c['boards'][f] = {"x": x, "y": 260, "w": 390, "h": h, "title": t, "radius": 28, "page": "kids"}
    if f not in c['order']: c['order'].append(f)
if first:
    for k in ('KidsShapesHome', 'KidsShapesScreen', 'KidsShapesSoft', 'KidsShapesSky', 'KidsShapesMosaic'):
        c['boards'][k + '.dc.html']['x'] += 470
    c['notes']['kidsM']['x'] += 470; c['notes']['kidsMvar']['x'] += 470; c['notes']['kidsI']['maxW'] = 4620
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok')
