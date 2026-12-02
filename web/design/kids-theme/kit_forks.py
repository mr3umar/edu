"""Marks each fork of an island's trail (gen_kit.py's draw_island) with its topic's index, as <g class="fork fork{i} fk{key}-{i}">,
so a board can bring the forks in one by one (the zoom-in preview, gen_map_zoomin_tablet.py). The kit itself is left as
it is: this rewrites its text as a generator reads it."""


def patch_kit(kit: str, notstarted: str = 'fog') -> str:
    a = "    TRAIL = [main]\n    for (sx_, sy_) in seeds:"
    assert a in kit
    kit = kit.replace(a, "    TRAIL = [main]; TRAIL_IDX = []\n    for _ti, (sx_, sy_) in enumerate(seeds):", 1)
    b = "        TRAIL.append(_cm([q, (mx2 + (tgt[1] - q[1]) * 0.12, my2 - (tgt[0] - q[0]) * 0.12), tgt], 8))"
    assert b in kit
    kit = kit.replace(b, b + "; TRAIL_IDX.append(_ti)", 1)
    dark = """f'<path d="{d_br}" fill="none" stroke="#A47C4A" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.45"></path>'"""
    light = """f'<path d="{d_br}" fill="none" stroke="#DDB880" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></path>'"""
    assert dark in kit and light in kit
    kit = kit.replace(dark, "''", 1)
    kit = kit.replace(light, "f'{FORKS(TRAIL_IDX, TRAIL[1:])}'", 1)   # (a literal: the kit joins these strings side by side)
    # The forks' drawing, defined before draw_island uses it.
    helper = '''
def FORKS(idx, segs, learned=None, key=''):
    out = []
    for i, seg in zip(idx, segs):
        d = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in seg)
        if NOTSTARTED == 'overlay':
            out.append(f'<g class="fork fork{i} fk{key}-{i} fp{key}-{i}"><path d="{d}" fill="none" stroke="#A47C4A" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.45"></path>'
                       f'<path d="{d}" fill="none" stroke="#DDB880" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></path></g>'
                       f'<g class="fork fork{i} fk{key}-{i} fs{key}-{i}"><path d="{d}" fill="none" stroke="#8C6B48" stroke-width="2.2" stroke-dasharray="6 6" stroke-linecap="round" opacity="0.85"></path></g>')
            continue
        if NOTSTARTED != 'fog' and learned is not None and not learned[i]:
            out.append(f'<g class="fork fork{i} fk{key}-{i}"><path d="{d}" fill="none" stroke="#8C6B48" stroke-width="2.2" stroke-dasharray="6 6" stroke-linecap="round" opacity="0.85"></path></g>')
            continue
        out.append(f'<g class="fork fork{i} fk{key}-{i}"><path d="{d}" fill="none" stroke="#A47C4A" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.45"></path>'
                   f'<path d="{d}" fill="none" stroke="#DDB880" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></path></g>')
    return ''.join(out)
'''
    # One ground per island (the user, 2026-11-17): no hue step between neighbouring regions either.
    hue = "        if learned:  # neighbours differ a touch in hue as well as depth, so borders read even at equal progress\n            base = mix(base, '#E3EE8E', 0.16) if j % 2 == 0 else mix(base, '#2F8A63', 0.14)\n"
    assert hue in kit
    kit = kit.replace(hue, '', 1)
    # A topic not started, instead of fog (the user asked for other ideas, 2026-11-17):
    # 'sketch'  its region as an explorer's unfinished chart: parchment, pencil hatching, a dashed outline, a few
    #           pencilled trees; painted in once started.
    # 'flags'   the same, and a small violet flag (the plan cards') on each topic started.
    fog = "            things.append((ly + 30, f'<g opacity=\"0.5\" filter=\"url(#fogBlur)\">{cloud}{wisps}</g>'"
    assert fog in kit, 'fog'
    kit = kit.replace(fog, "            if NOTSTARTED != 'fog': SKETCHES.append(SKETCH(d, pts, lx, ly, j, inside, key))\n            if NOTSTARTED == 'fog': things.append((ly + 30, f'<g opacity=\"0.5\" filter=\"url(#fogBlur)\">{cloud}{wisps}</g>'", 1)
    # A region's plants and landmark tagged with its topic (overlay mode hides them under its chart).
    tree = "                    things.append((py, f'<g transform=\"translate({px} {py})\">{piece}</g>'))"
    assert tree in kit, 'tree'
    kit = kit.replace(tree, "                    things.append((py, f'<g class=\"pr{key}-{j}\" transform=\"translate({px} {py})\">{piece}</g>'))", 1)
    mark = "            things.append((my_, f'<g transform=\"translate({mx_:.1f} {my_:.1f}) scale({1.85 if big else 1})\">{LM[lm]()}</g>'))"
    assert mark in kit, 'mark'
    kit = kit.replace(mark, "            things.append((my_, f'<g class=\"pr{key}-{j}\" transform=\"translate({mx_:.1f} {my_:.1f}) scale({1.85 if big else 1})\">{LM[lm]()}</g>'))\n            if NOTSTARTED == 'overlay': SKETCHES.append(SKETCH(d, pts, lx, ly, j, inside, key, f'sk{key}-{j}'))", 1)
    lab = "            labels.append((lx, ly, f'{name} · {learned}', False, gm, lw))"
    assert lab in kit
    kit = kit.replace(lab, "            if NOTSTARTED == 'flags': things.append((ly + 2, FLAG(lx - 46, ly + 12)))\n" + lab, 1)
    helper += f"\nNOTSTARTED = {notstarted!r}\n" + """
def SKETCH(d, pts, lx, ly, j, inside, key, cls=''):
    # parchment over the region, pencil hatching (clipped to it), a dashed pencil outline, a few pencilled trees
    cid = f'sk{int(lx)}{int(ly)}'
    hatch = ''.join(f'<path d="M{lx - 160 + k * 12:.1f} {ly - 160:.1f} l320 320" stroke="#B89A72" stroke-width="1" opacity="0.35"></path>' for k in range(27))
    trees = ''
    for i in range(14):
        a = i * 2.39996 + j; r_ = 18 + 9 * (i % 5)
        px, py = lx + r_ * math.cos(a) * 1.6, ly + r_ * math.sin(a)
        if not inside((px, py), pts): continue
        trees += (f'<g transform="translate({px:.1f} {py:.1f})" fill="none" stroke="#8C6B48" stroke-width="1.6" stroke-linecap="round" opacity="0.75">'
                  f'<circle cy="-11" r="7"></circle><path d="M0 -4 V2"></path></g>')
    trees = ''   # (no pencilled trees in an uncharted area: the user, 2026-11-17)
    # All of it inside the island's land (the region's cell reaches past the coast; the kit clips its ground to the
    # island's top, url(#top{key}), and so does this).
    return (f'<defs><clipPath id="{cid}"><path d="{d}"></path></clipPath></defs>'
            f'<g class="{cls}" clip-path="url(#top{key})">'
            f'<path d="{d}" fill="#F3E8CF"></path>'
            f'<g clip-path="url(#{cid})">{hatch}</g>'
            f'<path d="{d}" fill="none" stroke="#8C6B48" stroke-width="2" stroke-dasharray="7 6" stroke-linecap="round" opacity="0.8"></path>{trees}</g>')

def FLAG(x, y):
    return (f'<g transform="translate({x:.1f} {y:.1f})"><ellipse cx="2" cy="1" rx="7" ry="2" fill="#000" opacity="0.15"></ellipse>'
            f'<path d="M0 -30 L18 -25 L0 -20z" fill="#8E78FF" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round" paint-order="stroke"></path>'
            f'<path d="M0 0 V-30" stroke="#7A4E29" stroke-width="2.6" stroke-linecap="round"></path><circle cx="0" cy="-31" r="2.2" fill="#FFC93D"></circle></g>')
"""
    # The chart goes on the ground, under the trails (the main trail stays painted across it; the user asked).
    start = "    fills, paths, things, labels, seen = [], [], [], [], set()"
    assert start in kit
    kit = kit.replace(start, start + "\n    SKETCHES = []", 1)
    ground = "    svg.append(f'<g filter=\"url(#rough)\"><g clip-path=\"url(#top{key})\">' + ''.join(fills) + grass_tex + '</g></g>')"
    assert ground in kit, 'ground'
    kit = kit.replace(ground, ground + "\n    svg.append(''.join(SKETCHES))", 1)
    # A fork to a topic not started: a pencil dashed line (a planned route), painted once started.
    kit = kit.replace("f'{FORKS(TRAIL_IDX, TRAIL[1:])}'", "f'{FORKS(TRAIL_IDX, TRAIL[1:], [t_[1] for t_ in TOPICS], key)}'", 1)
    anchor = "def draw_island("
    assert anchor in kit
    return kit.replace(anchor, helper + anchor, 1)
