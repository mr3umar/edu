"""Sailor map · zoom-in mode on a tablet (834 × 1194), beside the zoom-out tablet board: the detailed islands of the
earlier "I5 · Zoomed in" board (gen_world4.py, board 1, left as it is): each section an island, each topic a region with
its name and gems, landmarks, section banners, rope bridges and a sand neck, the subjects' names over their archipelagos.
Here each section island takes its own nature in turn (as the zoom-out tablet: the user's call, 2026-11-17), and the
world scrolls both ways under the app's bar (the user: scroll vertically and horizontally).
Usage: python3 gen_map_zoomin_tablet.py <canvas root> <clip file>"""
import json, sys, os
ROOT, CLIPF = sys.argv[1], sys.argv[2]
# A topic not started: 'fog' (as before), 'sketch' (an unfinished chart), 'flags' (sketch + a flag on each started).
MODE = sys.argv[3] if len(sys.argv) > 3 else 'sketch'
# 'route' (the user, 2026-11-17): the same detailed islands, laid out left and right in turn down the screen, one trail
# round each island's rim from island to island (a left island: in at its top right, over the top, round to its right
# middle; a bridge to the right island's left; over its top, round to its low left; a bridge to the next left island).
LAYOUT = sys.argv[4] if len(sys.argv) > 4 else 'free'
here = os.path.dirname(os.path.abspath(__file__))
src = open(f'{here}/gen_world4.py').read()
part = src[:src.index('# ════════════ board 2')]
# Each section island its own nature, in turn along its subject (the kit's three: tropical, forest, desert).
old = "SEC.append(dict(subj=s_['name'], nature=s_['nature'],"
assert old in part
part = part.replace(old, "SEC.append(dict(subj=s_['name'], nature=['tropical', 'forest', 'desert'][(SUBJ.index(s_) + k) % 3],")
# Zoomed in shows one subject only (the user, 2026-11-17), much closer (×5.5, the old board's ×3.2), so its topics
# are big enough to tap.
assert 'S = 3.2\n' in part
part = part.replace('S = 3.2\n', 'S = 5.5\n', 1)
old = "\nTOPICS_OF = {"
assert old in part
part = part.replace(old, "\nSUBJ = SUBJ[:1]\nTOPICS_OF = {", 1)
# Topics spread evenly over each island (the user, 2026-11-17: they weren't), not the old board's hand-placed spots:
# up to 5, a ring round the island's middle; 6 or more, one in the middle and the rest on the ring. The regions,
# trails and labels all follow these seeds.
SPREAD = '''
def spread(tops, rx_, ry_, sd):
    n = len(tops)
    if n == 1:
        pts = [(0.0, 0.0)]
    else:
        ring = n - 1 if n >= 6 else n
        pts = [(0.0, 0.0)] if n >= 6 else []
        for i in range(ring):
            a = -math.pi / 2 + 2 * math.pi * i / ring + 0.35 * math.sin(sd)
            pts.append((0.6 * rx_ * math.cos(a), 0.56 * ry_ * math.sin(a)))
    return [(nm, l, t, lm, x, y, gm) for (nm, l, t, lm, _dx, _dy, gm), (x, y) in zip(tops, pts)]
'''
old_tops = "        tops = [(n, l, t, lm, dx * f, dy * f, gm) for (n, l, t, lm, dx, dy, gm) in tops]"
assert old_tops in part
part = part.replace(old_tops, "        tops = CASE(spread(tops, rx_, ry_, sd))", 1)
# A stage (the design preview, the user's call 2026-11-17): each island with its first KMAX topics (all it has, if
# fewer). The island keeps its shape and size (the user's call); only its regions and its trail's forks change.
old_r = "        rx_, ry_ = r * S * 1.0, r * S * 1.06"
assert old_r in part
part = part.replace(old_r, "        _n = len(tops); _m = min(KMAX, _n)\n        rx_, ry_ = r * S * 1.0, r * S * 1.06", 1)
part = part.replace("\nSUBJ = SUBJ[:1]\n", "\nSUBJ = SUBJ[:1]\n" + SPREAD, 1)
# One island, one ground (the user, 2026-11-17: regions tinted by progress weren't logical): each island's ground
# is its nature's one colour; a topic not started still shows by its fog, a topic's progress by its label's count.
old_ramps = "RAMPS = {'tropical': ('#CDEFB0', '#3F9A3A'), 'forest': ('#BFE3AE', '#2A7442'), 'desert': ('#F3E4B4', '#C99E52')}"
assert old_ramps in part
part = part.replace(old_ramps, "RAMPS = {'tropical': ('#78BC69', '#78BC69'), 'forest': ('#66A06D', '#66A06D'), 'desert': ('#DEC183', '#DEC183')}", 1)
old_pick = "    g1['RAMP'] = RAMPS[s['nature']]; g1['TREE_PICK'] = PICKS[s['nature']]"
assert old_pick in part
part = part.replace(old_pick, old_pick + "; g1['FOG_GROUND'] = RAMPS[s['nature']][0]", 1)
# The preview brings in only the trail's forks, one by one, each with its topic's label; the island, its ground,
# plants and landmarks stay as they are (the user, 2026-11-17). Each fork marked by its topic's index (kit_forks.py),
# each label too.
anchor_kit = "KIT = open(f'{here}/gen_kit.py').read()\n"
assert anchor_kit in part
# (The sketch board: every topic drawn painted with its chart laid over it, one drawing; its cases switch layers.)
KITMODE = 'overlay' if MODE == 'sketch' else MODE
part = part.replace(anchor_kit, anchor_kit + f"from kit_forks import patch_kit\nKIT = patch_kit(KIT, {KITMODE!r})\n", 1)
old_lab = "    labels += g1['draw_island'](s['cx'], s['cy'], s['rx'], s['ry'], s['sd'], s['topics'], s['key'])"
assert old_lab in part
part = part.replace(old_lab, "    labels += [tuple(_l) + (_j, s['key']) for _j, _l in enumerate(g1['draw_island'](s['cx'], s['cy'], s['rx'], s['ry'], s['sd'], s['topics'], s['key']))]", 1)
# (gen_world4's own label drawing takes the extra index too, unused.)
assert "def label_html(x, y, t, faint, gm, lw):" in part
part = part.replace("def label_html(x, y, t, faint, gm, lw):", "def label_html(x, y, t, faint, gm, lw, _i=0, _k=None):", 1)
sys.path.insert(0, here)
if LAYOUT == 'route':
    ROUTE_CODE = '''
_W = 834
SWEEP = {'L': (-45, -360), 'R': (208, 495)}   # a right island's trail starts a little up its left side (the user, 2026-11-17)
def _rim(s, deg, k=0.8):
    t = math.radians(deg); sd = s['sd']
    r = 1 + 0.09 * math.cos(2 * t + sd) + 0.07 * math.cos(3 * t + sd * 1.7) + 0.05 * math.sin(5 * t + sd * 2.3)
    return (s['cx'] + s['rx'] * k * r * math.cos(t), s['cy'] + s['ry'] * k * r * math.sin(t))
# Placement (the user, 2026-11-17: shorter bridges): the first island at the top left; each next one, on its side, at
# the spot where its trail's start comes closest to the last island's trail end, its shore 22 clear of every island
# already placed (their real outlines). Islands may run a little past the screen's edges.
def _shore(s2):
    out = []
    for q in range(72):
        t = 2 * math.pi * q / 72; sd = s2['sd']
        r = 1 + 0.09 * math.cos(2 * t + sd) + 0.07 * math.cos(3 * t + sd * 1.7) + 0.05 * math.sin(5 * t + sd * 2.3)
        k = 0.955 + 0.17 * (0.5 + 0.5 * math.sin(2 * t + 2.6)) ** 1.6
        out.append((s2['cx'] + s2['rx'] * k * r * math.cos(t), s2['cy'] + 11 + s2['ry'] * k * r * math.sin(t)))
    return out
def _inside(P, poly):
    x, y = P; c = False
    for q in range(len(poly)):
        (x1, y1), (x2, y2) = poly[q - 1], poly[q]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c
def _clear(s2, others):
    me = _shore(s2)
    for o in others:
        if abs(o['cx'] - s2['cx']) > (o['rx'] + s2['rx']) * 1.5 or abs(o['cy'] - s2['cy']) > (o['ry'] + s2['ry']) * 1.5: continue
        th = o['_shore']
        if any(_inside(P, th) for P in me[::2]) or any(_inside(P, me) for P in th[::2]): return False
        if min((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 for a in me for b in th) < 22 * 22: return False
    return True
for i_, s in enumerate(SEC):
    side = 'L' if i_ % 2 == 0 else 'R'
    s['side'] = side
    if i_ == 0:
        s['cx'], s['cy'] = s['rx'] * 1.12 + 18, s['ry'] * 1.2 + 150
    else:
        a0 = SWEEP[side][0]
        prev = SEC[i_ - 1]
        E = _rim(prev, SWEEP[prev['side']][1])
        s['cx'], s['cy'] = 0.0, 0.0
        off = _rim(s, a0)              # the start's offset from the island's centre
        lo, hi = (-60 + s['rx'] * 0.9, _W / 2) if side == 'L' else (_W / 2, _W + 60 - s['rx'] * 0.9)
        cands = []
        for cx_ in range(int(lo), int(hi) + 1, 8):
            for cy_ in range(int(prev['cy'] - prev['ry']), int(prev['cy'] + 3 * prev['ry'] + 3 * s['ry']), 8):
                d_ = math.hypot(cx_ + off[0] - E[0], cy_ + off[1] - E[1])
                cands.append((d_, cx_, cy_))
        cands.sort()
        for d_, cx_, cy_ in cands:
            s['cx'], s['cy'] = float(cx_), float(cy_)
            if _clear(s, SEC[:i_]): break
    s['_shore'] = _shore(s)
    # its banner off the side its bridge comes in at
    s['_bx'] = -s['rx'] * 0.3 if side == 'L' else s['rx'] * 0.3
    if i_ == 0: s['_bx'] = 0
W1, H1 = _W, int(max(s['cy'] + s['ry'] * 1.2 for s in SEC) + 300)
ROUTE_OF = {}
for s in SEC:
    a0, a1 = SWEEP[s['side']]
    ROUTE_OF[s['key']] = [_rim(s, a0 + (a1 - a0) * q / 160) for q in range(161)]
'''
    part = part.replace("g1 = world(W1, H1,", ROUTE_CODE + "g1 = world(W1, H1,", 1)
    part = part.replace("g1['PORTS'] = _ports", "g1['PORTS'] = {s['key']: [ROUTE_OF[s['key']][0], ROUTE_OF[s['key']][-1]] for s in SEC}; g1['ROUTE_OF'] = ROUTE_OF", 1)
    # no sand neck; the bridges join one island's trail end to the next one's start
    a_ = part.index("NECK = ('الرياضيات', 2)"); b_ = part.index("_ports = {}")
    part = part[:a_] + "NECK = None\n" + part[b_:]
    old_br = '''        pa, pb = shore_pt(a, ta, 0.84), shore_pt(b, tb, sandK(tb) - 0.02, 8)
        if (s_['name'], i) == NECK: continue  # joined by the shared neck (drawn under the islands)
        else:
            svg1.append(rope_bridge(pa, pb))'''
    assert old_br in part
    part = part.replace(old_br, "        svg1.append(rope_bridge(ROUTE_OF[a['key']][-1], ROUTE_OF[b['key']][0]))", 1)
    old_po = '''        if (s_['name'], i) == NECK:
            pa, pb = g1['shore_pt'](a, ta, 0.92, 8), g1['shore_pt'](b, tb, 0.92, 8)
        else:
            pa, pb'''
    assert old_po in part
    part = part.replace(old_po, "        if False: pass\n        else:\n            pa, pb", 1)
    # the kit's main trail on each island: its stretch of the route
    part = part.replace("KIT = patch_kit(KIT, ", "KIT = patch_kit(KIT, ", 1)
    anchor_k = "from kit_forks import patch_kit\nKIT = patch_kit(KIT, "
    assert anchor_k in part
    i_ = part.index(anchor_k); e_ = part.index("\n", i_ + len(anchor_k)) + 1
    part = part[:e_] + "KIT = KIT.replace('    main = _cm(way, 10)\\n', '    main = _cm(way, 10)\\n    if key in globals().get(\"ROUTE_OF\", {}): main = ROUTE_OF[key]\\n', 1)\n" + part[e_:]

# The uncharted areas' cases (the sketch board's player, the user's call 2026-11-17): which topics are started.
#   'now'   as the data has it;   'none'  none started (every area uncharted);
#   'one'   as now, plus the middle topic of the first island, the main trail across it, just started;
#   'all'   every topic started.
JUST = 'الاحتمالات'
def case_fn(case):
    def f(tops):
        out = []
        for (nm, l, t, lm, x, y, gm) in tops:
            if case == 'none':
                l, gm = 0, None
            elif (case == 'all' and not l) or (case == 'one' and nm == JUST):
                l, gm = max(2, t // 4), (0, 0, 1)
            out.append((nm, l, t, lm, x, y, gm))
        return out
    return f

def stage(kmax, case='now'):
    G = {'__file__': f'{here}/gen_world4.py', '__name__': 'zoomin', 'KMAX': kmax, 'CASE': case_fn(case)}
    sys.argv = ['x', ROOT, CLIPF]
    exec(part, G)
    return G
STAGES = 6                      # the most topics a maths section has
# One drawing (2.7 MB as four, too heavy for the canvas: the user saw the board vanish, 2026-11-17): every topic
# painted, each with its chart, pencil fork and dashed label over it; a case shows which are charted.
G = stage(STAGES, 'all' if MODE == 'sketch' else 'now')
CASES = [('none', 'لم يبدأ شيء'), ('now', 'بعضها'), ('one', 'بدأ موضوع الآن'), ('all', 'كلها')] if MODE == 'sketch' else [('now', '')]
# Which topics are started in each case: (section key, topic index) -> started.
ORIG = {}
for k_sec, s_ in enumerate(G['SEC']):
    for j_, t_ in enumerate(G['TOPICS_OF'][(s_['subj'], k_sec)]):
        ORIG[(s_['key'], j_)] = (t_[0], t_[1])
def started(case, key, j):
    nm, l = ORIG[(key, j)]
    return {'none': False, 'now': l > 0, 'one': l > 0 or nm == JUST, 'all': True}[case]
map1, labels, SEC, SUBJ, W1, H1, C = (G[k] for k in ('map1', 'labels', 'SEC', 'SUBJ', 'W1', 'H1', 'C'))
banner_html = G['banner_html']
gem = G['gem']
SUB = SUBJ[0]
# The subject's area only (its islands, banners above them, labels under), so the scroll covers it and no empty sea.
M = 120
ox = min(s_['cx'] - s_['rx'] for s_ in SEC) - M
oy = min(s_['cy'] - s_['ry'] * 1.12 - 60 for s_ in SEC) - M / 2
cw = max(s_['cx'] + s_['rx'] for s_ in SEC) + M - ox
if LAYOUT == 'route':
    ox, cw = 0, W1
ch = max(s_['cy'] + s_['ry'] for s_ in SEC) + M + 260 - oy   # (room under the last island: its labels scroll clear of the hint)
# Labels never overlap (the user's screenshot, 2026-11-17): each label's box (its text's width, 44 tall), and any
# two that touch are pushed apart, the lower one down (or sideways when they're mostly beside each other).
def label_w(t, gm):
    name_ = t.split(' · ')[0]
    return len(name_) * 9.5 + 28 + (44 if gm else 0)
def spaced(items, gap=8, rounds=40):
    boxes = [[l[0], l[1], label_w(l[2], l[4])] + list(l) for l in items]
    for _ in range(rounds):
        moved = False
        for i in range(len(boxes)):
            for j in range(i + 1, len(boxes)):
                a, b = boxes[i], boxes[j]
                dx, dy = b[0] - a[0], b[1] - a[1]
                need_x = (a[2] + b[2]) / 2 + gap - abs(dx)
                need_y = 44 + gap - abs(dy)
                if need_x > 0 and need_y > 0:
                    moved = True
                    if need_x < need_y * 0.6:
                        sx = 1 if dx >= 0 else -1
                        a[0] -= sx * need_x / 2; b[0] += sx * need_x / 2
                    else:
                        sy = 1 if dy >= 0 else -1
                        a[1] -= sy * need_y / 2; b[1] += sy * need_y / 2
        if not moved: break
    return [(b[0], b[1]) + tuple(b[5:]) for b in boxes]

# A topic: a label to tap (44 tall: a finger's room), its name, its gem and count; not started, dashed.
def topic_html(x, y, t, faint, gm, lw, idx=0, key=''):
    if gm:
        name_, count_ = t.split(' · ')
        best = 'spark' if gm[0] else ('cut' if gm[1] else 'rough')
        inner = f'{name_}<span style="display: inline-flex; align-items: center; gap: 3px; margin-inline-start: 8px; color: #2E1A78">{gem(best, 16)}{count_}</span>'
    else:
        inner = t
    st = ('color: #4F5468; background: rgba(255,255,255,0.78); border: 1.5px dashed #B9C9DA' if faint
          else 'color: #12141C; background: rgba(255,255,255,0.94); box-shadow: 0 4px 10px -5px rgba(30,60,90,0.45)')
    return (f'<a class="tl tl{idx} tk{key}-{idx}" href="TopicView.dc.html" style="position: absolute; top: {y + 12:.0f}px; left: {x:.0f}px; transform: translateX(-50%); white-space: nowrap; text-decoration: none; '
            f'display: inline-flex; align-items: center; min-height: 44px; box-sizing: border-box; font-size: 16px; font-weight: 600; padding: 0 14px; border-radius: 999px; {st}">{inner}</a>')

W, H = 834, 1194
TOP = 96
ic = lambda d, s=20, sw=2.2: f'<svg aria-hidden="true" width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{d}</svg>'
BACK = '<path d="m9 6 6 6-6 6"></path>'
ZIN = '<circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path><path d="M11 8v6M8 11h6"></path>'
ZOUT = '<circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path><path d="M8 11h6"></path>'
MOVE = '<path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20"></path>'
round_ = lambda d, label, on=False: (f'<span aria-label="{label}" style="width: 44px; height: 44px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; '
                                      f'background: {"#263048" if on else "#FFFFFF"}; color: {"#FFFFFF" if on else "#12141C"}; box-shadow: 0 0 0 1px #E6E8EF">{ic(d)}</span>')
# One drawing; a stage k shows the forks (and their topics' labels) with index < k; Play brings them in one by one.
# Each drawing's own ids (its textures, filters, clips): with several drawings stacked, shared ids made the visible
# ones use a hidden drawing's definitions and lose their texture (the user, 2026-11-17).
import re as _re
def own_ids(svg, pre):
    if len(CASES) == 1: return svg
    svg = _re.sub(r'id="([^"]+)"', lambda m: f'id="{pre}{m.group(1)}"', svg)
    svg = _re.sub(r'url\(#([^)]+)\)', lambda m: f'url(#{pre}{m.group(1)})', svg)
    return _re.sub(r'href="#([^"]+)"', lambda m: f'href="#{pre}{m.group(1)}"', svg)
sp = spaced(labels)
def label_pair(l):
    # The topic's label started (its count) and charted (dashed, its name only), at the same place.
    x, y, t, faint, gm, lw, j, key = l
    solid = topic_html(x, y, t, faint, gm, lw, j, key).replace('class="tl ', f'class="tls{key}-{j} tl ', 1)
    if MODE != 'sketch': return solid
    nm = t.split(' · ')[0]
    dashed = topic_html(x, y, nm, True, None, lw, j, key).replace('class="tl ', f'class="tlf{key}-{j} tl ', 1)
    return solid + dashed
def banners():
    out = ''
    for c_, _ in CASES:
        for s_ in SEC:
            ss = dict(s_)
            ss['bx'] = s_.get('_bx', 0)
            ss['count'] = sum(t_[1] for j_, t_ in enumerate(s_['topics']) if (MODE != 'sketch' or started(c_, s_['key'], j_)))
            out += banner_html(ss).replace('font-size: 12.5px', 'font-size: 16px').replace('height: 32px', 'height: 40px').replace('<a ', f'<a class="bn bn-{c_}" ', 1)
    return out
layers = (f'<div class="lay" style="position: absolute; left: {-ox:.0f}px; top: {-oy:.0f}px; width: {W1}px; height: {H1}px">'
          + map1 + ''.join(label_pair(l) for l in sp) + banners() + '</div>')
STEP = 1.4
CTL = 72 if MODE != 'sketch' else 124     # (the sketch board: a second row for the uncharted areas' cases)
PLAY = '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"></path>'
style = ''
for k in range(1, STAGES + 1):
    hidden = ', '.join(f'#zst{k}:checked ~ .dev :is(.fork{j}, .tl{j})' for j in range(k, STAGES))
    if hidden:
        style += f'{hidden} {{ opacity: 0; }}\n'
    style += f'#zst{k}:checked ~ .ctl label[for="zst{k}"] {{ background: #263048; color: #FFFFFF; }}\n'
style += ''.join(f'#zplay:checked ~ .dev :is(.fork{j}, .tl{j}) {{ animation: zin 600ms ease-out {STEP * j:.2f}s both; }}\n' for j in range(STAGES))
if MODE == 'sketch':
    # A case: for each topic, charted (its chart, pencil fork, dashed label) or painted (its plants and landmark,
    # painted fork, label with its count). Visibility only, so the stages' and resources' opacity still apply.
    style += '.dev .bn { visibility: hidden; }\n'
    for c_, _ in CASES:
        chart, paint = [], []
        for (key, j) in ORIG:
            (paint if started(c_, key, j) else chart).append((key, j))
        hide = [f'.sk{k_}-{j_}, .fs{k_}-{j_}, .tlf{k_}-{j_}' for k_, j_ in paint] + [f'.pr{k_}-{j_}, .fp{k_}-{j_}, .tls{k_}-{j_}' for k_, j_ in chart]
        if hide:
            style += f'#zcase-{c_}:checked ~ .dev :is({", ".join(hide)}) {{ visibility: hidden; }}\n'
        style += f'#zcase-{c_}:checked ~ .dev .bn-{c_} {{ visibility: visible; }}\n'
        style += f'#zcase-{c_}:checked ~ .ctl label[for="zcase-{c_}"] {{ background: #263048; color: #FFFFFF; }}\n'
    # 'one': the topic just started: its chart, pencil fork and dashed label still up, fading away as it's painted in.
    just = [(k_, j_) for (k_, j_), (nm, _) in ORIG.items() if nm == JUST]
    for k_, j_ in just:
        style += f'#zcase-one:checked ~ .dev :is(.sk{k_}-{j_}, .fs{k_}-{j_}, .tlf{k_}-{j_}) {{ visibility: visible; animation: zgone 1400ms ease-in-out 700ms both; }}\n'
    style += '@keyframes zgone { from { opacity: 1; } to { opacity: 0; } }\n'
style += '''
.dev .fork, .dev .tl { transition: opacity 400ms; }
@keyframes zin { from { opacity: 0; } to { opacity: 1; } }
.ctl { position: absolute; top: 0; left: 0; right: 0; display: flex; flex-wrap: wrap; align-content: center; align-items: center; gap: 8px; padding: 10px 20px; box-sizing: border-box; background: #F1F2F6; border-bottom: 1px solid #E6E8EF; }
.ctl .row { display: flex; align-items: center; gap: 8px; width: 100%; }
.ctl .tag { font-size: 13px; font-weight: 700; color: #5B6072; white-space: nowrap; margin-inline-end: 4px; }
.ctl label { height: 40px; min-width: 40px; padding: 0 12px; box-sizing: border-box; border-radius: 999px; background: #FFFFFF; box-shadow: 0 0 0 1px #E6E8EF; color: #12141C; font-size: 15px; font-weight: 600;
             display: inline-flex; align-items: center; justify-content: center; gap: 6px; cursor: pointer; user-select: none; }
.ctl label.play { background: #FFC93D; box-shadow: none; }
@media (prefers-reduced-motion: reduce) { #zplay:checked ~ .dev :is(.fork, .tl) { animation-duration: 1ms; } }
'''
controls = (f'<input type="checkbox" id="zplay" style="position: absolute; opacity: 0; pointer-events: none">'
            + ''.join(f'<input type="radio" name="zstage" id="zst{k}" style="position: absolute; opacity: 0; pointer-events: none"' + (' checked' if k == STAGES else '') + '>' for k in range(1, STAGES + 1))
            + (''.join(f'<input type="radio" name="zcase" id="zcase-{c_}" style="position: absolute; opacity: 0; pointer-events: none"' + (' checked' if c_ == 'now' else '') + '>' for c_, _ in CASES) if MODE == 'sketch' else '')
            + f'<div class="ctl" dir="rtl" style="height: {CTL}px"><div class="row"><span class="tag">معاينة التصميم · تفرّعات الدرب</span><label for="zplay" class="play">{ic(PLAY, 16)}شغّل</label>'
            + ''.join(f'<label for="zst{k}">{k}</label>' for k in range(1, STAGES + 1)) + '</div>'
            + (f'<div class="row"><span class="tag">المناطق غير المرسومة</span>' + ''.join(f'<label for="zcase-{c_}">{t_}</label>' for c_, t_ in CASES) + '</div>' if MODE == 'sketch' else '')
            + '</div>')
# The subject's resources, on map paper at the foot of the view (the user, 2026-11-17): each with a switch; a
# resource off, its topics' labels and trail forks leave the islands (the islands stay as they are). A topic belongs to
# one resource here (stand-in data); the backend says which.
RES = [('main', 'الرياضيات · الصف الخامس', '#5CC3EE'), ('work', 'كتاب التمارين', '#7ACB5A'), ('geo', 'الهندسة المصوّرة', '#F07A5A')]
TOPIC_RES = {'الجبر': 'work', 'الإحصاء': 'work', 'المتوسط': 'work', 'التناسب': 'work',
             'الهندسة': 'geo', 'الزوايا': 'geo', 'الأشكال': 'geo', 'التحويلات': 'geo'}
res_topics = {r: [] for r, _, _ in RES}
for s_ in SEC:
    for j_, t_ in enumerate(s_['topics']):
        res_topics[TOPIC_RES.get(t_[0], 'main')].append((s_['key'], j_))
for r, _, _ in RES:
    sel = ', '.join(f'.fk{k_}-{j_}, .tk{k_}-{j_}' for k_, j_ in res_topics[r])
    style += f'#res-{r}:not(:checked) ~ .dev :is({sel}) {{ opacity: 0 !important; pointer-events: none; transition: opacity 300ms; }}\n'
    style += f'#res-{r}:checked ~ .dev .tg-{r} .sw {{ background: #2E9BDA; }}\n#res-{r}:checked ~ .dev .tg-{r} .sw i {{ inset-inline-start: 23px; }}\n'
    style += f'#res-{r}:not(:checked) ~ .dev .tg-{r} .nm {{ color: #9C8B70; text-decoration: line-through; text-decoration-color: rgba(140,107,72,0.5); }}\n'
style += '''
.respanel { position: absolute; left: 16px; bottom: 16px; width: 360px; box-sizing: border-box;   /* (not full width, on the trailing side: the left in Arabic; the user, 2026-11-17) */
  z-index: 4; padding: 16px 18px 10px; border-radius: 22px;
  background: repeating-linear-gradient(0deg, rgba(140,107,72,0.06) 0 1px, transparent 1px 28px), repeating-linear-gradient(90deg, rgba(140,107,72,0.06) 0 1px, transparent 1px 28px), #F4EAD3;
  box-shadow: 0 16px 32px -14px rgba(20,60,90,0.55); outline: 2px dashed rgba(140,107,72,0.45); outline-offset: -8px; color: #3D2E1C; }
.respanel h3 { margin: 0 6px 2px; font-size: 17px; font-weight: 700; }
.respanel .sub { display: block; margin: 0 6px 6px; font-size: 13px; color: #7A6447; }
.respanel label { display: flex; align-items: center; gap: 12px; min-height: 52px; padding: 4px 6px; cursor: pointer; user-select: none; border-top: 1px dashed rgba(140,107,72,0.35); }
.respanel .cv { flex: none; width: 30px; height: 40px; border-radius: 6px; border: 2px solid #FFFFFF; box-shadow: 0 3px 6px -3px rgba(60,40,20,0.5); transform: rotate(-4deg); }
.respanel .nm { flex: 1; min-width: 0; font-size: 16px; font-weight: 600; }
.respanel .nm b { display: block; font-size: 13px; font-weight: 500; color: #7A6447; }
.respanel .sw { position: relative; flex: none; width: 48px; height: 28px; border-radius: 999px; background: #CDBB9B; transition: background 200ms; }
.respanel .sw i { position: absolute; top: 3px; inset-inline-start: 3px; width: 22px; height: 22px; border-radius: 999px; background: #FFFFFF; box-shadow: 0 1px 3px rgba(0,0,0,0.25); transition: inset-inline-start 200ms; }
'''
controls += ''.join(f'<input type="checkbox" id="res-{r}" checked style="position: absolute; opacity: 0; pointer-events: none">' for r, _, _ in RES)
res_panel = ('<div class="respanel" dir="rtl"><h3>مصادر الرياضيات على هذه الخريطة</h3><span class="sub">اختر ما يظهر على الجزر</span>'
             + ''.join(f'<label for="res-{r}" class="tg-{r}"><span class="cv" style="background: {col}"></span>'
                       f'<span class="nm">{nm}<b>{len(res_topics[r])} {"مواضيع" if 3 <= len(res_topics[r]) <= 10 else "موضوعاً"}</b></span><span class="sw"><i></i></span></label>'
                       for r, nm, col in RES) + '</div>')
body = f'''
<div style="position: absolute; top: 0; left: 0; right: 0; height: {TOP}px; display: flex; align-items: center; justify-content: space-between; padding: 0 24px; background: linear-gradient(180deg, #DDF1FB, rgba(221,241,251,0.85)); z-index: 3">
  <span style="display: flex; align-items: center; gap: 12px">{round_(BACK, "رجوع")}<span style="display: flex; flex-direction: column"><span style="font-size: 22px; font-weight: 600; color: #12141C">{SUB['name']}</span><span style="font-size: 13px; color: #5B6072">{SUB['secs']} · اضغط على موضوع لتفتحه</span></span></span>
  <span style="display: flex; gap: 4px; padding: 4px; border-radius: 999px; background: rgba(255,255,255,0.7)">{round_(ZIN, "تقريب", True)}{round_(ZOUT, "إبعاد")}</span>
</div>
<div dir="ltr" style="position: absolute; left: 0; right: 0; top: {TOP}px; bottom: 0; overflow: auto; background: {C['sea']}">
  <div style="position: relative; width: {cw:.0f}px; height: {ch:.0f}px; overflow: hidden">
   {layers}
  </div>
</div>
{res_panel}
'''
html = f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>البحّار – الخريطة مقرّبة، جهاز لوحي</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;600;700&amp;display=swap">
<style>
body{{margin:0}}
{style}
</style>
</helmet>
<div dir="rtl" style="position: relative; width: {W}px; height: {H + CTL}px; overflow: hidden; font-family: 'Readex Pro', system-ui, sans-serif; background: {C['sea']}">
{controls}
<div class="dev" style="position: absolute; left: 0; right: 0; top: {CTL}px; height: {H}px; overflow: hidden">
{body}
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{W},"height":{H + CTL}}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
P = f'{ROOT}/project'
# The fog board, then its two alternatives beside it (the user, 2026-11-17: ideas instead of fog, to compare).
# (The fog board was removed, 2026-11-17: the sketch is the zoom-in's way for topics not started.)
VARIANTS = {'sketch': ('SailorMapZoomInSketchTablet.dc.html', 0, "Sailor map · zoom in, tablet: not started = an unfinished chart (parchment, pencil hatching, dashed outline, pencilled trees), instead of fog")}
# (Idea 2, a flag on each started topic, was dropped: the user, 2026-11-17.)
name, slot, title = VARIANTS[MODE]
if LAYOUT == 'route':
    name, title = 'SailorMapRouteTablet.dc.html', "Sailor map · zoom in, route layout, tablet: the detailed islands left / right in turn, one trail round each island's rim"
open(f'{P}/{name}', 'w').write(html)
c = json.load(open(f'{P}/canvas.json'))
out = c['boards']['SailorMapGrowTablet.dc.html']
if name not in c['order']: c['order'].append(name)
x0 = out['x'] + out['w'] + 120
if LAYOUT == 'route':
    tp_ = c['boards']['SailorMapTopicTablet.dc.html']; x_route = tp_['x'] + tp_['w'] + 120
c['boards'][name] = {"x": (x_route - slot * (W + 120) - x0 if LAYOUT == 'route' else 0) + x0 + slot * (W + 120), "y": out['y'], "w": W, "h": H + CTL, "radius": 28, "page": "sailor-map", "title": title}
# The phone board after the zoom-in boards.
ph = c['boards'].get('SailorMapGrowPhone.dc.html')
if ph and LAYOUT != 'route': ph['x'] = x0 + len(VARIANTS) * (W + 120)
c['boards'].pop('SailorMapZoomInFlagsTablet.dc.html', None); c['boards'].pop('SailorMapZoomInDetailTablet.dc.html', None)
c['order'] = [o for o in c['order'] if o not in ('SailorMapZoomInFlagsTablet.dc.html', 'SailorMapZoomInDetailTablet.dc.html')]
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok', MODE, W1, H1)
