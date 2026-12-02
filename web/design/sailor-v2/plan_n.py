"""Sailor v2 · the plan page in style N (the user, 2026-11-29: Sailor 2's base is N; the plan page's art from
external/art-requests/11-plan-n). One phone board (390 wide), islands A1's layout in N:
  - the top is home's N scene (sky plate, drifting bands, the sun's glints, the birds; home_n_layers 'glints'), with
    the plan's header on the sky;
  - below, N's sea goes on in code: a deep-blue fall with pale and periwinkle wave bands drifting across, as in the
    reference (11-plan-n/output/ref-gemini-5);
  - the islands are the only art (design/sailor-v2/islands, cut from isles-gemini-2); their shallows, the volcano's and
    the chest's glows, the sparkles, the route and the current stop's ripples are code (brief.md: what is code vs art);
  - labels, the finish line and the badges are Sailor's white UI on a picture: the sticker shadow, no hairline.
Done / current / ahead as A1: done full colour with its date, current with ripples, ahead faded. Mock only.
Usage: python3 plan_n.py <out-dir>"""
import math, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from sailor_tokens import T, S, STICKER, star as sailor_star, write_board, _icons
OUT = sys.argv[1]

# home's N scene (its generator, without its own boards)
_src = open(os.path.join(HERE, 'home_n_layers.py'), encoding='utf-8').read()
_src = _src[:_src.index("write_board(os.path.join(OUT, 'SailorV2HomeN.dc.html')")]
_ns = {'__file__': os.path.join(HERE, 'home_n_layers.py'), '__name__': 'home_n'}
_argv = sys.argv; sys.argv = [sys.argv[0], OUT]; exec(_src, _ns); sys.argv = _argv
N3 = _ns['board']('glints')
STYLE = re.search(r'<style>([\s\S]*?)</style>', N3).group(1)
_scene_start = N3.index('<div style="position: relative; height: 323px; overflow: hidden">')
_scene_end = N3.index('    <div style="position: absolute; top: 0; left: 0; right: 0; padding: 14px 16px')
SCENE = N3[_scene_start:_scene_end]                 # opened, closed below after the plan's header
DEFS_SVG = N3[N3.index('  <svg width="0" height="0"'):_scene_start]
ART = list(_ns['ART'])
W, SH, FT, FB = 390, 323, _ns['FT'], _ns['FB']

INK = S['painted']['ink']; MUTED = S['painted']['muted']; CHIP = S['painted']['chip']
WHITE = T['surface']; SURF2 = T['surface-2']; OFF = S['levels']['light']['none']
W_ = S['world']; P = S['pairs']['light']
ISLES = {'oasis': ('/_blob/41180ba5c41c73c87c3d4c791ec4220a', 720, 492), 'forest': ('/_blob/68d2b8fa6d7b39a3dcabca6232af24c6', 670, 542),
         'desert': ('/_blob/f7a3615a14a5828ae31bd41b8da626e2', 732, 306), 'snow': ('/_blob/a707990fdd87f86b7624144bd4d01b5d', 732, 520),
         'volcano': ('/_blob/017e7c37df1727b931095fd6586e327d', 750, 490), 'finish': ('/_blob/6d7189f82f79b10e6a1693b1ed80db91', 742, 654)}

PLAN = 'الرياضيات – الصف الخامس، الفصل الأول'
# name, done date, stars (one per task: done), tasks
STOPS = [('الكسور', '18 نوفمبر', 3), ('الكسور العشرية', '24 نوفمبر', 3), ('النسبة المئوية', None, 1),
         ('القياس', None, 0), ('الهندسة', None, 0)]
ORDER = ['oasis', 'forest', 'desert', 'snow', 'volcano', 'finish']
CUR = 2
GOT = sum(s[2] for s in STOPS)

# the islands down the sea in a zigzag, starting on the leading side (right, in Arabic); (x, y, width)
ISW, FINW, ROW, TOP0 = 170, 214, 250, SH + 74
POS = [(W - ISW - 22 if i % 2 == 0 else 22, TOP0 + i * ROW, ISW) for i in range(5)] + [(16, TOP0 + 5 * ROW - 6, FINW)]
H_ISLE = lambda i: POS[i][2] * ISLES[ORDER[i]][2] / ISLES[ORDER[i]][1]
BADGES_Y = round(POS[5][1] + H_ISLE(5) + 34)
H = BADGES_Y + 196


def kind(i):
    return 'finish' if i == 5 else 'done' if STOPS[i][1] else 'cur' if i == CUR else 'todo'


def shallows(i):
    """The water by the island's coast (code; the sheet has none): a pale aqua pool fading into the sea."""
    x, y, w = POS[i]; h = H_ISLE(i)
    return (x + w / 2, y + h - 0.15 * w, 0.62 * w, 0.21 * w)


def sea():
    """N's sea under the hero in home's own pattern (home_n_layers BANDS): stacked bands, each a colour of home's sea
    with its soft gradient and a wavy top edge, each covering the ones above it, each drifting at its own pace. Home's
    near sequence repeats down the page (pale, periwinkle, blue, then the wide aqua-to-blue band), one cycle per stop."""
    period = _ns['PERIOD']
    cycle = [('#B4E2FD', '#B6CDFD', 30), ('#8F89FB', '#8C8DF9', 18), ('#89B1FB', '#66BBEE', 44), ('#95D9EB', '#60B2E5', ROW - 92)]
    out, defs, y0, k = '', '', SH + 70, 0
    xs = [x * 4 for x in range(-1, int((W + period * 2) / 4) + 2)]
    while y0 < H:
        for c1, c2, tall in cycle:
            amp, ph = 6.0, (k * 0.37) % 1
            edge = ' '.join(f'L{x:.1f} {y0 + amp * math.sin(2 * math.pi * (x / period + ph)):.2f}' for x in xs)
            defs += f'<linearGradient id="pb{k}" x1="0" y1="{y0 - amp:.1f}" x2="0" y2="{y0 + 40:.1f}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient>'
            out += f'<g class="n-drift" style="animation-duration: {[13, 11, 10, 9][k % 4] + (k // 4) % 3}s; --p: {-period:.1f}px"><path d="M{xs[0]} {H + 4} {edge} L{xs[-1]} {H + 4} Z" fill="url(#pb{k})"/></g>'
            y0 += tall; k += 1
    return f'''<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" aria-hidden="true" style="position: absolute; inset: 0">
      <defs>{defs}</defs><rect x="0" y="{SH}" width="{W}" height="{H - SH}" fill="#60B2E5"/>{out}</svg>'''


def route():
    """The route between the islands (white; sailed solid, ahead dotted): from an island's foot, down, then across into
    the next one's near tip at its shore, so it never runs behind peaks, trees or the flag; it fades under the shallows."""
    def foot(i):
        x, y, w = POS[i]; return (x + w / 2, y + H_ISLE(i) - 0.06 * w)
    def tip(i, frm):
        x, y, w = POS[i]; side = 0.06 if frm < x + w / 2 else 0.94
        return (x + w * side, y + H_ISLE(i) - 0.16 * w)
    s = ''
    for k in range(5):
        (x0, y0) = foot(k); (x1, y1) = tip(k + 1, x0)
        sailed = k < CUR
        s += f'<path d="M{x0:.0f} {y0:.0f} C{x0:.0f} {y0 + 0.85 * (y1 - y0):.0f} {(x0 + x1) / 2:.0f} {y1:.0f} {x1:.0f} {y1:.0f}" fill="none" stroke="#FFFFFF" stroke-opacity="0.85" stroke-width="{3 if sailed else 4}" stroke-linecap="round" stroke-dasharray="{"none" if sailed else "0.1 9"}"/>'
    cut = ''.join(f'<ellipse cx="{cx:.0f}" cy="{cy:.0f}" rx="{rx * 0.8:.0f}" ry="{ry * 1.1:.0f}" fill="#000000"/>' for cx, cy, rx, ry in map(shallows, range(6)))
    return f'''<svg width="{W}" height="{H}" aria-hidden="true" style="position: absolute; inset: 0">
      <defs><mask id="routeCut" maskUnits="userSpaceOnUse" x="0" y="0" width="{W}" height="{H}"><rect width="{W}" height="{H}" fill="#FFFFFF"/>{cut}</mask></defs>
      <g mask="url(#routeCut)">{s}</g></svg>'''


def water_light():
    """Each island's shallows, the current stop's ripples, the volcano's and the chest's glows (code)."""
    defs = (f'<radialGradient id="shal"><stop offset="0" stop-color="#B5E8FA" stop-opacity="0.95"/><stop offset="0.62" stop-color="#95D9EB" stop-opacity="0.75"/><stop offset="1" stop-color="#95D9EB" stop-opacity="0"/></radialGradient>'
            f'<radialGradient id="gold"><stop offset="0" stop-color="#FFF4D2" stop-opacity="0.95"/><stop offset="0.45" stop-color="#FFE7A0" stop-opacity="0.55"/><stop offset="1" stop-color="#FFE7A0" stop-opacity="0"/></radialGradient>')
    out = ''
    for i in range(6):
        cx, cy, rx, ry = shallows(i)
        dim = ' opacity="0.6"' if kind(i) == 'todo' else ''
        out += f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="url(#shal)"{dim}/>'
        if kind(i) == 'cur':
            for d in (0, 1.6):
                out += f'<ellipse class="ripple" style="animation-delay: {d}s; transform-origin: {cx:.0f}px {cy:.0f}px" cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx * 0.9:.1f}" ry="{ry * 0.9:.1f}" fill="none" stroke="#FFFFFF" stroke-width="2"/>'
    return f'<svg width="{W}" height="{H}" aria-hidden="true" style="position: absolute; inset: 0"><defs>{defs}</defs>{out}</svg>'


def glow(cx, cy, r, cls='n-breathe'):
    return f'<svg width="{W}" height="{H}" aria-hidden="true" style="position: absolute; inset: 0; pointer-events: none"><g class="{cls}" style="transform-origin: {cx:.0f}px {cy:.0f}px"><circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r}" fill="url(#gold)"/></g></svg>'


def sparkle(x, y, s, delay):
    return (f'<svg class="n-twinkle" width="{s}" height="{s}" viewBox="0 0 10 10" aria-hidden="true" style="left: {x - s / 2:.0f}px; top: {y - s / 2:.0f}px; animation-delay: {delay}s">'
            f'<path d="M5 0 C5.6 3.6 6.4 4.4 10 5 C6.4 5.6 5.6 6.4 5 10 C4.4 6.4 3.6 5.6 0 5 C3.6 4.4 4.4 3.6 5 0Z" fill="#FFF4D2"/></svg>')


def island(i):
    x, y, w = POS[i]
    src = ISLES[ORDER[i]][0]
    look = 'opacity: 0.82' if kind(i) == 'todo' else ''   # ahead: a touch paler, its colours kept (greyed, the volcano read as mud)
    bob = ' class="n-bob" style="animation-delay: -%.1fs"' % (i * 0.7) if kind(i) == 'cur' else ''
    return f'<div{bob}><img src="{src}" alt="" style="position: absolute; left: {x}px; top: {y}px; width: {w}px; height: {H_ISLE(i):.0f}px; display: block; {look}"></div>'


def stars_row(n, size=14):
    off = sailor_star(size).replace('fill="#FFC93D"', f'fill="{OFF}"').replace('fill="#FFE07A"', f'fill="{OFF}"')
    return '<span style="display: flex; gap: 1px">' + ''.join(sailor_star(size) if k < n else off for k in range(3)) + '</span>'


def chip_box(inner, pad='7px 12px 8px'):
    # Sailor's white UI on a picture: the sticker shadow, no hairline (docs/kids-theme.md, Rules)
    return f'<span style="display: inline-flex; flex-direction: column; align-items: flex-start; gap: 3px; padding: {pad}; border-radius: 16px; background: {CHIP}; box-shadow: {STICKER}; white-space: nowrap">{inner}</span>'


def label(i):
    if i == 5:
        return chip_box(f'<span style="font-size: 15px; font-weight: 600; color: {INK}">خط النهاية</span><span style="font-size: 13px; color: {MUTED}">19 ديسمبر · بعد 21 يوماً</span>')
    name, done, stars = STOPS[i]; k = kind(i)
    sub = f'<span style="font-size: 13px; color: {MUTED}">أنجزتها {done}</span>' if done else (f'<span style="font-size: 13px; font-weight: 600; color: {P["sea-ink"]}">أنت هنا</span>' if k == 'cur' else '')
    return chip_box(f'<span style="display: flex; align-items: center; gap: 8px"><span style="font-size: 15px; font-weight: 600; color: {INK if k != "todo" else MUTED}">{name}</span>{stars_row(stars)}</span>{sub}')


def labels():
    """Each stop's label centred above its island, in the open water (the route comes in low, at the shore's near tip)."""
    out = ''
    for i, (x, y, w) in enumerate(POS):
        if i == 5:   # the finish's flag stands tall: its label beside it, on the open side
            out += f'<div style="position: absolute; left: {x + w - 8}px; top: {y + H_ISLE(i) * 0.3:.0f}px; transform: translateY(-50%)">{label(i)}</div>'
            continue
        out += f'<div style="position: absolute; left: {x + w / 2:.0f}px; top: {y + 6}px; transform: translate(-50%, -100%)">{label(i)}</div>'
    return out


def icon(name, size, extra=''):
    body = re.search(name + r": '([^']+)'", _icons).group(1)
    return f'<svg width="{size}" height="{size}" viewBox="0 0 32 32" aria-hidden="true" style="flex: none; {extra}">{body}</svg>'


def badge(name, sub, got, ic, tint, tilt):
    disc = (f'<span style="width: 56px; height: 56px; border-radius: 28px; background: {tint if got else SURF2}; box-shadow: {STICKER if got else "none"}; display: flex; align-items: center; justify-content: center; transform: rotate({tilt}deg)">'
            f'{icon(ic, 32, "" if got else "opacity: 0.35")}</span>')
    return (f'<span style="display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center">{disc}'
            f'<span style="font-size: 13px; font-weight: 600; color: {INK if got else MUTED}">{name}</span><span style="font-size: 13px; color: {MUTED}; margin-top: -4px">{sub}</span></span>')


def badges():
    row = (badge('أول محطة', '18 نوفمبر', True, 'plans', P['sea-tint'], -6) + badge('علامة كاملة', '10 من 10', True, 'star', P['sand-tint'], 5)
           + badge('نصف الرحلة', '3 محطات', False, 'chest', '', 0))
    return f'''<div style="position: absolute; left: 16px; right: 16px; top: {BADGES_Y}px; padding: 16px; border-radius: 24px; background: {CHIP}; box-shadow: {STICKER}; display: flex; flex-direction: column; gap: 14px">
      <span style="display: flex; align-items: baseline; justify-content: space-between"><span style="font-family: {FT}; font-size: 17px; font-weight: 600; color: {INK}">أوسمة الرحلة</span><span style="font-size: 13px; color: {MUTED}">2 من 3</span></span>
      <span style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px">{row}</span></div>'''


def round_btn(label_, d):
    return (f'<span aria-label="{label_}" style="width: 40px; height: 40px; border-radius: 20px; background: {CHIP}; box-shadow: {STICKER}; color: {INK}; display: flex; align-items: center; justify-content: center">'
            f'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{d}</svg></span>')


def header():
    back = round_btn('رجوع', '<path d="M9 6l6 6-6 6"/>')
    dots = round_btn('خيارات', '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>')
    pill = f'<span style="height: 26px; padding: 0 9px; border-radius: 13px; background: {CHIP}; box-shadow: {STICKER}; display: inline-flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 700; color: {INK}">{sailor_star(16)}<span>{GOT}</span></span>'
    pct = f'<span style="height: 26px; padding: 0 9px; border-radius: 13px; background: {CHIP}; box-shadow: {STICKER}; display: inline-flex; align-items: center; font-size: 13px; font-weight: 700; color: {INK}">56%</span>'
    return f'''<div style="position: absolute; top: 0; left: 0; right: 0; padding: 12px 16px 0; display: flex; flex-direction: column; gap: 10px">
      <div style="display: flex; align-items: center; gap: 8px">{back}<span style="flex: 1"></span>{pill}{pct}{dots}</div>
      <div style="display: flex; flex-direction: column; gap: 4px; max-width: 250px">
        <span style="font-family: {FT}; font-size: 20px; font-weight: 600; line-height: 1.3; color: {INK}">{PLAN}</span>
        <span style="font-size: 13px; color: {MUTED}">تنتهي في 19 ديسمبر · 2 من 5 محطات</span>
      </div></div>'''


def board():
    vx, vy, vw = POS[4]; volc = glow(vx + vw * 0.505, vy + H_ISLE(4) * 0.1, 30)
    fx, fy, fw = POS[5]; fh = H_ISLE(5)
    chest = glow(fx + fw * 0.745, fy + fh * 0.2, 34)
    sparks = ''.join(sparkle(fx + fw * a, fy + fh * b, s, d) for a, b, s, d in [(0.64, 0.12, 10, 0), (0.86, 0.15, 8, 1.1), (0.72, 0.02, 7, 2.0), (0.9, 0.3, 6, 0.6)])
    extra = ('.ripple{animation: ripple 3.2s ease-out infinite; opacity: 0}@keyframes ripple{0%{transform: scale(0.82); opacity: 0.9}100%{transform: scale(1.22); opacity: 0}}'
             '@media (prefers-reduced-motion: reduce){.ripple{animation: none; opacity: 0.8}}')
    return f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>Sailor v2 · plan page in N</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600;700&amp;family=IBM+Plex+Sans+Arabic:wght@400;500;600&amp;display=swap">
<style>{STYLE}{extra}</style>
</helmet>
<div dir="rtl" style="width: {W}px; height: {H}px; position: relative; overflow: hidden; background: {T['bg']}; font-family: {FB}; color: {INK}">
{DEFS_SVG}
  {sea()}
  {SCENE}
    {header()}
  </div>
  {route()}
  {water_light()}
  {''.join(island(i) for i in range(6))}
  {volc}{chest}
  <div style="position: absolute; inset: 0; pointer-events: none">{sparks}</div>
  {labels()}
  {badges()}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{W},"height":{H}}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''


os.makedirs(OUT, exist_ok=True)
write_board(os.path.join(OUT, 'SailorV2PlanN.dc.html'), board(), art=ART + ['#60B2E5', '#B4E2FD', '#B6CDFD', '#8F89FB', '#8C8DF9', '#FFF4D2', '#FFE7A0', '#B5E8FA', '#95D9EB', '#5EB7E8', '#3D9DD3'])
print('H', H)
