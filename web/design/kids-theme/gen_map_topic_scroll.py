"""Sailor map · the third zoom level, scrollable (the user, 2026-11-17): the route layout's whole drawing (every unit's
island) zoomed in to the topic close-up, each topic in its own place, scrolling both ways. Every topic's footpath is
already drawn (from where its fork leaves the main trail, round its land); its gems and cards come up as the topic's
area scrolls into view (a CSS scroll-driven animation: where unsupported they simply show).
Each topic's footpath and items come from gen_map_topic_tablet.py (path mode), run per topic and moved into place.
Usage: python3 gen_map_topic_scroll.py <canvas root>   (after gen_map_zoomin_tablet.py ... sketch route)"""
import json, math, os, sys
ROOT = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
P = f'{ROOT}/project'
code = open(f'{here}/gen_map_topic_tablet.py').read()
COUNTS = {'00': 6, '01': 5, '02': 4, '03': 3}
RUNS = []
for isl, n in COUNTS.items():
    for j in range(n):
        os.environ.update(TOPIC=str(j), ISL=isl, SWITCH='1', TOPBAR='112', SPRITE='1', ZOOM='7', NOVIEW='1')
        sys.argv = ['x', ROOT, 'path']
        G = {'__name__': 'scroll', '__file__': f'{here}/gen_map_topic_tablet.py'}
        try:
            exec(code, G)
        except SystemExit:
            pass
        G['ISLK'] = isl; G['JK'] = j
        RUNS.append(G)
G0 = RUNS[0]
land, WW, HH, VW, VH, Z, W, H, TOP = (G0[k] for k in ('land', 'WW', 'HH', 'VW', 'VH', 'Z', 'W', 'H', 'TOP'))
# the main trail at this zoom (the user, 2026-11-17: better, and no white dashes): its dashes gone; a firmer edge, a
# warm body, a soft lighter middle
# the uncharted (fog) areas without their pencilled trees (the user, 2026-11-17): parchment, hatching, dashed edge only
import re as _re0
PENCIL_TREE = r'<g transform="translate\([^)]*\)" fill="none" stroke="#8C6B48" stroke-width="1.6" stroke-linecap="round" opacity="0.75"><circle cy="-11" r="7"></circle><path d="M0 -4 V2"></path></g>'
land = _re0.sub(PENCIL_TREE, '', land)
# drawn at its real size, not a small drawing enlarged (the user, 2026-11-17: cliffs, river and trail weren't good
# zoomed in: their filtered layers were drawn small and blown up 7 times); and without the rough wobble, which at this
# size turns lumpy
land = land.replace(f'<svg aria-hidden="true" width="{WW}" height="{HH}" viewBox="0 0 {WW} {HH}"', f'<svg aria-hidden="true" width="{WW * Z:.0f}" height="{HH * Z:.0f}" viewBox="0 0 {WW} {HH}"', 1)
land = land.replace(' filter="url(#rough)"', '')
import re

# Each tree, bush, cactus and rock gets a detail layer (the user, 2026-11-17: more detail at this zoom, objects at
# their old size): leaf clusters and light on crowns, bark, frond veins, pine needles, cactus ribs and spines, rock
# cracks and moss. Drawn once (sprites, in each piece's own units, foot at 0,0) and shown only zoomed in.
KINDS = [('round', '<circle cx="0" cy="-18" r="11"'), ('tall', 'rx="8" ry="13" fill="#4FAE5E"'), ('pine', '<rect x="-1.5" y="-5" width="3" height="5"'),
         ('palm', 'C-2 -10 0 -20 3 -27'), ('bush', 'rx="9" ry="2.5" fill="#000" opacity="0.1"'), ('rocks', 'M-12 0 L-10 -9 L-3 -13'),
         ('cactus', 'M0 0 V-22 M0 -11 H-7')]
def _detail(m_):
    head, body = m_.group(1), m_.group(2)
    for kind_, mark_ in KINDS:
        if mark_ in body:
            return f'{head}{body}<use class="dt" href="#d-{kind_}"></use></g>'
    return m_.group(0)
land = re.sub(r'(<g transform="scale\([\d.]+\)(?: scale\(-1 1\))?">)((?:(?!</g>).)*?)</g>', _detail, land, flags=re.S)
# the river's highlights finer
land = land.replace('stroke="#B5E8FA" stroke-width="1.6"', 'stroke="#B5E8FA" stroke-width="0.7"').replace('stroke-dasharray="5 9"', 'stroke-dasharray="2.5 5"')
# one tree in four kept when zoomed far out (the others hidden there)
def _keep(m_):
    k_ = ' keep' if int(m_.group(2)) % 4 == 0 else ''
    return '<g class="%s tid%s%s"' % (m_.group(1), m_.group(2), k_)
land = _re0.sub(r'<g class="(pr\d\d-\d) tid(\d+)"', _keep, land)
land = land.replace('stroke="#EBD3A6" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="3 6" opacity="0.7"',
                    'stroke="#EEDCB4" stroke-width="2.4" stroke-linecap="round" opacity="0.55"')
land = land.replace('stroke="#A47C4A" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity="0.5"',
                    'stroke="#8A6536" stroke-width="9.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.62"')
land = land.replace('stroke="#DDB880" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"',
                    'stroke="#D9B47C" stroke-width="6.8" stroke-linecap="round" stroke-linejoin="round"')
gem, ic, round_, BACK, ZIN, ZOUT, NOW_CSS = (G0[k] for k in ('gem', 'ic', 'round_', 'BACK', 'ZIN', 'ZOUT', 'NOW_CSS'))
CW, CH = WW * Z, HH * Z

css, overlays, marks, hide, far = '', '', '', [], ''
names = []
for R in RUNS:
    k = f'{R["ISLK"]}_{R["JK"]}'
    ox, oy = -R['tx'], -R['ty']          # its view's origin in the whole map
    feet = R['COLS_FEET']
    xs = [fx + ox for fx, fy in feet]; ys = [fy + oy for fx, fy in feet]
    box = (min(xs) - 110, min(ys) - 190, max(xs) + 110, max(ys) + 16)
    names.append(f'--t{k}')
    # the area (its view timeline), and the topic's name over its land, always shown
    marks += (f'<div aria-hidden="true" style="position: absolute; left: {box[0]:.0f}px; top: {box[1]:.0f}px; width: {box[2] - box[0]:.0f}px; height: {box[3] - box[1]:.0f}px; '
              f'view-timeline-name: --t{k}; pointer-events: none"></div>')
    sx, sy = R['S0'][0] + ox, R['S0'][1] + oy
    on = R['TL'] > 0
    st = ('background: rgba(255,255,255,0.95); color: #12141C; box-shadow: 0 6px 14px -8px rgba(30,60,90,0.5)' if on
          else 'background: rgba(244,234,211,0.95); color: #5A4630; border: 1.5px dashed #8C6B48')
    cnt = f'<span style="display: inline-flex; align-items: center; gap: 4px; color: #2E1A78">{gem("full", 15)}{R["TL"]}</span>' if on else ''
    marks += (f'<span class="tpill" style="position: absolute; left: {sx:.0f}px; top: {sy + 18:.0f}px; transform: translateX(-50%); display: inline-flex; align-items: center; gap: 8px; '
              f'height: 40px; padding: 0 14px; border-radius: 999px; white-space: nowrap; font-size: 16px; font-weight: 700; {st}">{R["TNAME"]}{cnt}</span>')
    cards = R['cards']
    n_ = 0
    def tag(m):
        global n_
        n_ += 1
        return f'<a class="gpop gt{k} gi{n_ - 1}" href="ItemView.dc.html"'
    import re
    cards = re.sub(r'<a href="ItemView\.dc\.html"', tag, cards)
    overlays += (f'<div style="position: absolute; left: {ox:.0f}px; top: {oy:.0f}px; width: {VW}px; height: {VH}px">'
                 f'<div class="fpaths fp{k}">{R["PATH_SVG"]}</div>{cards}</div>')
    # zoomed out, the topic nearest the middle of the view shows its footpath (the user, 2026-11-17)
    css += f'.zmap[data-lod="far"][data-near="{k}"] :is(.fp{k}, .gt{k}) {{ display: block; }}\n'
    # zoomed out: the topic's name (and count) at its middle, the same size on screen at any zoom
    sdx, sdy = R['SEEDS'][R['JK']]
    far += (f'<div class="flabel" data-k="{k}" style="position: absolute; left: {sdx * Z:.0f}px; top: {sdy * Z:.0f}px"><div class="cz">'
            f'<span style="display: inline-flex; transform: translate(-50%, -50%); align-items: center; gap: 6px; height: 40px; padding: 0 14px; border-radius: 999px; white-space: nowrap; '
            f'font-size: 16px; font-weight: 700; {st}">{R["TNAME"]}{cnt}</span></div></div>')
    css += f'.gt{k} {{ animation-timeline: --t{k}; }}\n'
    hide += [f'.fk{R["ISLK"]}-{R["JK"]}'] + [f'.{t}' for t in R['CUT_IDS']]
import re as _re2
for m_ in _re2.finditer(r'<a class="bn bn-now" href="SubjectTop\.dc\.html" style="position: absolute; top: (-?[\d.]+)px; left: (-?[\d.]+)px; (.*?)</a>', G0['src']):
    by_, bx_, rest_ = float(m_.group(1)), float(m_.group(2)), m_.group(3)
    far += (f'<div class="flabel" style="position: absolute; left: {bx_ * Z:.0f}px; top: {by_ * Z:.0f}px"><div class="cz">'
            f'<a href="SubjectTop.dc.html" style="position: relative; {rest_}</a></div></div>')
css += ''.join(f'.gi{i} {{ animation-range: cover {8 + 5 * i}% cover {26 + 5 * i}%; }}\n' for i in range(6))
css += f'.land :is({", ".join(sorted(set(hide)))}) {{ display: none; }}\n'

# the shapes drawn once: the three gems, a stepping stone
_poly = lambda pts, c, st: f'<path d="M{" L".join(f"{x_} {y_}" for x_, y_ in pts)}Z" fill="{c}" stroke="{st}" stroke-width="1.4" stroke-linejoin="round"></path>'
os.environ['SPRITE'] = '0'
SPRITES = ''.join(f'<g id="gem-{f_ or "none"}">' + G0['big_gem'](f_).split('style="overflow: visible">', 1)[1].rsplit('</svg>', 1)[0] + '</g>' for f_ in ('full', 'half', None))
# stepping stones: three flat, irregular stones (the user, 2026-11-17: the ovals looked like beans), a shadow under
# each, a lighter top, a worn mark
STONES = ['M-13 -2 C-13 -7 -6 -10 1 -9 C8 -9 14 -6 13 0 C12 6 5 9 -2 8 C-9 8 -13 4 -13 -2Z',
          'M-11 -5 C-7 -10 4 -10 10 -6 C14 -3 13 4 8 7 C2 10 -8 9 -12 4 C-14 1 -13 -2 -11 -5Z',
          'M-14 0 C-14 -5 -9 -8 -3 -8 C3 -9 9 -8 12 -4 C15 0 12 6 6 7 C0 9 -9 8 -12 5 C-14 3 -14 2 -14 0Z']
LS, LH, LD = '#2C8247', '#8FD69A', '#24703B'
def _pts(fmt, pts): return ''.join(fmt.format(*p_) for p_ in pts)
DETAILS = {
  'round': ('<g fill="none" stroke="#2C8247" stroke-width="0.45" stroke-linecap="round" opacity="0.8">'
            + _pts('<path d="M{0} {1} q2 -2 4 0"></path>', ((-8, -20), (-3, -24), (3, -22), (-11, -14), (-5, -16), (1, -15), (6, -15), (-2, -10), (-8, -9), (4, -9)))
            + '</g>' + _pts('<circle cx="{0}" cy="{1}" r="{2}" fill="#8FD69A" opacity="0.55"></circle>', ((-6, -24, 1.6), (-2, -26, 1.1), (-10, -17, 1.0), (-4, -19, 0.8), (1, -21, 0.7)))
            + _pts('<circle cx="{0}" cy="{1}" r="0.8" fill="#24703B" opacity="0.6"></circle>', ((8, -12), (4, -9), (10, -16), (2, -12)))
            + '<path d="M-1 -1 V-8 M0.6 -2 V-9" stroke="#6E4422" stroke-width="0.4" stroke-linecap="round" opacity="0.7"></path>'),
  'tall': ('<g fill="none" stroke="#37904B" stroke-width="0.45" stroke-linecap="round" opacity="0.8">'
           + _pts('<path d="M{0} {1} q1.5 -1.5 3 0"></path>', ((-5, -24), (-1, -28), (2, -22), (-4, -16), (1, -13), (3, -18)))
           + '</g><path d="M0 -7 V-26 M0 -14 L3 -18 M0 -19 L-3 -23" stroke="#2F7A40" stroke-width="0.45" opacity="0.6" fill="none"></path>'
           '<circle cx="-3.5" cy="-27" r="1.1" fill="#A8E3AE" opacity="0.6"></circle>'),
  'pine': ('<g stroke="#246B43" stroke-width="0.4" stroke-linecap="round" opacity="0.75">'
           + ''.join('<path d="M%.1f %.1f l%.1f 1.4"></path>' % (x, y, d) for (w, y0) in ((10, -8), (8, -15), (6, -21)) for x, y, d in ((-w * 0.7, y0 - 0.6, -0.9), (-w * 0.35, y0 - 0.4, -0.6), (w * 0.35, y0 - 0.4, 0.6), (w * 0.7, y0 - 0.6, 0.9)))
           + '</g>' + ''.join('<path d="M-%.1f %d H%.1f" stroke="#1F5C39" stroke-width="0.5" opacity="0.45"></path>' % (w * 0.9, y0, w * 0.9) for w, y0 in ((10, -8), (8, -15), (6, -21)))
           + '<circle cx="-2" cy="-27" r="0.8" fill="#B9E8C8" opacity="0.6"></circle>'),
  'palm': ('<g fill="none" stroke="#1E6B3A" stroke-width="0.4" stroke-linecap="round" opacity="0.8">'
           + ''.join('<path d="M4 -27 Q%.1f %.1f %.1f %.1f"></path>' % (4 + 0.5 * l * math.cos(math.radians(a)), -30 + 0.5 * l * math.sin(math.radians(a)), 4 + 0.92 * l * math.cos(math.radians(a)), -21 + 0.92 * l * math.sin(math.radians(a))) for a, l in ((-160, 15), (-120, 14), (-60, 14), (-20, 15), (-90, 11)))
           + '</g><path d="M-1.6 -1 h3 M-1.2 -6 h3.2 M-0.6 -11 h3.3 M0.2 -16 h3.3 M1 -21 h3.2" stroke="#9A6A3A" stroke-width="0.35" opacity="0.7"></path>'
           '<circle cx="2.4" cy="-25.6" r="0.6" fill="#C08A55"></circle><circle cx="5.4" cy="-25.1" r="0.6" fill="#C08A55"></circle>'),
  'bush': (_pts('<circle cx="{0}" cy="{1}" r="0.9" fill="{2}" opacity="0.75"></circle>', ((-5, -6, '#8FD69A'), (0, -9, '#8FD69A'), (5, -7, '#8FD69A'), (7, -3, '#24703B'), (-2, -3, '#24703B'), (3, -2, '#24703B')))
           + '<circle cx="-1" cy="-6" r="0.8" fill="#E35D6A"></circle><circle cx="4.5" cy="-4" r="0.8" fill="#E35D6A"></circle>'),
  'rocks': ('<path d="M-8 -9 l2 3 l-1 3 M-1 -10 l1 4 M8 -5 l1 2" stroke="#7E8794" stroke-width="0.45" fill="none" stroke-linecap="round" opacity="0.8"></path>'
            '<path d="M-11 -1 q3 -3 6 0 M6 -0.5 q2 -2 4 0" fill="#7BB86A" opacity="0.8"></path>'
            + _pts('<circle cx="{0}" cy="{1}" r="0.45" fill="#E8ECF1" opacity="0.8"></circle>', ((-9, -6), (-5, -10), (2, -6), (10, -4)))),
  'cactus': ('<path d="M-1 -2 V-20 M1 -3 V-20" stroke="#2F7F48" stroke-width="0.4" opacity="0.7"></path>'
             '<g stroke="#F4F1E0" stroke-width="0.35" stroke-linecap="round">'
             + _pts('<path d="M{0} {1} l{2} -0.8"></path>', ((-2.6, -6, -1), (2.6, -9, 1), (-2.6, -14, -1), (2.6, -17, 1), (-8.4, -14, -1), (8.4, -11, 1)))
             + '</g><circle cx="0" cy="-23" r="1.2" fill="#F38BA0"></circle><circle cx="0" cy="-23" r="0.45" fill="#FFD66B"></circle>'),
}
SPRITES += ''.join('<g id="d-%s">%s</g>' % (k_, v_) for k_, v_ in DETAILS.items())
SPRITES += ''.join(f'<g id="fstone{i_}"><path d="{d_}" fill="rgba(40,48,24,0.32)" transform="translate(1.5 3)"></path><path d="{d_}" fill="#A99E86"></path>'
                   f'<path d="{d_}" fill="#D4CCB8" transform="translate(-0.6 -1.6) scale(0.92)"></path>'
                   f'<path d="M-6 -4 Q-1 -6 5 -4" stroke="#EAE4D6" stroke-width="1.6" fill="none" stroke-linecap="round"></path></g>' for i_, d_ in enumerate(STONES))
# the zoom measure (the user, 2026-11-17): a scale in the corner, its three levels of detail, a knob at the zoom
ZMIN, ZMAX = 0.16, 1.4
def zpos(z): return (math.log(z) - math.log(ZMIN)) / (math.log(ZMAX) - math.log(ZMIN))
PF, PM = zpos(0.42), zpos(0.75)
body = f'''
<div style="position: absolute; top: 0; left: 0; right: 0; height: {TOP}px; display: flex; align-items: center; justify-content: space-between; padding: 0 24px; background: #DDF1FB; z-index: 3">
  <span style="display: flex; align-items: center; gap: 12px">{round_(BACK, "رجوع")}<span style="display: flex; flex-direction: column; gap: 2px">
    <span style="font-size: 24px; font-weight: 600; color: #12141C">الرياضيات</span>
    <span style="font-size: 13px; color: #5B6072">مرّر لتصل إلى المواضيع، وتظهر معلوماتها حين تصلها</span></span></span>
  <span style="display: flex; gap: 4px; padding: 4px; border-radius: 999px; background: rgba(255,255,255,0.7)"><button type="button" class="zb" aria-label="تقريب" onClick="{{{{ zoomIn }}}}">{ic(ZIN)}</button><button type="button" class="zb" aria-label="إبعاد" onClick="{{{{ zoomOut }}}}">{ic(ZOUT)}</button></span>
</div>
<div class="map zmap" data-lod="near" ref="{{{{ setMap }}}}" dir="ltr" style="position: absolute; left: 0; right: 0; top: {TOP}px; bottom: 0; overflow: auto; background: #2E9BDA">
  <div class="zc" ref="{{{{ setZc }}}}" style="position: relative; zoom: 1; --z: 1; width: {CW:.0f}px; height: {CH:.0f}px; overflow: hidden; timeline-scope: {", ".join(names)}">
    <div class="land" style="position: absolute; left: 0; top: 0; width: {CW:.0f}px; height: {CH:.0f}px">{land}</div>
    {marks}
    {far}
    <svg aria-hidden="true" width="0" height="0" style="position: absolute"><defs>{SPRITES}</defs></svg>
    <div dir="rtl">{overlays}</div>
  </div>
</div>
<div class="zmeter" data-lod="near" aria-hidden="true">
  <div class="ztrack">
    <span class="zband zb-near" style="top: 0; height: {100 * (1 - PM):.1f}%"><i>المعلومات</i></span>
    <span class="zband zb-mid" style="top: {100 * (1 - PM):.1f}%; height: {100 * (PM - PF):.1f}%"><i>المواضيع</i></span>
    <span class="zband zb-far" style="top: {100 * (1 - PF):.1f}%; height: {100 * PF:.1f}%"><i>الجزر</i></span>
    <span class="zknob"></span>
  </div>
  <span class="zval">١٠٠٪</span>
</div>
'''
html = f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>البحّار – الخريطة عند المواضيع</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;600;700&amp;display=swap">
<style>
body{{margin:0}}
{NOW_CSS}
.gpop {{ animation: gpop 1ms linear both; transform-origin: 50% 100%; }}
/* pinch zoom (the user, 2026-11-17): the drawing's detail follows the zoom. far: islands, unit banners, topic names;
   mid: the footpaths and gems come in; near: their cards too */
.zmap {{ touch-action: pan-x pan-y; }}
.cz {{ zoom: calc(1 / var(--z)); }}
.zmap:not([data-lod="far"]) .flabel {{ display: none; }}
.zmap[data-lod="far"] .land .dt {{ display: none; }}
.zmap[data-lod="far"] :is(.fpaths, .gpop) {{ display: none; }}
.zmap[data-lod="far"] .tpill {{ display: none !important; }}
.zmap:is([data-lod="mid"], [data-lod="far"]) .icard {{ visibility: hidden; }}
.zb {{ width: 44px; height: 44px; border: 0; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; background: #FFFFFF; color: #12141C;
  box-shadow: 0 0 0 1px #E6E8EF; cursor: pointer; transition: transform 120ms; }}
.zb:active {{ transform: scale(0.94); }}
/* level of detail below 35% (the user, 2026-11-17: the drawing wasn't good zoomed out): the fine things go (textures,
   grain), the rough edge is dropped; every object stays, at its own size (the user, 2026-11-17), the lines keep their width on screen, gems keep their size */
.zmap[data-detail="low"] .land :is([fill="url(#grassTex)"], [fill="url(#sandTex)"], [fill="url(#cliffTex)"], [filter="url(#grain)"]) {{ display: none; }}
.zmap[data-detail="low"] .land [filter="url(#rough)"] {{ filter: none; }}
.zmap[data-detail="low"] .land [stroke="#D9B47C"] {{ stroke-width: calc(6.8px * 0.35 / var(--z)); }}
.zmap[data-detail="low"] .land [stroke="#8A6536"] {{ stroke-width: calc(9.6px * 0.35 / var(--z)); }}
.zmap[data-detail="low"] .land [stroke="#EEDCB4"] {{ display: none; }}
.zmap[data-detail="low"] .land [stroke-dasharray="58 6 22 5 34 7"] {{ stroke-width: calc(2.6px * 0.35 / var(--z)); stroke-dasharray: none; }}
.zmap[data-detail="low"] .fpaths use {{ transform-box: fill-box; transform-origin: center; scale: calc(0.35 / var(--z)); }}
.zmap[data-detail="low"] .gpop svg[width="74"] {{ zoom: calc(0.35 / var(--z)); }}
.zmeter {{ position: absolute; left: 16px; bottom: 20px; z-index: 4; display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 12px 10px 10px;
  border-radius: 18px; background: rgba(255,255,255,0.92); box-shadow: 0 10px 22px -12px rgba(20,50,80,0.5); font-family: inherit; }}
.ztrack {{ position: relative; width: 8px; height: 150px; margin-right: 84px; border-radius: 999px; background: #E3E8F0; }}
.zband {{ position: absolute; left: 0; width: 8px; border-radius: 999px; }}
.zband i {{ position: absolute; left: 18px; top: 50%; transform: translateY(-50%); font-style: normal; font-size: 13px; font-weight: 600; color: #8A90A2; white-space: nowrap; transition: color 200ms; }}
.zband + .zband {{ border-top: 2px solid #FFFFFF; }}
.zmeter[data-lod="near"] .zb-near, .zmeter[data-lod="mid"] .zb-mid, .zmeter[data-lod="far"] .zb-far {{ background: #8E78FF; }}
.zmeter[data-lod="near"] .zb-near i, .zmeter[data-lod="mid"] .zb-mid i, .zmeter[data-lod="far"] .zb-far i {{ color: #2E1A78; }}
.zknob {{ position: absolute; left: 50%; bottom: calc(var(--zp, 0.9) * 100%); width: 18px; height: 18px; transform: translate(-50%, 50%); border-radius: 999px;
  background: #FFFFFF; box-shadow: 0 0 0 3px #263048, 0 3px 8px rgba(0,0,0,0.25); }}
.zval {{ font-size: 13px; font-weight: 700; color: #12141C; font-variant-numeric: tabular-nums; }}
.zb:focus-visible {{ outline: none; filter: brightness(0.94); }}
@keyframes gpop {{ from {{ opacity: 0; scale: 0.5; }} to {{ opacity: 1; scale: 1; }} }}
.fcard {{ animation: fbob 2.8s ease-in-out infinite; }}
.fshadow {{ animation: fshade 2.8s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }}
@keyframes fbob {{ 0%, 100% {{ transform: translateY(0); }} 50% {{ transform: translateY(-8px); }} }}
@keyframes fshade {{ 0%, 100% {{ transform: scale(1); opacity: 1; }} 50% {{ transform: scale(0.84); opacity: 0.7; }} }}
@media (prefers-reduced-motion: reduce) {{ .fcard, .fshadow {{ animation: none; }} }}
{css}
</style>
</helmet>
<div dir="rtl" style="position: relative; width: {W}px; height: {H}px; overflow: hidden; font-family: 'Readex Pro', system-ui, sans-serif; background: #2E9BDA">
{body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{W},"height":{H}}}}}'>
class Component extends DCLogic {{
  componentDidMount() {{
    this.z = 1;
    const m = this.map || document.querySelector('.zmap');
    this.map = m; this.zc = this.zc || document.querySelector('.zc');
    if (!m || !this.zc) return;
    this.apply();
    // a trackpad pinch (and ctrl + wheel) arrives as a wheel event with ctrlKey
    m.addEventListener('wheel', (e) => {{
      if (!e.ctrlKey) return;
      e.preventDefault();
      const r = m.getBoundingClientRect();
      this.zoomAt(Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
    }}, {{ passive: false }});
    // two fingers on a touch screen
    const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    m.addEventListener('touchstart', (e) => {{ if (e.touches.length === 2) this.pinch = dist(e.touches); }}, {{ passive: true }});
    m.addEventListener('touchmove', (e) => {{
      if (e.touches.length !== 2 || !this.pinch) return;
      e.preventDefault();
      const d = dist(e.touches), r = m.getBoundingClientRect();
      const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left, cy = (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top;
      this.zoomAt(d / this.pinch, cx, cy);
      this.pinch = d;
    }}, {{ passive: false }});
    m.addEventListener('scroll', () => this.nearest(), {{ passive: true }});
    m.addEventListener('touchend', (e) => {{ if (e.touches.length < 2) this.pinch = 0; }});
  }}
  // zoom about a point of the view (it stays under the fingers)
  zoomAt(k, px, py) {{
    const m = this.map, z0 = this.z, z1 = Math.min(1.4, Math.max(0.16, z0 * k));
    if (!m || Math.abs(z1 - z0) < 1e-4) return;
    const sx = (m.scrollLeft + px) / z0 * z1 - px, sy = (m.scrollTop + py) / z0 * z1 - py;
    this.z = z1; this.apply();
    m.scrollLeft = sx; m.scrollTop = sy;
  }}
  // zoomed out: which topic is nearest the middle of the view (its footpath shows)
  nearest() {{
    const m = this.map;
    if (!m || m.dataset.lod !== 'far') return;
    if (!this.tops) this.tops = Array.from(document.querySelectorAll('.flabel[data-k]')).map((el) => ({{ k: el.dataset.k, x: parseFloat(el.style.left), y: parseFloat(el.style.top) }}));
    const cx = (m.scrollLeft + m.clientWidth / 2) / this.z, cy = (m.scrollTop + m.clientHeight / 2) / this.z;
    let best = null, bd = Infinity;
    for (const t of this.tops) {{ const d = (t.x - cx) ** 2 + (t.y - cy) ** 2; if (d < bd) {{ bd = d; best = t.k; }} }}
    if (best && m.dataset.near !== best) m.dataset.near = best;
  }}
  apply() {{
    this.zc.style.zoom = this.z;
    this.zc.style.setProperty('--z', String(this.z));
    const lod = this.z < 0.42 ? 'far' : (this.z < 0.75 ? 'mid' : 'near');
    this.map.dataset.lod = lod;
    this.map.dataset.detail = this.z < 0.35 ? 'low' : 'full';
    this.nearest();
    const mt = this.meter || (this.meter = document.querySelector('.zmeter'));
    if (mt) {{
      mt.dataset.lod = lod;
      mt.style.setProperty('--zp', String((Math.log(this.z) - Math.log(0.16)) / (Math.log(1.4) - Math.log(0.16))));
      const v = mt.querySelector('.zval');
      if (v) v.textContent = Math.round(this.z * 100).toLocaleString('ar-EG') + '٪';
    }}
  }}
  renderVals() {{
    const center = (k) => {{ const m = this.map; if (m) this.zoomAt(k, m.clientWidth / 2, m.clientHeight / 2); }};
    return {{
      setMap: (el) => {{ this.map = el; }},
      setZc: (el) => {{ this.zc = el; }},
      zoomIn: () => center(1.4),
      zoomOut: () => center(1 / 1.4),
    }};
  }}
}}
</script>
</body>
</html>
'''
name = 'SailorMapTopicScrollTablet.dc.html'
open(f'{P}/{name}', 'w').write(html)
print('ok', len(html), CW, CH, sum(len(R['COLS_FEET']) for R in RUNS))
