"""Sailor map · level 3 as its own screen (the user, 2026-11-17: not a zoom into the map): one topic's land drawn for
it, filling a tablet screen with no scrolling. The main trail runs along its foot; the topic's footpath of stepping
stones leaves it and winds up through the land, the items on it (a gem on the path, its card over it). Only quiet
things around: trees, bushes, flowers, rocks, kept off the path. No river, bridge, landmark, other topic or sea.
Usage: python3 gen_map_topic_land.py <canvas root>"""
import json, math, sys
ROOT = sys.argv[1]
P = f'{ROOT}/project'
W, H = 834, 1194
TOP, FOOT = 112, 104
VW, VH = W, H - TOP - FOOT

def rnd(i, k=0.0):
    return (math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1

# ── the footpath ──
def catmull(pts, n=16):
    out = []
    for i in range(len(pts) - 1):
        p0 = pts[i - 1] if i else pts[i]; p1, p2 = pts[i], pts[i + 1]; p3 = pts[i + 2] if i + 2 < len(pts) else p2
        for k in range(n):
            t = k / n; t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * ((2 * p1[c]) + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3) for c in (0, 1)))
    out.append(pts[-1]); return out
# the main trail along the foot, a soft curve from edge to edge
MAIN = catmull([(-40, VH - 70), (200, VH - 52), (460, VH - 84), (700, VH - 128), (880, VH - 150)], 20)
# the footpath: from the main trail, up in long easy bends (not a snake), to the top of the land
WAY = [(560, VH - 92), (520, VH - 190), (380, VH - 250), (230, VH - 330), (200, VH - 440), (300, VH - 530), (480, VH - 580), (610, VH - 670), (600, VH - 780), (470, VH - 850)]
PATH = catmull(WAY, 18)
acc = [0.0]
for a, b in zip(PATH, PATH[1:]): acc.append(acc[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
TOTAL = acc[-1]
def at(d):
    for q in range(1, len(acc)):
        if acc[q] >= d:
            f = (d - acc[q - 1]) / ((acc[q] - acc[q - 1]) or 1)
            return (PATH[q - 1][0] + (PATH[q][0] - PATH[q - 1][0]) * f, PATH[q - 1][1] + (PATH[q][1] - PATH[q - 1][1]) * f), (PATH[q][0] - PATH[q - 1][0], PATH[q][1] - PATH[q - 1][1])
    return PATH[-1], (1, 0)

# ── the items on it: each at the first free spot after the one before, its card over its gem, the path left in view ──
ITEMS = [('مصطلح', 'البسط والمقام', 'full', '#E3F4FC', '#0D3346'), ('مفهوم', 'الكسر', 'full', '#EEEAFF', '#2E1A78'),
         ('قانون', 'قانون التكافؤ', 'half', '#E6ECF5', '#26364F'), ('قاعدة', 'تبسيط الكسر', 'full', '#FFF3DC', '#5A3A12'),
         ('مهارة', 'إيجاد كسر مكافئ', 'half', '#E5F5E3', '#1F4D22'), ('عملية', 'مقارنة كسرين', None, '#FFE7E0', '#6B2414')]
CW, CH, GAP = 184, 74, 70      # a card, its bottom this far over the path
taken, placed = [], []
def box_ok(p, dx):
    x, y = p
    cb = (x + dx - CW / 2, y - GAP - CH, x + dx + CW / 2, y - GAP)
    if cb[0] < 10 or cb[2] > VW - 10 or cb[1] < 10: return None
    if any(cb[0] - 6 < a < cb[2] + 6 and cb[1] - 6 < b < cb[3] + 10 for a, b in PATH[::2]): return None
    mine = (min(cb[0], x - 36), cb[1], max(cb[2], x + 36), y + 14)
    if any(not (mine[2] < o[0] or mine[0] > o[2] or mine[3] < o[1] or mine[1] > o[3]) for o in taken): return None
    return mine
d = 90.0
for it in ITEMS:
    got = None
    while d < TOTAL - 20 and not got:
        p, _ = at(d)
        for dx in (0, 70, -70, 110, -110):
            b = box_ok(p, dx)
            if b: got = (p, dx, b); break
        if not got: d += 6
    if not got: print('no room for', it[1]); continue
    p, dx, b = got
    taken.append(b); placed.append((it, p, dx, d)); d += 40
print('items', [(round(p[0]), round(p[1]), dx) for _, p, dx, _ in placed])

# ── drawing ──
def gem_svg(fill, s=1.0):
    CROWN = [((4, 20), (18, 6), (22, 20)), ((18, 6), (32, 20), (22, 20)), ((18, 6), (46, 6), (32, 20)), ((46, 6), (42, 20), (32, 20)), ((46, 6), (60, 20), (42, 20))]
    PAV = [((4, 20), (22, 20), (32, 54)), ((22, 20), (32, 20), (32, 54)), ((32, 20), (42, 20), (32, 54)), ((42, 20), (60, 20), (32, 54))]
    CC = ['#9B82FF', '#B9A6FF', '#D9CFFF', '#A890FF', '#7C5CF0']; PC = ['#6A48E6', '#8E74FF', '#5B3BD6', '#4A2DB8']
    poly = lambda pts, c, st: f'<path d="M{" L".join(f"{x} {y}" for x, y in pts)}Z" fill="{c}" stroke="{st}" stroke-width="1.4" stroke-linejoin="round"></path>'
    if fill == 'full':
        body = ''.join(poly(f, c, '#3B2391') for f, c in zip(CROWN, CC)) + ''.join(poly(f, c, '#3B2391') for f, c in zip(PAV, PC))
        body += '<path d="M40 7 l1.4 3.6 3.6 1.4 -3.6 1.4 -1.4 3.6 -1.4 -3.6 -3.6 -1.4 3.6 -1.4z" fill="#FFFFFF"></path>'
    elif fill == 'half':
        body = ''.join(poly(f, 'rgba(255,255,255,0.6)', '#4A2DB8') for f in CROWN) + ''.join(poly(f, c, '#4A2DB8') for f, c in zip(PAV, PC))
    else:
        body = ''.join(poly(f, 'rgba(255,255,255,0.6)', '#8E84B8') for f in CROWN + PAV)
    return f'<g transform="scale({s})">{body}</g>'

def tree(x, y, s, kind=0):
    # a layered crown lit from the top left, a rim of light, bark; kind 1 a little darker and taller
    dk, md, lt, hi = (('#2C7A44', '#2F8A57', '#3FA35A', '#4FAE5E') if kind == 0 else ('#245F3A', '#2A7449', '#358B52', '#43995C'))
    t = (f'<g transform="translate({x:.0f} {y:.0f}) scale({s:.2f})"><ellipse cx="6" cy="2" rx="34" ry="9" fill="#24502A" opacity="0.25"></ellipse>'
         f'<path d="M-6 0 C-5 -20 -4 -34 -3 -44 H5 C6 -34 7 -20 8 0Z" fill="#7A4E29"></path><path d="M3 -44 H5 C6 -34 7 -20 8 0 H4Z" fill="#5E3A1E"></path>'
         f'<path d="M-3 -8 v-10 M0 -22 v-9 M2 -12 v-6" stroke="#5E3A1E" stroke-width="1.2" stroke-linecap="round"></path>')
    for cx, cy, r, col in ((14, -58, 22, dk), (-16, -56, 20, dk), (0, -74, 26, md), (-12, -66, 18, lt), (12, -70, 19, lt), (-4, -84, 17, hi)):
        t += f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{col}"></circle>'
    t += '<path d="M-26 -62 A24 24 0 0 1 -6 -96" stroke="#9FDB8F" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.8"></path>'
    for cx, cy in ((-8, -86), (-18, -70), (4, -78), (-2, -64), (10, -88)):
        t += f'<path d="M{cx - 4} {cy} q4 -4 8 0" stroke="{dk}" stroke-width="1.4" fill="none" stroke-linecap="round"></path>'
    return t + '</g>'
def bush(x, y, s):
    return (f'<g transform="translate({x:.0f} {y:.0f}) scale({s:.2f})"><ellipse cx="2" cy="2" rx="24" ry="6" fill="#24502A" opacity="0.22"></ellipse>'
            f'<circle cx="-10" cy="-10" r="12" fill="#2F8A57"></circle><circle cx="10" cy="-11" r="13" fill="#2F8A57"></circle><circle cx="0" cy="-18" r="13" fill="#3FA35A"></circle>'
            f'<circle cx="-4" cy="-22" r="6" fill="#69C77A"></circle><circle cx="-6" cy="-12" r="2.2" fill="#E35D6A"></circle><circle cx="8" cy="-16" r="2.2" fill="#E35D6A"></circle><circle cx="2" cy="-8" r="2" fill="#E35D6A"></circle></g>')
def flowers(x, y, k):
    o = ''
    for i in range(5):
        fx, fy = x + (rnd(k * 9 + i, 1) - 0.5) * 34, y + (rnd(k * 9 + i, 2) - 0.5) * 18
        col = ('#F38BA0', '#FFD66B', '#FFFFFF', '#B9A6FF')[i % 4]
        o += (f'<path d="M{fx:.0f} {fy + 8:.0f} v-8" stroke="#4E9A4F" stroke-width="1.4"></path>'
              + ''.join(f'<circle cx="{fx + math.cos(a) * 3:.1f}" cy="{fy + math.sin(a) * 3:.1f}" r="2.4" fill="{col}"></circle>' for a in (0, 1.57, 3.14, 4.71))
              + f'<circle cx="{fx:.0f}" cy="{fy:.0f}" r="1.6" fill="#E8A33D"></circle>')
    return o
def rock(x, y, s):
    return (f'<g transform="translate({x:.0f} {y:.0f}) scale({s:.2f})"><ellipse cx="2" cy="2" rx="22" ry="5" fill="#24502A" opacity="0.2"></ellipse>'
            f'<path d="M-20 0 C-20 -12 -8 -20 2 -18 C12 -16 20 -8 18 0Z" fill="#A7B0BC"></path><path d="M2 -18 C12 -16 20 -8 18 0 H6 C8 -8 6 -14 2 -18Z" fill="#8A94A2"></path>'
            f'<path d="M-14 -8 C-10 -14 -4 -16 2 -16" stroke="#D5DBE2" stroke-width="2.4" fill="none" stroke-linecap="round"></path>'
            f'<path d="M-18 0 q4 -6 9 0 M4 0 q4 -5 8 0" fill="#6FA35A"></path></g>')

STONES = ['M-13 -2 C-13 -7 -6 -10 1 -9 C8 -9 14 -6 13 0 C12 6 5 9 -2 8 C-9 8 -13 4 -13 -2Z',
          'M-11 -5 C-7 -10 4 -10 10 -6 C14 -3 13 4 8 7 C2 10 -8 9 -12 4 C-14 1 -13 -2 -11 -5Z',
          'M-14 0 C-14 -5 -9 -8 -3 -8 C3 -9 9 -8 12 -4 C15 0 12 6 6 7 C0 9 -9 8 -12 5 C-14 3 -14 2 -14 0Z']

o = ['<defs>'
     '<linearGradient id="tlg" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#93CF78"></stop><stop offset="0.55" stop-color="#7DBF66"></stop><stop offset="1" stop-color="#6BAF5A"></stop></linearGradient>'
     '<radialGradient id="tlv" cx="50%" cy="45%" r="75%"><stop offset="0.6" stop-color="#000" stop-opacity="0"></stop><stop offset="1" stop-color="#1E3A1A" stop-opacity="0.28"></stop></radialGradient>'
     + ''.join(f'<path id="tls{i}" d="{d_}"></path>' for i, d_ in enumerate(STONES)) +
     '</defs>',
     f'<rect width="{VW}" height="{VH}" fill="url(#tlg)"></rect>']
# soft light and shade patches on the ground, grass blades
for i in range(12):
    o.append(f'<ellipse cx="{rnd(i, 3) * VW:.0f}" cy="{rnd(i, 4) * VH:.0f}" rx="{90 + rnd(i, 5) * 120:.0f}" ry="{50 + rnd(i, 6) * 60:.0f}" fill="{"#A6DA88" if i % 2 else "#5E9F50"}" opacity="0.22"></ellipse>')
for i in range(220):
    x, y = rnd(i, 7) * VW, rnd(i, 8) * VH
    o.append(f'<path d="M{x:.0f} {y:.0f} l-2 -7 M{x + 3:.0f} {y:.0f} l1 -9 M{x + 6:.0f} {y:.0f} l3 -6" stroke="#4E9A4F" stroke-width="1.5" stroke-linecap="round" opacity="0.45"></path>')
# the main trail: a firm edge, a warm body, a soft light middle
dm = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in MAIN)
o.append(f'<path d="{dm}" stroke="#8A6536" stroke-width="64" fill="none" stroke-linecap="round" opacity="0.6"></path>'
         f'<path d="{dm}" stroke="#D9B47C" stroke-width="54" fill="none" stroke-linecap="round"></path>'
         f'<path d="{dm}" stroke="#EAD3A3" stroke-width="16" fill="none" stroke-linecap="round" opacity="0.6"></path>')
for i in range(30):   # pebbles on the trail
    q = int(rnd(i, 9) * (len(MAIN) - 1)); x, y = MAIN[q]
    o.append(f'<ellipse cx="{x + (rnd(i, 10) - 0.5) * 40:.0f}" cy="{y + (rnd(i, 11) - 0.5) * 30:.0f}" rx="{2 + rnd(i, 12) * 2:.1f}" ry="1.6" fill="#B8925E" opacity="0.7"></ellipse>')
# the footpath: a worn line, irregular flat stones
dp = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in PATH)
o.append(f'<path d="{dp}" stroke="#B8A27A" stroke-width="26" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="0.3"></path>')
k, dist = 0, 40.0
item_pts = [p for _, p, _, _ in placed]
while dist < TOTAL:
    p, (tx, ty) = at(dist)
    tl = math.hypot(tx, ty) or 1
    wob = 6 if k % 2 else -6
    x, y = p[0] - ty / tl * wob, p[1] + tx / tl * wob
    if all(math.hypot(x - a, y - b) > 46 for a, b in item_pts):
        ang = math.degrees(math.atan2(ty, tx)) + 90 + (k * 37) % 40 - 20
        sc = 1.15 + 0.35 * ((k * 0.618) % 1)
        o.append(f'<g transform="translate({x:.0f} {y:.0f}) rotate({ang:.0f}) scale({sc:.2f})"><use href="#tls{k % 3}" fill="rgba(40,48,24,0.3)" transform="translate(1.5 3)"></use>'
                 f'<use href="#tls{k % 3}" fill="#A99E86"></use><use href="#tls{k % 3}" fill="#D4CCB8" transform="translate(-0.6 -1.6) scale(0.92)"></use>'
                 f'<path d="M-6 -4 Q-1 -6 5 -4" stroke="#EAE4D6" stroke-width="1.6" fill="none" stroke-linecap="round"></path></g>')
    k += 1; dist += 34
# the quiet things around, off the path, the trail and the cards
def clear(x, y, r):
    if any(math.hypot(x - a, y - b) < r + 34 for a, b in PATH[::2]): return False
    if any(math.hypot(x - a, y - b) < r + 40 for a, b in MAIN[::2]): return False
    if any(t[0] - r < x < t[2] + r and t[1] - r < y < t[3] + r for t in taken): return False
    return True
things, spots = [], []
for i in range(400):
    x, y = 20 + rnd(i, 20) * (VW - 40), 60 + rnd(i, 21) * (VH - 120)
    kind = i % 7
    r = 60 if kind < 3 else 32
    if not clear(x, y, r) or any(math.hypot(x - a, y - b) < (r + rr) * 0.8 for a, b, rr in spots): continue
    spots.append((x, y, r))
    if kind < 3: things.append((y, tree(x, y, 0.9 + rnd(i, 22) * 0.35, kind % 2)))
    elif kind < 5: things.append((y, bush(x, y, 0.8 + rnd(i, 23) * 0.4)))
    elif kind == 5: things.append((y, flowers(x, y, i)))
    else: things.append((y, rock(x, y, 0.7 + rnd(i, 24) * 0.5)))
    if len(spots) > 34: break
o += [t for _, t in sorted(things)]
# the gems on their stones (the cards are HTML over them)
for (kind, name, fill, tint, ink), p, dx, _ in placed:
    x, y = p
    o.append(f'<ellipse cx="{x:.0f}" cy="{y + 4:.0f}" rx="34" ry="11" fill="#A99E86"></ellipse><ellipse cx="{x - 1:.0f}" cy="{y + 1:.0f}" rx="31" ry="9" fill="#D4CCB8"></ellipse>'
             f'<ellipse cx="{x:.0f}" cy="{y + 2:.0f}" rx="22" ry="5" fill="rgba(40,35,20,0.28)"></ellipse>'
             f'<g class="tg" transform="translate({x - 30:.0f} {y - 56:.0f})">{gem_svg(fill, 0.94)}</g>')
o.append(f'<rect width="{VW}" height="{VH}" fill="url(#tlv)"></rect>')
land = f'<svg aria-hidden="true" width="{VW}" height="{VH}" viewBox="0 0 {VW} {VH}" style="position: absolute; inset: 0">{"".join(o)}</svg>'

def gem_small(fill):
    c = '#7C5CF0'
    if fill == 'full': return f'<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="{c}"></path></svg>'
    if fill == 'half': return f'<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="none" stroke="{c}" stroke-width="2" stroke-linejoin="round"></path><path d="M2 9h20L12 21z" fill="{c}"></path></svg>'
    return '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="none" stroke="#9C8B70" stroke-width="2" stroke-linejoin="round"></path></svg>'
cards = ''
for n, ((kind, name, fill, tint, ink), p, dx, _) in enumerate(placed):
    x, y = p
    cards += (f'<a class="tc" href="ItemView.dc.html" aria-label="{kind}: {name}" style="position: absolute; left: {x + dx - CW / 2:.0f}px; top: {y - GAP - CH:.0f}px; width: {CW}px; height: {CH}px; box-sizing: border-box; '
              f'padding: 10px 12px; border-radius: 16px; background: #FFFFFF; box-shadow: 0 10px 18px -10px rgba(30,40,20,0.55); display: flex; flex-direction: column; justify-content: center; gap: 5px; text-decoration: none; '
              f'animation-delay: {-0.45 * n:.2f}s">'
              f'<span style="display: flex; align-items: center; justify-content: space-between"><span style="padding: 1px 7px; border-radius: 7px; background: {tint}; color: {ink}; font-size: 12.5px; font-weight: 700">{kind}</span>{gem_small(fill)}</span>'
              f'<span style="font-size: 15px; font-weight: 600; color: #12141C; line-height: 20px">{name}</span></a>')
trail_name = (f'<span style="position: absolute; left: {MAIN[len(MAIN) // 5][0]:.0f}px; top: {MAIN[len(MAIN) // 5][1] - 13:.0f}px; transform: translateX(-50%); font-size: 13px; font-weight: 600; '
              f'color: #5A3A12; background: rgba(255,248,231,0.92); padding: 3px 10px; border-radius: 999px">الدرب إلى الهندسة ←</span>')

ic = lambda d, s=20: f'<svg aria-hidden="true" width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">{d}</svg>'
BACK = '<path d="m9 6 6 6-6 6"></path>'
HELP = '<circle cx="12" cy="12" r="9.5"></circle><path d="M9.2 9.2a2.9 2.9 0 0 1 5.6 1c0 1.9-2.8 2.6-2.8 2.6"></path><path d="M12 17h.01"></path>'
FACE = ('<svg aria-hidden="true" width="28" height="28" viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#F5CB5C"></circle><circle cx="24" cy="30" r="3" fill="#7A4A12"></circle><circle cx="40" cy="30" r="3" fill="#7A4A12"></circle>'
        '<path d="M24 39 Q32 45 40 39" stroke="#7A4A12" stroke-width="3" fill="none" stroke-linecap="round"></path></svg>')
html = f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>البحّار – أرض الموضوع</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;600;700&amp;display=swap">
<style>
body{{margin:0}}
.tc {{ animation: tbob 2.8s ease-in-out infinite; }}
@keyframes tbob {{ 0%, 100% {{ transform: translateY(0); }} 50% {{ transform: translateY(-6px); }} }}
@media (prefers-reduced-motion: reduce) {{ .tc {{ animation: none; }} }}
</style>
</helmet>
<div dir="rtl" style="position: relative; width: {W}px; height: {H}px; overflow: hidden; font-family: 'Readex Pro', system-ui, sans-serif; background: #7DBF66">
  <div style="position: absolute; top: 0; left: 0; right: 0; height: {TOP}px; display: flex; align-items: center; gap: 12px; padding: 0 24px; background: #E8F4E1; z-index: 2">
    <a href="SailorMapTopicScrollTablet.dc.html" aria-label="إلى الخريطة" style="width: 44px; height: 44px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; background: #FFFFFF; color: #12141C; box-shadow: 0 0 0 1px #DCE6D6">{ic(BACK)}</a>
    <span style="display: flex; flex-direction: column; gap: 2px">
      <span style="font-size: 13px; color: #5B6072">الرياضيات · الوحدة 1</span>
      <span style="font-size: 24px; font-weight: 600; color: #12141C">الكسور</span>
      <span style="display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: #5B6072">{gem_small('full')} 18 من 20 تعلّمتها</span>
    </span>
  </div>
  <div style="position: absolute; left: 0; right: 0; top: {TOP}px; height: {VH}px; overflow: hidden">
    {land}
    {trail_name}
    {cards}
    <span style="position: absolute; left: 24px; top: 20px; height: 40px; padding: 0 16px; border-radius: 999px; background: rgba(255,255,255,0.94); color: #12141C; font-size: 15px; font-weight: 600; display: inline-flex; align-items: center; box-shadow: 0 6px 14px -8px rgba(20,60,30,0.45)">+14 معلومة أخرى</span>
  </div>
  <div style="position: absolute; left: 0; right: 0; bottom: 0; height: {FOOT}px; display: flex; align-items: center; justify-content: center; gap: 12px; padding: 0 24px; background: #FFFFFF; box-shadow: 0 -12px 28px -16px rgba(20,60,30,0.4); border-radius: 28px 28px 0 0">
    <span style="height: 56px; padding: 0 24px; border-radius: 18px; background: #263048; color: #FFFFFF; font-size: 17px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px">{ic(HELP)}تدرّب على الكسور</span>
    <span style="height: 56px; padding: 0 20px 0 12px; border-radius: 18px; background: #EEEAFF; color: #2E1A78; font-size: 17px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px">{FACE}اشرح لي</span>
  </div>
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
name = 'SailorMapTopicLandTablet.dc.html'
open(f'{P}/{name}', 'w').write(html)
print('ok', len(html), 'things', len(things))
