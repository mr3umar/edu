"""Sailor («البحّار») home, first pass: the I5 + gems home moved onto the island world.
Top: the child's current section island drawn with the kit (no labels), the plan boat moored, the gem total.
Knowledge map card: a window onto the zoomed-out world (the subjects' archipelagos), opening the world map.
The rest (stars, plans, library, practice, deck) stays as in I5 + gems for now."""
import math, re, sys, os, json
ROOT, CLIPF = sys.argv[1], sys.argv[2]
PREVIEW = len(sys.argv) > 3 and sys.argv[3] == 'preview'
here = os.path.dirname(os.path.abspath(__file__))
# build both world maps without writing files: run gen_world4 up to its output section
w4 = open(f'{here}/gen_world4.py').read().split('if PREVIEW:')[0]
G = {'__file__': f'{here}/gen_world4.py', '__name__': 'sailor'}
_argv = sys.argv; sys.argv = ['x', ROOT, CLIPF, 'preview']
try: exec(w4, G)
finally: sys.argv = _argv
world = G['world']

# ── the top scene: a calm, abstract welcome (sky, sun, horizon islands, layered waves, the child's boat) ──
W, H = 362, 250
g = world(W, H, [])
C = g['C']
sky = ('<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1DA"></stop><stop offset="0.55" stop-color="#E4F1FA"></stop><stop offset="1" stop-color="#CBE9F7"></stop></linearGradient>'
       '<radialGradient id="sunGlow"><stop offset="0" stop-color="#FFE2A6" stop-opacity="0.95"></stop><stop offset="1" stop-color="#FFE2A6" stop-opacity="0"></stop></radialGradient>'
       '<linearGradient id="seaFar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FCFF0"></stop><stop offset="1" stop-color="#4DB4E6"></stop></linearGradient></defs>')
def wave(y, amp, length, col, op=1, phase=0):
    d = f'M-20 {y}'
    x = -20 + phase
    while x < W + 40:
        d += f' q{length / 4:.1f} -{amp} {length / 2:.1f} 0 t{length / 2:.1f} 0'
        x += length
    return f'<path d="{d} V{H + 10} H-20Z" fill="{col}" opacity="{op}"></path>'
scene = (f'<svg aria-hidden="true" width="{W}" height="{H}" viewBox="0 0 {W} {H}" style="display: block">' + sky +
         f'<rect width="{W}" height="{H}" fill="url(#sky)"></rect>'
         f'<circle cx="92" cy="118" r="70" fill="url(#sunGlow)"></circle><circle cx="92" cy="118" r="30" fill="#FFD27A"></circle><circle cx="84" cy="110" r="10" fill="#FFE6AE" opacity="0.8"></circle>'
         # birds
         '<path d="M196 60 q5 -5 10 0 q5 -5 10 0 M232 82 q4 -4 8 0 q4 -4 8 0 M168 92 q3 -3 6 0 q3 -3 6 0" stroke="#7D8AA0" stroke-width="1.6" fill="none" stroke-linecap="round"></path>'
         # horizon sea and far islands, soft and simple
         f'<rect x="0" y="146" width="{W}" height="{H - 146}" fill="url(#seaFar)"></rect>'
         '<path d="M214 148 q14 -16 30 -10 q10 -12 22 -2 q10 0 14 12z" fill="#81C19A"></path><path d="M214 148 h66" stroke="#E8D497" stroke-width="3"></path>'
         '<path d="M292 148 q8 -9 16 -5 q8 -4 12 5z" fill="#98CFAD"></path>'
         '<path d="M18 148 q10 -8 20 -4 q8 -6 14 4z" fill="#A8D6BA"></path>'
         + wave(160, 5, 70, '#5DBDE9', 0.9, 0) + wave(176, 6, 90, '#45ACE0', 1, 20) + wave(198, 7, 110, '#3A9FD8', 1, -30) + wave(222, 8, 130, C['sea'], 1, 10) +
         # no wave crests on the open sea (user, 2026-11-15): only the boat's wake
         # the child's sailboat, rocking on the second wave
         '<g transform="translate(170 150) rotate(-4)"><path d="M18 -6 V30" stroke="#8A5A2B" stroke-width="2.4"></path>'
         '<path d="M21 -3 V27 H44 Q38 10 21 -3z" fill="#8E78FF"></path><path d="M21 -3 V27 H31 Q29 10 21 -3z" fill="#A996FF"></path>'
         '<path d="M15 2 V27 H2 Q6 14 15 2z" fill="#FFFFFF"></path>'
         '<path d="M0 28 H46 L39 40 H8z" fill="#FF8A6B"></path><path d="M24 28 H46 L39 40 H24z" fill="#E86E52"></path>'
         '<path d="M-6 44 q8 -5 16 0 q8 5 16 0 q8 -5 16 0 q8 5 16 0" stroke="#FFFFFF" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.8"></path></g>'
         '</svg>')

# ── the world window: the zoomed-out map, cropped to its first archipelagos ──
world_map = G['map2'].replace('id="', 'id="z').replace('url(#', 'url(#z')
# home's world window: plain sea (no grain, no painted patches, no wave marks)
world_map = re.sub(r'<rect width="362" height="780" fill="[^"]*" filter="url\(#z(grain|blotchDark|blotchLight)\)"[^>]*></rect>', '', world_map)
world_map = re.sub(r'<path d="M[^"]*z" fill="(#FFFFFF|#1A6FA8)" opacity="0\.(45|32)"></path>', '', world_map)
world_map = world_map.replace('viewBox="0 0 362 780"', 'viewBox="0 90 362 400"').replace('width="362" height="780"', 'width="100%" height="auto"', 1)

src = open(f'{here}/KidsMixGems.dc.html').read()
lines = src.split('\n')
# hero: keep the greeting row, replace the sea scene
h0 = next(i for i, l in enumerate(lines) if 'padding: 20px 16px 0; background: linear-gradient(180deg, #ECE7FF 0%, #E3F3FB 60%, #CFEAF8 100%)' in l)
h1 = next(i for i, l in enumerate(lines) if l.startswith('  <div style="display: flex; flex-direction: column; gap: 14px; padding: 0 14px">'))
hero_old = '\n'.join(lines[h0:h1])
greet = re.search(r'<div style="position: relative; display: flex; align-items: center; justify-content: space-between; gap: 12px">.*?</button>\s*</div>', hero_old, re.S).group(0)
gem = g['gem']
hero = f'''  <div style="position: relative; overflow: hidden; background: {C['sea']}">
    {scene}
    <div style="position: absolute; top: 20px; left: 16px; right: 16px">{greet}</div>
    <span style="position: absolute; top: 96px; right: 16px; display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 12px; border-radius: 18px; background: rgba(255,255,255,0.92); font-size: 16px; font-weight: 600; box-shadow: 0 6px 12px -8px rgba(30,60,90,0.5)">{gem('spark', 18)}136</span>
  </div>'''
lines[h0:h1] = hero.split('\n')
src = '\n'.join(lines)
# knowledge map card → the world window
m0 = src.index('<a href="KidsKnowledgeIslands.dc.html" style="position: relative; display: block; height: 290px;')
m1 = src.index('</a>', src.index('لغتي · قريباً', m0)) + len('</a>')
card = f'''<a href="KidsWorldZoomOut.dc.html" aria-label="افتح خريطة عالمك" style="position: relative; display: block; border-radius: 28px; overflow: hidden; text-decoration: none; color: inherit; background: {C['sea']}; box-shadow: 0 0 0 1px #D3E4F1">
      {world_map}
      <span style="position: absolute; bottom: 12px; left: 50%; transform: translateX(-50%); display: inline-flex; align-items: center; gap: 6px; height: 40px; padding: 0 16px; border-radius: 20px; background: #12141C; color: #FFFFFF; font-size: 14px; font-weight: 600; white-space: nowrap">افتح عالمك</span>
    </a>'''
src = src[:m0] + card + src[m1:]
src = src.replace('href="KidsKnowledgeIslands.dc.html"', 'href="KidsWorldZoomOut.dc.html"')
src = src.replace('<title>I5 · مزيج مع الأيقونة – الرئيسية</title>', '<title>البحّار – الرئيسية</title>')
# ── plan strip, redrawn with the kit: Sailor water, a jetty on the starting shore, a kit island as the destination with its
#    chest on the beach, a light dotted route, and the kit boat placed by progress (x from the plan data)
gp = world(334, 84, [])
vblob_, blob_, haloK_, shalK_, wetK_, sandK_ = (gp[k] for k in ('vblob', 'blob', 'haloK', 'shalK', 'wetK', 'sandK'))
ix, iy, ir, isd = 46, 44, 30, 1.9
isl = (f'<path d="{vblob_(ix, iy + 3, ir, ir * 0.82, isd, haloK_)}" fill="{C["shallow"]}" opacity="0.6"></path>'
       f'<path d="{vblob_(ix, iy + 3, ir, ir * 0.82, isd, shalK_)}" fill="{C["shallow"]}"></path>'
       f'<path d="{vblob_(ix, iy + 4, ir, ir * 0.82, isd, wetK_)}" fill="{C["wet"]}"></path>'
       f'<path d="{vblob_(ix, iy + 4, ir, ir * 0.82, isd, wetK_)}" fill="none" stroke="#FFFFFF" stroke-width="1.4" opacity="0.85"></path>'
       f'<path d="{vblob_(ix, iy + 2, ir, ir * 0.82, isd, sandK_)}" fill="{C["sand"]}"></path>'
       f'<path d="{blob_(ix, iy + 6, ir, ir * 0.82, isd, 0.9)}" fill="{C["cliffSh"]}"></path><path d="{blob_(ix, iy + 4, ir, ir * 0.82, isd, 0.9)}" fill="{C["cliff"]}"></path>'
       f'<path d="{blob_(ix, iy, ir, ir * 0.82, isd, 0.9)}" fill="{C["grass"]}"></path>'
       f'<g transform="translate({ix - 12} {iy - 4})">{gp["tree_round"](0.5)}</g><g transform="translate({ix + 2} {iy - 10})">{gp["tree_palm"](0.55)}</g>'
       f'<g transform="translate({ix - 2} {iy + 6})">{gp["tree_pine"](0.45)}</g><g transform="translate({ix + 14} {iy + 2})">{gp["bush"](0.55)}</g>')
CUT_ = 'M6 3h12l4 6-10 12L2 9z'
def g_(x, y, sc, op):
    return f'<g opacity="{{{{p.{op}}}}}" transform="translate({x} {y}) scale({sc})"><path d="{CUT_}" fill="#7C5CF0"></path><path d="M2 9h20M9 3l3 18 3-18" stroke="#FFFFFF" stroke-width="1.2" fill="none" opacity="0.55"></path></g>'
chest = (f'<g transform="translate({ix + 13} {iy + 8}) scale(1.35)"><ellipse cx="7" cy="9.5" rx="9" ry="2.4" fill="#000" opacity="0.15"></ellipse>'
         f'<path d="M0 3 h14 v5 a1.5 1.5 0 0 1 -1.5 1.5 h-11 a1.5 1.5 0 0 1 -1.5 -1.5z" fill="{C["woodSh"]}"></path>'
         + g_(1.5, -3.5, 0.32, 'g1') + g_(5, -5, 0.34, 'g2') + g_(8.5, -3.5, 0.32, 'g3') +
         f'<path d="M0.5 3 L1.5 -2 h11 l1 5z" fill="{C["wood"]}" transform="rotate(-24 0.5 3)"></path><rect x="6" y="4" width="2.4" height="2.4" rx="0.5" fill="#FFC93D"></rect></g>')
jetty = (f'<path d="M334 26 V84 H316 Q306 60 318 26z" fill="{C["sand"]}"></path><path d="M318 26 Q306 60 316 84" stroke="{C["wet"]}" stroke-width="3" fill="none"></path>'
         + f'<rect x="276" y="49" width="44" height="3" fill="{C["woodSh"]}"></rect>'
         + ''.join(f'<rect x="{x}" y="50" width="2.6" height="9" rx="0.8" fill="{C["trunkSh"]}"></rect>' for x in (279, 292, 305))
         + f'<rect x="276" y="40" width="44" height="10" rx="1.5" fill="{C["wood"]}"></rect>'
         + ''.join(f'<path d="M{x} 40.5 V49.5" stroke="{C["woodSh"]}" stroke-width="0.9"></path>' for x in range(281, 318, 5))
         + f'<rect x="276" y="40" width="44" height="2.4" rx="1" fill="{C["woodHi"]}"></rect>'
         + ''.join(f'<rect x="{x}" y="35" width="2.2" height="7" rx="0.8" fill="{C["trunkSh"]}"></rect>' for x in (277, 300)))
route = '<path d="M280 44 C246 30 214 58 180 44 S120 34 84 44" stroke="#FFFFFF" stroke-width="1.8" stroke-dasharray="1 6" stroke-linecap="round" fill="none" opacity="0.9"></path>'
crests = ''.join(f'<path d="M{x} {y} q{w} -{w * 0.9:.1f} {2 * w} 0 q-{w} -{w * 0.5:.1f} -{2 * w} 0z" fill="#FFFFFF" opacity="0.55"></path>' for x, y, w in ((128, 18, 5), (230, 70, 6), (160, 74, 4), (262, 16, 4), (104, 66, 4)))
boat = ('<g transform="translate({{p.bx}} 30)"><ellipse cx="11" cy="17" rx="12" ry="2.6" fill="#0B4F7A" opacity="0.18"></ellipse><path d="M10 -2 V14" stroke="#8A5A2B" stroke-width="1.6"></path>'
        '<path d="M11.5 0 V13 H22 Q19 5 11.5 0z" fill="#8E78FF"></path><path d="M11.5 0 V13 H16 Q15 5 11.5 0z" fill="#A996FF"></path>'
        '<path d="M8.5 3 V13 H2 Q4 7 8.5 3z" fill="#FFFFFF"></path><path d="M0 14 H23 L19.5 19.5 H3.5z" fill="#FF8A6B"></path><path d="M12 14 H23 L19.5 19.5 H12z" fill="#E86E52"></path></g>')
strip_svg = (f'<svg aria-hidden="true" width="100%" height="72" viewBox="0 6 334 72" preserveAspectRatio="xMidYMid slice" style="display: block">'
             f'<defs><linearGradient id="plSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#58BDEB"></stop><stop offset="1" stop-color="{C["sea"]}"></stop></linearGradient></defs>'
             f'<rect width="334" height="84" fill="url(#plSea)"></rect>{crests}{jetty}{route}{isl}{chest}{boat}</svg>')
p0 = src.index('<span style="position: relative; height: 78px; border-radius: 20px; background: #CFEAF8; overflow: hidden">')
p1 = src.index('</span>\n        <span style="display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 4px">', p0) + len('</span>')
src = src[:p0] + f'<span style="display: block; height: 72px; border-radius: 16px; overflow: hidden">{strip_svg}</span>' + src[p1:]
# ── plan cards as full pictures: the whole card is the plan's world in its island's nature, text on white pills ──
NATURES = {
  # strong contrast between natures: water, ground and tree shapes all change
  'forest':   dict(sand='#EFE2C2', grass='#5DB872', grassHi='#7CCB8C', tree='#3E9A5C', treeHi='#62B97A', shape='tri'),  # light, fresh greens (dark didn't fit the page)
  'tropical': dict(sand='#FBE7AE', grass='#9ADB4A', grassHi='#BDEB7A', tree='#6BC23A', treeHi='#95DA5E', shape='round'),
  'desert':   dict(sand='#F6E1A8', grass='#E8C878', grassHi='#F2DA9A', tree='#4E9E55', treeHi='#6DB86B', shape='cactus'),
}
PLAN_SEA = ('#58BDEB', '#2E9BDA'); PLAN_SHALLOW = '#8ADCF0'  # one sea for every nature (user)
_unused = {
}
SHAPES = {'forest': (4.4, 80), 'tropical': (1.1, 90), 'desert': (3.2, 86)}   # each nature its own coastline
KIT_TREES = {'forest': ('tree_pine', 'tree_pine', 'tree_round', 'tree_pine'), 'tropical': ('tree_palm', 'tree_round', 'tree_palm', 'bush'),
             'desert': ('tree_cactus', 'tree_palm', 'tree_cactus', 'rocks')}
def plan_picture(key, nature, progress, gems3):
    """Plan scene: one sea; the destination island enters from the left edge in its nature (own shape, a few kit trees),
    a bigger piece of the starting island bottom-right with its jetty; the route, the boat at its progress, the chest."""
    N = NATURES[nature]; W_, H_ = 330, 150
    gq = world(W_, H_, [])
    bl, bp = gq['blob'], gq['blob_pts']
    isd, iy = SHAPES[nature]
    ix, ir = -4, 94   # more land, less blue (user)
    def edge(cx_, cy_, r_, sd_, t, k):
        rr = 1 + 0.09 * math.cos(2 * t + sd_) + 0.07 * math.cos(3 * t + sd_ * 1.7) + 0.05 * math.sin(5 * t + sd_ * 2.3)
        return (cx_ + r_ * k * rr * math.cos(t), cy_ + r_ * 0.8 * k * rr * math.sin(t))
    def inside(P, poly):
        x, y = P; c_ = False
        for i in range(len(poly)):
            (x1, y1), (x2, y2) = poly[i - 1], poly[i]
            if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c_ = not c_
        return c_
    def piece(name, x, y, sc_):
        return f'<g transform="translate({x:.1f} {y:.1f})">{gq[name](sc_) if name != "rocks" else gq["rocks"](sc_ * 0.9)}</g>'
    def island(cx_, cy_, r_, sd_, ground, hi, sand, kid):
        return (f'<path d="{bl(cx_, cy_ + 4, r_, r_ * 0.8, sd_, 1.18)}" fill="{PLAN_SHALLOW}" opacity="0.75"></path>'
                f'<path d="{bl(cx_, cy_ + 3, r_, r_ * 0.8, sd_, 1.03)}" fill="{sand}"></path>'
                f'<path d="{bl(cx_, cy_, r_, r_ * 0.8, sd_, 0.9)}" fill="{ground}"></path>'
                f'<defs><clipPath id="pg{key}{kid}"><path d="{bl(cx_, cy_, r_, r_ * 0.8, sd_, 0.9)}"></path></clipPath></defs>'
                f'<g clip-path="url(#pg{key}{kid})"><ellipse cx="{cx_ - r_ * 0.15:.1f}" cy="{cy_ - r_ * 0.35:.1f}" rx="{r_ * 0.6:.1f}" ry="{r_ * 0.32:.1f}" fill="{hi}"></ellipse></g>')
    o = [f'<defs><linearGradient id="ps{key}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{PLAN_SEA[0]}"></stop><stop offset="1" stop-color="{PLAN_SEA[1]}"></stop></linearGradient></defs>',
         f'<rect width="{W_}" height="{H_}" fill="url(#ps{key})"></rect>']
    o += [f'<path d="M{x} {y} q{w} -{w * 0.9:.1f} {2 * w} 0 q-{w} -{w * 0.5:.1f} -{2 * w} 0z" fill="#FFFFFF" opacity="0.45"></path>' for x, y, w in ((150, 24, 5), (200, 136, 5), (130, 138, 4), (176, 62, 4))]
    # the starting island: a bigger piece, bottom-right, clear of the text pills
    sx, sy, sr, ssd = 352, 134, 60, 3.0
    o.append(island(sx, sy, sr, ssd, '#8FD06A', '#AEE08A', '#F4D58D', 's'))
    jy = 118
    o.append(f'<rect x="240" y="{jy}" width="66" height="10" rx="2" fill="{C["wood"]}"></rect>' + ''.join(f'<path d="M{x} {jy + 0.5} V{jy + 9.5}" stroke="{C["woodSh"]}" stroke-width="0.9"></path>' for x in range(246, 304, 6))
             + ''.join(f'<rect x="{x}" y="{jy + 9}" width="2.6" height="8" rx="0.8" fill="{C["woodSh"]}"></rect>' for x in (244, 260, 276)))
    o.append(piece('tree_round', 314, 120, 0.7) + piece('bush', 318, 138, 0.7) + piece('tree_palm', 322, 140, 0.68))
    # the destination island: enters from the left edge, its nature, a few kit trees
    o.append(island(ix, iy, ir, isd, N['grass'], N['grassHi'], N['sand'], 'd'))
    grass_poly = bp(ix, iy, ir, ir * 0.8, isd, 0.84)
    spots = [(14, iy - 40), (44, iy - 24), (10, iy + 2), (40, iy + 22), (16, iy + 42), (64, iy - 6)]
    placed = [P for P in spots if inside(P, grass_poly)][:4]
    o += [piece(KIT_TREES[nature][i], x, y, 0.75 + 0.08 * (i % 2)) for i, (x, y) in enumerate(sorted(placed, key=lambda P: P[1]))]
    # the chest on the destination's beach, where the route lands
    cxp, cyp = edge(ix, iy, ir, isd, 0.32, 0.97)
    g1, g2, g3 = gems3
    def gm(x, y, sc_, op): return f'<g opacity="{op}" transform="translate({x} {y}) scale({sc_})"><path d="M6 3h12l4 6-10 12L2 9z" fill="#7C5CF0"></path></g>'
    o.append(f'<g transform="translate({cxp - 14:.1f} {cyp - 6:.1f}) scale(1.4)"><path d="M0 3 h14 v5 a1.5 1.5 0 0 1 -1.5 1.5 h-11 a1.5 1.5 0 0 1 -1.5 -1.5z" fill="{C["woodSh"]}"></path>{gm(1.5, -3.5, 0.32, g1)}{gm(5, -5, 0.34, g2)}{gm(8.5, -3.5, 0.32, g3)}'
             f'<path d="M0.5 3 L1.5 -2 h11 l1 5z" fill="{C["wood"]}" transform="rotate(-24 0.5 3)"></path></g>')
    land = edge(ix, iy, ir, isd, 0.32, 1.1)
    o.append(f'<path d="M238 {jy + 5} C204 {jy - 14} 172 {jy + 12} 140 {jy - 4} S{land[0] + 26:.0f} {land[1] - 6:.0f} {land[0]:.0f} {land[1]:.0f}" stroke="#FFFFFF" stroke-width="1.8" stroke-dasharray="1 6" stroke-linecap="round" fill="none" opacity="0.9"></path>')
    bx_ = 230 - progress * (230 - land[0] - 10)
    o.append(f'<g transform="translate({bx_:.0f} {jy - 16})"><path d="M10 -2 V14" stroke="#8A5A2B" stroke-width="1.6"></path>'
             '<path d="M11.5 0 V13 H22 Q19 5 11.5 0z" fill="#8E78FF"></path><path d="M11.5 0 V13 H16 Q15 5 11.5 0z" fill="#A996FF"></path><path d="M8.5 3 V13 H2 Q4 7 8.5 3z" fill="#FFFFFF"></path>'
             '<path d="M0 14 H23 L19.5 19.5 H3.5z" fill="#FF8A6B"></path><path d="M12 14 H23 L19.5 19.5 H12z" fill="#E86E52"></path></g>')
    return f'<svg aria-hidden="true" width="100%" height="150" viewBox="0 0 {W_} {H_}" preserveAspectRatio="xMidYMid slice" style="display: block; position: absolute; inset: 0">{"".join(o)}</svg>'
PLANS_ = [dict(name='العلوم', status='نلحق بها؟', chipBg='#FFEBD1', chipInk='#8A4100', count='14 من 46', left='بقي 5 أيام', nature='forest', progress=14 / 46, gems=(1, 0.15, 0.15)),
          dict(name='الجغرافيا', status='على المسار', chipBg='#DDF5F1', chipInk='#0B5C54', count='13 من 21', left='بقي 9 أيام', nature='desert', progress=13 / 21, gems=(1, 1, 0.15))]  # desert: warm land breaks up the blue (user)
def plan_card(i, P_):
    pic = plan_picture(f'p{i}', P_['nature'], P_['progress'], P_['gems'])
    return (f'<a href="PlanTrailSimple.dc.html" aria-label="خطة {P_["name"]}: {P_["count"]}، {P_["left"]}، {P_["status"]}" style="position: relative; display: block; height: 150px; border-radius: 24px; overflow: hidden; text-decoration: none; color: #12141C; box-shadow: 0 10px 20px -14px rgba(20,60,90,0.6)">{pic}'
            f'<span style="position: absolute; top: 10px; inset-inline-start: 10px; display: flex; flex-direction: column; align-items: flex-start; gap: 6px">'
            f'<span style="display: inline-flex; align-items: center; gap: 8px; height: 32px; padding-block: 0; padding-inline: 12px 6px; border-radius: 16px; background: rgba(255,255,255,0.94); box-shadow: 0 4px 10px -6px rgba(20,60,90,0.5)">'
            f'<span style="font-size: 16px; font-weight: 600">{P_["name"]}</span><span style="font-size: 11.5px; font-weight: 600; color: {P_["chipInk"]}; background: {P_["chipBg"]}; padding: 3px 8px; border-radius: 999px">{P_["status"]}</span></span>'
            f'<span style="display: inline-flex; align-items: center; gap: 6px; height: 26px; padding-block: 0; padding-inline: 10px; border-radius: 13px; background: rgba(255,255,255,0.9); font-size: 12px; color: #3B4256">{gem("cut", 13)}{P_["count"]} · {P_["left"]}</span></span></a>')
q0 = src.index('<sc-for list="{{plans}}" as="p"')
q1 = src.index('</sc-for>', q0) + len('</sc-for>')
src = src[:q0] + ''.join(plan_card(i, P_) for i, P_ in enumerate(PLANS_)) + src[q1:]
# ── spacing (review): 4px grid, 16 side margins, ~24 between sections (user: 32 felt too loose), 12 header→content, 36 headers (links keep 44 taps), 16 card padding ──
SPACING = [
    ('padding: 0 0 132px; display: flex; flex-direction: column; gap: 14px', 'padding: 0 0 132px; display: flex; flex-direction: column; gap: 0'),
    ('display: flex; flex-direction: column; gap: 14px; padding: 0 14px">', 'display: flex; flex-direction: column; gap: 12px; padding: 16px 16px 0">'),
    ('display: flex; align-items: center; justify-content: space-between; padding: 10px 4px 0', 'display: flex; align-items: center; justify-content: space-between; min-height: 36px; margin-top: 8px; padding: 0 4px'),
    ('gap: 14px; margin: 0 -14px; padding: 6px 18px 10px', 'gap: 14px; margin: -2px -16px 0; padding: 14px 16px 4px'),
    ('border-radius: 28px; padding: 18px; display: flex; flex-direction: column; gap: 16px', 'border-radius: 28px; padding: 16px; display: flex; flex-direction: column; gap: 14px'),
    ('border-radius: 28px; padding: 18px 14px;', 'border-radius: 28px; padding: 16px;'),
]
SPACING.append(('min-height: 2280px', 'min-height: 2360px')); SPACING.append(('"height":2280', '"height":2360'))
for a_, b_ in SPACING:
    assert a_ in src, a_[:60]
    src = src.replace(a_, b_)
# boat x from progress: start at the jetty (x 278), end at the island (x 88)
src = src.replace("bx: '96px', by: '18px'", "bx: 221").replace("bx: '182px', by: '20px'", "bx: 157")

# library covers: the kit's subject colours (sea, grass, coral, sun), bright, from the world's own palette
for old, new in (("#5B3DD6", C['subjSea']), ("#0E8C7F", C['subjGrass']), ("#3567C4", C['subjCoral']), ("#B0457F", C['subjSun'])):
    src = src.replace(f"cover: '{old}'", f"cover: '{new}'")
# bright covers take dark ink titles (7:1 and above)
src = src.replace("background: {{b.cover}}; color: #FFFFFF;", "background: {{b.cover}}; color: #12141C;")
if PREVIEW:
    for i, P_ in enumerate(PLANS_):
        open(os.path.join(os.path.dirname(CLIPF), f'plancard{i}.svg'), 'w').write(plan_picture(f'p{i}', P_['nature'], P_['progress'], P_['gems']).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ', 1).replace('width="100%"', 'width="330"').replace('; position: absolute; inset: 0', ''))
    pv = strip_svg.replace('{{p.bx}}', '221').replace('{{p.g1}}', '1').replace('{{p.g2}}', '0.15').replace('{{p.g3}}', '0.15').replace('width="100%"', 'width="334"')
    open(os.path.join(os.path.dirname(CLIPF), 'plan_new.svg'), 'w').write(pv.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ', 1))
    open(os.path.join(os.path.dirname(CLIPF), 'sailor_scene.svg'), 'w').write(scene.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ', 1))
    print('preview written'); sys.exit(0)
P = f'{ROOT}/project'
open(f'{P}/SailorHome.dc.html', 'w').write(src)
print('ok')
