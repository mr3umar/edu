"""Growing world, v3: an island = a SECTION; a subject = an archipelago of its sections.
Board 1 (zoomed in): one subject (maths), four section islands joined by bridges and a sand neck; one not started (fog).
Board 2 (zoomed out): every subject as a small archipelago in its own nature; a subject not started is a fogged cluster.
Reuses gen_kit.py's kit (pieces, island drawing, filters). AI only on the deck; the gem icon has no word."""
import json, math, re, sys, os
ROOT, CLIPF = sys.argv[1], sys.argv[2]
PREVIEW = len(sys.argv) > 3 and sys.argv[3] == 'preview'
here = os.path.dirname(os.path.abspath(__file__))
KIT = open(f'{here}/gen_kit.py').read()
PREFIX = KIT.split('# ── the world: section 1 and section 2, a rope bridge between ──')[0]
ROPE = re.search(r'def rope_bridge\(a, b\):.*?\n    return \'\'\.join\(o\)\n', KIT, re.S).group(0)
SHORE = re.search(r'def shore_pt\(S_, t, k, dy=0\):.*?\n    return \(.*?\)\n', KIT, re.S).group(0)

def world(W, H, islands_skip):
    """Exec the kit prefix for a canvas W×H; returns its namespace (svg list already holds defs + sea)."""
    src = PREFIX.replace('W, H = 362, 790', f'W, H = {W}, {H}')
    src = src.replace('((181, 262, 128, 140), (206, 566, 116, 118))', repr(tuple(islands_skip)))
    g = {'__file__': f'{here}/gen_kit.py', '__name__': 'kit'}
    old = sys.argv; sys.argv = ['x', ROOT, CLIPF, 'preview']
    try: exec(src, g)
    finally: sys.argv = old
    exec(ROPE, g); exec(SHORE, g)
    return g

# ════════════ the world, shared by both zoom levels ════════════
TA = [('الكسور', 18, 20, 'palm', -62, -56, (2, 1, 0)), ('الهندسة', 22, 24, 'peak', 34, -60, (2, 1, 0)), ('الجبر', 14, 22, 'hut', -70, 36, (1, 1, 1)),
      ('الإحصاء', 12, 18, 'light', 72, 26, (0, 2, 1)), ('الأعداد', 10, 16, 'flower', -4, 92, (0, 1, 2)), ('الاحتمالات', 0, 14, 'rocks', 18, -8, None)]
TB = [('المساحة', 12, 16, 'well', -50, -28, (1, 1, 0)), ('الزوايا', 9, 14, 'falls', 42, -36, (0, 1, 1)), ('الأشكال', 15, 18, 'palm', -44, 40, (1, 2, 0)),
      ('القياس', 6, 12, 'hut', 46, 38, (0, 1, 1)), ('التحويلات', 0, 10, 'rocks', 2, 2, None)]
TC = [('البيانات', 10, 14, 'flower', -44, -26, (1, 1, 0)), ('الرسوم', 7, 12, 'well', 42, -30, (0, 1, 1)), ('المتوسط', 4, 10, 'palm', -32, 38, (0, 1, 1)),
      ('الاحتمال', 0, 10, 'rocks', 38, 32, None)]
TD = [('النسبة', 0, 12, 'hut', -34, -18, None), ('التناسب', 0, 10, 'palm', 34, -16, None), ('النسب المئوية', 0, 12, 'well', 0, 34, None)]
TS1 = [('الخلية', 15, 18, 'well', -64, -40, (1, 2, 0)), ('الطاقة', 12, 20, 'peak', 34, -60, (0, 2, 1)), ('المادة', 11, 16, 'hut', -64, 44, (0, 1, 2)),
       ('الكائنات', 9, 14, 'falls', 64, 34, (0, 1, 1)), ('الجسم', 0, 12, 'rocks', 4, 70, None)]
TS2 = [('الصوت', 6, 10, 'flower', -40, -26, (0, 1, 1)), ('الضوء', 4, 10, 'light', 42, 10, (0, 1, 1)), ('الحرارة', 0, 8, 'rocks', -12, 40, None)]
TS3 = [('الفضاء', 0, 10, 'peak', -26, -12, None), ('الأرض', 0, 8, 'hut', 28, 16, None)]
TG1 = [('الخرائط', 8, 10, 'well', -50, -36, (1, 1, 1)), ('المناخ', 5, 12, 'rocks', 46, -24, (0, 1, 1)), ('التضاريس', 0, 9, 'hut', 0, 50, None)]
TG2 = [('السكان', 0, 9, 'palm', -26, -12, None), ('المدن', 0, 8, 'hut', 26, 16, None)]
TL1 = [('القراءة', 0, 12, 'hut', -30, -16, None), ('الكتابة', 0, 10, 'palm', 30, 18, None)]
TL2 = [('النحو', 0, 10, 'well', -20, -8, None), ('الإملاء', 0, 8, 'rocks', 22, 16, None)]
TL3 = [('الأدب', 0, 8, 'flower', 0, 0, None)]
NATURE = {
  'tropical': dict(grass='#7ACB5A', grassSh='#5DB048', trees=('round', 'palm')),
  'forest': dict(grass='#4E9E55', grassSh='#3B8445', trees=('pine', 'pine', 'round')),
  'desert': dict(grass='#E2C47E', grassSh='#CDA65C', trees=('cactus', 'palm')),
}
SUBJ = [
  dict(name='الرياضيات', count=139, secs='4 وحدات', nature='tropical', lx=104, ly=56, href='KidsSubjectArchipelago.dc.html',
       isl=[(90, 150, 46, 0.7, False, True), (166, 200, 37, 2.4, False, False), (92, 246, 30, 3.9, False, False), (160, 274, 23, 5.1, True, False)]),
  dict(name='العلوم', count=47, secs='3 وحدات', nature='forest', lx=262, ly=262, href='KidsSubjectArchipelago.dc.html',
       isl=[(258, 346, 44, 1.3, False, True), (308, 400, 32, 2.9, False, False), (238, 420, 27, 4.4, True, False)]),
  dict(name='الجغرافيا', count=13, secs='وحدتان', nature='desert', lx=108, ly=404, href='KidsSubjectArchipelago.dc.html',
       isl=[(96, 492, 40, 0.4, False, True), (154, 530, 28, 3.3, True, False)]),
  dict(name='لغتي', count=0, secs='لم تبدأ', nature='tropical', lx=262, ly=566, href='KidsSubjectArchipelago.dc.html',
       isl=[(250, 642, 36, 2.0, True, False), (304, 690, 26, 4.1, True, False), (226, 704, 22, 1.1, True, False)]),
]

TOPICS_OF = {('الرياضيات', 0): TA, ('الرياضيات', 1): TB, ('الرياضيات', 2): TC, ('الرياضيات', 3): TD,
             ('العلوم', 0): TS1, ('العلوم', 1): TS2, ('العلوم', 2): TS3, ('الجغرافيا', 0): TG1, ('الجغرافيا', 1): TG2,
             ('لغتي', 0): TL1, ('لغتي', 1): TL2, ('لغتي', 2): TL3}
SEC_NAMES = {('الرياضيات', 0): 'الوحدة 1 · الأعداد والهندسة', ('الرياضيات', 1): 'الوحدة 2 · القياس والأشكال', ('الرياضيات', 2): 'الوحدة 3 · البيانات', ('الرياضيات', 3): 'الوحدة 4 · النسبة',
             ('العلوم', 0): 'الوحدة 1 · الحياة والمادة', ('العلوم', 1): 'الوحدة 2 · الصوت والضوء', ('العلوم', 2): 'الوحدة 3 · الأرض والفضاء',
             ('الجغرافيا', 0): 'الوحدة 1 · الخرائط والمناخ', ('الجغرافيا', 1): 'الوحدة 2 · السكان',
             ('لغتي', 0): 'الوحدة 1', ('لغتي', 1): 'الوحدة 2', ('لغتي', 2): 'الوحدة 3'}

# ════════════ board 1: zoomed in = the same world ×2.5, scrolled sideways between subjects ════════════
S = 3.2
W1, H1 = int(362 * S), int(780 * S)
SEC = []
for s_ in SUBJ:
    for k, (x, y, r, sd, fogged, big) in enumerate(s_['isl']):
        tops = TOPICS_OF[(s_['name'], k)]
        rx_, ry_ = r * S * 1.0, r * S * 1.06
        f = rx_ / 128
        tops = [(n, l, t, lm, dx * f, dy * f, gm) for (n, l, t, lm, dx, dy, gm) in tops]
        SEC.append(dict(subj=s_['name'], nature=s_['nature'], name=SEC_NAMES[(s_['name'], k)], count=sum(t[1] for t in tops),
                        cx=x * S, cy=y * S, rx=rx_, ry=ry_, sd=sd, topics=tops, key=f'{SUBJ.index(s_)}{k}', bx=0))
g1 = world(W1, H1, [(s['cx'], s['cy'], s['rx'], s['ry']) for s in SEC])
RAMPS = {'tropical': ('#CDEFB0', '#3F9A3A'), 'forest': ('#BFE3AE', '#2A7442'), 'desert': ('#F3E4B4', '#C99E52')}
def pick_forest(kind, sc, h):
    if kind < 6: return g1['tree_pine'](sc)
    if kind < 8: return g1['tree_tall'](sc)
    if kind < 10: return g1['tree_round'](sc)
    return g1['tuft'](g1['C']['grassSh'])
def pick_desert(kind, sc, h):
    if kind < 3: return g1['tree_cactus'](sc)
    if kind < 5: return g1['tree_palm'](sc * 0.9, h % 2 == 0)
    if kind < 6: return g1['rocks'](sc * 0.8)
    return g1['tuft']('#C9A055')
PICKS = {'tropical': g1['TREE_PICK'], 'forest': pick_forest, 'desert': pick_desert}
def toward(a, b):
    return math.atan2((b['cy'] - a['cy']) / a['ry'], (b['cx'] - a['cx']) / a['rx'])
NECK = ('الرياضيات', 2)
_secs = [s for s in SEC if s['subj'] == NECK[0]]
_a, _b = _secs[NECK[1]], _secs[NECK[1] + 1]
na, nb = g1['shore_pt'](_a, toward(_a, _b), 0.8, 8), g1['shore_pt'](_b, toward(_b, _a), 0.8, 8)
neck = f'M{na[0]:.1f} {na[1]:.1f} L{nb[0]:.1f} {nb[1]:.1f}'
_C = g1['C']
g1['svg'].append(f'<g filter="url(#rough)"><path d="{neck}" stroke="{_C["shallow"]}" stroke-width="70" stroke-linecap="round" fill="none" opacity="0.8"></path>'
                 f'<path d="{neck}" stroke="#FFFFFF" stroke-width="36" stroke-linecap="round" fill="none" opacity="0.85"></path>'
                 f'<path d="{neck}" stroke="{_C["wet"]}" stroke-width="33" stroke-linecap="round" fill="none"></path>'
                 f'<path d="{neck}" stroke="{_C["sand"]}" stroke-width="27" stroke-linecap="round" fill="none"></path></g>')
_ports = {}
for s_ in SUBJ:
    if s_['count'] == 0: continue
    secs = [s for s in SEC if s['subj'] == s_['name']]
    for i, (a, b) in enumerate(zip(secs, secs[1:])):
        ta, tb = toward(a, b), toward(b, a)
        if (s_['name'], i) == NECK:
            pa, pb = g1['shore_pt'](a, ta, 0.92, 8), g1['shore_pt'](b, tb, 0.92, 8)
        else:
            pa, pb = g1['shore_pt'](a, ta, 0.84), g1['shore_pt'](b, tb, g1['sandK'](tb) - 0.02, 8)
        _ports.setdefault(a['key'], []).append(pa); _ports.setdefault(b['key'], []).append(pb)
g1['PORTS'] = _ports
labels = []
for s in SEC:
    g1['RAMP'] = RAMPS[s['nature']]; g1['TREE_PICK'] = PICKS[s['nature']]
    labels += g1['draw_island'](s['cx'], s['cy'], s['rx'], s['ry'], s['sd'], s['topics'], s['key'])
svg1 = g1['svg']; C = g1['C']; sandK = g1['sandK']; shore_pt = g1['shore_pt']; rope_bridge = g1['rope_bridge']; gem = g1['gem']
for s_ in SUBJ:
    if s_['count'] == 0: continue
    secs = [s for s in SEC if s['subj'] == s_['name']]
    for i, (a, b) in enumerate(zip(secs, secs[1:])):
        ta, tb = toward(a, b), toward(b, a)
        pa, pb = shore_pt(a, ta, 0.84), shore_pt(b, tb, sandK(tb) - 0.02, 8)
        if (s_['name'], i) == NECK: continue  # joined by the shared neck (drawn under the islands)
        else:
            svg1.append(rope_bridge(pa, pb))
svg1.append('</svg>')
map1 = ''.join(svg1)
def label_html(x, y, t, faint, gm, lw):
    if gm:
        name_, count_ = t.split(' · ')
        best = 'spark' if gm[0] else ('cut' if gm[1] else 'rough')
        inner = f'{name_}<span style="display: inline-flex; align-items: center; gap: 2px; margin-inline-start: 5px; color: #2E1A78">{gem(best, 10)}{count_}</span>'
    else:
        inner = t
    st = ('color: #4F5468; background: rgba(255,255,255,0.7); border: 1px dashed #B9C9DA' if faint
          else 'color: #12141C; background: rgba(255,255,255,0.88); box-shadow: 0 2px 6px -3px rgba(30,60,90,0.4)')
    return (f'<a href="TopicView.dc.html" style="position: absolute; top: {y + 10:.0f}px; left: {x:.0f}px; transform: translateX(-50%); white-space: nowrap; text-decoration: none; '
            f'display: inline-flex; align-items: center; font-size: 10.5px; font-weight: 600; line-height: 1; padding: 3px 7px; border-radius: 999px; {st}">{inner}</a>')
def banner_y(s): return s['cy'] - s['ry'] * 1.12 - 40
def banner_html(s):
    started = s['count'] > 0
    st = 'background: #FFF8E7; color: #5A3A12; border: 2px solid #FFFFFF' if started else 'background: rgba(255,255,255,0.75); color: #4F5468; border: 1.5px dashed #B9C9DA'
    tail = f'<span style="display: inline-flex; align-items: center; gap: 3px; color: #2E1A78">{gem("cut", 13)}{s["count"]}</span>' if started else '<span style="font-weight: 500">لم تبدأ</span>'
    return (f'<a href="SubjectTop.dc.html" style="position: absolute; top: {banner_y(s):.0f}px; left: {s["cx"] + s["bx"]:.0f}px; transform: translateX(-50%); display: inline-flex; align-items: center; gap: 8px; '
            f'height: 32px; padding: 0 12px; border-radius: 16px; {st}; box-shadow: 0 6px 12px -8px rgba(30,60,90,0.5); font-size: 12.5px; font-weight: 700; white-space: nowrap; text-decoration: none">{s["name"]}{tail}</a>')
ZOOM_OUT = ('<a href="KidsWorldZoomOut.dc.html" aria-label="ابتعد لرؤية كل المواد" style="position: absolute; top: 12px; left: 12px; width: 44px; height: 44px; border-radius: 22px; background: #FFFFFF; '
            'display: flex; align-items: center; justify-content: center; color: #12141C; box-shadow: 0 6px 14px -8px rgba(30,60,90,0.6)">'
            '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"></circle><path d="m20 20-4.6-4.6"></path><path d="M7.5 10.5h6"></path></svg></a>')

def header(title, sub):
    return f'''
  <div style="padding: 16px 16px 10px; background: linear-gradient(180deg, #ECE7FF 0%, #E3F3FB 100%); display: flex; flex-direction: column; gap: 6px">
    <div style="display: flex; align-items: center; justify-content: space-between">
      <a href="KidsMixGems.dc.html" aria-label="رجوع" style="width: 44px; height: 44px; border-radius: 22px; background: #FFFFFF; display: flex; align-items: center; justify-content: center; color: #12141C; box-shadow: 0 0 0 1px #E1E6F2"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"></path></svg></a>
      <span style="display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 14px; border-radius: 20px; background: #FFFFFF; font-size: 17px; font-weight: 600; box-shadow: 0 6px 14px -10px rgba(40,30,90,0.45)">{gem('spark', 18)}136</span>
    </div>
    <h1 style="margin: 8px 4px 0; font-size: 26px; font-weight: 600">{title}</h1>
    <span style="font-size: 13px; color: #4F5468; padding: 0 4px">{sub}</span>
  </div>'''


def subj_title(s_):
    xs = [x * S for (x, y, r, *_q) in s_['isl']]; ys = [(y - r) * S for (x, y, r, *_q) in s_['isl']]
    return (f'<span aria-hidden="true" style="position: absolute; top: {min(ys) - 118:.0f}px; left: {sum(xs) / len(xs):.0f}px; transform: translateX(-50%); '
            f'font-size: 30px; font-weight: 700; color: rgba(255,255,255,0.75); white-space: nowrap; letter-spacing: 0.01em">{s_["name"]}</span>')
for s in SEC:
    s['bx'] = 0
body1 = header('عالمي', 'كل جزيرة وحدة، وكل منطقة فيها موضوع') + f'''
  <div style="display: flex; justify-content: center; padding: 8px 0 0"><span style="display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: #4F5468; background: #FFFFFF; padding: 5px 12px; border-radius: 999px; box-shadow: 0 0 0 1px #E1E6F2">
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 7 3 12l5 5M16 7l5 5-5 5M3 12h18"></path></svg>اسحب جانباً للتنقّل بين المواد</span></div>
  <div style="position: relative; margin: 10px 14px 0; border-radius: 30px; overflow: hidden; background: {C['sea']}">
    <div dir="ltr" style="overflow-x: auto; overflow-y: hidden">
      <div style="position: relative; width: {W1}px; height: {H1}px">
        {map1}
        {''.join(label_html(*l) for l in labels)}
        {''.join(banner_html(s) for s in SEC)}
        {''.join(subj_title(s_) for s_ in SUBJ)}
      </div>
    </div>
    {ZOOM_OUT}
  </div>
''' + g1['DECK']

# ════════════ board 2: zoomed out, every subject an archipelago ════════════
W2, H2 = 362, 780
g2 = world(W2, H2, [(x, y, r * 1.25, r * 1.25) for s in SUBJ for (x, y, r, *_rest) in s['isl']])
svg2 = g2['svg']; vblob, vpts, blob, haloK, shalK, wetK = (g2[k] for k in ('vblob', 'vpts', 'blob', 'haloK', 'shalK', 'wetK'))
def mini_cactus(s=1.0):
    return f'<g transform="scale({s})"><ellipse cx="1" cy="1" rx="6" ry="2" fill="#000" opacity="0.12"></ellipse><path d="M0 0 V-16 M0 -8 H-5 V-13 M0 -6 H5 V-10" stroke="#3E9E5E" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"></path></g>'
def mini_island(x, y, r, sd, fogged, big, nature, key, share=0.0):
    o = []
    ry = r * 0.92
    o.append(f'<path d="{vblob(x, y + 4, r, ry, sd, haloK)}" fill="{C["shallow"]}" opacity="0.7" filter="url(#soft)"></path>')
    o.append(f'<path d="{vblob(x, y + 4, r, ry, sd, shalK)}" fill="{C["shallow"]}"></path>')
    o.append(f'<path d="{vblob(x, y + 5, r, ry, sd, wetK)}" fill="{C["wet"]}"></path>')
    o.append(f'<path d="{vblob(x, y + 5, r, ry, sd, wetK)}" fill="none" stroke="#FFFFFF" stroke-width="1.6" opacity="0.85"></path>')
    o.append(f'<path d="{vblob(x, y + 3, r, ry, sd, g2["sandK"])}" fill="{C["sand"]}"></path>')
    o.append(f'<path d="{blob(x, y + 8, r, ry, sd, 0.9)}" fill="{C["cliffSh"]}"></path><path d="{blob(x, y + 5, r, ry, sd, 0.9)}" fill="{C["cliff"]}"></path>')
    N = NATURE[nature]
    o.append(f'<path d="{blob(x, y, r, ry, sd, 0.9)}" fill="{N["grass"]}"></path>')
    if True:
        o.append(f'<defs><clipPath id="m{key}"><path d="{blob(x, y, r, ry, sd, 0.9)}"></path></clipPath></defs>'
                 f'<g clip-path="url(#m{key})"><rect x="{x - r}" y="{y - r}" width="{2 * r}" height="{2 * r}" fill="#2D6A1E" filter="url(#blotchDark)" opacity="0.3"></rect>'
                 f'<rect x="{x - r}" y="{y - r}" width="{2 * r}" height="{2 * r}" fill="#E8F7B0" filter="url(#blotchLight)" opacity="0.3"></rect></g>')
        things = []
        for i in range(int(r * 0.55)):
            a = i * 2.39996 + sd; d = r * 0.72 * math.sqrt((i + 0.5) / (r * 0.55))
            px, py = x + d * math.cos(a), y + d * math.sin(a) * 0.9
            if big and abs(px - x) < 16 and -26 < py - y < 6: continue
            kind = N['trees'][i % len(N['trees'])]
            piece = {'round': g2['tree_round'](0.5), 'palm': g2['tree_palm'](0.5, i % 2 == 0), 'pine': g2['tree_pine'](0.55), 'cactus': mini_cactus(0.7)}[kind]
            things.append((py, f'<g transform="translate({px:.1f} {py:.1f})">{piece}</g>'))
        if big:
            peak = g2['lm_peak']() if nature != 'desert' else g2['LM']['rocks']()
            things.append((y - 2, f'<g transform="translate({x:.1f} {y - 2:.1f}) scale(0.9)">{peak}</g>'))
        o += [t for _, t in sorted(things)]
    if fogged or share >= 1:
        # stage 1: nothing learned in the whole section: fog over the whole island, just see-through
        puffs = [(-0.5, 0.0, 0.5), (-0.15, -0.32, 0.55), (0.3, -0.2, 0.55), (0.48, 0.18, 0.48), (0.05, 0.3, 0.55), (-0.38, 0.32, 0.42), (0.0, 0.0, 0.6)]
        o.append(f'<g opacity="0.78" filter="url(#fogBlur)">' + ''.join(f'<circle cx="{x + dx * r:.1f}" cy="{y + dy * r:.1f}" r="{rr * r:.1f}" fill="#FFFFFF"></circle>' for dx, dy, rr in puffs) + '</g>')
    elif share > 0:
        # stage 2: started, some topics still unexplored: a light patch sized to what is left
        k_ = 0.25 + 0.5 * share
        puffs = [(0.18, 0.06, 0.34 * k_ * 2), (0.36, -0.1, 0.26 * k_ * 2), (0.05, 0.22, 0.24 * k_ * 2)]
        o.append(f'<g opacity="0.45" filter="url(#fogBlur)">' + ''.join(f'<circle cx="{x + dx * r:.1f}" cy="{y + dy * r:.1f}" r="{rr * r:.1f}" fill="#FFFFFF"></circle>' for dx, dy, rr in puffs) + '</g>')
    return ''.join(o)
def mini_bridge(a, b):
    (x1, y1), (x2, y2) = a, b
    L = math.hypot(x2 - x1, y2 - y1); ang = math.degrees(math.atan2(y2 - y1, x2 - x1))
    planks = ''.join(f'<rect x="{x1 + (x2 - x1) * k / 10 - 1.4:.1f}" y="{y1 + (y2 - y1) * k / 10 - 4:.1f}" width="2.8" height="8" rx="0.8" fill="{C["wood"] if k % 2 else C["woodHi"]}" transform="rotate({ang:.1f} {x1 + (x2 - x1) * k / 10:.1f} {y1 + (y2 - y1) * k / 10:.1f})"></rect>' for k in range(11))
    return f'<g>{planks}</g>'
for si, s in enumerate(SUBJ):
    for k, (x, y, r, sd, fogged, big) in enumerate(s['isl']):
        tops_ = TOPICS_OF[(s['name'], k)]
        share_ = sum(1 for t_ in tops_ if t_[1] == 0) / len(tops_)
        svg2.append(mini_island(x, y, r, sd, fogged, big and share_ < 1, s['nature'], f'{si}{k}', share_))
    isl = s['isl']
    for (x1, y1, r1, *_a), (x2, y2, r2, *_b) in zip(isl, isl[1:]):
        if s['count'] == 0: continue
        d = math.hypot(x2 - x1, y2 - y1); ux, uy = (x2 - x1) / d, (y2 - y1) / d
        svg2.append(mini_bridge((x1 + ux * r1 * 0.85, y1 + uy * r1 * 0.8), (x2 - ux * r2 * 0.85, y2 - uy * r2 * 0.8)))
svg2.append('</svg>')
map2 = ''.join(svg2)
def subj_banner(s):
    started = s['count'] > 0
    st = 'background: #FFF8E7; color: #5A3A12; border: 2px solid #FFFFFF' if started else 'background: rgba(255,255,255,0.78); color: #4F5468; border: 1.5px dashed #B9C9DA'
    tail = (f'<span style="display: inline-flex; align-items: center; gap: 3px; color: #2E1A78">{gem("cut", 13)}{s["count"]}</span>' if started else '')
    return (f'<a href="{s["href"]}" style="position: absolute; top: {s["ly"]:.0f}px; left: {s["lx"]:.0f}px; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: 2px; '
            f'padding: 6px 12px; border-radius: 16px; {st}; box-shadow: 0 6px 12px -8px rgba(30,60,90,0.5); text-decoration: none; white-space: nowrap">'
            f'<span style="display: inline-flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 700">{s["name"]}{tail}</span>'
            f'<span style="font-size: 11px; font-weight: 500; color: #6B5A44">{s["secs"]}</span></a>')
ZOOM_IN = ('<a href="KidsSubjectArchipelago.dc.html" aria-label="اقترب" style="position: absolute; top: 12px; left: 12px; width: 44px; height: 44px; border-radius: 22px; background: #FFFFFF; '
           'display: flex; align-items: center; justify-content: center; color: #12141C; box-shadow: 0 6px 14px -8px rgba(30,60,90,0.6)">'
           '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"></circle><path d="m20 20-4.6-4.6"></path><path d="M7.5 10.5h6M10.5 7.5v6"></path></svg></a>')
body2 = header('عالمي', 'كل أرخبيل مادة، اضغط على مادة لتقترب منها') + f'''
  <div style="position: relative; margin: 10px 14px 0; border-radius: 30px; overflow: hidden; background: {C['sea']}">
    {map2}
    {''.join(subj_banner(s) for s in SUBJ)}
    {ZOOM_IN}
  </div>
''' + g2['DECK']

if PREVIEW:
    for name, m in (('arch_preview', map1), ('zoom_preview', map2)):
        open(os.path.join(os.path.dirname(CLIPF), f'{name}.svg'), 'w').write(m.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ', 1))
    print('previews written'); sys.exit(0)

page = g1['page']
P = f'{ROOT}/project'
for fname, title, body, h in (('KidsSubjectArchipelago', 'عالمي – قريب', body1, H1 + 360), ('KidsWorldZoomOut', 'عالمي – بعيد', body2, 1050)):
    html = page(title, 'background: #F4F5FB; padding: 0 0 132px; display: flex; flex-direction: column', body, '    return {};', h)
    open(f'{P}/{fname}.dc.html', 'w').write(html.replace('__H__', f'min-height: {h}px').replace('__PH__', str(h)))
c = json.load(open(f'{P}/canvas.json'))
new = {'KidsSubjectArchipelago.dc.html': (5170, H1 + 360, 'I5 · Zoomed in: the same world ×3.2, scroll sideways between subjects, down through a subject'),
       'KidsWorldZoomOut.dc.html': (5640, 1050, 'I5 · Zoomed out: every subject an archipelago in its own nature')}
first = 'KidsWorldZoomOut.dc.html' not in c['boards']
for f, (x, h, t) in new.items():
    c['boards'][f] = {"x": x, "y": 260, "w": 390, "h": h, "title": t, "radius": 28, "page": "kids", "is_interactive": True}
    if f not in c['order']: c['order'].append(f)
if first:
    for k in ('KidsShapesHome', 'KidsShapesScreen', 'KidsShapesSoft', 'KidsShapesSky', 'KidsShapesMosaic'):
        c['boards'][k + '.dc.html']['x'] += 940
    c['notes']['kidsM']['x'] += 940; c['notes']['kidsMvar']['x'] += 940; c['notes']['kidsI']['maxW'] = 6030
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok')
