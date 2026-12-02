"""Code-drawn island kit, one consistent style (option 3): flat vector, no outlines, three tones per surface
(base, shade down-right, highlight up-left), light from the top left. Style frame = the maths island fully dressed,
plus a kit sheet of every piece. AI only on the deck; the icon has no word."""
import json, math, sys, os
ROOT, CLIPF = sys.argv[1], sys.argv[2]
PREVIEW = len(sys.argv) > 3 and sys.argv[3] == 'preview'
here = os.path.dirname(os.path.abspath(__file__))
src = open(f'{here}/gen_world.py').read().split('# ── the world ──')[0]
g = {'__file__': f'{here}/gen_world.py', '__name__': 'helpers'}
sys.argv = ['x', ROOT, CLIPF]
exec(src, g)
blob, blob_pts, smooth, voronoi, gem, sgem, mix, fog, DECK, page = (g[k] for k in 'blob blob_pts smooth voronoi gem sgem mix fog DECK page'.split())

# ── palette (one set of rules for every piece) ──
C = dict(
  sea='#2E9BDA', sea2='#2589C7', shallow='#6FD8E6', foam='#FFFFFF',
  sand='#F4D58D', sandHi='#FBE7B5', sandSh='#E2B96B', wet='#D9AE62',
  cliff='#A47B55', cliffSh='#7E5B3D', cliffHi='#BF946A', crack='#6E4F35',
  grass='#7ACB5A', grassSh='#5DB048', grassHi='#9DDB78',
  leaf='#3FA35A', leafSh='#2C8247', leafHi='#69C77A',
  pine='#2F8A57', pineSh='#236B44', pineHi='#47A86C',
  palm='#38A85C', palmSh='#27864A', trunk='#9A6638', trunkSh='#7A4E29',
  rock='#A7B0BC', rockSh='#7F8A99', rockHi='#C9D0D8',
  wood='#C98F55', woodSh='#A06D3C', woodHi='#E0AC70', rope='#6B4A2B',
  roofR='#F07A5A', roofRSh='#C95C42', wall='#FFF3DC', wallSh='#E8D6B5',
  water='#5CC3EE', waterHi='#B5E8FA',
  flower1='#FF8FB1', flower2='#FFC93D', flower3='#FFFFFF',
  # subject colours (covers, subject chips): taken from the world itself, dark ink titles on them
  subjSea='#5CC3EE', subjGrass='#7ACB5A', subjCoral='#F07A5A', subjSun='#FFC93D',
)

# ── pieces (foot at 0,0) ──
def tree_round(s=1.0):
    return (f'<g transform="scale({s})"><ellipse cx="2" cy="1" rx="11" ry="3.5" fill="#000" opacity="0.12"></ellipse>'
            f'<path d="M-2 0 L-1.5 -10 L1.5 -10 L2 0z" fill="{C["trunk"]}"></path><path d="M0.5 0 L1 -10 L1.5 -10 L2 0z" fill="{C["trunkSh"]}"></path>'
            f'<circle cx="0" cy="-18" r="11" fill="{C["leaf"]}"></circle><circle cx="-7" cy="-13" r="7" fill="{C["leaf"]}"></circle><circle cx="7" cy="-13" r="7.5" fill="{C["leaf"]}"></circle>'
            f'<path d="M11 -18 A11 11 0 0 1 3 -7.5 A7.5 7.5 0 0 0 14 -12z" fill="{C["leafSh"]}"></path><path d="M-0.5 -7 A7.5 7.5 0 0 0 14.4 -13 A7.5 7.5 0 0 1 2 -7z" fill="{C["leafSh"]}"></path>'
            f'<circle cx="-4" cy="-22" r="4.5" fill="{C["leafHi"]}"></circle><circle cx="-9" cy="-15" r="2.5" fill="{C["leafHi"]}"></circle>'
            f'<path d="M-2 -13 q1.5 -1.5 3 0 M4 -19 q1.5 -1.5 3 0 M-8 -10 q1.2 -1.2 2.4 0" stroke="{C["leafSh"]}" stroke-width="1.1" fill="none" stroke-linecap="round"></path>'
            f'<circle cx="2" cy="-24" r="1" fill="#FFFFFF" opacity="0.5"></circle></g>')
def tree_tall(s=1.0):
    return (f'<g transform="scale({s})"><ellipse cx="2" cy="1" rx="8" ry="3" fill="#000" opacity="0.12"></ellipse>'
            f'<rect x="-1.5" y="-7" width="3" height="7" fill="{C["trunk"]}"></rect>'
            f'<ellipse cx="0" cy="-19" rx="8" ry="13" fill="#4FAE5E"></ellipse><path d="M8 -19 A8 13 0 0 1 0 -6 A9 12 0 0 0 5 -24z" fill="#37904B"></path>'
            f'<ellipse cx="-3" cy="-24" rx="3" ry="5" fill="#7ACF85"></ellipse></g>')
def tree_pine(s=1.0):
    t = ''
    for i, (w, y) in enumerate(((10, -8), (8, -15), (6, -21))):
        t += (f'<path d="M0 {y - 10} L{w} {y} H-{w}z" fill="{C["pine"]}"></path><path d="M0 {y - 10} L{w} {y} H0z" fill="{C["pineSh"]}"></path>'
              f'<path d="M0 {y - 10} L-{w * 0.45:.1f} {y - 5.5} L-{w * 0.2:.1f} {y - 5}z" fill="{C["pineHi"]}"></path>')
    return f'<g transform="scale({s})"><ellipse cx="2" cy="1" rx="9" ry="3" fill="#000" opacity="0.12"></ellipse><rect x="-1.5" y="-5" width="3" height="5" fill="{C["trunk"]}"></rect>{t}</g>'
def tree_palm(s=1.0, flip=False):
    tr = ' scale(-1 1)' if flip else ''
    seg = ''.join(f'<path d="M{-1.6 + i * 0.5:.1f} {-3 - i * 5} h3.4" stroke="{C["trunkSh"]}" stroke-width="1.2"></path>' for i in range(5))
    fr = ''
    for a, l, c in ((-160, 15, C['palmSh']), (-120, 14, C['palm']), (-60, 14, C['palm']), (-20, 15, C['palmSh']), (-90, 11, C['palm'])):
        r = math.radians(a); ex, ey = 4 + l * math.cos(r), -27 + l * math.sin(r) + 6
        mx, my = 4 + l * 0.5 * math.cos(r), -27 + l * 0.5 * math.sin(r) - 3
        fr += f'<path d="M4 -27 Q{mx:.1f} {my - 3:.1f} {ex:.1f} {ey:.1f} Q{mx + 1:.1f} {my + 2:.1f} 4 -26z" fill="{c}"></path>'
    return (f'<g transform="scale({s}){tr}"><ellipse cx="3" cy="1" rx="9" ry="3" fill="#000" opacity="0.12"></ellipse>'
            f'<path d="M-2 0 C-2 -10 0 -20 3 -27 L6 -27 C3 -20 2 -10 2 0z" fill="{C["trunk"]}"></path>{seg}{fr}'
            f'<circle cx="3" cy="-25" r="1.8" fill="#8A5A2B"></circle><circle cx="6" cy="-24.5" r="1.8" fill="#8A5A2B"></circle></g>')
def bush(s=1.0):
    return (f'<g transform="scale({s})"><ellipse cx="1" cy="1" rx="9" ry="2.5" fill="#000" opacity="0.1"></ellipse><circle cx="-4" cy="-4" r="5" fill="{C["leaf"]}"></circle><circle cx="4" cy="-5" r="6" fill="{C["leaf"]}"></circle>'
            f'<path d="M10 -5 A6 6 0 0 1 2 0.5 H8z" fill="{C["leafSh"]}"></path><circle cx="2" cy="-8" r="2.4" fill="{C["leafHi"]}"></circle><circle cx="-6" cy="-6" r="1.6" fill="{C["leafHi"]}"></circle></g>')
def rocks(s=1.0):
    return (f'<g transform="scale({s})"><ellipse cx="2" cy="1" rx="12" ry="3" fill="#000" opacity="0.12"></ellipse>'
            f'<path d="M-12 0 L-10 -9 L-3 -13 L4 -8 L5 0z" fill="{C["rock"]}"></path><path d="M-3 -13 L4 -8 L5 0 L-1 0 L-2 -7z" fill="{C["rockSh"]}"></path><path d="M-10 -9 L-3 -13 L-5 -8z" fill="{C["rockHi"]}"></path>'
            f'<path d="M3 0 L5 -6 L10 -7 L13 0z" fill="{C["rock"]}"></path><path d="M10 -7 L13 0 H9z" fill="{C["rockSh"]}"></path>'
            f'<circle cx="-7" cy="-5" r="0.9" fill="{C["rockSh"]}"></circle><circle cx="-4" cy="-3" r="0.7" fill="{C["rockSh"]}"></circle><circle cx="7" cy="-3" r="0.7" fill="{C["rockSh"]}"></circle></g>')
def flowers(s=1.0):
    d = ''.join(f'<circle cx="{x}" cy="{y}" r="1.8" fill="{c}"></circle>' for x, y, c in ((-6, -2, C['flower1']), (-1, -4, C['flower2']), (4, -1, C['flower3']), (7, -4, C['flower1']), (1, 0, C['flower3'])))
    return f'<g transform="scale({s})">{d}</g>'
def tuft(col):
    return f'<path d="M-4 0 l1.5 -4 l1.5 4 l1.5 -5 l1.5 5 l1.5 -3.5 l1 3.5" stroke="{col}" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round"></path>'

# landmarks, same rules, a bit bigger
def lm_lighthouse():
    return (f'<ellipse cx="3" cy="1" rx="12" ry="3.5" fill="#000" opacity="0.14"></ellipse><path d="M-8 0 L-6 -30 H6 L8 0z" fill="{C["wall"]}"></path><path d="M0 0 V-30 H6 L8 0z" fill="{C["wallSh"]}"></path>'
            f'<path d="M-7.4 -8 H7.4 L7.1 -14 H-7.1z M-6.6 -20 H6.6 L6.3 -25 H-6.3z" fill="{C["roofR"]}"></path><path d="M0 -8 H7.4 L7.1 -14 H0z M0 -20 H6.6 L6.3 -25 H0z" fill="{C["roofRSh"]}"></path>'
            f'<rect x="-7" y="-36" width="14" height="6" rx="1.5" fill="#FFE08A"></rect><path d="M-8 -36 L0 -44 L8 -36z" fill="{C["roofR"]}"></path><path d="M0 -44 L8 -36 H0z" fill="{C["roofRSh"]}"></path>')
def lm_hut():
    return (f'<ellipse cx="3" cy="1" rx="15" ry="4" fill="#000" opacity="0.14"></ellipse><path d="M-12 0 V-12 H12 V0z" fill="{C["wood"]}"></path><path d="M3 0 V-12 H12 V0z" fill="{C["woodSh"]}"></path>'
            f'<path d="M-15 -11 L0 -26 L15 -11z" fill="{C["sandSh"]}"></path><path d="M0 -26 L15 -11 H0z" fill="{C["wet"]}"></path><path d="M-15 -11 L0 -26 L-6 -15z" fill="{C["sandHi"]}"></path>'
            f'<rect x="-4" y="-8" width="6" height="8" rx="1" fill="{C["trunkSh"]}"></rect>')
def lm_peak():
    # rocky, not metal: warm stone, many small facets, cracks, ledges, jagged snow, boulders and grass at the foot
    R1, R2, R3, R4, R5 = '#B39E86', '#9C8670', '#836E5B', '#6A5848', '#C9B79F'
    o = f'<ellipse cx="2" cy="1" rx="26" ry="4.5" fill="#000" opacity="0.14"></ellipse>'
    # back peak (right)
    o += f'<path d="M-2 0 L9 -24 L13 -30 L17 -26 L22 -16 L28 0z" fill="{R2}"></path>'
    o += f'<path d="M13 -30 L17 -26 L22 -16 L28 0 H16 L15 -14z" fill="{R4}"></path>'
    o += f'<path d="M9 -24 L13 -30 L12 -18 L6 -10z" fill="{R1}"></path>'
    # front peak (left), faceted
    o += f'<path d="M-24 0 L-15 -18 L-11 -24 L-6 -36 L-1 -30 L3 -22 L7 -12 L12 0z" fill="{R2}"></path>'
    o += f'<path d="M-6 -36 L-1 -30 L3 -22 L7 -12 L12 0 H0 L-2 -14 L-4 -26z" fill="{R3}"></path>'
    o += f'<path d="M-2 -14 L0 0 H6 L4 -8z" fill="{R4}"></path>'
    o += f'<path d="M-15 -18 L-11 -24 L-6 -36 L-9 -22 L-14 -12z" fill="{R1}"></path>'
    o += f'<path d="M-24 0 L-15 -18 L-14 -12 L-18 -4z" fill="{R5}"></path>'
    o += f'<path d="M-9 -22 L-4 -26 L-6 -14 L-11 -8z" fill="{R1}" opacity="0.8"></path>'
    # ridges, cracks and ledges
    o += (f'<path d="M-6 -36 L-4 -26 L-2 -14 L0 0 M13 -30 L15 -14 L16 0 M-15 -18 L-14 -12 L-18 -4" stroke="{R4}" stroke-width="0.9" fill="none" stroke-linejoin="round"></path>'
          f'<path d="M-12 -16 l2 4 l-1 4 l2 3 M19 -12 l-1 4 l2 3" stroke="{R4}" stroke-width="0.9" fill="none" stroke-linecap="round" stroke-linejoin="round"></path>')
    o += ''.join(f'<circle cx="{x}" cy="{y}" r="0.7" fill="{R4}"></circle>' for x, y in ((-16, -12), (-12, -7), (-7, -10), (2, -10), (9, -4), (20, -10), (24, -3), (-21, -2)))
    # jagged snow caps
    o += f'<path d="M-6 -36 L-1 -30 L-2 -27 L-4 -29 L-5 -25 L-7 -28 L-9 -26 L-8 -31z" fill="#FFFFFF"></path>'
    o += f'<path d="M-6 -36 L-1 -30 L-2 -27 L-4 -29z" fill="#DCE6EE"></path>'
    o += f'<path d="M13 -30 L17 -26 L16 -24 L14 -26 L12 -23 L11 -26z" fill="#FFFFFF"></path>'
    # boulders and grass at the foot
    o += (f'<path d="M-27 1 Q-27 -5 -22 -5 Q-18 -5 -18 1z" fill="{R2}"></path><path d="M-22 -5 Q-18 -5 -18 1 H-21z" fill="{R4}"></path>'
          f'<path d="M24 1 Q24 -4 28 -4 Q32 -4 32 1z" fill="{R2}"></path><path d="M28 -4 Q32 -4 32 1 H29z" fill="{R4}"></path>'
          f'<path d="M-14 1 q3 -4 6 0 M8 1 q3 -3 6 0 M-2 1 q2 -3 4 0" fill="#5DB048"></path>')
    return o
def lm_well():
    return (f'<ellipse cx="2" cy="1" rx="12" ry="3.5" fill="#000" opacity="0.12"></ellipse><rect x="-9" y="-10" width="18" height="10" rx="3" fill="{C["rock"]}"></rect><rect x="1" y="-10" width="8" height="10" rx="2" fill="{C["rockSh"]}"></rect>'
            f'<ellipse cx="0" cy="-10" rx="9" ry="3" fill="{C["water"]}"></ellipse><path d="M-8 -10 V-20 M8 -10 V-20" stroke="{C["trunkSh"]}" stroke-width="2"></path>'
            f'<path d="M-11 -19 L0 -27 L11 -19z" fill="{C["roofR"]}"></path><path d="M0 -27 L11 -19 H0z" fill="{C["roofRSh"]}"></path>')
def lm_windmill():
    return (f'<ellipse cx="2" cy="1" rx="12" ry="3.5" fill="#000" opacity="0.12"></ellipse><path d="M-7 0 L-5 -24 H5 L7 0z" fill="{C["wall"]}"></path><path d="M0 0 V-24 H5 L7 0z" fill="{C["wallSh"]}"></path>'
            f'<path d="M-6 -24 L0 -31 L6 -24z" fill="{C["roofR"]}"></path><g transform="translate(0 -26)"><path d="M0 0 L-3 -15 L3 -15z M0 0 L15 -3 L15 3z M0 0 L3 15 L-3 15z M0 0 L-15 3 L-15 -3z" fill="{C["wood"]}" transform="rotate(20)"></path><circle r="2" fill="{C["trunkSh"]}"></circle></g>')
def lm_waterfall():  # on a little ridge, with a pool
    return (f'<path d="M-18 0 L-12 -24 L12 -26 L18 0z" fill="{C["cliff"]}"></path><path d="M4 -26 L12 -26 L18 0 H6z" fill="{C["cliffSh"]}"></path>'
            f'<path d="M-4 -25 H4 L5 0 H-5z" fill="{C["water"]}"></path><path d="M-1.5 -24 V-2 M2 -20 V-4" stroke="{C["waterHi"]}" stroke-width="1.5"></path>'
            f'<ellipse cx="0" cy="1" rx="11" ry="4" fill="{C["water"]}"></ellipse><ellipse cx="-2" cy="0" rx="5" ry="1.5" fill="{C["waterHi"]}"></ellipse>')
LM = {'palm': lambda: tree_palm(1.25) + f'<g transform="translate(10 2)">{tree_palm(0.9, True)}</g>', 'peak': lm_peak, 'hut': lm_hut,
      'light': lm_lighthouse, 'flower': lambda: lm_windmill(), 'rocks': lambda: rocks(1.4), 'well': lm_well, 'falls': lm_waterfall}

# ── island, layered ──
def vpts(cx, cy, rx, ry, seed, kfun, n=40):
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        r = 1 + 0.09 * math.cos(2 * t + seed) + 0.07 * math.cos(3 * t + seed * 1.7) + 0.05 * math.sin(5 * t + seed * 2.3)
        k = kfun(t)
        pts.append((cx + rx * k * r * math.cos(t), cy + ry * k * r * math.sin(t)))
    return pts
def vblob(cx, cy, rx, ry, seed, kfun): return smooth(vpts(cx, cy, rx, ry, seed, kfun))
bump = lambda t: 0.5 + 0.5 * math.sin(2 * t + 2.6)
sandK = lambda t: 0.93 + 0.17 * bump(t) ** 1.6
wetK = lambda t: sandK(t) + 0.025
shalK = lambda t: sandK(t) + 0.1 + 0.08 * (0.5 + 0.5 * math.sin(3 * t + 2))
haloK = lambda t: shalK(t) + 0.12
def island(cx, cy, rx, ry, sd, key):
    o = []
    soft = 'filter="url(#soft)"'
    o.append(f'<path d="{vblob(cx, cy + 10, rx, ry, sd, haloK)}" fill="{C["shallow"]}" opacity="0.7" {soft}></path>')
    o.append(f'<path d="{vblob(cx, cy + 10, rx, ry, sd, shalK)}" fill="{C["shallow"]}"></path>')
    o.append(f'<path d="{vblob(cx, cy + 10, rx, ry, sd, lambda t: shalK(t) - 0.04)}" fill="#8EE3EE" opacity="0.6"></path>')
    sp = ''
    for i, (x, y) in enumerate(vpts(cx, cy + 11, rx, ry, sd, wetK, 26)):
        if i % 4: continue
        sp += (f'<g transform="translate({x:.1f} {y:.1f})" fill="#FFFFFF"><circle cx="-4" cy="-3" r="1.5"></circle><circle cx="1" cy="-6" r="1.9"></circle>'
               f'<circle cx="5" cy="-2" r="1.3"></circle><circle cx="-1" cy="1" r="2.4"></circle></g>')
    o.append(f'<path d="{vblob(cx, cy + 11, rx, ry, sd, wetK)}" fill="{C["wet"]}"></path>')
    o.append(f'<path d="{vblob(cx, cy + 11, rx, ry, sd, wetK)}" fill="none" stroke="{C["foam"]}" stroke-width="2.6" stroke-dasharray="58 6 22 5 34 7" stroke-linecap="round" opacity="0.9"></path>')
    o.append(f'<path d="{vblob(cx, cy + 8, rx, ry, sd, sandK)}" fill="{C["sand"]}"></path>')
    o.append(f'<path d="{blob(cx - 6, cy + 2, rx, ry, sd, 0.98)}" fill="{C["sandHi"]}" opacity="0.6"></path>')
    o.append(f'<defs><clipPath id="sand{key}"><path d="{vblob(cx, cy + 8, rx, ry, sd, sandK)}"></path></clipPath>'
             f'<clipPath id="cliff{key}"><path d="{blob(cx, cy + 22, rx, ry, sd, 0.9)}"></path></clipPath></defs>')
    o.append(f'<g clip-path="url(#sand{key})"><rect x="{cx - rx * 1.3:.0f}" y="{cy - ry * 1.3:.0f}" width="{rx * 2.6:.0f}" height="{ry * 2.7:.0f}" fill="url(#sandTex)" opacity="0.55"></rect>'
             f'<rect x="{cx - rx * 1.3:.0f}" y="{cy - ry * 1.3:.0f}" width="{rx * 2.6:.0f}" height="{ry * 2.7:.0f}" fill="#8A5A20" filter="url(#grain)" opacity="0.15"></rect></g>')
    # ripples on the wet sand, along the lower shore
    rip = ''.join(f'M{x - 6:.1f} {y + 4:.1f} q6 -3 12 0' for i, (x, y) in enumerate(vpts(cx, cy + 8, rx, ry, sd, sandK, 40)) if y > cy and i % 3 == 0 and sandK(2 * math.pi * i / 40) > 1.0)
    o.append(f'<path d="{rip}" stroke="#FFFFFF" stroke-width="1.2" fill="none" stroke-linecap="round" opacity="0.45"></path>')
    # cliff band: the grass top's outline dropped 14, rock face with cracks, darker at the foot
    top = blob(cx, cy, rx, ry, sd, 0.9)
    # one continuous cliff along the lower edge (tallest at the bottom, tapering at the sides), the beach at its foot
    o.append(f'<path d="{blob(cx, cy + 22, rx, ry, sd, 0.9)}" fill="{C["cliffSh"]}"></path>')
    o.append(f'<path d="{blob(cx, cy + 14, rx, ry, sd, 0.9)}" fill="{C["cliff"]}"></path>')
    pts = blob_pts(cx, cy, rx, ry, sd, 0.9)
    cracks = ''
    for i, (x, y) in enumerate(pts):
        if y > cy - ry * 0.1 and i % 2 == 0:  # the lower half shows its face
            cracks += f'M{x:.1f} {y + 4:.1f} l{(i % 3) - 1} {9 + (i % 5)}'
    o.append(f'<g clip-path="url(#cliff{key})"><rect x="{cx - rx:.0f}" y="{cy - ry:.0f}" width="{rx * 2:.0f}" height="{ry * 2.4:.0f}" fill="url(#cliffTex)"></rect>'
             f'<rect x="{cx - rx:.0f}" y="{cy - ry:.0f}" width="{rx * 2:.0f}" height="{ry * 2.4:.0f}" fill="#3A2412" filter="url(#grain)" opacity="0.4"></rect></g>')
    o.append(f'<path d="{cracks}" stroke="{C["crack"]}" stroke-width="1.6" stroke-linecap="round" fill="none"></path>')
    # darker moss and boulders at the cliff foot
    foot = ''.join(f'<ellipse cx="{x:.1f}" cy="{y + 21:.1f}" rx="{3 + i % 3}" ry="2.2" fill="{C["rockSh"]}"></ellipse>' for i, (x, y) in enumerate(pts) if y > cy + ry * 0.35 and i % 3 == 1)
    o.append(foot)
    return o, top

# ── nature (set per island by the world generators) ──
def tree_cactus(s=1.0):
    return (f'<g transform="scale({s})"><ellipse cx="1" cy="1" rx="8" ry="2.5" fill="#000" opacity="0.12"></ellipse>'
            f'<path d="M0 0 V-22 M0 -11 H-7 V-17 M0 -8 H7 V-14" stroke="#3E9E5E" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>'
            f'<path d="M1.5 -2 V-21" stroke="#2F7F48" stroke-width="2" stroke-linecap="round"></path></g>')
RAMP = ('#CDEFB0', '#3F9A3A'); FOG_GROUND = '#BCD6A8'; PORTS = {}; LABEL_ROOM = True
def TREE_PICK(kind, sc, h):
    if kind < 4: return tree_round(sc)
    if kind < 6: return tree_tall(sc)
    if kind < 8: return tree_palm(sc * 0.9, h % 2 == 0)
    if kind < 9: return tree_pine(sc)
    if kind < 10: return bush(sc)
    if kind < 11: return flowers()
    return tuft(C['grassSh'])
# ── the style frame ──
TOPICS = [('الكسور', 18, 20, 'palm', -62, -56, (2, 1, 0)), ('الهندسة', 22, 24, 'peak', 34, -60, (2, 1, 0)), ('الجبر', 14, 22, 'hut', -70, 36, (1, 1, 1)),
          ('الإحصاء', 12, 18, 'light', 72, 26, (0, 2, 1)), ('الأعداد', 10, 16, 'flower', -4, 92, (0, 1, 2)), ('الاحتمالات', 0, 14, 'rocks', 18, -8, None)]
W, H = 362, 790
cx, cy, rx, ry, sd = 181, 262, 128, 140, 0.7
svg = [f'<svg aria-hidden="true" width="{W}" height="{H}" viewBox="0 0 {W} {H}" style="display: block">',
       '<defs><filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="8"></feGaussianBlur></filter>'
       '<filter id="fogBlur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.2"></feGaussianBlur></filter>'
       f'<filter id="rough" filterUnits="userSpaceOnUse" x="0" y="0" width="{W}" height="{H}"><feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="7" result="t"></feTurbulence>'
       '<feDisplacementMap in="SourceGraphic" in2="t" scale="4" xChannelSelector="R" yChannelSelector="G"></feDisplacementMap></filter>'
       f'<filter id="blotchDark" filterUnits="userSpaceOnUse" x="0" y="0" width="{W}" height="{H}"><feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" seed="11" result="n"></feTurbulence>'
       '<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 2.6 -1.25"></feColorMatrix><feComposite in="SourceGraphic" operator="in"></feComposite></filter>'
       f'<filter id="blotchLight" filterUnits="userSpaceOnUse" x="0" y="0" width="{W}" height="{H}"><feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="3" seed="23" result="n"></feTurbulence>'
       '<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 2.6 -1.3"></feColorMatrix><feComposite in="SourceGraphic" operator="in"></feComposite></filter>'
       f'<filter id="brush" filterUnits="userSpaceOnUse" x="0" y="0" width="{W}" height="{H}"><feTurbulence type="fractalNoise" baseFrequency="0.09 0.012" numOctaves="2" seed="5" result="n"></feTurbulence>'
       '<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 2.2 -1.05"></feColorMatrix><feComposite in="SourceGraphic" operator="in"></feComposite></filter>'
       f'<radialGradient id="islandLight" cx="0.3" cy="0.25" r="0.85"><stop offset="0" stop-color="#FFF6C8" stop-opacity="0.35"></stop><stop offset="0.55" stop-color="#FFF6C8" stop-opacity="0"></stop><stop offset="1" stop-color="#173F12" stop-opacity="0.28"></stop></radialGradient>'
       # fine grain, tinted per surface by the rect's fill (used at low opacity)
       '<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="n"></feTurbulence>'
       '<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.4 -0.55"></feColorMatrix><feComposite in="SourceGraphic" operator="in"></feComposite></filter>'
       # grass: tufts and blades in two tones
       f'<pattern id="grassTex" width="26" height="22" patternUnits="userSpaceOnUse">'
       f'<path d="M3 9 l1.5 -4 l1.5 4 M5 9 l1 -3" stroke="#2F7F33" stroke-width="1.1" fill="none" stroke-linecap="round" opacity="0.18"></path>'
       f'<path d="M15 19 l1.2 -3.5 l1.2 3.5 l1.2 -4 l1.2 4" stroke="#2F7F33" stroke-width="1.1" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="0.16"></path>'
       f'<path d="M20 6 l1 -3 l1 3" stroke="#FFFFFF" stroke-width="1" fill="none" stroke-linecap="round" opacity="0.28"></path>'
       f'<circle cx="10" cy="16" r="1" fill="#FFFFFF" opacity="0.22"></circle><circle cx="23" cy="13" r="0.9" fill="#2F7F33" opacity="0.25"></circle></pattern>'
       # sand: speckles and tiny pebbles
       f'<pattern id="sandTex" width="18" height="14" patternUnits="userSpaceOnUse">'
       f'<circle cx="3" cy="4" r="0.9" fill="{C["sandSh"]}" opacity="0.8"></circle><circle cx="12" cy="9" r="0.7" fill="{C["sandSh"]}" opacity="0.7"></circle>'
       f'<circle cx="8" cy="12" r="0.8" fill="#FFFFFF" opacity="0.7"></circle><ellipse cx="15" cy="3" rx="1.6" ry="1" fill="{C["wet"]}" opacity="0.6"></ellipse></pattern>'
       # cliff: rock layers
       f'<pattern id="cliffTex" width="34" height="9" patternUnits="userSpaceOnUse">'
       f'<path d="M0 3 h12 M16 3 h14 M5 7.5 h16 M24 7.5 h8" stroke="{C["cliffSh"]}" stroke-width="1.3" stroke-linecap="round" opacity="0.65"></path>'
       f'<path d="M2 1.5 h7 M20 6 h6" stroke="{C["cliffHi"]}" stroke-width="1" stroke-linecap="round" opacity="0.6"></path></pattern>'
       # sea: gentle wave marks
       f'<pattern id="seaTex" width="120" height="84" patternUnits="userSpaceOnUse">'
       f'<path d="M8 22 q8 -9 16 0 q-8 -5 -16 0z M26 22 q6 -7 12 0 q-6 -4 -12 0z" fill="#FFFFFF" opacity="0.5"></path>'
       f'<path d="M70 60 q8 -9 16 0 q-8 -5 -16 0z" fill="#FFFFFF" opacity="0.4"></path>'
       f'<path d="M84 18 q7 -8 14 0 q-7 -4 -14 0z" fill="#1A6FA8" opacity="0.35"></path>'
       f'<path d="M20 70 q7 -8 14 0 q-7 -4 -14 0z" fill="#1A6FA8" opacity="0.3"></path></pattern>'
       f'<pattern id="seaTex2" width="95" height="71" patternUnits="userSpaceOnUse" patternTransform="translate(41 29)">'
       f'<path d="M10 30 q6 -7 12 0 q-6 -4 -12 0z" fill="#FFFFFF" opacity="0.35"></path>'
       f'<path d="M60 56 q6 -7 12 0 q-6 -4 -12 0z" fill="#1A6FA8" opacity="0.28"></path></pattern>'
       f'<radialGradient id="seaDepth" cx="0.5" cy="0.48" r="0.62"><stop offset="0" stop-color="#3FAEE4"></stop><stop offset="1" stop-color="{C["sea2"]}"></stop></radialGradient>'
       '</defs>',
       f'<rect width="{W}" height="{H}" fill="url(#seaDepth)"></rect>',
       f'<rect width="{W}" height="{H}" fill="#0E4F7A" filter="url(#grain)" opacity="0.22"></rect>',
       f'<rect width="{W}" height="{H}" fill="#0F5E93" filter="url(#blotchDark)" opacity="0.45"></rect>',
       f'<rect width="{W}" height="{H}" fill="#7FD3F5" filter="url(#blotchLight)" opacity="0.4"></rect>']
# white splashes on the open sea
def splash(x, y, r=1.0):
    return (f'<g transform="translate({x} {y}) scale({r})" fill="#FFFFFF">'
            f'<path d="M-9 2 q4 -6 9 -2 q5 -4 9 2 q-9 3 -18 0z" opacity="0.85"></path>'
            f'<circle cx="-6" cy="-6" r="1.6" opacity="0.85"></circle><circle cx="0" cy="-9" r="2" opacity="0.9"></circle><circle cx="6" cy="-6" r="1.4" opacity="0.8"></circle></g>')
# (no splashes: removed at the user's request)
for i in range(46):
    x = (i * 97 + (i * i * 31) % 53) % W; y = (i * 61 + (i * i * 17) % 89) % H
    if any(((x - ix) / (irx * 1.5)) ** 2 + ((y - iy) / (iry * 1.42)) ** 2 < 1 for ix, iy, irx, iry in ((181, 262, 128, 140), (206, 566, 116, 118))): continue
    sc = 0.6 + ((i * 37) % 7) / 9
    col, op = ('#FFFFFF', 0.45) if i % 3 else ('#1A6FA8', 0.32)
    w = 8 * sc
    svg.append(f'<path d="M{x:.0f} {y:.0f} q{w:.1f} -{w * 1.1:.1f} {w * 2:.1f} 0 q-{w:.1f} -{w * 0.6:.1f} -{w * 2:.1f} 0z" fill="{col}" opacity="{op}"></path>')
    if i % 4 == 1:
        svg.append(f'<path d="M{x + w * 2.3:.0f} {y:.0f} q{w * 0.7:.1f} -{w * 0.8:.1f} {w * 1.4:.1f} 0 q-{w * 0.7:.1f} -{w * 0.45:.1f} -{w * 1.4:.1f} 0z" fill="{col}" opacity="{op}"></path>')
def draw_island(cx, cy, rx, ry, sd, TOPICS, key):
    parts, topd = island(cx, cy, rx, ry, sd, key)
    svg.append('<g filter="url(#rough)">' + ''.join(parts) + '</g>')
    # regions on the grass top
    seeds = [(cx + dx + 6 * math.sin(j * 2.3 + sd), cy + dy + 6 * math.cos(j * 1.7 + sd)) for j, (_, _, _, _, dx, dy, _) in enumerate(TOPICS)]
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
    def inside(P, poly):
        x, y = P; c = False
        for i in range(len(poly)):
            (x1, y1), (x2, y2) = poly[i - 1], poly[i]
            if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
        return c
    def edge_dist(P, poly):
        best = 1e9
        for i in range(len(poly)):
            (x1, y1), (x2, y2) = poly[i - 1], poly[i]
            dx, dy = x2 - x1, y2 - y1; L = dx * dx + dy * dy or 1
            t = max(0, min(1, ((P[0] - x1) * dx + (P[1] - y1) * dy) / L))
            best = min(best, math.hypot(P[0] - x1 - t * dx, P[1] - y1 - t * dy))
        return best
    toppts = blob_pts(cx, cy, rx, ry, sd, 0.9)
    _pks = [seeds[j_] for j_, t_ in enumerate(TOPICS) if t_[3] == 'peak']
    _pk = _pks[0] if _pks else (cx, cy)
    RIVER_SRC = (_pk[0] + 34, _pk[1] - 14)
    _mt = -0.18
    _r = 1 + 0.09 * math.cos(2 * _mt + sd) + 0.07 * math.cos(3 * _mt + sd * 1.7) + 0.05 * math.sin(5 * _mt + sd * 2.3)
    _end = (cx + rx * 0.9 * _r * math.cos(_mt), cy + ry * 0.9 * _r * math.sin(_mt))
    _anch = [RIVER_SRC, (RIVER_SRC[0] + 18, RIVER_SRC[1] + 16), (RIVER_SRC[0] + 30, RIVER_SRC[1] + 42), (RIVER_SRC[0] + 52, RIVER_SRC[1] + 54), _end]
    RIVER_HINT = [(a_[0] + (b_[0] - a_[0]) * k_ / 6, a_[1] + (b_[1] - a_[1]) * k_ / 6 + 8) for a_, b_ in zip(_anch, _anch[1:]) for k_ in range(7)]
    # trails: one from bridge landing to bridge landing (or from the shore to the middle), and a branch to each topic
    def _cm(pts_, n=10):
        out = []
        for i in range(len(pts_) - 1):
            p0 = pts_[i - 1] if i else pts_[i]; p1, p2 = pts_[i], pts_[i + 1]; p3 = pts_[i + 2] if i + 2 < len(pts_) else p2
            for k in range(n):
                t = k / n; t2, t3 = t * t, t * t * t
                out.append(tuple(0.5 * ((2 * p1[q]) + (-p0[q] + p2[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t2 + (-p0[q] + 3 * p1[q] - 3 * p2[q] + p3[q]) * t3) for q in (0, 1)))
        out.append(pts_[-1]); return out
    def _in(P, lim=0.5):
        e = ((P[0] - cx) / rx) ** 2 + ((P[1] - cy) / ry) ** 2
        if e <= lim: return P
        f = math.sqrt(lim / e); return (cx + (P[0] - cx) * f, cy + (P[1] - cy) * f)
    ports = list(PORTS.get(key, [])) or [(cx - rx * 0.1, cy + ry * 0.9)]
    A_ = ports[0]; B_ = ports[1] if len(ports) > 1 else (cx + rx * 0.06, cy - ry * 0.02)
    ddx, ddy = B_[0] - A_[0], B_[1] - A_[1]; LL = math.hypot(ddx, ddy) or 1; pnx, pny = -ddy / LL, ddx / LL
    m1 = _in((A_[0] + ddx * 0.35 + pnx * rx * 0.2, A_[1] + ddy * 0.35 + pny * ry * 0.2))
    m2 = _in((A_[0] + ddx * 0.68 - pnx * rx * 0.18, A_[1] + ddy * 0.68 - pny * ry * 0.18))
    a_in = (A_[0] + (cx - A_[0]) * 0.16, A_[1] + (cy - A_[1]) * 0.16)
    way = [A_, a_in, m1, m2] + ([(B_[0] + (cx - B_[0]) * 0.16, B_[1] + (cy - B_[1]) * 0.16), B_] if len(ports) > 1 else [B_])
    main = _cm(way, 10)
    TRAIL = [main]
    for (sx_, sy_) in seeds:
        tgt = (sx_, sy_ + 30)
        q = min(main, key=lambda P_: math.hypot(P_[0] - tgt[0], P_[1] - tgt[1]))
        if math.hypot(q[0] - tgt[0], q[1] - tgt[1]) < 18: continue
        mx2, my2 = (q[0] + tgt[0]) / 2, (q[1] + tgt[1]) / 2
        TRAIL.append(_cm([q, (mx2 + (tgt[1] - q[1]) * 0.12, my2 - (tgt[0] - q[0]) * 0.12), tgt], 8))
    TRAIL_HINT = [P_ for seg in TRAIL for P_ in seg]
    fills, paths, things, labels, seen = [], [], [], [], set()
    for j, ((name, learned, total, lm, dx, dy, gm), poly) in enumerate(zip(TOPICS, cells)):
        pts = []
        for i in range(len(poly)):
            P, Q = poly[i], poly[(i + 1) % len(poly)]
            seg = sub(P, Q); pts.extend(seg[:-1])
            ek = tuple(sorted((kk(P), kk(Q))))
            if ek not in seen:
                seen.add(ek); paths.append('M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in seg))
        d = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + 'Z'
        share = learned / total
        base = mix(RAMP[0], RAMP[1], 0.1 + 0.9 * share) if learned else FOG_GROUND
        if learned:  # neighbours differ a touch in hue as well as depth, so borders read even at equal progress
            base = mix(base, '#E3EE8E', 0.16) if j % 2 == 0 else mix(base, '#2F8A63', 0.14)
        fills.append(f'<path d="{d}" fill="{base}"></path>')
        lx, ly = seeds[j]
        big = lm == 'peak'
        # where the landmark stands: the lighthouse on its region's own shore, others just above the label
        if lm == 'light':
            cand = [P_ for P_ in toppts if inside(P_, pts)]
            bx, by = min(cand, key=lambda P_: math.hypot(P_[0] - lx, P_[1] - ly)) if cand else (lx, ly)
            ux, uy = cx - bx, cy - by; L_ = math.hypot(ux, uy) or 1
            mx_, my_ = bx + ux / L_ * 14, by + uy / L_ * 14
        elif big: mx_, my_ = lx, ly - 16
        else: mx_, my_ = lx + 2, ly - 6
        lw = len(name) * 5.2 + len(str(learned)) * 5.5 + 30
        if learned:
            for gy in range(int(ly - 100), int(ly + 100), 9):
                for gx in range(int(lx - 120), int(lx + 120), 11):
                    h = (gx * 73 + gy * 151 + j * 17) % 97
                    px, py = gx + (h % 9) - 4, gy + ((h * 7) % 9) - 4
                    if not inside((px, py), pts) or not inside((px, py), toppts): continue
                    if edge_dist((px, py), pts) < 7 or edge_dist((px, py), toppts) < 8: continue
                    if abs(px - mx_) < (60 if big else 20) and my_ - (78 if big else 40) < py < my_ + (34 if big else 8): continue  # the landmark's room
                    if LABEL_ROOM and abs(px - lx) < lw / 2 + 6 and ly + 4 < py < ly + 54: continue  # the label's room (trees grow upward)
                    if any(math.hypot(px - qx, py - qy) < 13 for qx, qy in RIVER_HINT): continue  # keep off the river
                    if any(abs(px - qx) < 11 and -8 < py - qy < 26 for qx, qy in TRAIL_HINT): continue  # keep off the trails
                    wood = math.sin(px * 0.05 + sd * 3) + math.cos(py * 0.055 + sd)
                    if wood < -0.4 and h % 5: continue  # clearings between woods
                    if h % 7 == 0: continue
                    sc = 0.62 + ((h * 13) % 11) / 20
                    kind = h % 12
                    piece = TREE_PICK(kind, sc, h)
                    things.append((py, f'<g transform="translate({px} {py})">{piece}</g>'))
            things.append((my_, f'<g transform="translate({mx_:.1f} {my_:.1f}) scale({1.85 if big else 1})">{LM[lm]()}</g>'))
            if big: RIVER_SRC = (mx_ + 34, my_ + 2)
            labels.append((lx, ly, f'{name} · {learned}', False, gm, lw))
        else:
            puffs = [(-30, 4, 19), (-14, -8, 24), (8, -12, 25), (28, -2, 21), (10, 12, 22), (-12, 14, 20), (34, 16, 15), (-36, -12, 14), (0, 0, 24), (22, -22, 14), (-20, -24, 13)]
            cloud = ''.join(f'<circle cx="{lx + dx_:.1f}" cy="{ly + dy_:.1f}" r="{r_}" fill="#FFFFFF"></circle>' for dx_, dy_, r_ in puffs)
            wisps = (f'<ellipse cx="{lx - 6:.1f}" cy="{ly + 26:.1f}" rx="40" ry="5" fill="#FFFFFF" opacity="0.7"></ellipse>'
                     f'<ellipse cx="{lx + 20:.1f}" cy="{ly - 26:.1f}" rx="26" ry="4" fill="#FFFFFF" opacity="0.6"></ellipse>')
            things.append((ly + 30, f'<g opacity="0.5" filter="url(#fogBlur)">{cloud}{wisps}</g>'
                                    f'<g opacity="0.25">{"".join(f"<circle cx={chr(34)}{lx + dx_ - 3:.1f}{chr(34)} cy={chr(34)}{ly + dy_ - 4:.1f}{chr(34)} r={chr(34)}{r_ * 0.55:.1f}{chr(34)} fill={chr(34)}#FFFFFF{chr(34)}></circle>" for dx_, dy_, r_ in puffs[:5])}</g>'))
            labels.append((lx, ly, name, True, None, len(name) * 5.2 + 18))
    allp = ' '.join(paths)
    svg.append(f'<defs><clipPath id="top{key}"><path d="{topd}"></path></clipPath></defs>')
    grass_tex = (f'<rect x="{cx - rx}" y="{cy - ry}" width="{rx * 2}" height="{ry * 2}" fill="url(#grassTex)"></rect>'
                 f'<rect x="{cx - rx}" y="{cy - ry}" width="{rx * 2}" height="{ry * 2}" fill="#1E4A14" filter="url(#grain)" opacity="0.14"></rect>')
    grass_tex += (f'<rect x="{cx - rx}" y="{cy - ry}" width="{rx * 2}" height="{ry * 2}" fill="#2D6A1E" filter="url(#blotchDark)" opacity="0.3"></rect>'
                  f'<rect x="{cx - rx}" y="{cy - ry}" width="{rx * 2}" height="{ry * 2}" fill="#E8F7B0" filter="url(#blotchLight)" opacity="0.28"></rect>'
                  f'<rect x="{cx - rx}" y="{cy - ry}" width="{rx * 2}" height="{ry * 2}" fill="#3B7F2A" filter="url(#brush)" opacity="0.16"></rect>'
                  f'<rect x="{cx - rx}" y="{cy - ry}" width="{rx * 2}" height="{ry * 2}" fill="url(#islandLight)"></rect>')
    svg.append(f'<defs><filter id="fadeEdge" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"></feGaussianBlur></filter>'
               f'<mask id="inland{key}" maskUnits="userSpaceOnUse" x="0" y="0" width="{W}" height="{H}"><path d="{blob(cx, cy, rx, ry, sd, 0.74)}" fill="#FFFFFF" filter="url(#fadeEdge)"></path></mask></defs>')
    svg.append(f'<g filter="url(#rough)"><g clip-path="url(#top{key})">' + ''.join(fills) + grass_tex + '</g></g>')
    d_main = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in TRAIL[0])
    d_br = ' '.join('M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in seg) for seg in TRAIL[1:])
    svg.append(f'<g filter="url(#rough)" clip-path="url(#sand{key})">'
               f'<path d="{d_main}" fill="none" stroke="#A47C4A" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity="0.5"></path>'
               f'<path d="{d_br}" fill="none" stroke="#A47C4A" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.45"></path>'
               f'<path d="{d_main}" fill="none" stroke="#DDB880" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"></path>'
               f'<path d="{d_br}" fill="none" stroke="#DDB880" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></path>'
               f'<path d="{d_main}" fill="none" stroke="#EBD3A6" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="3 6" opacity="0.7"></path></g>')
    # the river: from the mountain's foot, winding across the land, widening over the beach into the sea
    def catmull(pts_, n=10):
        out = []
        for i in range(len(pts_) - 1):
            p0 = pts_[i - 1] if i else pts_[i]; p1, p2 = pts_[i], pts_[i + 1]; p3 = pts_[i + 2] if i + 2 < len(pts_) else p2
            for k in range(n):
                t = k / n; t2, t3 = t * t, t * t * t
                out.append(tuple(0.5 * ((2 * p1[q]) + (-p0[q] + p2[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t2 + (-p0[q] + 3 * p1[q] - 3 * p2[q] + p3[q]) * t3) for q in (0, 1)))
        out.append(pts_[-1]); return out
    mouth_t = -0.18
    def edge_at(t, k, dy=0):
        r = 1 + 0.09 * math.cos(2 * t + sd) + 0.07 * math.cos(3 * t + sd * 1.7) + 0.05 * math.sin(5 * t + sd * 2.3)
        return (cx + rx * k * r * math.cos(t), cy + dy + ry * k * r * math.sin(t))
    # the river on the land: from the mountain's foot to the grass edge
    land_end = edge_at(mouth_t, 0.89)
    course = catmull([RIVER_SRC, (RIVER_SRC[0] + 18, RIVER_SRC[1] + 16), (RIVER_SRC[0] + 30, RIVER_SRC[1] + 42),
                      (RIVER_SRC[0] + 52, RIVER_SRC[1] + 54), land_end])
    def stroke_seg(pts_, w0, w1, col, op=1):
        out = ''
        for i in range(len(pts_) - 1):
            w = w0 + (w1 - w0) * i / (len(pts_) - 1)
            out += f'<path d="M{pts_[i][0]:.1f} {pts_[i][1]:.1f} L{pts_[i + 1][0]:.1f} {pts_[i + 1][1]:.1f}" stroke="{col}" stroke-width="{w:.1f}" stroke-linecap="round" opacity="{op}"></path>'
        return out
    # the mouth: the river cuts a channel through the beach (wet-sand banks) and its water turns into the
    # shallows' own colour, dissolving into them with no tip or edge
    SHAL_MIX = '#82DEEB'  # the shallows' inner band as it shows (#8EE3EE at .6 over the shallows turquoise)
    beach_mid = edge_at(mouth_t, (0.9 + sandK(mouth_t)) / 2 + 0.01, 5)
    sea_end = edge_at(mouth_t, wetK(mouth_t) + 0.07, 11)
    channel = catmull([course[-2], land_end, beach_mid, sea_end], 8)
    estuary = (f'<defs><linearGradient id="est{key}" gradientUnits="userSpaceOnUse" x1="{land_end[0]:.1f}" y1="{land_end[1]:.1f}" x2="{sea_end[0]:.1f}" y2="{sea_end[1]:.1f}">'
               f'<stop offset="0" stop-color="{C["water"]}"></stop><stop offset="0.45" stop-color="#76D3EF"></stop><stop offset="0.72" stop-color="{SHAL_MIX}"></stop>'
               f'<stop offset="1" stop-color="{SHAL_MIX}" stop-opacity="0"></stop></linearGradient>'
               f'<linearGradient id="bank{key}" gradientUnits="userSpaceOnUse" x1="{land_end[0]:.1f}" y1="{land_end[1]:.1f}" x2="{sea_end[0]:.1f}" y2="{sea_end[1]:.1f}">'
               f'<stop offset="0" stop-color="{C["wet"]}"></stop><stop offset="0.6" stop-color="{C["wet"]}"></stop><stop offset="0.8" stop-color="{C["wet"]}" stop-opacity="0"></stop></linearGradient></defs>')
    n_ = len(channel) - 1
    for i in range(n_):
        (x0, y0), (x1, y1) = channel[i], channel[i + 1]
        w = 11 + 13 * i / n_
        estuary += f'<path d="M{x0:.1f} {y0:.1f} L{x1:.1f} {y1:.1f}" stroke="url(#bank{key})" stroke-width="{w + 7:.1f}" stroke-linecap="round"></path>'
    for i in range(n_):
        (x0, y0), (x1, y1) = channel[i], channel[i + 1]
        w = 11 + 13 * i / n_
        estuary += f'<path d="M{x0:.1f} {y0:.1f} L{x1:.1f} {y1:.1f}" stroke="url(#est{key})" stroke-width="{w:.1f}" stroke-linecap="round"></path>'
    foam = ''
    river_svg = (stroke_seg(course, 8, 14, '#C9A774', 0.9) + estuary + stroke_seg(course[:-1], 5, 11, C['water']) +
                 f'<path d="M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in course[3:-3]) + f'" stroke="{C["waterHi"]}" stroke-width="1.6" fill="none" stroke-dasharray="5 9" stroke-linecap="round"></path>' + foam)
    if _pks: svg.append(f'<g filter="url(#rough)">{river_svg}</g>')
    for py, s_ in sorted(things, key=lambda t: t[0]):
        svg.append(s_)

    return labels
# ── the world: section 1 and section 2, a rope bridge between ──
TOPICS_B = [('المساحة', 12, 16, 'well', -50, -28, (1, 1, 0)), ('الزوايا', 9, 14, 'falls', 42, -36, (0, 1, 1)), ('الأشكال', 15, 18, 'palm', -44, 40, (1, 2, 0)),
            ('القياس', 6, 12, 'hut', 46, 38, (0, 1, 1)), ('التحويلات', 0, 10, 'rocks', 2, 2, None)]
SECTIONS = [dict(name='الوحدة 1 · الأعداد والهندسة', count=76, cx=181, cy=262, rx=128, ry=140, sd=0.7, topics=TOPICS, key='a'),
            dict(name='الوحدة 2 · القياس والأشكال', count=42, cx=206, cy=566, rx=116, ry=118, sd=2.4, topics=TOPICS_B, key='b')]
def _sp(S_, t, k, dy=0):
    r = 1 + 0.09 * math.cos(2 * t + S_['sd']) + 0.07 * math.cos(3 * t + S_['sd'] * 1.7) + 0.05 * math.sin(5 * t + S_['sd'] * 2.3)
    return (S_['cx'] + S_['rx'] * k * r * math.cos(t), S_['cy'] + dy + S_['ry'] * k * r * math.sin(t))
PORTS['a'] = [_sp(SECTIONS[0], 1.05, 0.84)]; PORTS['b'] = [_sp(SECTIONS[1], -1.45, sandK(-1.45) - 0.02, 8)]
labels = []
for S_ in SECTIONS:
    labels += draw_island(S_['cx'], S_['cy'], S_['rx'], S_['ry'], S_['sd'], S_['topics'], S_['key'])

def rope_bridge(a, b):
    (x1, y1), (x2, y2) = a, b
    L = math.hypot(x2 - x1, y2 - y1); ux, uy = (x2 - x1) / L, (y2 - y1) / L; nx, ny = -uy, ux
    ang = math.degrees(math.atan2(uy, ux)); half = 8
    sag = lambda t: 7 * math.sin(math.pi * t)
    def at(t, side): return (x1 + (x2 - x1) * t + nx * half * side + ny * 0 + 0, y1 + (y2 - y1) * t + ny * half * side + sag(t) * 0.0 + sag(t))
    o = []
    # shadow on the water
    o.append(f'<path d="M{x1 + 6:.1f} {y1 + 10:.1f} Q{(x1 + x2) / 2 + 10:.1f} {(y1 + y2) / 2 + 22:.1f} {x2 + 6:.1f} {y2 + 10:.1f}" stroke="#0B4F7A" stroke-width="18" opacity="0.18" fill="none" stroke-linecap="round" filter="url(#fogBlur)"></path>')
    n = int(L / 7)
    for i in range(n + 1):
        t = i / n; x = x1 + (x2 - x1) * t; y = y1 + (y2 - y1) * t + sag(t)
        col = C['wood'] if i % 3 else C['woodHi']
        o.append(f'<g transform="translate({x:.1f} {y:.1f}) rotate({ang + 90:.1f})"><rect x="-{half + 1}" y="-2.6" width="{2 * half + 2}" height="5.2" rx="1.3" fill="{C["woodSh"]}"></rect>'
                 f'<rect x="-{half + 1}" y="-2.6" width="{2 * half + 2}" height="3.6" rx="1.3" fill="{col}"></rect></g>')
    for side in (1, -1):
        rope = 'M' + ' L'.join(f'{x1 + (x2 - x1) * (k / 20) + nx * (half + 1) * side:.1f} {y1 + (y2 - y1) * (k / 20) + ny * (half + 1) * side + sag(k / 20) - 5:.1f}' for k in range(21))
        o.append(f'<path d="{rope}" stroke="{C["rope"]}" stroke-width="1.6" fill="none"></path>')
        for k in range(1, 20, 3):
            t = k / 20; bx_ = x1 + (x2 - x1) * t + nx * (half + 1) * side; by_ = y1 + (y2 - y1) * t + ny * (half + 1) * side + sag(t)
            o.append(f'<path d="M{bx_:.1f} {by_ - 5:.1f} V{by_:.1f}" stroke="{C["rope"]}" stroke-width="1"></path>')
    for (px_, py_) in (a, b):
        for side in (1, -1):
            o.append(f'<g transform="translate({px_ + nx * (half + 2) * side:.1f} {py_ + ny * (half + 2) * side:.1f})"><rect x="-2.5" y="-11" width="5" height="13" rx="1.5" fill="{C["trunkSh"]}"></rect><rect x="-2.5" y="-11" width="2.5" height="13" rx="1.2" fill="{C["trunk"]}"></rect><circle cx="0" cy="-11" r="2.8" fill="{C["trunkSh"]}"></circle></g>')
    return ''.join(o)
def shore_pt(S_, t, k, dy=0):
    r = 1 + 0.09 * math.cos(2 * t + S_['sd']) + 0.07 * math.cos(3 * t + S_['sd'] * 1.7) + 0.05 * math.sin(5 * t + S_['sd'] * 2.3)
    return (S_['cx'] + S_['rx'] * k * r * math.cos(t), S_['cy'] + dy + S_['ry'] * k * r * math.sin(t))
# from the top of section 1's cliff (inside its grass edge) to section 2's beach
_ta, _tb = 1.05, -1.45
svg.append(rope_bridge(shore_pt(SECTIONS[0], _ta, 0.84), shore_pt(SECTIONS[1], _tb, sandK(_tb) - 0.02, 8)))
# a moored boat
svg.append('<g transform="translate(14 700)"><path d="M15 2 V22" stroke="#8A5A2B" stroke-width="2"></path><path d="M17 4 V20 H30 Q26 10 17 4z" fill="#8E78FF"></path><path d="M17 4 V20 H23 Q22 10 17 4z" fill="#A996FF"></path><path d="M2 21 H32 L27 29 H7z" fill="#FF8A6B"></path><path d="M20 21 H32 L27 29 H18z" fill="#E86E52"></path></g>')
svg.append('</svg>')
frame_svg = ''.join(svg)

# ── kit sheet ──
sheet_items = [('شجرة', tree_round(1.4)), ('صنوبر', tree_pine(1.4)), ('نخلة', tree_palm(1.4)), ('شجيرة', bush(1.6)), ('صخور', rocks(1.4)), ('زهور', flowers(2)),
               ('منارة', lm_lighthouse()), ('كوخ', lm_hut()), ('جبل', lm_peak()), ('بئر', lm_well()), ('طاحونة', lm_windmill()), ('شلال', lm_waterfall())]
cells_html = ''.join(
    f'<div style="display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px 4px; border-radius: 18px; background: #FFFFFF; box-shadow: 0 0 0 1px #E8E9F1">'
    f'<svg aria-hidden="true" width="64" height="64" viewBox="-32 -50 64 58">{p}</svg><span style="font-size: 12px; color: #4F5468">{n}</span></div>'
    for n, p in sheet_items)
swatches = ''.join(f'<span title="{k}" style="width: 22px; height: 22px; border-radius: 6px; background: {v}; box-shadow: 0 0 0 1px rgba(0,0,0,0.06)"></span>'
                   for k, v in C.items() if k in ('sea', 'shallow', 'sand', 'wet', 'cliff', 'cliffSh', 'grassHi', 'grass', 'grassSh', 'leaf', 'leafSh', 'pine', 'rock', 'wood', 'roofR', 'water'))
subj_sw = ''.join(f'<span style="display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: #4F5468"><span style="width: 22px; height: 22px; border-radius: 6px; background: {C[k]}"></span>{n}</span>' for k, n in (('subjSea', 'بحر'), ('subjGrass', 'عشب'), ('subjCoral', 'مرجان'), ('subjSun', 'شمس')))

if PREVIEW:
    import re
    ph = ''.join(f'<rect x="{x - lw / 2:.1f}" y="{y + 10:.1f}" width="{lw:.1f}" height="16" rx="8" fill="#FFFFFF" opacity="0.9"></rect>' for x, y, t, f, gm, lw in labels)
    ph += ''.join(f'<rect x="{S_["cx"] - 95:.0f}" y="{(S_["cy"] - S_["ry"] * 1.12 - 38) if S_["key"] == "a" else (S_["cy"] + S_["ry"] * 1.12 + 8):.0f}" width="190" height="34" rx="17" fill="#FFF8E7"></rect>' for S_ in SECTIONS)
    pv = frame_svg.replace('</svg>', ph + '</svg>').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ', 1)
    open(os.path.join(os.path.dirname(CLIPF), 'kit_preview.svg'), 'w').write(pv)
    print('preview written'); sys.exit(0)

def label_html(x, y, t, faint, gm, lw):
    # name, then ONE gem (the region's best level) and its count; the level mix shows in the region itself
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
LABELS = ''.join(label_html(*l) for l in labels)
BANNERS = ''.join(
    f'<a href="SubjectTop.dc.html" style="position: absolute; top: {(S_["cy"] - S_["ry"] * 1.12 - 38) if S_["key"] == "a" else (S_["cy"] + S_["ry"] * 1.12 + 8):.0f}px; left: {S_["cx"]:.0f}px; transform: translateX(-50%); display: inline-flex; align-items: center; gap: 8px; height: 34px; padding: 0 12px; border-radius: 17px; border: 2px solid #FFFFFF; background: #FFF8E7; color: #5A3A12; box-shadow: 0 6px 12px -8px rgba(30,60,90,0.5); font-size: 13px; font-weight: 700; white-space: nowrap; text-decoration: none">'
    f'{S_["name"]}<span style="display: inline-flex; align-items: center; gap: 3px; color: #2E1A78">{gem("cut", 13)}{S_["count"]}</span></a>'
    for S_ in SECTIONS)
body = f'''
  <div style="padding: 20px 16px 8px; display: flex; flex-direction: column; gap: 4px">
    <h1 style="margin: 0; font-size: 22px; font-weight: 600">طقم الجزر · نمط واحد</h1>
    <span style="font-size: 13px; color: #4F5468">ألوان مسطحة بثلاث درجات، الضوء من أعلى اليسار، بلا حدود</span>
  </div>
  <div style="position: relative; margin: 8px 14px 0; border-radius: 30px; overflow: hidden; background: {C['sea']}">
    {frame_svg}
    {LABELS}
    {BANNERS}
  </div>
  <div style="padding: 18px 14px 0; display: flex; flex-direction: column; gap: 12px">
    <h2 style="margin: 0; font-size: 17px; font-weight: 600">القطع</h2>
    <div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px">{cells_html}</div>
    <h2 style="margin: 6px 0 0; font-size: 17px; font-weight: 600">الألوان</h2>
    <div style="display: flex; flex-wrap: wrap; gap: 6px">{swatches}</div>
    <h2 style="margin: 6px 0 0; font-size: 15px; font-weight: 600">ألوان المواد</h2>
    <div style="display: flex; flex-wrap: wrap; gap: 12px">{subj_sw}</div>
  </div>
'''
HH = 1560
html = page('طقم الجزر', 'background: #F4F5FB; padding: 0 0 40px; display: flex; flex-direction: column', body, '    return {};', HH)
html = html.replace('__H__', f'min-height: {HH}px').replace('__PH__', str(HH))
P = f'{ROOT}/project'
open(f'{P}/KidsIslandKit.dc.html', 'w').write(html)
c = json.load(open(f'{P}/canvas.json'))
if 'KidsIslandKit.dc.html' not in c['boards']:
    for k in ('KidsShapesHome', 'KidsShapesScreen', 'KidsShapesSoft', 'KidsShapesSky', 'KidsShapesMosaic'):
        c['boards'][k + '.dc.html']['x'] += 470
    c['notes']['kidsM']['x'] += 470; c['notes']['kidsMvar']['x'] += 470; c['notes']['kidsI']['maxW'] = 5090
    c['order'].append('KidsIslandKit.dc.html')
c['boards']['KidsIslandKit.dc.html'] = {"x": 4700, "y": 260, "w": 390, "h": HH, "title": "I5 · Island kit, one style: two section islands + a rope bridge, pieces, palette", "radius": 28, "page": "kids"}
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok')
