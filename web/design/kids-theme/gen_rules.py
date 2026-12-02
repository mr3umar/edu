"""Rules board: the map is built from data.
1) An island from its topics: size, regions and trail branches follow the number of topics (2, 4, 7 shown).
2) An archipelago from its sections: islands placed one after another, alternating sides, each sized by its topics (1–5 shown).
Reuses the kit (gen_kit.py) through gen_world4.py's world() helper."""
import json, math, sys, os
ROOT, CLIPF = sys.argv[1], sys.argv[2]
PREVIEW = len(sys.argv) > 3 and sys.argv[3] == 'preview'
here = os.path.dirname(os.path.abspath(__file__))
w4 = open(f'{here}/gen_world4.py').read().split('# ════════════ the world, shared by both zoom levels ════════════')[0]
G = {'__file__': f'{here}/gen_world4.py', '__name__': 'rules'}
exec(w4, G)
world = G['world']

NAMES = ['الكسور', 'الهندسة', 'الجبر', 'الإحصاء', 'الأعداد', 'المساحة', 'الزوايا', 'القياس']
MARKS = ['palm', 'hut', 'well', 'light', 'flower', 'falls', 'rocks', 'peak']
LEVELS = [(2, 1, 0), (1, 2, 0), (0, 2, 1), (1, 1, 1), (0, 1, 2)]

def island_rx(n): return 58 + 12 * n          # size grows with the number of topics
def make_topics(n, rx, seed):
    """Topic seeds spread over the island (golden angle), one region + one trail branch each; the last one not started."""
    out = []
    for i in range(n):
        a = i * 2.39996 + seed
        d = 0.52 * math.sqrt((i + 0.5) / n) * rx
        learned = 0 if (i == n - 1 and n > 2) else 6 + (i * 5) % 12
        out.append((NAMES[i % len(NAMES)], learned, learned + 4 + i, MARKS[i % len(MARKS)], d * math.cos(a), d * math.sin(a) * 0.95,
                    LEVELS[i % len(LEVELS)] if learned else None))
    return out

# ── part 1: one island at 2, 4 and 7 topics ──
W1 = 362
ISL = []
y = 30
for n, sd in ((2, 1.4), (4, 2.6), (7, 0.7)):
    rx = island_rx(n); ry = rx * 1.02
    y += ry * 1.25 + 26
    ISL.append(dict(n=n, cx=181, cy=y, rx=rx, ry=ry, sd=sd, key=f'n{n}', topics=make_topics(n, rx, sd)))
    y += ry * 1.25 + 30
H1 = int(y + 10)
g1 = world(W1, H1, [(i['cx'], i['cy'], i['rx'], i['ry']) for i in ISL])
g1['PORTS'] = {}
labels1 = []
for i in ISL:
    labels1 += [(l, i['n']) for l in g1['draw_island'](i['cx'], i['cy'], i['rx'], i['ry'], i['sd'], i['topics'], i['key'])]
g1['svg'].append('</svg>')
map1 = ''.join(g1['svg'])
gem = g1['gem']

def label_html(x, y, t, faint, gm, lw):
    if gm:
        name_, count_ = t.split(' · ')
        best = 'spark' if gm[0] else ('cut' if gm[1] else 'rough')
        inner = f'{name_}<span style="display: inline-flex; align-items: center; gap: 2px; margin-inline-start: 5px; color: #2E1A78">{gem(best, 10)}{count_}</span>'
    else:
        inner = t
    st = ('color: #4F5468; background: rgba(255,255,255,0.7); border: 1px dashed #B9C9DA' if faint
          else 'color: #12141C; background: rgba(255,255,255,0.88); box-shadow: 0 2px 6px -3px rgba(30,60,90,0.4)')
    return (f'<span style="position: absolute; top: {y + 10:.0f}px; left: {x:.0f}px; transform: translateX(-50%); white-space: nowrap; '
            f'display: inline-flex; align-items: center; font-size: 10.5px; font-weight: 600; line-height: 1; padding: 3px 7px; border-radius: 999px; {st}">{inner}</span>')
tags1 = ''.join(f'<span style="position: absolute; top: {i["cy"] - i["ry"] * 1.2 - 30:.0f}px; left: 50%; transform: translateX(-50%); font-size: 13px; font-weight: 700; color: #FFFFFF; '
                f'background: rgba(18,20,28,0.55); padding: 4px 12px; border-radius: 999px; white-space: nowrap">{i["n"]} مواضيع</span>' for i in ISL)

# ── part 2: archipelagos of 1–5 sections (zoomed-out style), laid out by one rule ──
def layout(radii, gap=10):
    """Each island attaches to the previous one, turning alternately left and right of 'down', so the chain winds."""
    pos = [(0.0, 0.0)]
    for i in range(1, len(radii)):
        ang = math.radians(90 + (48 if i % 2 else -48))
        d = radii[i - 1] + radii[i] + gap
        pos.append((pos[-1][0] + d * math.cos(ang), pos[-1][1] + d * math.sin(ang)))
    xs = [p[0] for p in pos]; ys = [p[1] for p in pos]
    ox, oy = (min(x - r for x, r in zip(xs, radii)) + max(x + r for x, r in zip(xs, radii))) / 2, (min(y - r for y, r in zip(ys, radii)) + max(y + r for y, r in zip(ys, radii))) / 2
    return [(x - ox, y - oy) for x, y in pos]
CASES = [[5], [5, 3], [5, 4, 2], [6, 4, 3, 2], [5, 4, 4, 3, 2]]   # topics per section
CELL_W, CELL_H = 181, 230
W2 = 362; H2 = CELL_H * 3
cells = []
for k, tops in enumerate(CASES):
    radii = [10 + 4.2 * t for t in tops]
    pos = layout(radii)
    col, row = (k % 2, k // 2) if k < 4 else (0.5, 2)
    ccx, ccy = col * CELL_W + CELL_W / 2, row * CELL_H + CELL_H / 2 + 10
    cells.append(dict(k=k, n=len(tops), isl=[(ccx + x, ccy + y, r, 0.6 + 1.7 * i, i == len(tops) - 1 and len(tops) > 2) for i, ((x, y), r) in enumerate(zip(pos, radii))],
                      lab=(ccx, row * CELL_H + 8)))
g2 = world(W2, H2, [(x, y, r * 1.3, r * 1.3) for c in cells for (x, y, r, *_q) in c['isl']])
C = g2['C']; vblob, blob, haloK, shalK, wetK, sandK = (g2[k] for k in ('vblob', 'blob', 'haloK', 'shalK', 'wetK', 'sandK'))
def mini(x, y, r, sd, fogged, key):
    ry = r * 0.92; o = []
    o.append(f'<path d="{vblob(x, y + 3, r, ry, sd, haloK)}" fill="{C["shallow"]}" opacity="0.7" filter="url(#soft)"></path>')
    o.append(f'<path d="{vblob(x, y + 3, r, ry, sd, shalK)}" fill="{C["shallow"]}"></path>')
    o.append(f'<path d="{vblob(x, y + 4, r, ry, sd, wetK)}" fill="{C["wet"]}"></path><path d="{vblob(x, y + 2, r, ry, sd, sandK)}" fill="{C["sand"]}"></path>')
    o.append(f'<path d="{blob(x, y + 6, r, ry, sd, 0.9)}" fill="{C["cliffSh"]}"></path><path d="{blob(x, y + 4, r, ry, sd, 0.9)}" fill="{C["cliff"]}"></path>')
    o.append(f'<path d="{blob(x, y, r, ry, sd, 0.9)}" fill="#7ACB5A"></path>')
    for i in range(int(r * 0.45)):
        a = i * 2.39996 + sd; d = r * 0.68 * math.sqrt((i + 0.5) / (r * 0.45))
        o.append(f'<g transform="translate({x + d * math.cos(a):.1f} {y + d * math.sin(a) * 0.9:.1f})">{g2["tree_round"](0.42) if i % 3 else g2["tree_palm"](0.42)}</g>')
    if fogged:
        o.append(f'<g opacity="0.78" filter="url(#fogBlur)">' + ''.join(f'<circle cx="{x + dx * r:.1f}" cy="{y + dy * r:.1f}" r="{rr * r:.1f}" fill="#FFFFFF"></circle>'
                 for dx, dy, rr in ((-0.4, 0, 0.5), (0.1, -0.25, 0.55), (0.35, 0.15, 0.5), (0, 0.3, 0.5))) + '</g>')
    return ''.join(o)
for c in cells:
    for i, (x, y, r, sd, fogged) in enumerate(c['isl']):
        g2['svg'].append(mini(x, y, r, sd, fogged, f'{c["k"]}{i}'))
    for (x1, y1, r1, *_a), (x2, y2, r2, *_b) in zip(c['isl'], c['isl'][1:]):
        d = math.hypot(x2 - x1, y2 - y1); ux, uy = (x2 - x1) / d, (y2 - y1) / d
        a_, b_ = (x1 + ux * r1 * 0.8, y1 + uy * r1 * 0.75), (x2 - ux * r2 * 0.8, y2 - uy * r2 * 0.75)
        ang = math.degrees(math.atan2(uy, ux))
        g2['svg'].append(''.join(f'<rect x="{a_[0] + (b_[0] - a_[0]) * t / 6 - 1.2:.1f}" y="{a_[1] + (b_[1] - a_[1]) * t / 6 - 3.5:.1f}" width="2.4" height="7" rx="0.6" fill="{C["wood"]}" '
                                 f'transform="rotate({ang:.1f} {a_[0] + (b_[0] - a_[0]) * t / 6:.1f} {a_[1] + (b_[1] - a_[1]) * t / 6:.1f})"></rect>' for t in range(7)))
g2['svg'].append('</svg>')
map2 = ''.join(g2['svg'])
tags2 = ''.join(f'<span style="position: absolute; top: {c["lab"][1]:.0f}px; left: {c["lab"][0]:.0f}px; transform: translateX(-50%); font-size: 12px; font-weight: 700; color: #FFFFFF; '
                f'background: rgba(18,20,28,0.55); padding: 3px 10px; border-radius: 999px; white-space: nowrap">{["وحدة واحدة", "وحدتان", "3 وحدات", "4 وحدات", "5 وحدات"][c["k"]]}</span>' for c in cells)

if PREVIEW:
    for nm, m in (('rules1', map1), ('rules2', map2)):
        open(os.path.join(os.path.dirname(CLIPF), f'{nm}.svg'), 'w').write(m.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ', 1))
    print('previews written'); sys.exit(0)

rule = lambda t, d: f'<div style="display: flex; flex-direction: column; gap: 4px; padding: 0 4px"><h2 style="margin: 0; font-size: 18px; font-weight: 600">{t}</h2><span style="font-size: 13px; line-height: 1.6; color: #4F5468">{d}</span></div>'
body = f'''
  <div style="padding: 20px 14px 0; display: flex; flex-direction: column; gap: 14px">
    <h1 style="margin: 0; font-size: 24px; font-weight: 600; padding: 0 4px">الخريطة تُبنى من البيانات</h1>
    {rule('١ · المواضيع تشكّل الجزيرة', 'حجم الجزيرة ومناطقها وتفرّعات دربها من عدد مواضيع الوحدة: تفرّع واحد لكل موضوع، فإن قلّت المواضيع غابت التفرّعات الزائدة، وإن أُضيف موضوع ظهرت منطقته وتفرّعه.')}
    <div style="position: relative; border-radius: 28px; overflow: hidden; background: {C['sea']}">{map1}{''.join(label_html(*l) for l, n in labels1)}{tags1}</div>
    {rule('٢ · الوحدات تبني الأرخبيل', 'كل وحدة جزيرة تتصل بالسابقة، يميناً ثم يساراً فيتعرّج الأرخبيل، وحجم كل جزيرة من مواضيعها. من جزيرة واحدة إلى بضع جزر، والوحدة التي لم تبدأ يغطيها الضباب.')}
    <div style="position: relative; border-radius: 28px; overflow: hidden; background: {C['sea']}">{map2}{tags2}</div>
  </div>
'''
page = g1['page']
HH = int(H1 + H2 + 420)
html = page('قواعد بناء الخريطة', 'background: #F4F5FB; padding: 0 0 40px; display: flex; flex-direction: column', body, '    return {};', HH)
html = html.replace('__H__', f'min-height: {HH}px').replace('__PH__', str(HH))
P = f'{ROOT}/project'
open(f'{P}/KidsMapRules.dc.html', 'w').write(html)
print('ok', HH)
