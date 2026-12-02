"""Sailor map · the closest zoom on a tablet (834 × 1194): one topic's area («الكسور», the first island), its knowledge
items as cards on the land (6 at most, no trail between them: the user, 2026-11-17). The land is the zoom-in board's own drawing
(SailorMapRouteTablet, the 'now' case) zoomed further, the rest of the island softly dimmed round the topic.
Items not started: dashed parchment cards (the unfinished chart's idea). At its foot: Practise this topic, Explain it.
Usage: python3 gen_map_topic_tablet.py <canvas root>   (after gen_map_zoomin_tablet.py ... sketch route)"""
import json, math, os, re, sys
NOVIEW = os.environ.get('NOVIEW') == '1'   # (the scrolling map: no screen edges, the topic's own land is the limit)
# One topic of the first island (its index; the switcher board builds each in turn: gen_map_topic_switch.py).
J = int(os.environ.get('TOPIC', '0'))
SWITCH = os.environ.get('SWITCH') == '1'      # (for the switcher: nothing written, trees to clear listed not removed)
ISL = os.environ.get('ISL', '00')            # its island (the maths unit: 00 to 03)
TOPICS_ALL = {'00': [('الكسور', 18, 20), ('الهندسة', 22, 24), ('الجبر', 14, 22), ('الإحصاء', 12, 18), ('الأعداد', 10, 16), ('الاحتمالات', 0, 14)],
              '01': [('المساحة', 12, 16), ('الزوايا', 9, 14), ('الأشكال', 15, 18), ('القياس', 6, 12), ('التحويلات', 0, 10)],
              '02': [('البيانات', 10, 14), ('الرسوم', 7, 12), ('المتوسط', 4, 10), ('الاحتمال', 0, 10)],
              '03': [('النسبة', 0, 12), ('التناسب', 0, 10), ('النسب المئوية', 0, 12)]}
TOPICS = TOPICS_ALL[ISL]
TNAME, TL, TT = TOPICS[J]
ROOT = sys.argv[1]
# 'scatter' (the objects in clearings) or 'path' (the user's other idea, 2026-11-17: a thinner footpath of stepping
# stones leaves the main trail where the topic's fork starts and winds through its land, an item beside it every few
# steps, on alternate sides).
LAYOUT = sys.argv[2] if len(sys.argv) > 2 else 'scatter'
P = f'{ROOT}/project'
# The land: the route layout's drawing (the user, 2026-11-17: the same new drawing, a third zoom level).
src = open(f'{P}/SailorMapRouteTablet.dc.html').read()
i = src.index('class="lay"')
# The drawing carries every topic painted and charted; show it as the data has it (the sketch board's 'now' case).
now_rule = re.search(r'#zcase-now:checked ~ \.dev :is\(([^)]*)\) \{ visibility: hidden; \}', src)
NOW_CSS = f':is({now_rule.group(1)}) {{ visibility: hidden; }}' if now_rule else ''
lay_style = re.search(r'style="position: absolute; left: (-?\d+)px; top: (-?\d+)px; width: (\d+)px; height: (\d+)px"', src[i:i + 300])
LX, LY, WW, HH = (int(v) for v in lay_style.groups())
s0 = src.index('<svg', i)
depth, k = 0, s0
for m in re.finditer(r'<svg\b|</svg>', src[s0:]):
    depth += 1 if m.group(0) == '<svg' else -1
    if depth == 0:
        k = s0 + m.end(); break
land = src[s0:k]
# each plant and landmark its own id (the switcher hides the ones on a topic's footpath while it's shown)
_tid = iter(range(100000))
land = re.sub(r'<g class="(pr\d\d-\d)"', lambda m_: f'<g class="{m_.group(1)} tid{next(_tid)}"', land)
# The topic: الكسور's label (its top 12 under the region's seed).
m = re.search(rf'class="tls{ISL}-{J}[^"]*" href="TopicView.dc.html" style="position: absolute; top: (-?[\d.]+)px; left: (-?[\d.]+)px', src[i:])
TX, TY = float(m.group(2)), float(m.group(1)) - 12

W, H = 834, 1194
TOP = int(os.environ.get('TOPBAR', '112'))
FOOT = 104
VW, VH = W, H - TOP - FOOT
Z = 4.6          # (closer: the user, 2026-11-17; was 2.4, then 4.0; 4.6 so six signs fit on its own land)
if LAYOUT == 'path': Z = float(os.environ.get('ZOOM') or (sys.argv[3] if len(sys.argv) > 3 else 3.8))   # (the trail's start and the whole topic in view)
tx, ty = VW / 2 - TX * Z, VH / 2 - TY * Z

# At most 6 cards on the land (the user, 2026-11-17); the rest behind "+N".
# One item of each of the app's types (learningNames TYPE_NAMES: term, concept, formula, rule, skill, process), each
# drawn as its own object on the land (the user, 2026-11-17: see each type): learned shows by its gem.
ITEMS_OF = [
    [('مصطلح', 'البسط والمقام', 'full'), ('مفهوم', 'الكسر', 'full'), ('قانون', 'قانون التكافؤ', 'half'),
     ('قاعدة', 'تبسيط الكسر', 'full'), ('مهارة', 'إيجاد كسر مكافئ', 'half'), ('عملية', 'مقارنة كسرين', None)],
    [('مصطلح', 'الضلع والزاوية', 'full'), ('مفهوم', 'المضلّع', 'full'), ('قانون', 'محيط المستطيل', 'full'),
     ('قاعدة', 'مجموع زوايا المثلث', 'full'), ('مهارة', 'رسم مثلث', 'half'), ('عملية', 'تصنيف المضلّعات', 'half')],
    [('مصطلح', 'المتغيّر', 'full'), ('مفهوم', 'المعادلة', 'full'), ('قانون', 'خاصية التوزيع', 'half'),
     ('قاعدة', 'ترتيب العمليات', 'half'), ('مهارة', 'حل معادلة بسيطة', None), ('عملية', 'تبسيط عبارة', None)],
    [('مصطلح', 'المتوسط', 'full'), ('مفهوم', 'البيانات', 'full'), ('قانون', 'المتوسط الحسابي', 'half'),
     ('قاعدة', 'المنوال', 'half'), ('مهارة', 'قراءة جدول', None), ('عملية', 'تمثيل بالأعمدة', None)],
    [('مصطلح', 'العدد الأولي', 'full'), ('مفهوم', 'القيمة المكانية', 'full'), ('قانون', 'قابلية القسمة على 3', 'half'),
     ('قاعدة', 'تقريب الأعداد', 'half'), ('مهارة', 'مقارنة الأعداد', None), ('عملية', 'التحليل إلى عوامل', None)],
    [('مصطلح', 'الحدث', None), ('مفهوم', 'الاحتمال', None), ('قانون', 'احتمال حدث', None),
     ('قاعدة', 'الاحتمال بين 0 و 1', None), ('مهارة', 'عدّ النواتج', None), ('عملية', 'تجربة عشوائية', None)]]
if ISL == '00':
    ITEMS = ITEMS_OF[J]
else:   # (placeholders: the topic's name and a number, the six types in turn; learned as its count goes)
    _nf = int(6 * TL / TT * 0.8)
    ITEMS = [(t_, f'{TNAME} {"١٢٣٤٥٦"[k_]}', 'full' if k_ < _nf else ('half' if k_ == _nf and TL else None))
             for k_, t_ in enumerate(['مصطلح', 'مفهوم', 'قانون', 'قاعدة', 'مهارة', 'عملية'])]
SPOTS = [(150, -250), (-120, -215), (170, -60), (-150, -25), (140, 140), (-120, 175)]
TAG = {'مصطلح': ('#E3F4FC', '#0D3346'), 'مفهوم': ('#EEEAFF', '#2E1A78'), 'قانون': ('#E6ECF5', '#26364F'),
       'قاعدة': ('#FFF3DC', '#5A3A12'), 'مهارة': ('#E5F5E3', '#1F4D22'), 'عملية': ('#FFE7E0', '#6B2414')}

def gem(fill, size=18):
    c = '#7C5CF0'
    if fill == 'half':
        return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="none" stroke="{c}" stroke-width="2" stroke-linejoin="round"></path><path d="M2 9h20L12 21z" fill="{c}"></path></svg>'
    if fill == 'full':
        return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="{c}"></path><path d="M2 9h20M9 3l3 18 3-18" stroke="#FFFFFF" stroke-width="1.2" fill="none" opacity="0.55"></path></svg>'
    return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="none" stroke="#9C8B70" stroke-width="2" stroke-linejoin="round"></path></svg>'

cx, cy = VW / 2, VH / 2
if LAYOUT == 'path':
    # The footpath starts on the main trail (the user, 2026-11-17): the view moves so the fork's start on it (off screen
    # when the topic is the island's middle) shows near the bottom corner; the light sits between it and the topic.
    _fk = re.search(rf'class="fork fork{J} fk{ISL}-{J}[^"]*"><path d="(M[^"]+)"', land)
    if _fk:
        _n = [float(v) for v in re.findall(r'-?[\d.]+', _fk.group(1))]
        FORK_LAND = [(_n[q], _n[q + 1]) for q in range(0, len(_n) - 1, 2)]
    else:   # no fork (its middle is on the trail): from the trail's nearest point
        _m = []
        for _d in re.findall(r'<path d="(M[^"]+)" fill="none" stroke="#DDB880" stroke-width="6"', land):
            _v = [float(v) for v in re.findall(r'-?[\d.]+', _d)]; _m += [(_v[q], _v[q + 1]) for q in range(0, len(_v) - 1, 2)]
        FORK_LAND = [min(_m, key=lambda p_: (p_[0] - TX) ** 2 + (p_[1] - TY) ** 2)]
    # the view holds the fork's start and the topic's footpath round its middle (the topic's seed), centred
    ARC_RX, ARC_RY = 282, 292
    sx0, sy0 = FORK_LAND[0][0] * Z + tx, FORK_LAND[0][1] * Z + ty
    tcx, tcy = TX * Z + tx, TY * Z + ty
    xs_ = [sx0, tcx - ARC_RX - 100, tcx + ARC_RX + 100]; ys_ = [sy0, tcy - ARC_RY - 170, tcy + ARC_RY + 30]
    dx_ = (min(xs_) + max(xs_)) / 2 - VW / 2; dy_ = (min(ys_) + max(ys_)) / 2 - VH / 2
    # (the start in view, clear of the edges)
    dx_ += max(0, (sx0 - dx_) - (VW - 56)) + min(0, (sx0 - dx_) - 56); dy_ += max(0, (sy0 - dy_) - (VH - 56)) + min(0, (sy0 - dy_) - 56)
    tx -= dx_; ty -= dy_
    cx, cy = tcx - dx_, tcy - dy_
# Signs stand on clear ground (the user, 2026-11-17): not on a tree, a landmark or the trail. What's drawn where, from
# the land itself (its plants tagged by topic, its trails by their strokes), in screen space; hidden plants don't count.
hidden_pr = set(re.findall(r'\.(pr\d\d-\d)', NOW_CSS))
def to_screen(px, py): return (px * Z + tx, py * Z + ty)
trees, boxes, tree_els = [], [], []
for m_ in re.finditer(r'<g class="(pr\d\d-\d)(?: tid\d+)?" transform="translate\((-?[\d.]+) (-?[\d.]+)\)([^"]*)"', land):
    cls, a, b, rest = m_.groups()
    if cls in hidden_pr: continue
    x_, y_ = to_screen(float(a), float(b))
    trees.append((x_, y_))
    # Its whole drawing, crown included (a tree ~26 wide and ~34 tall in the land's units; a landmark, scaled, bigger).
    sc_m = re.search(r'scale\(([\d.]+)\)', rest)
    k_ = float(sc_m.group(1)) if sc_m else 1.0
    if sc_m:   # a landmark: signs keep clear of it
        boxes.append((x_ - 26 * Z * k_, y_ - 42 * Z * k_, x_ + 26 * Z * k_, y_ + 4 * Z))
        if LAYOUT == 'path': tree_els.append((m_.start(), boxes[-1]))   # (nothing beside the footpath, landmarks too)
    else:      # a tree: cleared from under a sign (each sign stands in its own small clearing)
        tree_els.append((m_.start(), (x_ - 14 * Z, y_ - 36 * Z, x_ + 14 * Z, y_ + 3 * Z)))
trail = []
for d in re.findall(r'<path d="(M[^"]+)" fill="none" stroke="(?:#DDB880|#8C6B48)"', land):
    nums = [float(v) for v in re.findall(r'-?[\d.]+', d)]
    trail += [to_screen(nums[q], nums[q + 1]) for q in range(0, len(nums) - 1, 2)]
def near(pt, pts, r):
    return any((pt[0] - a) ** 2 + (pt[1] - b) ** 2 < r * r for a, b in pts)
# Its own land only (the user's screenshot, 2026-11-17: a sign stood on the next topic's uncharted chart): a spot
# belongs to the topic whose seed is nearest (the island's regions are those seeds' cells), with a margin for the
# regions' wobbly edges; the face's corners too, not just the foot.
SEEDS = [(float(l_), float(t_) - 12) for t_, l_ in re.findall(rf'class="tls{ISL}-\d[^"]*" href="TopicView.dc.html" style="position: absolute; top: (-?[\d.]+)px; left: (-?[\d.]+)px', src[i:])]
# Inside the island's main trail only (the user, 2026-11-17: no items between the beach and the main trail): the trail
# runs round the island's rim, so a spot counts when it's nearer the island's middle than the trail is, at its angle
# (less a margin); across the trail's open stretch (where it doesn't go round), the nearest stretch's radius.
_mains = []
for _d in re.findall(r'<path d="(M[^"]+)" fill="none" stroke="#DDB880" stroke-width="6"', land):
    _v = [float(v) for v in re.findall(r'-?[\d.]+', _d)]; _mains.append([(_v[q], _v[q + 1]) for q in range(0, len(_v) - 1, 2)])
_sc = (sum(x_ for x_, _ in SEEDS) / len(SEEDS), sum(y_ for _, y_ in SEEDS) / len(SEEDS))
_ring = min(_mains, key=lambda m_: math.hypot(sum(x_ for x_, _ in m_) / len(m_) - _sc[0], sum(y_ for _, y_ in m_) / len(m_) - _sc[1]))
RING_C = (sum(x_ for x_, _ in _ring) / len(_ring), sum(y_ for _, y_ in _ring) / len(_ring))
_rad = [None] * 360
for x_, y_ in _ring:
    a_ = int(math.degrees(math.atan2(y_ - RING_C[1], x_ - RING_C[0]))) % 360
    r_ = math.hypot(x_ - RING_C[0], y_ - RING_C[1])
    _rad[a_] = r_ if _rad[a_] is None else min(_rad[a_], r_)
for a_ in range(360):
    if _rad[a_] is None:
        for w_ in range(1, 180):
            near_ = [_rad[(a_ + w_) % 360], _rad[(a_ - w_) % 360]]
            near_ = [v for v in near_ if v is not None]
            if near_: _rad[a_] = min(near_); break
RING_MARGIN = 8 if NOVIEW else 14       # (land units: the trail's own width and a little room; closer on the zoomed-in map)
def inner(px, py):
    a_ = int(math.degrees(math.atan2(py - RING_C[1], px - RING_C[0]))) % 360
    return math.hypot(px - RING_C[0], py - RING_C[1]) < _rad[a_] - RING_MARGIN
def own_land(px, py, m=10, j=None):
    j = J if j is None else j
    d = [math.hypot(px - sx, py - sy) for sx, sy in SEEDS]
    return d[j] + m < min(d[:j] + d[j + 1:]) and inner(px, py)
def own(gx, gy, m=10):
    return own_land((gx - tx) / Z, (gy - ty) / Z, m)
cands = []
for gy in range(200, int(VH) - 70, 6):
    for gx in range(110, int(VW) - 110, 6):
        if not all(own(gx + ex, gy + ey) for ex, ey in ((0, 0), (-80, -92), (80, -92))): continue
        if ((gx - cx) / 420) ** 2 + ((gy - 60 - cy) / 500) ** 2 > 1: continue   # inside the topic's lit area (widened so six fit)
        if near((gx, gy), trail, 26): continue
        # the whole sign (face, post, foot) clear of every tree and landmark, crowns included
        sx1, sy1, sx2, sy2 = gx - 104, gy - 140, gx + 104, gy + 8
        if any(not (bx2 < sx1 or bx1 > sx2 or by2 < sy1 or by1 > sy2) for bx1, by1, bx2, by2 in boxes): continue
        # its face (196 by ~90, above the post) must leave the trail in view
        if any(gx - 104 < a < gx + 104 and gy - 140 < b < gy - 44 for a, b in trail): continue
        clear = min([((gx - a) ** 2 + (gy - b) ** 2) ** 0.5 for a, b in trees + trail] or [999])
        cands.append((min(clear, 90) - 0.12 * ((gx - cx) ** 2 + (gy - cy) ** 2) ** 0.5, gx, gy))
cands.sort(reverse=True)
print('candidates', len(cands))
# Pack as many as fit (up to six): try the clearest-first order, then row by row from each corner; keep the fullest.
def pack(order):
    got = []
    for sc_, gx, gy in order:
        if all(abs(gx - px) > 208 or abs(gy - py) > 150 for px, py in got):
            got.append((gx, gy))
        if len(got) == len(ITEMS): break
    return got
orders = [cands] + [sorted(cands, key=lambda c_: (sy_ * c_[2], sx_ * c_[1])) for sy_ in (1, -1) for sx_ in (1, -1)] \
         + [sorted(cands, key=lambda c_: (sx_ * c_[1], sy_ * c_[2])) for sy_ in (1, -1) for sx_ in (1, -1)]
picked = max((pack(o) for o in orders), key=len)
PATH_SVG, corridor = '', []
if LAYOUT == 'path':
    main_pts = []
    for d in re.findall(r'<path d="(M[^"]+)" fill="none" stroke="#DDB880" stroke-width="6"', land):
        nums = [float(v) for v in re.findall(r'-?[\d.]+', d)]
        main_pts += [to_screen(nums[q], nums[q + 1]) for q in range(0, len(nums) - 1, 2)]
    # the topic's own land, sampled; its middle
    own_pts = [(gx, gy) for gy in range(0, int(VH), 16) for gx in range(0, int(VW), 16) if own(gx, gy)]
    C0 = (sum(p_[0] for p_ in own_pts) / len(own_pts), sum(p_[1] for p_ in own_pts) / len(own_pts))
    # it starts on the main trail, at the fork's start; it follows the fork's line to the topic's land, then winds through it
    S0 = (FORK_LAND[0][0] * Z + tx, FORK_LAND[0][1] * Z + ty)
    ux, uy = C0[0] - S0[0], C0[1] - S0[1]; L0 = math.hypot(ux, uy) or 1; ux, uy = ux / L0, uy / L0
    proj = [((p_[0] - S0[0]) * ux + (p_[1] - S0[1]) * uy) for p_ in own_pts]
    entry, reach = min(proj), max(proj)
    print('own', len(own_pts), 'C0', [round(v) for v in C0], 'bbox', min(p_[0] for p_ in own_pts), max(p_[0] for p_ in own_pts), min(p_[1] for p_ in own_pts), max(p_[1] for p_ in own_pts), 'entry', round(entry), 'reach', round(reach))
    nx, ny = -uy, ux
    def pull_in(Q_):
        for _ in range(40):
            if own(*Q_) and 30 < Q_[0] < VW - 30 and 30 < Q_[1] < VH - 30: return Q_
            Q_ = (Q_[0] + (C0[0] - Q_[0]) * 0.12, Q_[1] + (C0[1] - Q_[1]) * 0.12)
        return Q_
    # A curving footpath, not a snake (the user, 2026-11-17): from the trail it sweeps left along the foot of the land,
    # bends up round the far side and comes back across the top, one long soft curve.
    # from the fork's start onto a round sweep about the topic's middle, three quarters of the way round (the side that
    # stays most in view), its radius breathing a little so it isn't a drawn circle
    a0 = math.atan2((S0[1] - cy) / ARC_RY, (S0[0] - cx) / ARC_RX)
    def sweep(sg):
        pts_ = []
        for q in range(13):
            a_ = a0 + sg * math.radians(300) * q / 12
            k_ = 1 + 0.07 * math.sin(3 * a_ + 1.3)
            pts_.append((cx + ARC_RX * k_ * math.cos(a_), cy + ARC_RY * k_ * math.sin(a_)))
        return pts_
    def score(pts_): return sum(1 for x_, y_ in pts_ if 60 < x_ < VW - 60 and 190 < y_ < VH - 20)
    arc_ = max((sweep(1), sweep(-1)), key=score)
    way = [S0] + arc_ if math.hypot(S0[0] - arc_[0][0], S0[1] - arc_[0][1]) > 40 else [S0] + arc_[1:]
    if NOVIEW:
        # (the scrolling map, the user's screenshot 2026-11-17: paths crossed, items piled up) its own land only: in along
        # its fork to its land, then round its middle at a radius that stays inside its land (pulled in where it bulges)
        D_MIN = min(math.hypot(sx_ - SEEDS[J][0], sy_ - SEEDS[J][1]) for q_, (sx_, sy_) in enumerate(SEEDS) if q_ != J)
        RR = 0.5 * D_MIN * Z * 0.62
        fk_scr = [(fx_ * Z + tx, fy_ * Z + ty) for fx_, fy_ in FORK_LAND]
        # A topic whose land doesn't reach the trail (the island's middle; the user's screenshot 2026-11-17: its path
        # crossed a neighbour's): in from the trail along the border between two neighbours, where no other path goes
        # (every other path keeps off the borders), to its own land.
        crosses = any(not own_land(fx_, fy_, -6) and not any(own_land(fx_, fy_, -6, k_) for k_ in range(len(SEEDS)) if k_ != J and
                      math.hypot(fx_ - FORK_LAND[0][0], fy_ - FORK_LAND[0][1]) < 30) for fx_, fy_ in FORK_LAND[len(FORK_LAND) // 3:])
        # A topic whose land meets the trail starts there, at the middle of its own stretch of it, and goes straight in
        # (its land is a cell round its middle, so the straight way stays on it): the first item right away, and no
        # other topic's land crossed (the user's screenshot 2026-11-17).
        def nearest_k(T): return min(range(len(SEEDS)), key=lambda k_: math.hypot(T[0] - SEEDS[k_][0], T[1] - SEEDS[k_][1]))
        owned = [T for T in _ring if nearest_k(T) == J]
        if owned:
            # its stretch in order along the trail: the middle one
            S_l = owned[len(owned) // 2]
            lead_l = [S_l] + [(S_l[0] + (SEEDS[J][0] - S_l[0]) * f_, S_l[1] + (SEEDS[J][1] - S_l[1]) * f_) for f_ in (0.15, 0.3)]
            fk_scr = [(x_ * Z + tx, y_ * Z + ty) for x_, y_ in lead_l]
            S0 = fk_scr[0]
            crosses = False
        if crosses or not owned:
            best = None
            for T in _ring:
                ds = sorted((math.hypot(T[0] - sx_, T[1] - sy_), k_) for k_, (sx_, sy_) in enumerate(SEEDS))
                (da, a_k), (db, b_k) = ds[0], ds[1]
                if J in (a_k, b_k) or abs(da - db) > 5: continue
                dj = math.hypot(T[0] - SEEDS[J][0], T[1] - SEEDS[J][1])
                if best is None or dj < best[0]: best = (dj, T, a_k, b_k)
            if best:
                _, T, a_k, b_k = best
                Pp = (T[0] + (RING_C[0] - T[0]) * 0.04, T[1] + (RING_C[1] - T[1]) * 0.04)
                lead_l = [T, Pp]
                ax_, ay_ = SEEDS[a_k][0] - SEEDS[b_k][0], SEEDS[a_k][1] - SEEDS[b_k][1]; al_ = math.hypot(ax_, ay_) or 1
                for _ in range(400):
                    vx_, vy_ = SEEDS[J][0] - Pp[0], SEEDS[J][1] - Pp[1]; vl_ = math.hypot(vx_, vy_) or 1
                    Pp = (Pp[0] + 2.5 * vx_ / vl_, Pp[1] + 2.5 * vy_ / vl_)
                    df_ = math.hypot(Pp[0] - SEEDS[a_k][0], Pp[1] - SEEDS[a_k][1]) - math.hypot(Pp[0] - SEEDS[b_k][0], Pp[1] - SEEDS[b_k][1])
                    Pp = (Pp[0] + df_ / 2 * ax_ / al_, Pp[1] + df_ / 2 * ay_ / al_)
                    if len(lead_l) % 4 == 0: lead_l.append(Pp)
                    if own_land(Pp[0], Pp[1], 12): lead_l.append(Pp); break
                fk_scr = [(x_ * Z + tx, y_ * Z + ty) for x_, y_ in lead_l]
                S0 = fk_scr[0]
        lead = [fk_scr[0]]
        for q_ in fk_scr[1:]:
            lead.append(q_)
            if math.hypot(q_[0] - cx, q_[1] - cy) <= RR * 1.05: break
        E_ = lead[-1]
        a0 = math.atan2(E_[1] - cy, E_[0] - cx)
        def sweep2(sg):
            pts_ = []
            for q in range(15):
                a_ = a0 + sg * math.radians(290) * q / 14
                r_ = RR * (1 + 0.06 * math.sin(3 * a_ + 1.3))
                while r_ > RR * 0.3 and not own(cx + r_ * math.cos(a_), cy + r_ * math.sin(a_), 24): r_ *= 0.92
                pts_.append((cx + r_ * math.cos(a_), cy + r_ * math.sin(a_)))
            return pts_
        arc_ = max((sweep2(1), sweep2(-1)), key=lambda pts_: sum(math.hypot(b_[0] - a_[0], b_[1] - a_[1]) for a_, b_ in zip(pts_, pts_[1:])))
        way = lead[:-1] + arc_
    COLS_FEET = []
    def catmull(pts_, n=14):
        out = []
        for q in range(len(pts_) - 1):
            p0 = pts_[q - 1] if q else pts_[q]; p1, p2 = pts_[q], pts_[q + 1]; p3 = pts_[q + 2] if q + 2 < len(pts_) else p2
            for k in range(n):
                t = k / n; t2, t3 = t * t, t * t * t
                out.append(tuple(0.5 * ((2 * p1[c_]) + (-p0[c_] + p2[c_]) * t + (2 * p0[c_] - 5 * p1[c_] + 4 * p2[c_] - p3[c_]) * t2 + (-p0[c_] + 3 * p1[c_] - 3 * p2[c_] + p3[c_]) * t3) for c_ in (0, 1)))
        out.append(pts_[-1]); return out
    path = catmull(way, 12)
    # by length along it
    acc = [0.0]
    for a_, b_ in zip(path, path[1:]): acc.append(acc[-1] + math.hypot(b_[0] - a_[0], b_[1] - a_[1]))
    def at(dist):
        for q in range(1, len(acc)):
            if acc[q] >= dist:
                f = (dist - acc[q - 1]) / ((acc[q] - acc[q - 1]) or 1)
                Q_ = (path[q - 1][0] + (path[q][0] - path[q - 1][0]) * f, path[q - 1][1] + (path[q][1] - path[q - 1][1]) * f)
                tx_, ty_ = path[q][0] - path[q - 1][0], path[q][1] - path[q - 1][1]; tl = math.hypot(tx_, ty_) or 1
                return Q_, (tx_ / tl, ty_ / tl)
        return path[-1], (ux, uy)
    total = acc[-1]
    L_in = acc[14]          # where it reaches the topic's land (the end of its first stretch)
    # the items along it, the first soon after the trail, evenly on; each where its card (above its gem) leaves the
    # path in view and no other item's room is taken
    CARD_DX = []
    def boxes_ok(Pt, dx):
        cbx = (Pt[0] + dx - 96, Pt[1] - 176, Pt[0] + dx + 96, Pt[1] - 82)
        if NOVIEW:
            if not (own(*Pt) and own(Pt[0] + dx, Pt[1] - 130)): return False
        elif not (8 <= cbx[0] and cbx[2] <= VW - 8 and cbx[1] > 6): return False
        if any(cbx[0] < x_ < cbx[2] and cbx[1] < y_ < cbx[3] for x_, y_ in path): return False
        mine = (min(cbx[0], Pt[0] - 40), cbx[1], max(cbx[2], Pt[0] + 40), Pt[1] + 8)
        return all(mine[2] < o[0] or mine[0] > o[2] or mine[3] < o[1] or mine[1] > o[3] for o in TAKEN)
    TAKEN = []
    if NOVIEW:
        # Close together and near the main trail (the user, 2026-11-17, now it's zoomed in): from where the path leaves
        # the trail, each item at the first free spot after the one before; the path ends a little after the last.
        pos, last = 20.0, None
        for n in range(len(ITEMS)):
            got, d_ = None, pos
            while d_ < total - 10 and not got:
                Pt, _t = at(d_)
                for dx in (0, 60, -60, 100, -100, 140, -140):
                    if boxes_ok(Pt, dx): got = (Pt, dx); break
                if not got: d_ += 6
            if not got: print('no clear spot for', n, '(left off)'); continue
            (Pt, dx) = got
            COLS_FEET.append((Pt[0], Pt[1] + 4)); CARD_DX.append(dx)
            TAKEN.append((min(Pt[0] + dx - 96, Pt[0] - 40), Pt[1] - 176, max(Pt[0] + dx + 96, Pt[0] + 40), Pt[1] + 8))
            pos, last = d_ + 30, d_
        if last is not None:
            end_ = min(total, last + 60)
            path = [p_ for p_, a__ in zip(path, acc) if a__ <= end_]
            acc = [a__ for a__ in acc if a__ <= end_]
            total = acc[-1]
    for n in ([] if NOVIEW else range(len(ITEMS))):
        tgt = 110 + (total - 170) * n / max(1, len(ITEMS) - 1)
        got = None
        for off in sorted(range(-300, 301, 8), key=abs):
            Pt, _t = at(min(max(tgt + off, 60), total - 20))
            for dx in (0, 60, -60, 100, -100, 140, -140):    # its card straight above, else slid a little aside (still above it)
                if boxes_ok(Pt, dx): got = (Pt, dx); break
            if got: break
        if not got and NOVIEW:
            print('no clear spot for', n, '(left off: counted in the more chip)'); continue
        if not got:
            got = (at(tgt)[0], 0); print('no clear spot for', n)
        (Pt, dx) = got
        COLS_FEET.append((Pt[0], Pt[1] + 4)); CARD_DX.append(dx)
        TAKEN.append((min(Pt[0] + dx - 96, Pt[0] - 40), Pt[1] - 176, max(Pt[0] + dx + 96, Pt[0] + 40), Pt[1] + 8))
    # the stepping stones (thinner than the trail: a line of flat stones, a faint worn line under them)
    d_path = 'M' + ' L'.join(f'{x_:.1f} {y_:.1f}' for x_, y_ in path)
    stones = ''
    k, dist = 0, 10.0
    while dist < total:
        Q_, (tx_, ty_) = at(dist)
        wob = 5 if k % 2 else -5
        x_, y_ = Q_[0] - ty_ * wob, Q_[1] + tx_ * wob
        ang = math.degrees(math.atan2(ty_, tx_)) + 90
        sc_ = 0.85 + 0.3 * ((k * 0.618) % 1)
        stones += (f'<use href="#fstone{k % 3}" transform="translate({x_:.0f} {y_:.0f}) rotate({ang + (k * 37) % 50 - 25:.0f}) scale({sc_:.2f})"></use>' if os.environ.get('SPRITE') == '1' else
                   f'<g transform="translate({x_:.1f} {y_:.1f}) rotate({ang:.0f})"><ellipse cx="0" cy="2" rx="12" ry="8" fill="#9C927E"></ellipse>'
                   f'<ellipse cx="0" cy="0" rx="12" ry="8" fill="#DAD3C3"></ellipse><ellipse cx="-3" cy="-2" rx="5" ry="2.5" fill="#EEE9DD"></ellipse></g>')
        k += 1; dist += 30
        if any(math.hypot(x_ - fx_, y_ - (fy_ - 20)) < 44 for fx_, fy_ in COLS_FEET[:len(ITEMS)]): stones = stones[:max(stones.rfind('<g transform'), stones.rfind('<use href="#fstone'))]
    # its items: a stop every few steps, the object beside the path, on alternate sides, a short spur to it
    feet, spurs = [], ''
    for n, (fx, fy) in enumerate(COLS_FEET[:len(ITEMS)]):
        feet.append((fx, fy))
    PATH_SVG = (f'<svg aria-hidden="true" width="{VW}" height="{VH}" style="position: absolute; left: 0; top: 0; overflow: visible">'
                f'<path d="{d_path}" fill="none" stroke="#B8A27A" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" opacity="0.28"></path>'
                f'{spurs}{stones}</svg>')
    picked = feet
    corridor = path[::2]
    print('path', round(total), 'start', [round(v) for v in S0], 'feet', [(round(a_), round(b_)) for a_, b_ in feet])
# Each sign's clearing: the trees under it (face, post, foot) taken out of the land.
def overlaps(bx, sx):
    return not (bx[2] < sx[0] or bx[0] > sx[2] or bx[3] < sx[1] or bx[1] > sx[3])
cut = sorted({st for st, bx in tree_els if any(overlaps(bx, (gx - 110, gy - 146, gx + 110, gy + 14)) for gx, gy in picked)
              or any(overlaps(bx, (px_ - 46, py_ - 40, px_ + 46, py_ + 40)) for px_, py_ in corridor)}, reverse=True)
CUT_IDS = [re.match(r'<g class="pr\d\d-\d (tid\d+)"', land[st:]).group(1) for st in cut]
for st in ([] if SWITCH else cut):
    # remove the whole <g ...>...</g> of that tree (its piece has no nested <g> deeper than one level)
    depth, q = 0, st
    for mm in re.finditer(r'<g\b|</g>', land[st:]):
        depth += 1 if mm.group(0) == '<g' else -1
        if depth == 0:
            q = st + mm.end(); break
    land = land[:st] + land[q:]
print('trees cleared', len(cut))
# In reading order: top down, right to left.
if LAYOUT != 'path': picked.sort(key=lambda p_: (round(p_[1] / 120), -p_[0]))
SPOTS = [(gx - cx, gy - 70 - cy) for gx, gy in picked]
print('free spots', picked, 'trees', len(trees), 'trail pts', len(trail))

# ── the item objects: each 200 wide, standing on the ground at its foot (y 150 in its own box), its text on its face ──
WOOD, WOOD_D, WOOD_L = '#B07A45', '#8A5A2E', '#C99561'
def _shadow(w=120): return f'<ellipse cx="100" cy="149" rx="{w / 2}" ry="7" fill="rgba(30,40,20,0.28)"></ellipse>'
def _plank(x, y, w, h, c=WOOD, r=3): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}"></rect>'
def obj_term():      # a signpost: a framed board on one post
    svg = _shadow(60) + _plank(95, 96, 10, 54, WOOD_D, 2) + _plank(97, 96, 4, 54, WOOD_L, 2)
    svg += f'<rect x="6" y="14" width="188" height="86" rx="12" fill="{WOOD}"></rect><rect x="12" y="20" width="176" height="74" rx="8" fill="#FFFFFF"></rect>'
    svg += ''.join(f'<circle cx="{cx_}" cy="22" r="2.6" fill="{WOOD_D}"></circle>' for cx_ in (20, 180))
    return svg, (14, 22, 172, 70)
def obj_concept(lit):   # a lantern post: a plaque hung from its arm, the lantern lit once learned
    glow = ('<circle cx="34" cy="20" r="22" fill="#FFD66B" opacity="0.35"></circle><circle cx="34" cy="20" r="12" fill="#FFE9A8" opacity="0.6"></circle>' if lit else '')
    svg = _shadow(70) + _plank(28, 8, 10, 142, WOOD_D, 2) + _plank(30, 8, 4, 142, WOOD_L, 2)
    svg += _plank(28, 20, 166, 8, WOOD_D, 2) + f'<path d="M38 44 L60 28" stroke="{WOOD_D}" stroke-width="5" stroke-linecap="round"></path>'
    svg += ''.join(f'<path d="M{x_} 28 V44" stroke="#6B6F7A" stroke-width="2" stroke-dasharray="3 2"></path>' for x_ in (78, 180))
    svg += f'<rect x="58" y="42" width="134" height="80" rx="10" fill="{WOOD}"></rect><rect x="63" y="47" width="124" height="70" rx="7" fill="#FFFFFF"></rect>'
    svg += glow + (f'<path d="M34 6 V10" stroke="#3A3F4A" stroke-width="2"></path><path d="M26 10 H42 L40 30 H28 Z" fill="{"#FFD25A" if lit else "#DDE2EA"}" stroke="#3A3F4A" stroke-width="2.4" stroke-linejoin="round"></path>'
                   f'<path d="M24 10 H44 M26 30 H42" stroke="#3A3F4A" stroke-width="3" stroke-linecap="round"></path>')
    return svg, (64, 49, 122, 66)
def obj_formula():   # a carved stone tablet on a stone base, moss at its foot
    svg = _shadow(150) + '<rect x="18" y="132" width="164" height="16" rx="5" fill="#8C929C"></rect><rect x="18" y="132" width="164" height="5" rx="2" fill="#A7ADB6"></rect>'
    svg += '<path d="M30 134 V44 Q30 8 100 8 Q170 8 170 44 V134 Z" fill="#B9BFC8"></path><path d="M150 18 Q170 26 170 44 V134 H156 V44 Q156 28 150 18 Z" fill="#A0A7B2"></path>'
    svg += '<path d="M40 132 V46 Q40 18 100 18 Q160 18 160 46 V132" fill="none" stroke="#9AA1AC" stroke-width="2"></path>'
    svg += '<path d="M46 118 l6 8 M142 30 l-5 9 l4 5" stroke="#8C929C" stroke-width="1.6" fill="none" stroke-linecap="round"></path>'
    svg += '<path d="M26 134 q6 -10 12 0 M150 134 q7 -12 14 0 M60 134 q4 -6 8 0" fill="#6FAE5E"></path>'
    return svg, (40, 34, 120, 92)
def obj_rule():      # a notice board: two posts, a little roof, a paper pinned on its boards
    svg = _shadow(170) + _plank(16, 20, 10, 130, WOOD_D, 2) + _plank(174, 20, 10, 130, WOOD_D, 2)
    svg += f'<path d="M4 30 L100 4 L196 30 L190 36 L100 13 L10 36 Z" fill="#B5543C"></path><path d="M100 4 L196 30 L190 36 L100 13 Z" fill="#94412E"></path>'
    svg += f'<rect x="22" y="38" width="156" height="88" rx="4" fill="{WOOD}"></rect>' + ''.join(f'<path d="M22 {y_} H178" stroke="{WOOD_D}" stroke-width="1.4" opacity="0.6"></path>' for y_ in (60, 82, 104))
    svg += '<path d="M32 46 H168 V120 H36 Z" fill="#FFFDF6" transform="rotate(-1 100 80)"></path><circle cx="100" cy="48" r="4" fill="#E0533D"></circle><circle cx="99" cy="47" r="1.4" fill="#FFFFFF"></circle>'
    return svg, (38, 52, 126, 64)
def obj_skill():     # a tool chest: its lid open, tools in it, its name on the front
    svg = _shadow(170)
    svg += f'<path d="M20 64 L32 12 H168 L180 64 Z" fill="{WOOD_D}"></path><path d="M30 60 L40 20 H160 L170 60 Z" fill="#6E4422"></path>'
    svg += '<path d="M64 62 L74 20" stroke="#6F7783" stroke-width="7" stroke-linecap="round"></path><rect x="64" y="14" width="22" height="10" rx="3" fill="#8D96A3" transform="rotate(12 75 19)"></rect>'
    svg += '<path d="M120 62 L140 24" stroke="#E2B04A" stroke-width="8" stroke-linecap="round"></path>' + ''.join(f'<path d="M{123 + k_ * 3.4:.1f} {57 - k_ * 6.4:.1f} l4 2" stroke="#7A5A20" stroke-width="1.3"></path>' for k_ in range(6))
    svg += f'<rect x="14" y="60" width="172" height="88" rx="8" fill="{WOOD}"></rect><rect x="14" y="60" width="172" height="8" rx="4" fill="{WOOD_L}"></rect>'
    svg += f'<rect x="8" y="94" width="12" height="18" rx="3" fill="#6F7783"></rect><rect x="180" y="94" width="12" height="18" rx="3" fill="#6F7783"></rect>'
    svg += '<rect x="26" y="74" width="148" height="66" rx="6" fill="#FFFFFF"></rect>'
    return svg, (28, 76, 144, 62)
def obj_process():   # a little windmill, its sails turning, its name on the plaque at its foot
    svg = _shadow(170)
    svg += '<path d="M66 150 L78 40 H122 L134 150 Z" fill="#F4E9D6"></path><path d="M100 40 H122 L134 150 H100 Z" fill="#E3D3B8"></path>'
    svg += '<path d="M70 42 L100 14 L130 42 Z" fill="#B5543C"></path><path d="M100 14 L130 42 H100 Z" fill="#94412E"></path>'
    svg += ('<g class="mill" style="transform-origin: 100px 40px">'
            + ''.join(f'<g transform="rotate({a_} 100 40)"><path d="M100 40 V2" stroke="{WOOD_D}" stroke-width="3"></path><rect x="101" y="4" width="14" height="32" fill="#FFFFFF" stroke="{WOOD_D}" stroke-width="1.5"></rect></g>' for a_ in (0, 90, 180, 270))
            + f'<circle cx="100" cy="40" r="4.5" fill="{WOOD_D}"></circle></g>')
    svg += f'<rect x="10" y="84" width="180" height="62" rx="10" fill="{WOOD}"></rect><rect x="15" y="89" width="170" height="52" rx="7" fill="#FFFFFF"></rect>'
    return svg, (17, 90, 166, 50)
# A big faceted gem standing on the path, the item's card floating above it (the user, 2026-11-17); the gem is its
# progress: an outline (not started), its lower half filled (on the way), all filled with a sparkle (learned).
CROWN = [((4, 20), (18, 6), (22, 20)), ((18, 6), (32, 20), (22, 20)), ((18, 6), (46, 6), (32, 20)), ((46, 6), (42, 20), (32, 20)), ((46, 6), (60, 20), (42, 20))]
PAVIL = [((4, 20), (22, 20), (32, 54)), ((22, 20), (32, 20), (32, 54)), ((32, 20), (42, 20), (32, 54)), ((42, 20), (60, 20), (32, 54))]
CROWN_C = ['#9B82FF', '#B9A6FF', '#D9CFFF', '#A890FF', '#7C5CF0']
PAVIL_C = ['#6A48E6', '#8E74FF', '#5B3BD6', '#4A2DB8']
def big_gem(fill):
    poly = lambda pts, c, st: f'<path d="M{" L".join(f"{x_} {y_}" for x_, y_ in pts)}Z" fill="{c}" stroke="{st}" stroke-width="1.4" stroke-linejoin="round"></path>'
    glass = 'rgba(255,255,255,0.55)'
    if fill == 'full':
        st = '#3B2391'
        body = ''.join(poly(f, c, st) for f, c in zip(CROWN, CROWN_C)) + ''.join(poly(f, c, st) for f, c in zip(PAVIL, PAVIL_C))
        body += '<path d="M40 7 l1.4 3.6 3.6 1.4 -3.6 1.4 -1.4 3.6 -1.4 -3.6 -3.6 -1.4 3.6 -1.4z" fill="#FFFFFF"></path><path d="M10 22 L24 22 L30 46" stroke="#FFFFFF" stroke-width="1.6" fill="none" opacity="0.5" stroke-linecap="round"></path>'
    elif fill == 'half':
        st = '#4A2DB8'
        body = ''.join(poly(f, glass, st) for f in CROWN) + ''.join(poly(f, c, st) for f, c in zip(PAVIL, PAVIL_C))
    else:
        st = '#8E84B8'
        body = ''.join(poly(f, glass, st) for f in CROWN + PAVIL)
    if os.environ.get('SPRITE') == '1':   # (the scroll board draws each gem once and reuses it)
        return f'<svg aria-hidden="true" width="74" height="64" viewBox="0 0 64 56" style="overflow: visible"><use href="#gem-{fill or "none"}"></use></svg>'
    return f'<svg aria-hidden="true" width="74" height="64" viewBox="0 0 64 56" style="overflow: visible">{body}</svg>'
def item_float(kind, name, fill, tint, ink, x, y_foot, n, dx=0):
    d_ = f'{-0.45 * n:.2f}s'
    shadow = (f'<svg aria-hidden="true" width="90" height="18" viewBox="0 0 90 18" style="position: absolute; left: 55px; bottom: -6px; overflow: visible">'
              f'<ellipse class="fshadow" cx="45" cy="9" rx="34" ry="7" fill="rgba(40,35,20,0.3)" style="animation-delay: {d_}"></ellipse></svg>')
    card = (f'<span class="icard" style="width: 180px; transform: translateX({dx}px); box-sizing: border-box; padding: 10px 12px; border-radius: 16px; background: #FFFFFF; '
            f'box-shadow: 0 10px 18px -10px rgba(30,40,20,0.55); display: flex; flex-direction: column; gap: 5px">'
            f'<span style="display: flex; align-items: center; justify-content: space-between; gap: 6px"><span style="padding: 1px 7px; border-radius: 7px; background: {tint}; color: {ink}; font-size: 12.5px; font-weight: 700">{kind}</span>{gem(fill, 16)}</span>'
            f'<span style="font-size: 15px; font-weight: 600; line-height: 20px; color: #12141C">{name}</span></span>')
    return (f'<a href="ItemView.dc.html" aria-label="{kind}: {name}" style="position: absolute; left: {x:.0f}px; top: {y_foot:.0f}px; width: 200px; height: 176px; transform: translate(-50%, -100%); text-decoration: none">'
            f'{shadow}<span class="fcard" style="position: absolute; left: 0; right: 0; bottom: 6px; display: flex; flex-direction: column; align-items: center; gap: 8px; animation-delay: {d_}">'
            f'{card}{big_gem(fill)}</span></a>')
def item_object(kind, name, fill, tint, ink, x, y_foot):
    if kind == 'مصطلح': svg, (fx, fy, fw, fh) = obj_term()
    elif kind == 'مفهوم': svg, (fx, fy, fw, fh) = obj_concept(fill == 'full')
    elif kind == 'قانون': svg, (fx, fy, fw, fh) = obj_formula()
    elif kind == 'قاعدة': svg, (fx, fy, fw, fh) = obj_rule()
    elif kind == 'مهارة': svg, (fx, fy, fw, fh) = obj_skill()
    else: svg, (fx, fy, fw, fh) = obj_process()
    engraved = kind == 'قانون'
    name_st = ('color: #3D4350; text-shadow: 0 1px 0 rgba(255,255,255,0.65)' if engraved else 'color: #12141C')
    tag_bg = 'rgba(255,255,255,0.55)' if engraved else tint
    return (f'<a href="ItemView.dc.html" aria-label="{kind}: {name}" style="position: absolute; left: {x:.0f}px; top: {y_foot:.0f}px; width: 200px; height: 150px; transform: translate(-50%, -100%); text-decoration: none">'
            f'<svg aria-hidden="true" width="200" height="150" viewBox="0 0 200 150" style="position: absolute; inset: 0; overflow: visible">{svg}</svg>'
            f'<span style="position: absolute; left: {fx}px; top: {fy}px; width: {fw}px; height: {fh}px; box-sizing: border-box; padding: 4px 8px; display: flex; flex-direction: column; justify-content: center; gap: 4px">'
            f'<span style="display: flex; align-items: center; justify-content: space-between; gap: 6px"><span style="padding: 1px 7px; border-radius: 7px; background: {tag_bg}; color: {ink}; font-size: 12.5px; font-weight: 700">{kind}</span>{gem(fill, 16)}</span>'
            f'<span style="font-size: 15px; font-weight: 600; line-height: 20px; {name_st}">{name}</span></span></a>')
cards = ''
pts = []
for n, ((kind, name, fill), (dx, dy)) in enumerate(zip(ITEMS, SPOTS)):
    x, y = cx + dx, cy + dy
    pts.append((x, y))
    tint, ink = TAG[kind]
    cards += (item_float(kind, name, fill, tint, ink, x, y + 70, n, CARD_DX[n] if LAYOUT == 'path' else 0) if LAYOUT == 'path' else item_object(kind, name, fill, tint, ink, x, y + 70))
trail = 'M' + ' L'.join(f'{x:.0f} {y:.0f}' for x, y in pts)
more = (f'<span style="position: absolute; left: {VW / 2:.0f}px; top: {VH - 58:.0f}px; transform: translateX(-50%); height: 40px; padding: 0 16px; border-radius: 999px; '
        f'background: rgba(255,255,255,0.92); color: #12141C; font-size: 15px; font-weight: 600; display: inline-flex; align-items: center; box-shadow: 0 6px 14px -8px rgba(20,60,90,0.45)">+{TT - len(ITEMS)} معلومة أخرى</span>')

ic = lambda d, s=20, sw=2.2: f'<svg aria-hidden="true" width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{d}</svg>'
BACK = '<path d="m9 6 6 6-6 6"></path>'
ZIN = '<circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path><path d="M11 8v6M8 11h6"></path>'
ZOUT = '<circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path><path d="M8 11h6"></path>'
HELP = '<circle cx="12" cy="12" r="9.5"></circle><path d="M9.2 9.2a2.9 2.9 0 0 1 5.6 1c0 1.9-2.8 2.6-2.8 2.6"></path><path d="M12 17h.01"></path>'
FACE = ('<svg aria-hidden="true" width="28" height="28" viewBox="0 0 64 64"><defs><radialGradient id="tface" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#FFE08A"></stop><stop offset="1" stop-color="#F2BE45"></stop></radialGradient></defs>'
        '<circle cx="32" cy="32" r="28" fill="url(#tface)"></circle><circle cx="24" cy="30" r="3" fill="#7A4A12"></circle><circle cx="40" cy="30" r="3" fill="#7A4A12"></circle><path d="M24 39 Q32 45 40 39" stroke="#7A4A12" stroke-width="3" fill="none" stroke-linecap="round"></path></svg>')
round_ = lambda d, label, on=False: (f'<span aria-label="{label}" style="width: 44px; height: 44px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; '
                                      f'background: {"#263048" if on else "#FFFFFF"}; color: {"#FFFFFF" if on else "#12141C"}; box-shadow: 0 0 0 1px #E6E8EF">{ic(d)}</span>')
body = f'''
<div style="position: absolute; top: 0; left: 0; right: 0; height: {TOP}px; display: flex; align-items: center; justify-content: space-between; padding: 0 24px; background: linear-gradient(180deg, #DDF1FB, rgba(221,241,251,0.9)); z-index: 3">
  <span style="display: flex; align-items: center; gap: 12px">{round_(BACK, "الرياضيات")}<span style="display: flex; flex-direction: column; gap: 2px">
    <span style="font-size: 13px; color: #5B6072">الرياضيات · الوحدة 1</span>
    <span style="font-size: 24px; font-weight: 600; color: #12141C">{TNAME}</span>
    <span style="display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: #5B6072">{gem('full', 14)} {TL} من {TT} تعلّمتها</span></span></span>
  <span style="display: flex; gap: 4px; padding: 4px; border-radius: 999px; background: rgba(255,255,255,0.7)">{round_(ZIN, "تقريب", True)}{round_(ZOUT, "إبعاد")}</span>
</div>
<div style="position: absolute; left: 0; right: 0; top: {TOP}px; height: {VH}px; overflow: hidden; background: #2E9BDA">
  <div style="position: absolute; left: 0; top: 0; width: {WW}px; height: {HH}px; transform-origin: 0 0; transform: translate({tx:.1f}px, {ty:.1f}px) scale({Z})">{land}</div>
  <div aria-hidden="true" style="position: absolute; inset: 0; background: radial-gradient(ellipse 460px 540px at {cx:.0f}px {cy:.0f}px, rgba(13,51,70,0) 70%, rgba(13,51,70,0.38) 100%)"></div>
  {PATH_SVG}{cards}
  {more}
</div>
<div style="position: absolute; left: 0; right: 0; bottom: 0; height: {FOOT}px; display: flex; align-items: center; justify-content: center; gap: 12px; padding: 0 24px; background: #FFFFFF; box-shadow: 0 -12px 28px -16px rgba(20,60,90,0.45); border-radius: 28px 28px 0 0">
  <span style="height: 56px; padding: 0 24px; border-radius: 18px; background: #263048; color: #FFFFFF; font-size: 17px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px">{ic(HELP, 20)}تدرّب على {TNAME}</span>
  <span style="height: 56px; padding: 0 20px 0 12px; border-radius: 18px; background: #EEEAFF; color: #2E1A78; font-size: 17px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px">{FACE}اشرح لي</span>
</div>
'''
html = f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>البحّار – الخريطة عند موضوع، جهاز لوحي</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;600;700&amp;display=swap">
<style>
body{{margin:0}}
{NOW_CSS}
.mill {{ animation: mill 9s linear infinite; }}
.fcard {{ animation: fbob 2.8s ease-in-out infinite; }}
.fshadow {{ animation: fshade 2.8s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }}
@keyframes fbob {{ 0%, 100% {{ transform: translateY(0); }} 50% {{ transform: translateY(-8px); }} }}
@keyframes fshade {{ 0%, 100% {{ transform: scale(1); opacity: 1; }} 50% {{ transform: scale(0.84); opacity: 0.7; }} }}
@media (prefers-reduced-motion: reduce) {{ .fcard, .fshadow {{ animation: none; }} }}
@keyframes mill {{ to {{ transform: rotate(360deg); }} }}
@media (prefers-reduced-motion: reduce) {{ .mill {{ animation: none; }} }}
</style>
</helmet>
<div dir="rtl" style="position: relative; width: {W}px; height: {H}px; overflow: hidden; font-family: 'Readex Pro', system-ui, sans-serif; background: #2E9BDA">
{body}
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
if SWITCH: raise SystemExit
name = 'SailorMapTopicTablet.dc.html' if LAYOUT != 'path' else 'SailorMapTopicPathTablet.dc.html'
if LAYOUT == 'path':   # the topic's own fork is the footpath now
    html = html.replace('.mill {', '.fk00-0 { display: none; }\n.mill {', 1)
open(f'{P}/{name}', 'w').write(html)
c = json.load(open(f'{P}/canvas.json'))
zi = c['boards']['SailorMapZoomInSketchTablet.dc.html']
if name not in c['order']: c['order'].append(name)
if LAYOUT == 'path':
    ph_ = c['boards']['SailorMapGrowPhone.dc.html']
    c['boards'][name] = {"x": ph_['x'] + ph_['w'] + 120, "y": zi['y'], "w": W, "h": H, "radius": 28, "page": "sailor-map",
                         "title": "Sailor map · topic close up, tablet: another idea: a footpath of stepping stones from the trail through الكسور, an item beside it every few steps"}
else:
  c['boards'][name] = {"x": zi['x'] + zi['w'] + 120, "y": zi['y'], "w": W, "h": H, "radius": 28, "page": "sailor-map",
                     "title": "Sailor map · topic close up, tablet (834): الكسور's items as objects on its land, one per item type (term sign, concept lantern, formula stone, rule board, skill chest, process mill); Practise, Explain"}
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok', TX, TY, len(html))
