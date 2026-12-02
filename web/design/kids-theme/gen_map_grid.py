"""Sailor map · zoom-out mode: every subject in a grid of cells (the user, 2026-11-17): two columns on a tablet (834),
one on a phone (390), light dotted lines between cells. Each cell: the subject's name (a navy label) and its archipelago
(the Map rules: each section an island joining the last, alternating sides, sized by its topics; not started, fog),
fitted to the cell. Design preview controls above the device (not the app's): Play, or a stage 1–5 / all: maths' archipelago
grows from one section island to five, its islands coming in where they belong, at the zoom every subject shares.
Usage: python3 gen_map_grid.py <canvas root> <clip file>"""
import json, math, sys, os
ROOT, CLIPF = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
w4 = open(f'{here}/gen_world4.py').read().split('# ════════════ the world, shared by both zoom levels ════════════')[0]
G = {'__file__': f'{here}/gen_world4.py', '__name__': 'mapgrid'}
exec(w4, G)
world = G['world']

# Each subject in its own nature, each section island with its own landmark from the island kit (gen_kit.py; the
# user, 2026-11-17: use the kit's different parts): tropical palms and round trees, a forest's pines and tall trees,
# a desert's cacti and rocks, a meadow's bushes and flowers.
SUBJECTS = [
    dict(name='الرياضيات', line='5 وحدات', topics=[5, 4, 4, 3, 2], fog_last=True, grows=True, nature='tropical', lms=['light', 'hut', 'well', 'mill', 'falls']),
    dict(name='العلوم', line='وحدتان', topics=[4, 3], fog_last=False, nature='forest', lms=['peak', 'falls']),
    dict(name='الجغرافيا', line='لم تبدأ', topics=[4, 3], fog_all=True, nature='desert', lms=['well', 'rocks']),
    dict(name='لغتي', line='3 وحدات', topics=[3, 3, 2], fog_last=False, nature='meadow', lms=['mill', 'hut', 'light']),
]
ORDER = ['tropical', 'forest', 'desert', 'meadow']
NATURES = {
    'tropical': dict(grass='#7ACB5A', shade='#5DB048', trees=['round', 'palm', 'round', 'bush']),
    'forest': dict(grass='#4E9E55', shade='#3B8445', trees=['pine', 'tall', 'pine', 'round']),
    'desert': dict(grass='#E2C47E', shade='#CDA65C', trees=['cactus', 'rocks', 'cactus', 'palm']),
    'meadow': dict(grass='#9DDB78', shade='#7ACB5A', trees=['bush', 'flowers', 'round', 'flowers']),
}
SECTION_NAMES = {'الرياضيات': ['الأعداد', 'الكسور', 'الهندسة', 'القياس', 'الإحصاء']}

def layout(radii, gap=18):
    pos = [(0.0, 0.0)]
    for i in range(1, len(radii)):
        ang = math.radians(90 + (48 if i % 2 else -48))
        d = radii[i - 1] + radii[i] + gap
        pos.append((pos[-1][0] + d * math.cos(ang), pos[-1][1] + d * math.sin(ang)))
    return pos

def bbox(pos, radii, n):
    xs = [p[0] for p in pos[:n]]; ys = [p[1] for p in pos[:n]]; rs = radii[:n]
    return (min(x - r for x, r in zip(xs, rs)), min(y - r * 0.92 for y, r in zip(ys, rs)),
            max(x + r for x, r in zip(xs, rs)), max(y + r * 0.92 for y, r in zip(ys, rs)))

ic = lambda d, s=22, sw=2.2: f'<svg aria-hidden="true" width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{d}</svg>'
BACK = '<path d="m9 6 6 6-6 6"></path>'
ZIN = '<circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path><path d="M11 8v6M8 11h6"></path>'
ZOUT = '<circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path><path d="M8 11h6"></path>'
PLAY = '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"></path>'

def build(W, H, cols, cell_h, key, title, per_section=False, only=None):
    # `only`: zoomed in on one subject (its index): all its section islands big on the screen, the other subjects as chips to switch to.
    subjects = [SUBJECTS[only]] if only is not None else SUBJECTS
    TOP = 88 if cols == 2 else 72
    MAP_H = H - TOP
    CTL = 72
    cell_w = W / cols
    CHIPS = 0
    if only is not None:
        # Zoomed in (the user, 2026-11-17): the subject bigger than the screen, scrolled both ways; the subjects as
        # chips under the bar to switch. One cell as big as the archipelago at the zoomed-in scale, with a margin.
        CHIPS = 60
        zsub = SUBJECTS[only]
        zr = [22 + 8 * t for t in zsub['topics']]; zp = layout(zr)
        bx1, by1, bx2, by2 = bbox(zp, zr, len(zr))
        ZS, M = 3.4, 150
        cell_w = max(W, (bx2 - bx1) * ZS + 2 * M)
        cell_h = max(MAP_H - CHIPS, (by2 - by1) * ZS + 2 * M)
    rows = math.ceil(len(subjects) / cols)
    LABEL = 64 if only is None else 70     # (zoomed in: the subject chips' row)                          # room at a cell's top for its name
    PAD = 26
    # Cells in reading order (right to left in Arabic: the first at the right).
    cells = []
    for i, sub in enumerate(subjects):
        col, row = i % cols, i // cols
        x0 = 0 if only is not None else W - (col + 1) * cell_w
        cells.append(dict(sub=sub, x=x0, y=row * cell_h, w=cell_w, h=cell_h))
    g = world(int(cell_w), int(cell_h), []) if only is not None else world(W, MAP_H, [])
    C = g['C']; vblob, blob, haloK, shalK, wetK, sandK = (g[k] for k in ('vblob', 'blob', 'haloK', 'shalK', 'wetK', 'sandK'))

    PIECE = {'round': lambda: g['tree_round'](0.5), 'palm': lambda: g['tree_palm'](0.5), 'pine': lambda: g['tree_pine'](0.55), 'tall': lambda: g['tree_tall'](0.5),
             'cactus': lambda: g['tree_cactus'](0.6), 'bush': lambda: g['bush'](0.7), 'flowers': lambda: g['flowers'](0.9), 'rocks': lambda: g['rocks'](0.6)}
    LMK = {'light': g['lm_lighthouse'], 'hut': g['lm_hut'], 'well': g['lm_well'], 'mill': g['lm_windmill'], 'falls': g['lm_waterfall'], 'peak': g['lm_peak'], 'rocks': lambda: g['rocks'](1.3)}
    def island(x, y, r, sd, fogged, nature='tropical', lm=None):
        N = NATURES[nature]
        ry = r * 0.92; o = []
        if fogged:
            return sketch_island(x, y, r, ry, sd, lm)
        o.append(f'<path d="{vblob(x, y + 3, r, ry, sd, haloK)}" fill="{C["shallow"]}" opacity="0.7" filter="url(#soft)"></path>')
        o.append(f'<path d="{vblob(x, y + 3, r, ry, sd, shalK)}" fill="{C["shallow"]}"></path>')
        o.append(f'<path d="{vblob(x, y + 4, r, ry, sd, wetK)}" fill="{C["wet"]}"></path><path d="{vblob(x, y + 2, r, ry, sd, sandK)}" fill="{C["sand"]}"></path>')
        o.append(f'<path d="{blob(x, y + 6, r, ry, sd, 0.9)}" fill="{C["cliffSh"]}"></path><path d="{blob(x, y + 4, r, ry, sd, 0.9)}" fill="{C["cliff"]}"></path>')
        o.append(f'<path d="{blob(x, y, r, ry, sd, 0.9)}" fill="{N["grass"]}"></path>')
        o.append(f'<path d="{blob(x + r * 0.12, y + r * 0.2, r * 0.7, ry * 0.5, sd + 1.3, 0.9)}" fill="{N["shade"]}" opacity="0.45"></path>')
        # Its nature's pieces round the edge, the landmark's room kept in the middle; drawn back to front.
        things = []
        n = int(r * 0.36)
        for i in range(n):
            a = i * 2.39996 + sd; d = r * (0.42 + 0.3 * ((i * 0.618) % 1))
            px, py = x + d * math.cos(a), y + d * math.sin(a) * 0.85
            things.append((py, f'<g transform="translate({px:.1f} {py:.1f})">{PIECE[N["trees"][i % len(N["trees"])]]()}</g>'))
        if lm:
            things.append((y + 4, f'<g transform="translate({x:.1f} {y + 4:.1f}) scale(0.8)">{LMK[lm]()}</g>'))
        o += [t for _, t in sorted(things)]
        if fogged:
            o.append(f'<g opacity="0.8" filter="url(#fogBlur)">' + ''.join(f'<circle cx="{x + dx * r:.1f}" cy="{y + dy * r:.1f}" r="{rr * r:.1f}" fill="#FFFFFF"></circle>'
                     for dx, dy, rr in ((-0.4, 0, 0.5), (0.1, -0.25, 0.55), (0.35, 0.15, 0.5), (0, 0.3, 0.5))) + '</g>')
        return ''.join(o)

    # A section not started (the user, 2026-11-17: the zoom-in's idea, zoomed out too): the island as an explorer's
    # unfinished chart, its shallows painted (the sea is known), the land parchment with pencil hatching, a dashed
    # pencil coast, pencilled trees and its landmark as a pencil outline; painted once started.
    def sketch_island(x, y, r, ry, sd, lm):
        cid = f'skc{int(x)}x{int(y)}'
        land = blob(x, y + 2, r, ry, sd, 0.95)
        hatch = ''.join(f'<path d="M{x - 2 * r + k * 9:.1f} {y - 2 * r:.1f} l{4 * r:.1f} {4 * r:.1f}" stroke="#B89A72" stroke-width="1" opacity="0.4"></path>' for k in range(int(4 * r / 9) + 2))
        trees = ''
        for i in range(int(r * 0.22)):
            a = i * 2.39996 + sd; d = r * (0.45 + 0.28 * ((i * 0.618) % 1))
            px, py = x + d * math.cos(a), y + d * math.sin(a) * 0.82
            trees += (f'<g transform="translate({px:.1f} {py:.1f})" fill="none" stroke="#8C6B48" stroke-width="1.5" stroke-linecap="round" opacity="0.8">'
                      f'<circle cy="-8" r="5.5"></circle><path d="M0 -2.5 V2"></path></g>')
        trees = ''   # (no pencilled trees in an uncharted area: the user, 2026-11-17)
        mark = (f'<g transform="translate({x:.1f} {y + 4:.1f})" fill="none" stroke="#8C6B48" stroke-width="1.8" stroke-linejoin="round" opacity="0.85">'
                f'<path d="M-9 0 V-12 L0 -20 L9 -12 V0 Z"></path><path d="M-3 0 V-6 H3 V0"></path></g>') if lm else ''
        return (f'<path d="{vblob(x, y + 3, r, ry, sd, haloK)}" fill="{C["shallow"]}" opacity="0.7" filter="url(#soft)"></path>'
                f'<path d="{vblob(x, y + 3, r, ry, sd, shalK)}" fill="{C["shallow"]}"></path>'
                f'<defs><clipPath id="{cid}"><path d="{land}"></path></clipPath></defs>'
                f'<path d="{land}" fill="#F3E8CF"></path><g clip-path="url(#{cid})">{hatch}</g>'
                f'<path d="{land}" fill="none" stroke="#8C6B48" stroke-width="2" stroke-dasharray="7 6" stroke-linecap="round"></path>{trees}{mark}')

    # A bridge to a section not started: a pencil dashed line, a planned crossing.
    def plan_bridge(a, b):
        (x1, y1, r1), (x2, y2, r2) = a, b
        d = math.hypot(x2 - x1, y2 - y1); ux, uy = (x2 - x1) / d, (y2 - y1) / d
        p, q = (x1 + ux * r1 * 0.8, y1 + uy * r1 * 0.75), (x2 - ux * r2 * 0.8, y2 - uy * r2 * 0.75)
        return f'<path d="M{p[0]:.1f} {p[1]:.1f} L{q[0]:.1f} {q[1]:.1f}" stroke="#F3E8CF" stroke-width="2.4" stroke-dasharray="6 6" stroke-linecap="round" opacity="0.95"></path>'

    def bridge(a, b):
        (x1, y1, r1), (x2, y2, r2) = a, b
        d = math.hypot(x2 - x1, y2 - y1); ux, uy = (x2 - x1) / d, (y2 - y1) / d
        p, q = (x1 + ux * r1 * 0.8, y1 + uy * r1 * 0.75), (x2 - ux * r2 * 0.8, y2 - uy * r2 * 0.75)
        ang = math.degrees(math.atan2(uy, ux))
        return ''.join(f'<rect x="{p[0] + (q[0] - p[0]) * t / 8 - 1.6:.1f}" y="{p[1] + (q[1] - p[1]) * t / 8 - 4.5:.1f}" width="3.2" height="9" rx="0.8" fill="{C["wood"]}" '
                       f'transform="rotate({ang:.1f} {p[0] + (q[0] - p[0]) * t / 8:.1f} {p[1] + (q[1] - p[1]) * t / 8:.1f})"></rect>' for t in range(9))

    STEP = 1.3
    css = ''
    cells_html = ''
    grows_cam = None
    # One zoom for every subject (the user, 2026-11-17): the scale that fits the biggest archipelago in its cell,
    # so islands are the same size everywhere; each archipelago centred in its cell at that scale.
    area_w, area_h = cell_w - 2 * PAD, cell_h - LABEL - PAD
    def fit_scale(sub):
        radii = [22 + 8 * t for t in sub['topics']]; pos = layout(radii)
        x1, y1, x2, y2 = bbox(pos, radii, len(radii))
        return min(area_w / (x2 - x1), area_h / (y2 - y1))
    SCALE = min(1.6, *(fit_scale(sub) for sub in subjects)) if only is None else ZS
    for ci_, cell in enumerate(cells):
        ci = SUBJECTS.index(cell['sub'])   # (its place among all subjects: the same natures zoomed in or out)
        sub = cell['sub']
        radii = [22 + 8 * t for t in sub['topics']]
        pos = layout(radii)
        n_all = len(radii)
        def fit(n):
            # The whole archipelago's place (it doesn't move as it grows: islands come in where they belong).
            x1, y1, x2, y2 = bbox(pos, radii, n_all)
            s = SCALE
            cx, cy = (x1 + x2) / 2, (y1 + y2) / 2
            return s, cell['w'] / 2 - cx * s, LABEL + area_h / 2 + PAD * 0.3 - cy * s
        parts = []
        for i, ((x, y), r) in enumerate(zip(pos, radii)):
            fogged = sub.get('fog_all') or (sub.get('fog_last') and i == n_all - 1)
            if i:
                prev_fog = sub.get('fog_all') or (sub.get('fog_last') and i - 1 == n_all - 1)
                draw_br = plan_bridge if (fogged or prev_fog) else bridge
                parts.append(f'<g class="br br{i}">{draw_br((pos[i - 1][0], pos[i - 1][1], radii[i - 1]), (x, y, r))}</g>')
            # `per_section` (the tablet board, the user's call 2026-11-17): each section island its own nature, in turn
            # along the chain so neighbours differ (the subject keeps its sand, bridges and label); else the subject's.
            nat = ORDER[(i + ci) % len(ORDER)] if per_section else sub['nature']
            parts.append(f'<g class="isl isl{i}">{island(x, y, r, 0.6 + 1.7 * i + ci, fogged, nat, sub["lms"][i % len(sub["lms"])])}</g>')
        s_all, tx_all, ty_all = fit(n_all)
        grow = sub.get('grows')
        cls = 'cell grow' if grow else 'cell'
        cam_style = f' style="transform: translate({tx_all:.1f}px, {ty_all:.1f}px) scale({s_all:.3f})"'
        # Section names under their islands only in the growing subject (the others: the subject's name is enough zoomed out).
        labs = ''
        if grow:
            for i, ((x, y), r) in enumerate(zip(pos, radii)):
                labs += f'<text class="slab slab{i}" x="{x:.1f}" y="{y + r * 0.92 + (26 if only is None else 10):.1f}" text-anchor="middle">{SECTION_NAMES[sub["name"]][i]}</text>'
        cells_html += (f'<div class="{cls}" style="left: {cell["x"]:.0f}px; top: {cell["y"]:.0f}px; width: {cell["w"]:.0f}px; height: {cell["h"]:.0f}px">'
                       + (f'<span class="subj">{sub["name"]}<b>{sub["line"]}</b></span>' if only is None else '') +
                       f'<svg class="cellsvg" width="{cell["w"]:.0f}" height="{cell["h"]:.0f}" viewBox="0 0 {cell["w"]:.0f} {cell["h"]:.0f}"><g class="cam"{cam_style}>{"".join(parts)}{labs}</g></svg></div>')
        if grow:
            grows_cam = [fit(n) for n in range(1, n_all + 1)]
            n_grow = n_all
    # Borders between subjects, as on a little map (the user, 2026-11-17): meandering dotted lines, not straight.
    def wobble(t, seed):
        return 11 * math.sin(t / 47 + seed) + 6 * math.sin(t / 19 + seed * 2.3) + 3 * math.sin(t / 7 + seed * 0.7)
    paths = []
    for c_ in range(1, cols):
        x = c_ * cell_w
        pts = [(x + wobble(y, 1.3 * c_), y) for y in range(-10, int(rows * cell_h) + 12, 6)]
        paths.append('M' + ' L'.join(f'{a:.1f} {b:.1f}' for a, b in pts))
    for r_ in range(1, rows):
        y = r_ * cell_h
        pts = [(x, y + wobble(x, 2.9 * r_ + 0.5)) for x in range(-10, int(W) + 12, 6)]
        paths.append('M' + ' L'.join(f'{a:.1f} {b:.1f}' for a, b in pts))
    lines = (f'<svg class="borders" width="{W}" height="{rows * cell_h:.0f}" viewBox="0 0 {W} {rows * cell_h:.0f}" aria-hidden="true">'
             # Plain light dots, solid white, no shadow or other effect (the user, 2026-11-17).
             + ''.join(f'<path d="{d}" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="0 10"></path>' for d in paths)
             + '</svg>')

    # The growing subject's stages (design preview): islands 0..k-1, its camera fitted to them.
    STAGES = n_grow
    def cam_css(k):
        s, tx, ty = grows_cam[k - 1]
        return f'transform: translate({tx:.1f}px, {ty:.1f}px) scale({s:.3f});'
    for k in range(1, STAGES + 1):
        shown = ', '.join(f'#{key}st{k}:checked ~ .dev .grow :is(.isl{i}, .br{i}, .slab{i})' for i in range(1, k))
        if shown:
            css += f'{shown} {{ opacity: 1; }}\n'
        css += f'#{key}st{k}:checked ~ .ctl label[for="{key}st{k}"] {{ background: #263048; color: #FFFFFF; }}\n'
    TOTAL = STEP * (STAGES - 1) + 1.0
    frames = ' '.join(f'{(STEP * n) / TOTAL * 100:.1f}% {{ {cam_css(n + 1)} }}' for n in range(STAGES)) + f' 100% {{ {cam_css(STAGES)} }}'
    play = ''.join(f'#{key}play:checked ~ .dev .grow :is(.isl{i}, .slab{i}) {{ animation: {key}rise 700ms ease-out {STEP * i - 0.3:.2f}s both; }}\n'
                   f'#{key}play:checked ~ .dev .grow .br{i} {{ animation: {key}rise 500ms ease-out {STEP * i - 0.6:.2f}s both; }}\n' for i in range(1, STAGES))
    style = f'''
.{key} .dev .grow .isl:not(.isl0), .{key} .dev .grow .br, .{key} .dev .grow .slab:not(.slab0) {{ opacity: 0; transition: opacity 500ms; }}
.{key} .dev .cam {{ transform-origin: 0 0; }}
{css}
@keyframes {key}rise {{ from {{ opacity: 0; }} to {{ opacity: 1; }} }}
{play}
.{key} .cell {{ position: absolute; }}
.{key} .cellsvg {{ position: absolute; inset: 0; overflow: visible; }}
.{key} .subj {{ position: absolute; top: 16px; left: 50%; transform: translateX(-50%); z-index: 2; display: inline-flex; flex-direction: column; align-items: center; gap: 2px; white-space: nowrap;
              padding: 7px 16px; border-radius: 18px; background: #263048; color: #FFFFFF; font-size: 18px; font-weight: 700; box-shadow: 0 10px 20px -10px rgba(20,60,90,0.6); }}
.{key} .subj b {{ color: #C9D3EA; font-size: 13px; font-weight: 500; }}
.{key} .slab {{ font: 600 {13 if only is None else round(16 / ZS, 2)}px 'Readex Pro', sans-serif; fill: #12141C; paint-order: stroke; stroke: rgba(255,255,255,0.92); stroke-width: {5 if only is None else round(5 / ZS, 2)}px; stroke-linejoin: round; }}
.{key} .borders {{ position: absolute; left: 0; top: 0; overflow: visible; pointer-events: none; }}
.{key} .compass {{ position: absolute; left: 14px; bottom: 14px; z-index: 2; }}
.{key} .ctl {{ position: absolute; top: 0; left: 0; right: 0; height: {CTL}px; display: flex; align-items: center; gap: 8px; padding: 0 16px; background: #F1F2F6; border-bottom: 1px solid #E6E8EF; overflow-x: auto; }}
.{key} .ctl .tag {{ font-size: 13px; font-weight: 700; color: #5B6072; white-space: nowrap; }}
.{key} .ctl label {{ flex: none; height: 38px; min-width: 38px; padding: 0 12px; box-sizing: border-box; border-radius: 999px; background: #FFFFFF; box-shadow: 0 0 0 1px #E6E8EF; color: #12141C; font-size: 15px; font-weight: 600;
                     display: inline-flex; align-items: center; justify-content: center; gap: 6px; cursor: pointer; user-select: none; }}
.{key} .ctl label.play {{ background: #FFC93D; box-shadow: none; }}
@media (prefers-reduced-motion: reduce) {{ #{key}play:checked ~ .dev .grow * {{ animation-duration: 1ms !important; }} }}
'''
    round_ = lambda d, label, on=False: (f'<span aria-label="{label}" style="width: {44 if cols == 2 else 40}px; height: {44 if cols == 2 else 40}px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; '
                                          f'background: {"#263048" if on else "#FFFFFF"}; color: {"#FFFFFF" if on else "#12141C"}; box-shadow: 0 0 0 1px #E6E8EF">{ic(d, 20)}</span>')
    grid_h = rows * cell_h
    # Zoomed in: the subjects as chips under the bar (the chosen navy), and a hint that it pans.
    zoom_chrome = ''
    if only is not None:
        chips = ''.join(f'<span style="flex: none; height: 40px; padding: 0 16px; border-radius: 999px; display: inline-flex; align-items: center; font-size: 15px; font-weight: 600; '
                        + ('background: #263048; color: #FFFFFF' if j == only else 'background: #FFFFFF; color: #12141C; box-shadow: 0 0 0 1px #E6E8EF') + f'">{su["name"]}</span>'
                        for j, su in enumerate(SUBJECTS))
        MOVE = '<path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20"></path>'
        zoom_chrome = (f'<div style="position: absolute; left: 0; right: 0; top: {TOP}px; height: {CHIPS}px; display: flex; align-items: center; gap: 8px; padding: 0 24px; overflow-x: auto; z-index: 3; background: linear-gradient(180deg, rgba(221,241,251,0.9), rgba(221,241,251,0))">{chips}</div>'
                       f'<span style="position: absolute; left: 50%; bottom: 28px; transform: translateX(-50%); z-index: 3; display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 16px; border-radius: 999px; '
                       f'background: rgba(255,255,255,0.92); color: #12141C; font-size: 15px; font-weight: 600; box-shadow: 0 6px 14px -8px rgba(20,60,90,0.45); pointer-events: none">{ic(MOVE, 18)}اسحب لتتنقّل بين الجزر</span>')
    # A small compass rose in a corner, as on a map.
    compass = ('<svg class="compass" width="56" height="56" viewBox="-28 -28 56 56" aria-hidden="true">'
               '<circle r="24" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.7)" stroke-width="1.5" stroke-dasharray="2 4"></circle>'
               '<path d="M0 -22 L5 0 L0 22 L-5 0z" fill="#FFFFFF" opacity="0.9"></path><path d="M-22 0 L0 -4 L22 0 L0 4z" fill="#FFFFFF" opacity="0.55"></path>'
               '<path d="M0 -22 L5 0 L-5 0z" fill="#F07A5A"></path><circle r="2.5" fill="#263048"></circle>'
               '<text y="-28" text-anchor="middle" font-family="Readex Pro, sans-serif" font-size="11" font-weight="700" fill="#FFFFFF">ش</text></svg>')
    body = f'''
<input type="checkbox" id="{key}play" style="position: absolute; opacity: 0; pointer-events: none">
{''.join(f'<input type="radio" name="{key}stage" id="{key}st{k}" style="position: absolute; opacity: 0; pointer-events: none"' + (' checked' if k == STAGES else '') + '>' for k in range(1, STAGES + 1))}
<div class="ctl" dir="rtl"><span class="tag">معاينة التصميم</span><label for="{key}play" class="play">{ic(PLAY, 16)}شغّل</label>{''.join(f'<label for="{key}st{k}">{k}</label>' for k in range(1, STAGES + 1))}</div>
<div class="dev" style="position: absolute; left: 0; right: 0; top: {CTL}px; height: {H}px; overflow: hidden; background: {C['sea']}">
  <div style="position: absolute; top: 0; left: 0; right: 0; height: {TOP}px; display: flex; align-items: center; justify-content: space-between; padding: 0 {24 if cols == 2 else 16}px; background: linear-gradient(180deg, #DDF1FB, rgba(221,241,251,0)); z-index: 3">
    <span style="display: flex; align-items: center; gap: 12px">{round_(BACK, "رجوع")}<span style="display: flex; flex-direction: column"><span style="font-size: {22 if cols == 2 else 20}px; font-weight: 600; color: #12141C">خريطة معرفتي</span><span style="font-size: 13px; color: #5B6072">{f"{len(SUBJECTS)} مواد" if only is None else SUBJECTS[only]["name"] + " · " + SUBJECTS[only]["line"]}</span></span></span>
    <span style="display: flex; gap: 4px; padding: 4px; border-radius: 999px; background: rgba(255,255,255,0.7)">{round_(ZIN, "تقريب", only is not None)}{round_(ZOUT, "إبعاد", only is None)}</span>
  </div>
  {zoom_chrome}
  <div class="pan" style="position: absolute; left: 0; right: 0; top: {TOP + CHIPS}px; bottom: 0; overflow: {'auto' if only is not None else 'hidden'}">
    <div style="position: relative; width: {cell_w if only is not None else W:.0f}px; height: {cell_h if only is not None else MAP_H:.0f}px">
    {''.join(g['svg'])}</svg>
    <div style="position: absolute; inset: 0">{lines if only is None else ''}{cells_html}{compass if only is None else ''}</div>
    </div>
  </div>
</div>'''
    html = f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>{title}</title>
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
<div class="{key}" dir="rtl" style="position: relative; width: {W}px; height: {H + CTL}px; overflow: hidden; font-family: 'Readex Pro', system-ui, sans-serif">
{body}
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
    return html, H + CTL

P = f'{ROOT}/project'
tab, tab_h = build(834, 1194, 2, 553, 'mt', 'البحّار – الخريطة مبتعدة، جهاز لوحي', per_section=True)
ph, ph_h = build(390, 844, 1, 380, 'mp', 'البحّار – الخريطة مبتعدة، هاتف')
open(f'{P}/SailorMapGrowTablet.dc.html', 'w').write(tab)
open(f'{P}/SailorMapGrowPhone.dc.html', 'w').write(ph)
c = json.load(open(f'{P}/canvas.json'))
row1 = [b for b in c['boards'].values() if b.get('page') == 'sailor-map' and b['y'] == 260]
Y2 = 260 + max(b['h'] for b in row1) + 300
for name, x, w, h, t in (('SailorMapGrowTablet.dc.html', 0, 834, tab_h, "Sailor map · zoom out, tablet (834): subjects in 2 columns, dotted lines between; one zoom for all, meandering dotted borders, each section island its own nature; maths grows 1 → 5 (design preview)"),
                         ('SailorMapGrowPhone.dc.html', 3 * (834 + 120), 390, ph_h, "Sailor map · zoom out, phone (390): subjects in 1 column, dotted lines between; one zoom for all, meandering dotted borders; maths grows 1 → 5 (design preview)")):
    if name not in c['order']: c['order'].append(name)
    c['boards'][name] = {"x": x, "y": Y2, "w": w, "h": h, "title": t, "radius": 28, "page": "sailor-map"}
# (The zoom-in board drawn here was turned down, 2026-11-17: zoomed in is the earlier "I5 · Zoomed in" design.)
c['boards'].pop('SailorMapZoomInTablet.dc.html', None)
c['order'] = [o for o in c['order'] if o != 'SailorMapZoomInTablet.dc.html']
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok', Y2, tab_h, ph_h)
