"""Sailor map · island catalogue drawn with the route board's island kit (the user, 2026-11-17: "the level of details
like the route layout"): the kit's island (shallows, surf, beach, cliff, grass texture, topic regions, the nature's
plants, landmarks, forks), its trail round the rim, in each new SHAPE, as RIGHT / LEFT pairs, one board per nature and
size. The kit draws every island from one outline formula; here that formula is swapped per island for its shape
(round, crescent with a lagoon, bean, twin islets on a sand neck, atoll, cape, cove coast).
Usage: python3 gen_island_catalog_kit.py <canvas root> <nature> <size>"""
import json, math, os, sys
ROOT, NATURE, SIZE = sys.argv[1], sys.argv[2], sys.argv[3]
CLIPF = os.path.join(os.path.dirname(ROOT), 'clip.txt')
here = os.path.dirname(os.path.abspath(__file__))
SIZES = {'small': dict(r=22, cap=2, cell=(440, 400)), 'mid': dict(r=30, cap=4, cell=(560, 500)), 'large': dict(r=40, cap=6, cell=(700, 620))}
SZ = SIZES[SIZE]
CAP = SZ['cap']; CW, CH = SZ['cell']
SCALE = 5.5
SHAPES = [('round', 'بيضاوية بخليج صغير'), ('crescent', 'هلال'), ('long', 'طويلة مائلة'), ('teardrop', 'دمعة'), ('atoll', 'حلقة مرجانية'), ('cape', 'رأس ممتدّ'), ('coves', 'ساحل بخلجان')]
# (a big board split in two to stay light: PART 'a' the first four shapes, 'b' the rest)
PART = sys.argv[4] if len(sys.argv) > 4 else ''
if SIZE == 'small': SHAPES = [x for x in SHAPES if x[0] != 'crescent']   # (too thin for 2 topics: mid and large only)
_cut = 4 if SIZE != 'small' else 3
if PART == 'a': SHAPES = SHAPES[:_cut]
if PART == 'b': SHAPES = SHAPES[_cut:]
NAT_AR = {'tropical': 'استوائية', 'forest': 'غابة', 'desert': 'صحراء'}

# ── the shapes: an outline radius for each angle (the kit's own formula is the 'round' one) ──
SHAPE_CODE = r'''
import math as _mth
SHAPES_BY_SD = {}
def _g(x, w): return _mth.exp(-(x / w) ** 2)
def _ad(a, b): return (a - b + _mth.pi) % (2 * _mth.pi) - _mth.pi
def SHAPE_R(t, seed):
    wob = 1 + 0.09 * _mth.cos(2 * t + seed) + 0.07 * _mth.cos(3 * t + seed * 1.7) + 0.05 * _mth.sin(5 * t + seed * 2.3)
    sh = SHAPES_BY_SD.get(round(seed, 3))
    if not sh: return wob
    shape, side = sh
    out = _mth.pi if side == 'L' else 0.0
    soft = 1 + 0.05 * _mth.cos(2 * t + seed) + 0.04 * _mth.cos(3 * t + seed * 1.7) + 0.03 * _mth.sin(5 * t + seed * 2.3)
    sgn = 1 if side == 'L' else -1
    if shape == 'round':      # a squashed oval, tilted, with one small bite out of its edge (the user's reference, 2026-11-17)
        tilt = 0.4 * sgn
        return soft * (1 + 0.26 * _mth.cos(2 * (t - tilt))) - 0.2 * _g(_ad(t, out + 0.9 * sgn), 0.14)
    if shape == 'long':       # long and leaning, a little bent, tapering at both ends
        tilt = -0.75 * sgn
        # a long lens: narrow all along, pointed at both ends (a superellipse with a low power), a slight bend
        # (the |cos| version came out as two lobes: the user's screenshot, 2026-11-17)
        u = t - tilt
        a, b, n = 1.32, 0.46, 1.35
        r = (abs(_mth.cos(u) / a) ** n + abs(_mth.sin(u) / b) ** n) ** (-1 / n)
        return r * (1 + 0.03 * _mth.cos(5 * t + seed)) - 0.06 * _g(_ad(t, tilt + _mth.pi / 2), 0.5)
    if shape == 'teardrop':   # round where the trail comes in, a point at the far end
        tip = out + 0.45 * sgn        # a sharp point (a cusp, not a bump)
        return soft * 0.84 + 0.8 * _mth.exp(-abs(_ad(t, tip)) / 0.2)
    if shape == 'bean': return soft * (1 + 0.3 * _mth.cos(2 * t)) - 0.26 * _g(_ad(t, -_mth.pi / 2), 0.42) - 0.1 * _g(_ad(t, _mth.pi / 2), 0.4)
    if shape == 'cape': return soft * 0.9 + 0.9 * _mth.exp(-abs(_ad(t, out + (0.25 if side == 'L' else -0.25))) / 0.1)   # a long thin pointed finger
    if shape == 'coves':   # deep sharp coves, pointed headlands between them
        cv = (0.6, 2.1, 3.5, 4.9)
        return soft * 1.0 - sum(0.36 * _g(_ad(t, c + seed), 0.1) for c in cv) + sum(0.16 * _mth.exp(-abs(_ad(t, c + seed + 0.75)) / 0.08) for c in cv)
    if shape == 'crescent':
        # a real crescent (the user, 2026-11-17: more curved): a round island with a bigger round bay cut from its
        # side, the horns wrapping two thirds round it and thinning to points; measured from a point near its back
        # (the one spot that sees its whole coast), the bay turned a little so one horn is longer
        # stretched across the bay's axis so its horns point up and down (the user, 2026-11-17); a stretch keeps the
        # whole coast in sight from the measuring point
        sx_, sy_ = 0.82, 1.32
        u = _ad(t, out); ex, ey = _mth.cos(u) / sx_, _mth.sin(u) / sy_
        Lm = _mth.hypot(ex, ey); dx, dy = ex / Lm, ey / Lm
        p0 = -0.7; d, rc, phi = 1.1, 1.15, 0.14 * sgn
        b = p0 * dx; c = p0 * p0 - 1.0
        s_out = -b + _mth.sqrt(b * b - c)
        cx, cy = d * _mth.cos(phi), d * _mth.sin(phi)
        ox, oy = p0 - cx, -cy
        b2 = ox * dx + oy * dy; c2 = ox * ox + oy * oy - rc * rc; disc = b2 * b2 - c2
        r = s_out
        if disc >= 0:
            s1 = -b2 - _mth.sqrt(disc)
            if 0 < s1 < s_out: r = s1
        return max(0.12, r / Lm / 1.38) * (1 + 0.025 * _mth.cos(5 * t + seed))
    if shape == 'atoll': return soft * 1.04
    return wob
'''
F_SEED = 'r = 1 + 0.09 * math.cos(2 * t + seed) + 0.07 * math.cos(3 * t + seed * 1.7) + 0.05 * math.sin(5 * t + seed * 2.3)'
F_SD = 'r = 1 + 0.09 * math.cos(2 * t + sd) + 0.07 * math.cos(3 * t + sd * 1.7) + 0.05 * math.sin(5 * t + sd * 2.3)'
F_MT = '_r = 1 + 0.09 * math.cos(2 * _mt + sd) + 0.07 * math.cos(3 * _mt + sd * 1.7) + 0.05 * math.sin(5 * _mt + sd * 2.3)'
F_S = "r = 1 + 0.09 * math.cos(2 * t + S_['sd']) + 0.07 * math.cos(3 * t + S_['sd'] * 1.7) + 0.05 * math.sin(5 * t + S_['sd'] * 2.3)"

# ── the islands of this board: per shape a right and a left one (twin: two each, on a neck) ──
ISL, META = [], []      # ISL: (x, y, r, sd, fogged, big) as the world script takes them; META: what each is
sd0 = 0.37
for row, (shape, name) in enumerate(SHAPES):
    for col, side in enumerate(('R', 'L')):
        if shape == 'twin':
            for part, rr, n_ in (('up', 0.56, (CAP + 1) // 2), ('lo', 0.52, CAP // 2)):
                sd = round(sd0, 3); sd0 += 0.613
                ISL.append((0, 0, SZ['r'] * rr, sd, False, False)); META.append(dict(shape=shape, side=side, row=row, col=col, part=part, n=n_, sd=sd))
        else:
            sd = round(sd0, 3); sd0 += 0.613
            ISL.append((0, 0, SZ['r'], sd, False, False)); META.append(dict(shape=shape, side=side, row=row, col=col, part=None, n=CAP, sd=sd))
SHAPE_CODE = SHAPE_CODE.replace('SHAPES_BY_SD = {}', 'SHAPES_BY_SD = ' + repr({m['sd']: (m['shape'], m['side']) for m in META}))
exec(SHAPE_CODE)
SWEEP = {'L': (-45, -360), 'R': (208, 495)}
TWIN_SWEEP = {('L', 'up'): (-40, -270), ('L', 'lo'): (-90, -360), ('R', 'up'): (208, 450), ('R', 'lo'): (270, 495)}
LMS = ['palm', 'hut', 'light', 'well', 'flower', 'rocks']
def topics_for(m):
    a0, a1 = TWIN_SWEEP[(m['side'], m['part'])] if m['part'] else SWEEP[m['side']]
    out = []
    # (a crescent: spaced by how much land lies along each direction, so they spread out along its horns)
    if m['shape'] == 'crescent':
        grid = [math.radians(a0 + (a1 - a0) * q / 400) for q in range(401)]
        w = [SHAPE_R(g_, m['sd']) ** 2 for g_ in grid]
        cum = [0.0]
        for w_ in w[1:]: cum.append(cum[-1] + w_)
        picks = []
        for i in range(m['n']):
            target = cum[-1] * (i + 0.5) / m['n']
            picks.append(grid[min(range(len(cum)), key=lambda q: abs(cum[q] - target))])
    for i in range(m['n']):
        a = picks[i] if m['shape'] == 'crescent' else math.radians(a0 + (a1 - a0) * (i + 0.6) / (m['n'] + 0.2))
        k = 0.66 if m['shape'] == 'atoll' else 0.64 if m['shape'] == 'crescent' else 0.48
        rr = SHAPE_R(a, m['sd'])
        out.append((f'موضوع {"١٢٣٤٥٦"[min(i + (0 if m["part"] != "lo" else (CAP + 1) // 2), 5)]}', 6, 10, LMS[(i + m['row']) % len(LMS)],
                    128 * k * rr * math.cos(a), 128 * k * rr * math.sin(a) * 0.94, (1, 1, 0)))
    return out

# ── the world script's board 1, its data and layout replaced by the catalogue's ──
src = open(f'{here}/gen_world4.py').read()
part = src[:src.index('# ════════════ board 2')]
anchor_kit = "KIT = open(f'{here}/gen_kit.py').read()\n"
assert anchor_kit in part
KIT_PATCH = f'''
SHAPE_CODE = {SHAPE_CODE!r}
KIT = SHAPE_CODE + KIT
exec(SHAPE_CODE)
for _a, _b in (({F_SEED!r}, 'r = SHAPE_R(t, seed)'), ({F_SD!r}, 'r = SHAPE_R(t, sd)'), ({F_MT!r}, '_r = SHAPE_R(_mt, sd)'), ({F_S!r}, "r = SHAPE_R(t, S_['sd'])")):
    KIT = KIT.replace(_a, _b)
KIT = KIT.replace('def vpts(cx, cy, rx, ry, seed, kfun, n=40):', 'def vpts(cx, cy, rx, ry, seed, kfun, n=84):')
KIT = KIT.replace("exec(src, g)", "src = src.replace('def blob_pts(cx, cy, rx, ry, seed, k=1.0, n=30):', 'def blob_pts(cx, cy, rx, ry, seed, k=1.0, n=84):')\\nexec(src, g)", 1)
KIT = KIT.replace("exec(src, g)", "src = src.replace({F_SEED!r}, 'r = SHAPE_R(t, seed)'); g['SHAPE_R'] = SHAPE_R\\nexec(src, g)", 1)
'''
part = part.replace(anchor_kit, anchor_kit + KIT_PATCH, 1)
# the catalogue's data: one subject (this nature), its islands, placeholder topics
board1 = "# ════════════ board 1"
assert board1 in part
part = part.replace(board1, f'''
SUBJ = [dict(name='كتالوج', count=1, secs='', nature={NATURE!r}, lx=0, ly=0, href='', isl={ISL!r})]
TOPICS_OF = {{('كتالوج', k): t for k, t in enumerate({[topics_for(m) for m in META]!r})}}
SEC_NAMES = {{('كتالوج', k): '' for k in range({len(META)})}}
''' + board1, 1)
part = part.replace('S = 3.2\n', f'S = {SCALE}\n', 1)
old_ramps = "RAMPS = {'tropical': ('#CDEFB0', '#3F9A3A'), 'forest': ('#BFE3AE', '#2A7442'), 'desert': ('#F3E4B4', '#C99E52')}"
assert old_ramps in part
part = part.replace(old_ramps, "RAMPS = {'tropical': ('#78BC69', '#78BC69'), 'forest': ('#66A06D', '#66A06D'), 'desert': ('#DEC183', '#DEC183')}", 1)
# layout: a grid of cells; each island its trail round the rim by its side; ports at the trail's ends; necks for twins
LABEL_W = 230
W = LABEL_W + 2 * CW + 40
HEAD = 150
H = HEAD + len(SHAPES) * CH + 30
LAYOUT = f'''
META = {META!r}
_W, _H, _CW, _CH, _LW, _HEAD = {W}, {H}, {CW}, {CH}, {LABEL_W}, {HEAD}
for _s, _m in zip(SEC, META):
    _x0 = _W - _LW - (_m['col'] + 1) * _CW; _y0 = _HEAD + _m['row'] * _CH
    _s['cx'] = _x0 + _CW / 2 + ((-6 if _m['side'] == 'L' else 6) if _m['part'] == 'up' else (8 if _m['side'] == 'L' else -8) if _m['part'] == 'lo' else 0)
    if _m['shape'] == 'crescent': _s['cx'] += (0.32 if _m['side'] == 'L' else -0.32) * _s['rx']
    _s['cy'] = _y0 + _CH / 2 + 10 + (-_s['ry'] * 1.05 if _m['part'] == 'up' else _s['ry'] * 1.7 if _m['part'] == 'lo' else 0)
W1, H1 = _W, _H
SWEEP = {SWEEP!r}; TWIN_SWEEP = {TWIN_SWEEP!r}
def _rim(s, deg, k=0.8):
    t = math.radians(deg)
    r = SHAPE_R(t, s['sd'])
    return (s['cx'] + s['rx'] * k * r * math.cos(t), s['cy'] + s['ry'] * k * r * math.sin(t))
ROUTE_OF = {{}}
for _s, _m in zip(SEC, META):
    _a0, _a1 = TWIN_SWEEP[(_m['side'], _m['part'])] if _m['part'] else SWEEP[_m['side']]
    ROUTE_OF[_s['key']] = [_rim(_s, _a0 + (_a1 - _a0) * q / 160) for q in range(161)]
'''
part = part.replace("g1 = world(W1, H1,", LAYOUT + "g1 = world(W1, H1,", 1)
a = part.index("NECK = ('الرياضيات', 2)"); b = part.index("labels = []")
part = part[:a] + '''_C = g1['C']
# twins: a sand neck between the two islets (under them)
for _i in range(len(SEC) - 1):
    _a, _b = SEC[_i], SEC[_i + 1]
    if META[_i]['part'] == 'up' and META[_i + 1]['part'] == 'lo':
        # a clear sandbar (the user, 2026-11-17): from islet to islet, wide, its wet edges and surf on both sides, the trail on it
        _na, _nb = (_a['cx'], _a['cy']), (_b['cx'], _b['cy'])
        _nk = f'M{_na[0]:.1f} {_na[1]:.1f} L{_nb[0]:.1f} {_nb[1]:.1f}'
        _ta, _tb = ROUTE_OF[_a['key']][-1], ROUTE_OF[_b['key']][0]
        _tr = f'M{_ta[0]:.1f} {_ta[1]:.1f} L{_tb[0]:.1f} {_tb[1]:.1f}'
        g1['svg'].append(f'<path d="{_nk}" stroke="{_C["shallow"]}" stroke-width="150" stroke-linecap="round" fill="none" opacity="0.75"></path>'
                         f'<path d="{_nk}" stroke="#FFFFFF" stroke-width="92" stroke-linecap="round" fill="none" opacity="0.9" stroke-dasharray="26 8 12 6"></path>'
                         f'<path d="{_nk}" stroke="{_C["wet"]}" stroke-width="86" stroke-linecap="round" fill="none"></path>'
                         f'<path d="{_nk}" stroke="{_C["sand"]}" stroke-width="70" stroke-linecap="round" fill="none"></path>'
                         f'<path d="{_nk}" stroke="#FFF3D2" stroke-width="22" stroke-linecap="round" fill="none" opacity="0.55"></path>'
                         f'<path d="{_tr}" stroke="#A47C4A" stroke-width="9" stroke-linecap="round" fill="none" opacity="0.5"></path>'
                         f'<path d="{_tr}" stroke="#DDB880" stroke-width="6" stroke-linecap="round" fill="none"></path>')
for _s, _m in zip(SEC, META):
    if _m['shape'] == 'crescent':
        _out = math.pi if _m['side'] == 'L' else 0.0; _sg = 1 if _m['side'] == 'L' else -1
        _bx, _by = 0.82 * (1.1 * math.cos(0.14 * _sg) + 0.7) / 1.38, 1.32 * 1.1 * math.sin(0.14 * _sg) / 1.38
        _lx = _s['cx'] + (_bx * math.cos(_out) - _by * math.sin(_out)) * _s['rx']
        _ly = _s['cy'] + 8 + (_bx * math.sin(_out) + _by * math.cos(_out)) * _s['ry']
        _lr = _s['rx'] * 1.15 / 1.38
        # only the water between the horns: the bay circle clipped to the island's full round (before the bite)
        _ox = _s['cx'] + (0.82 * 0.7 / 1.38) * _s['rx'] * math.cos(_out); _oy = _s['cy'] + 8 + (0.82 * 0.7 / 1.38) * _s['ry'] * math.sin(_out)
        _cid = 'lag' + _s['key']
        # stopped at the line between the horn tips (open sea beyond), fading toward it
        _tipx = 0.82 * (0.7 + 0.403) / 1.38            # the tips' line, from the measuring point, along the bay's axis
        _cx2 = _s['cx'] + _tipx * _s['rx'] * math.cos(_out); _cy2 = _s['cy'] + 8 + _tipx * _s['ry'] * math.sin(_out)
        _nx, _ny = -math.sin(_out), math.cos(_out)
        _bk = (_s['cx'] - 2 * _s['rx'] * math.cos(_out), _s['cy'] - 2 * _s['rx'] * math.sin(_out))
        _poly = [(_cx2 + _nx * 3 * _s['rx'], _cy2 + _ny * 3 * _s['rx']), (_cx2 - _nx * 3 * _s['rx'], _cy2 - _ny * 3 * _s['rx']),
                 (_bk[0] - _nx * 3 * _s['rx'], _bk[1] - _ny * 3 * _s['rx']), (_bk[0] + _nx * 3 * _s['rx'], _bk[1] + _ny * 3 * _s['rx'])]
        _pd = 'M' + ' L'.join(f'{a:.1f} {b:.1f}' for a, b in _poly) + 'Z'
        _w0 = 0.82 * 0.6 / 1.38                       # the bay's inner wall, from the measuring point
        _gx1, _gy1 = _s['cx'] + _w0 * _s['rx'] * math.cos(_out), _s['cy'] + 8 + _w0 * _s['ry'] * math.sin(_out); _gx2, _gy2 = _cx2, _cy2
        _m['lagoon_svg'] = (f'<defs><clipPath id="{_cid}"><ellipse cx="{_ox:.1f}" cy="{_oy:.1f}" rx="{0.82 * _s["rx"] / 1.38 * 1.02:.1f}" ry="{1.32 * _s["ry"] / 1.38 * 1.02:.1f}"></ellipse></clipPath>'
                         f'<clipPath id="{_cid}c"><path d="{_pd}"></path></clipPath>'
                         f'<linearGradient id="{_cid}g" gradientUnits="userSpaceOnUse" x1="{_gx1:.1f}" y1="{_gy1:.1f}" x2="{_gx2:.1f}" y2="{_gy2:.1f}">'
                         f'<stop offset="0" stop-color="#C4F0F8" stop-opacity="0.95"></stop><stop offset="0.7" stop-color="#9FE3F2" stop-opacity="0.85"></stop><stop offset="1" stop-color="#8FDDF0" stop-opacity="0"></stop></linearGradient></defs>'
                         f'<g clip-path="url(#{_cid})"><g clip-path="url(#{_cid}c)"><ellipse cx="{_lx:.1f}" cy="{_ly:.1f}" rx="{0.82 * _lr * 0.86:.1f}" ry="{1.32 * _lr * 0.86 * _s["ry"] / _s["rx"]:.1f}" fill="url(#{_cid}g)"></ellipse></g></g>')
        # the middle of that water (for its islet)
        _mx = _s['cx'] + (0.82 * 0.95 / 1.38) * _s['rx'] * math.cos(_out); _my = _s['cy'] + 8 + (0.82 * 0.95 / 1.38) * _s['ry'] * math.sin(_out)
        _m['lagoon'] = (_mx, _my, _lr)
g1['PORTS'] = {s['key']: [ROUTE_OF[s['key']][0], ROUTE_OF[s['key']][-1]] for s in SEC}
g1['ROUTE_OF'] = ROUTE_OF
''' + part[b:]
# the kit's main trail on each island = its stretch of the rim
anchor_k2 = anchor_kit + KIT_PATCH
part = part.replace(anchor_k2, anchor_k2 + "KIT = KIT.replace('    main = _cm(way, 10)\\n', '    main = _cm(way, 10)\\n    if key in globals().get(\"ROUTE_OF\", {}): main = ROUTE_OF[key]\\n', 1)\n", 1)
# no bridges between the cells: bridge stubs at each island's trail ends instead (a middle island)
a = part.index("for s_ in SUBJ:\n    if s_['count'] == 0: continue\n    secs = [s for s in SEC if s['subj'] == s_['name']]\n    for i, (a, b) in enumerate(zip(secs, secs[1:])):\n        ta, tb = toward(a, b), toward(b, a)\n        pa, pb = shore_pt")
b = part.index("svg1.append('</svg>')")
part = part[:a] + '''STUBS = []
for _s, _m in zip(SEC, META):
    _pts = ROUTE_OF[_s['key']]
    for _end, _lab in ((0, 'دخول'), (-1, 'خروج')):
        if _m['part'] == 'up' and _end == -1: continue
        if _m['part'] == 'lo' and _end == 0: continue
        _x, _y = _pts[_end]
        _ux, _uy = _x - _s['cx'], _y - _s['cy']; _L = math.hypot(_ux, _uy) or 1
        _ex, _ey = _x + _ux / _L * 70, _y + _uy / _L * 70
        svg1.append(rope_bridge((_x, _y), (_ex, _ey)))
        STUBS.append((_ex, _ey, _lab))
    # small rocks and the odd tiny islet in the shallows (the reference), not where the bridges go
    _ends = [ROUTE_OF[_s['key']][0], ROUTE_OF[_s['key']][-1]]
    # the bridges' lines (each end and 70 out from it): nothing within 46 of them
    _brs = []
    for _ex0, _ey0 in _ends:
        _ux, _uy = _ex0 - _s['cx'], _ey0 - _s['cy']; _L = math.hypot(_ux, _uy) or 1
        _brs += [(_ex0 + _ux / _L * 70 * f, _ey0 + _uy / _L * 70 * f) for f in (0, 0.25, 0.5, 0.75, 1, 1.25)]
    _spots = []
    if _m.get('lagoon_svg'): svg1.append(_m['lagoon_svg'])     # over the island's shallows, short of its beach
    if _m.get('lagoon'):
        _lx, _ly, _lr = _m['lagoon']
        # inside the horns' embrace (the bay circle's middle lies out past the horn tips)
        _qx, _qy = _lx, _ly       # (the lagoon's middle, between the horns)
        _spots = [(_qx, _qy, 4), (_qx - _lr * 0.06, _qy + _lr * 0.24, 1), (_qx + _lr * 0.04, _qy - _lr * 0.26, 2)]
    for _q in range(9):
        _t = (_q * 2.39996 + _s['sd'] * 3) % (2 * math.pi)
        _rr = (1.32 + 0.14 * ((_q * 0.618) % 1)) * SHAPE_R(_t, _s['sd'])
        _spots.append((_s['cx'] + _s['rx'] * _rr * math.cos(_t), _s['cy'] + 10 + _s['ry'] * _rr * math.sin(_t), _q))
    for _x, _y, _q in _spots:
        if any(math.hypot(_x - _a, _y - _b) < 46 for _a, _b in _brs): continue
        _z = 4 + 5 * ((_q * 0.371) % 1)
        if _q == 4:
            svg1.append(f'<ellipse cx="{_x:.1f}" cy="{_y + 3:.1f}" rx="{_z * 3.2:.1f}" ry="{_z * 2.2:.1f}" fill="{C["wet"]}"></ellipse><ellipse cx="{_x:.1f}" cy="{_y + 1:.1f}" rx="{_z * 2.8:.1f}" ry="{_z * 1.9:.1f}" fill="{C["sand"]}"></ellipse>'
                        f'<ellipse cx="{_x - 1:.1f}" cy="{_y - 1:.1f}" rx="{_z * 1.6:.1f}" ry="{_z * 1.1:.1f}" fill="#78BC69"></ellipse><g transform="translate({_x:.1f} {_y:.1f})">{g1["tree_palm"](0.7)}</g>')
        else:
            svg1.append(f'<ellipse cx="{_x:.1f}" cy="{_y + 2:.1f}" rx="{_z * 1.5:.1f}" ry="{_z * 0.8:.1f}" fill="#FFFFFF" opacity="0.7"></ellipse>'
                        f'<path d="M{_x - _z:.1f} {_y + 1:.1f} Q{_x - _z * 0.6:.1f} {_y - _z:.1f} {_x:.1f} {_y - _z * 0.9:.1f} Q{_x + _z:.1f} {_y - _z * 0.6:.1f} {_x + _z:.1f} {_y + 1:.1f}Z" fill="#A7B0BC"></path>'
                        f'<path d="M{_x:.1f} {_y - _z * 0.9:.1f} Q{_x + _z:.1f} {_y - _z * 0.6:.1f} {_x + _z:.1f} {_y + 1:.1f} H{_x + _z * 0.2:.1f}Z" fill="#8A94A2"></path>')
    if _m['shape'] == 'atoll':     # its lagoon, over the middle of the land
        _lag = lambda t, _sd=_s['sd']: 0.5 * (1 + 0.06 * math.cos(3 * t + _sd))
        _pp = lambda k: 'M' + ' L'.join(f"{_s['cx'] + _s['rx'] * k * _lag(2 * math.pi * i / 90) * math.cos(2 * math.pi * i / 90):.1f} {_s['cy'] + _s['ry'] * k * _lag(2 * math.pi * i / 90) * math.sin(2 * math.pi * i / 90):.1f}" for i in range(90)) + 'Z'
        svg1.append(f'<path d="{_pp(1.16)}" fill="{C["sand"]}"></path><path d="{_pp(1.04)}" fill="#7FD3EA"></path><path d="{_pp(0.72)}" fill="#5CC3EE" opacity="0.6"></path>'
                    f'<path d="{_pp(1.04)}" fill="none" stroke="#FFFFFF" stroke-width="2" opacity="0.7"></path>')
''' + part[b:]
G = {'__file__': f'{here}/gen_world4.py', '__name__': 'catalog', 'SHAPES_BY_SD': SHAPES_BY_SD}
sys.argv = ['x', ROOT, CLIPF]
exec(part, G)
map1, labels, SEC, STUBS, gemf = G['map1'], G['labels'], G['SEC'], G['STUBS'], G['gem']

def label(x, y, t, faint, gm, lw, *_r):
    name_ = t.split(' · ')[0]
    return (f'<span style="position: absolute; top: {y + 10:.0f}px; left: {x:.0f}px; transform: translateX(-50%); white-space: nowrap; font-size: 13px; font-weight: 700; '
            f'padding: 3px 10px; border-radius: 999px; color: #12141C; background: rgba(255,255,255,0.94); box-shadow: 0 3px 8px -4px rgba(30,60,90,0.5)">{name_}</span>')
html_labels = ''.join(label(*l) for l in labels)
html_labels += ''.join(f'<span style="position: absolute; left: {x:.0f}px; top: {y:.0f}px; transform: translate(-50%, -50%); font-size: 11px; font-weight: 600; color: #263048; '
                       f'background: rgba(255,248,231,0.95); padding: 1px 7px; border-radius: 999px">{lab}</span>' for x, y, lab in STUBS)
rows = ''
for row, (shape, name) in enumerate(SHAPES):
    y0 = HEAD + row * CH
    rows += (f'<div style="position: absolute; right: 24px; top: {y0 + CH / 2 - 30:.0f}px; width: {LABEL_W - 40}px; display: flex; flex-direction: column; gap: 4px">'
             f'<span style="font-size: 20px; font-weight: 700; color: #12141C">{name}</span><span style="font-size: 13px; color: #33415C">{shape}</span></div>')
    for col, side in enumerate(('R', 'L')):
        x0 = W - LABEL_W - (col + 1) * CW
        rows += (f'<span style="position: absolute; left: {x0 + 14:.0f}px; top: {y0 + 14:.0f}px; font-size: 13px; font-weight: 700; color: #FFFFFF; background: rgba(18,20,28,0.4); '
                 f'padding: 3px 10px; border-radius: 999px">{"يسار" if side == "L" else "يمين"}</span>')
grid = ''.join(f'<div style="position: absolute; left: 24px; right: 24px; top: {HEAD + r_ * CH}px; height: 1px; background: rgba(255,255,255,0.35)"></div>' for r_ in range(1, len(SHAPES)))
SIZE_AR = {'small': 'صغيرة · حتى موضوعين', 'mid': 'متوسطة · حتى 4 مواضيع', 'large': 'كبيرة · حتى 6 مواضيع'}[SIZE]
html = f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>البحّار – جزر {NAT_AR[NATURE]} {SIZE_AR.split(" ·")[0]}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;600;700&amp;display=swap">
<style>
body{{margin:0}}
</style>
</helmet>
<div dir="rtl" style="position: relative; width: {W}px; height: {H}px; overflow: hidden; font-family: 'Readex Pro', system-ui, sans-serif; background: #2E9BDA">
  <div style="position: absolute; inset: 0">{map1}</div>
  {grid}
  <div style="position: absolute; top: 28px; right: 24px; left: 24px; display: flex; flex-direction: column; gap: 6px; padding: 18px 22px; border-radius: 20px; background: rgba(255,255,255,0.94)">
    <span style="font-size: 28px; font-weight: 700; color: #12141C">جزر {NAT_AR[NATURE]} · {SIZE_AR}</span>
    <span style="font-size: 14px; color: #4F5468">بعُدّة الجزيرة نفسها في الخريطة: الشاطئ والجرف والعشب ومناطق المواضيع ونباتها ومعالمها والدرب حول الحافة. كل شكل بنسختيه، والدرب يدخل ويخرج من جهة الجسرين.</span>
  </div>
  {rows}
  {html_labels}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{W},"height":{H}}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
P = f'{ROOT}/project'
name = f'SailorIslands{NATURE.capitalize()}{SIZE.capitalize()}{PART.upper()}.dc.html'
open(f'{P}/{name}', 'w').write(html)
print('ok', name, W, H, len(html))
