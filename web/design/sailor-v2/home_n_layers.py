"""Sailor v2 · home's scene in style N (soft glow gradients), alive (the user, 2026-11-29: "modern, colourful"; the
sunshine and its reflection are the main element and must stay detailed and animate well). A phone board (390 wide):
  - the sky from Gemini's clean plate (external/art-requests/09-home-image, round 3: N with the sun taken out);
  - the sea as seven vector bands traced from that plate (its colours and edges, measured), each drifting at its own pace,
    the far ones slower;
  - the light from Gemini's light layer (the sun, its glow, the light path, the sparkles on pure black) laid over with a
    its brightness as its transparency (the black drops out, the glow keeps its detail): the sun's glow breathes, the light path
    wavers with the water (a moving ripple displacement), a few sparkles twinkle on top.
Two boards: the reflection as a moving ripple (SailorV2HomeN), or as swaying strips with a light sweep
(SailorV2HomeN2, the user's pick to compare, 2026-11-29). Mock only; still with reduced motion. Usage: python3 home_n_layers.py <out-dir>"""
import json, math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sailor_tokens import T, S, FLOAT, SCENE_BIRDS, write_board
OUT = sys.argv[1]

PLATE = '/_blob/082e79750ddaa7f04495c605a2495458'   # 09-home-image/output/N/plate-gemini-1 (1652 wide here)
LIGHT = '/_blob/da7d450255fc3a6ceb2b39348c5213cb'   # 09-home-image/output/N/light-gemini-1
IW, IH, HZ0 = 2752, 1536, 768                        # the pictures' own size and horizon
PATH_PNG = ('/_blob/12653700b557c98de2358d52e0e5db83', 520, 785, 700, 350)   # the path baked: gold, its brightness as
GLOW_PNG = ('/_blob/b7bef5d97e1a8c345e594da6445b8ce3', 400, 298, 920, 470)   # transparency (09-home-image/card); x, y, w, h
SUN = (861, 768)                                     # the sun on the horizon (the glow's centre), the pictures' px
PATH_TOP = 785                                       # the light path's first stroke, under the glow's band
DISC = (861, 736, 171)                               # the sun's disc, measured on the light layer (cut by the horizon)

W, SH, HZ = 390, 323, 160                            # the board, the scene's height, the horizon on it (as the app: core lib/sailorVideoScene)
SC = 0.3                                             # the pictures' scale on a phone
LEFT = round(W * 0.33 - SUN[0] * SC)                 # the sun a third in from the left
TOP = round(HZ - HZ0 * SC)
PW, PH = round(IW * SC), round(IH * SC)
SX, SY = SUN[0] * SC + LEFT, HZ

# The sea's bands, measured on the plate (top edge in the pictures' px, top and bottom colours); far to near.
BANDS = [
    (768, '#3D9DD3', '#3B9BD2'),
    (844, '#5EB7E8', '#5DB8E8'),
    (931, '#96C8F5', '#86AAF8'),
    (1022, '#B4E2FD', '#B6CDFD'),
    (1106, '#8F89FB', '#8C8DF9'),
    (1160, '#89B1FB', '#66BBEE'),
    (1274, '#95D9EB', '#60B2E5'),
]
ART = [c for b in BANDS for c in b[1:]] + ['#FFF6D8', '#FFE7A0', '#FFF4D2']
PERIOD = 410 * SC                                    # a wave's length on the board
FT = "'Readex Pro', system-ui, sans-serif"; FB = "'IBM Plex Sans Arabic', 'Readex Pro', sans-serif"


def band(i, top, c1, c2):
    y0 = (top - HZ0) * SC + HZ
    amp = 0 if i == 0 else 3.6 + 0.5 * i
    phase = (i * 0.37) % 1
    xs = [x * 4 for x in range(-1, int((W + PERIOD * 2) / 4) + 2)]
    edge = ' '.join(f'L{x:.1f} {y0 + amp * math.sin(2 * math.pi * (x / PERIOD + phase)):.2f}' for x in xs)
    d = f'M{xs[0]} {SH + 4} {edge} L{xs[-1]} {SH + 4} Z'
    dur = [30, 22, 18, 15, 13, 11, 9][i]
    return (f'<linearGradient id="nb{i}" x1="0" y1="{y0 - amp:.1f}" x2="0" y2="{min(SH, y0 + 40):.1f}" gradientUnits="userSpaceOnUse">'
            f'<stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient>',
            f'<g class="n-drift" style="animation-duration: {dur}s; --p: {-PERIOD:.1f}px"><path d="{d}" fill="url(#nb{i})"/></g>')


def sparkles():
    rnd = random.Random(7)
    out = ''
    for k in range(7):
        x = SX + rnd.uniform(-70, 75); y = rnd.uniform(HZ + 10, HZ + 100); s = rnd.choice([7, 9, 11])
        out += (f'<svg class="n-twinkle" aria-hidden="true" width="{s}" height="{s}" viewBox="0 0 10 10" style="left: {x:.0f}px; top: {y:.0f}px; '
                f'animation-delay: {rnd.uniform(0, 3):.2f}s; animation-duration: {rnd.uniform(2.4, 3.8):.2f}s">'
                f'<path d="M5 0 Q5.6 4.4 10 5 Q5.6 5.6 5 10 Q4.4 5.6 0 5 Q4.4 4.4 5 0Z" fill="#FFF6D8"/></svg>')
    return out


def light(part):
    # A screen blend washed the light out to white (the sky is pale, the path's gold turned white on the blue), so the
    # light's brightness becomes its transparency, drawn normally: above the horizon in the sun's own yellow
    # (#nSunAlpha), on the sea in a pale gold after the ripple moves it (#nRipple; its own colours went muddy grey where faint); the glow tightened.
    # The water's light starts where the path does (785 in the pictures' px): the glow's band just under the sun
    # (768–784) turned into a pale strip that the ripple set wobbling.
    clip = f'inset(0 0 {SH - HZ}px 0)' if part == 'sun' else f'inset({HZ + (PATH_TOP - HZ0) * SC:.1f}px 0 0 0)'
    inner = 'n-breathe' if part == 'sun' else 'n-shimmer'
    filt = 'filter: url(#nSunAlpha);' if part == 'sun' else 'filter: url(#nRipple);'
    blend = ''
    # The disc itself drawn crisp in the sun's colour (token), over the glow and steady while the glow breathes: from the
    # layer in one colour it melted into its glow, softer than N's.
    disc = ''
    if part == 'sun':
        cx, cy, r = DISC[0] * SC + LEFT, DISC[1] * SC + TOP, DISC[2] * SC
        disc = (f'<svg width="{W}" height="{SH}" viewBox="0 0 {W} {SH}" aria-hidden="true" style="position: absolute; inset: 0">'
                f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="{S["world"]["sun"]}"/></svg>')
    return (f'<div style="position: absolute; inset: 0; clip-path: {clip}; {blend} pointer-events: none">'
            f'<div class="{inner}" style="position: absolute; inset: 0; transform-origin: {SX:.0f}px {SY}px">'
            f'<img src="{LIGHT}" alt="" style="position: absolute; left: {LEFT}px; top: {TOP}px; width: {PW}px; height: {PH}px; max-width: none; {filt}"></div>{disc}</div>')


# The light path's strokes, measured on the light layer (row bands between the gaps, the pictures' px), near to far
# sway more; the last two hold the scattered glints.
STRIPS = [(785, 820), (820, 876), (876, 906), (906, 936), (936, 1000), (1000, 1130)]


def baked(png, extra=''):
    url, x, y, w, h = png
    return f'<img src="{url}" alt="" style="position: absolute; left: {x * SC + LEFT:.1f}px; top: {y * SC + TOP:.1f}px; width: {w * SC:.1f}px; height: {h * SC:.1f}px; max-width: none; {extra}">'


def sun_baked():
    # The sun from the baked glow (no filter at run time), the disc crisp on top, steady while the glow breathes.
    cx, cy, r = DISC[0] * SC + LEFT, DISC[1] * SC + TOP, DISC[2] * SC
    return (f'<div style="position: absolute; inset: 0; clip-path: inset(0 0 {SH - HZ}px 0); pointer-events: none">'
            f'<div class="n-breathe" style="position: absolute; inset: 0; transform-origin: {SX:.0f}px {SY}px">{baked(GLOW_PNG)}</div>'
            f'<svg width="{W}" height="{SH}" viewBox="0 0 {W} {SH}" aria-hidden="true" style="position: absolute; inset: 0">'
            f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="{S["world"]["sun"]}"/></svg></div>')


def sea_strips():
    # 1 · Swaying strips: each stroke band of the baked path moves sideways on its own rhythm, out of step, and dims a
    # little; the edges stay clean (nothing distorted). 3 · A light sweep: now and then a soft band of brightness slides
    # down the path (a gradient masked by the path's own shape). Transforms, opacity and one small mask: no filters at
    # run time (the first try, filtering the big layer per frame, stalled the browser), so the phone can do the same.
    out = ''
    for k, (a, b) in enumerate(STRIPS):
        top = round(HZ + (a - HZ0) * SC); bottom = round(HZ + (b - HZ0) * SC)   # whole px: a fractional cut drew the seam twice
        amp = 1.2 + 0.7 * k; dur = [3.4, 3.9, 3.1, 4.3, 3.6, 4.8][k]; delay = [0, -1.3, -0.6, -2.1, -0.9, -1.7][k]
        out += (f'<div style="position: absolute; inset: 0; clip-path: inset({top:.1f}px 0 {SH - bottom:.1f}px 0); pointer-events: none">'
                f'<div class="n-sway" style="position: absolute; inset: 0; --a: {amp:.1f}px; animation-duration: {dur}s; animation-delay: {delay}s">{baked(PATH_PNG)}</div></div>')
    url, x, y, w, h = PATH_PNG
    bx, by, bw, bh = x * SC + LEFT, y * SC + TOP, w * SC, h * SC
    out += (f'<div class="n-sweep" style="position: absolute; left: {bx:.1f}px; top: {by:.1f}px; width: {bw:.1f}px; height: {bh:.1f}px; pointer-events: none; '
            f'-webkit-mask-image: url({url}); mask-image: url({url}); -webkit-mask-size: 100% 100%; mask-size: 100% 100%"></div>')
    return out


# The reflection as glints (the user, 2026-11-29: the traced outline waving looked like spilled oil and the waves made
# no sense): sunlight on water is many thin horizontal glints, one on each small wave facing the sun, stacked under it;
# the column's sides only seem to wave because each glint keeps growing and shrinking as its wave passes. So: pills
# with soft fading ends, thin and close near the horizon, thicker and further apart nearer (perspective), their lengths
# following N's path (the traced outline, n_path_trace.json); each stretches and shrinks about the sun's line and
# brightens a little, the rhythm running from the horizon toward the viewer. The small glints twinkle around it.
TRACE = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'n_path_trace.json'), encoding='utf-8'))
GLINT_T, GLINT_LEN = 1.6, 26        # faster (the user)
FLICKER_LOOP, FLICKER_APART = 30, 20      # the flickers' timeline (s); how far apart nearby-in-time flashes are (px)             # one stretch's time (s); the rhythm's length down the path (board px)
GOLD_EDGE, GOLD_MID = '#FFE7A0', '#FFF4D2'


def path_width(by):
    # the path's half width at board y, from the traced outline (the png: 0.6 of the pictures' px, so 0.5 a board px)
    oy = 785 * SC + TOP
    best = None
    for rows in TRACE:
        for y, xl, xr in rows:
            d = abs(oy + y * 0.5 - by)
            if best is None or d < best[0]:
                best = (d, (xr - xl) * 0.5 / 2)
    return best[1] if best and best[0] < 6 else None


def sea_glints():
    out = f'<svg width="{W}" height="{SH}" viewBox="0 0 {W} {SH}" aria-hidden="true" style="position: absolute; inset: 0; pointer-events: none">'
    out += (f'<defs><linearGradient id="nGl" x1="0" y1="0" x2="1" y2="0">'
            f'<stop offset="0" stop-color="{GOLD_EDGE}" stop-opacity="0"/><stop offset="0.18" stop-color="{GOLD_EDGE}" stop-opacity="0.9"/>'
            f'<stop offset="0.5" stop-color="{GOLD_MID}"/><stop offset="0.82" stop-color="{GOLD_EDGE}" stop-opacity="0.9"/>'
            f'<stop offset="1" stop-color="{GOLD_EDGE}" stop-opacity="0"/></linearGradient>'
            f'<radialGradient id="nGlW">'                                  # the flickers: white points, soft edge (the user)
            f'<stop offset="0" stop-color="#FFFFFF"/><stop offset="0.45" stop-color="#FFFFFF" stop-opacity="0.95"/>'
            f'<stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient></defs>')
    y, gap = HZ + 6.0, 2.2
    k = 0
    while y < SH - 4:
        half = path_width(y)
        depth = (y - HZ) / (SH - HZ)
        h = 3.2 + 6.5 * depth
        if half:
            half *= 1.08
            delay = ((y - HZ) / GLINT_LEN * GLINT_T) % GLINT_T - GLINT_T
            out += (f'<g class="n-glint-row" style="animation-delay: {delay:.2f}s; transform-origin: {SX:.1f}px {y:.1f}px">'
                    f'<rect x="{SX - half:.1f}" y="{y - h / 2:.1f}" width="{2 * half:.1f}" height="{h:.1f}" rx="{h / 2:.1f}" fill="url(#nGl)"/></g>')
        y += gap + h
        gap *= 1.1
        k += 1
    # Flickers (the user: the round dots looked like plates; then: never close to each other, never straight back in
    # the same place): tiny glint streaks, the column's soft-ended shape, each catching the light for a moment. A
    # timeline written ahead (FLICKER_LOOP s, played on a loop): flashes at uneven gaps, each at a new spot at least
    # FLICKER_APART px from any spot lit in the last few seconds, not back near a spot within 6 s; often (the user: more
    # of them) and only on the reflection's sides (not far from it).
    rnd = random.Random(9)
    events, t = [], 0.4
    while t < FLICKER_LOOP - 0.8:
        for _ in range(200):
            side = rnd.choice([-1, 1])
            gy = rnd.uniform(HZ + 22, SH - 10)                          # not right under the sun (the user)
            half = (path_width(gy) or 30) * 1.08
            gx = SX + side * rnd.uniform(half * 0.45, half + 12)        # on the reflection's sides, never far from it
            if all(math.hypot(gx - ex, gy - ey) >= FLICKER_APART or t - et > 2.5 for et, ex, ey in events) \
                    and all(math.hypot(gx - ex, gy - ey) >= 12 or t - et > 6 for et, ex, ey in events):
                events.append((t, gx, gy))
                break                                              # no spot keeps the rules: skip this moment
        t += rnd.uniform(0.22, 0.5)                                 # fewer (the user)
    for et, gx, gy in events:
        depth = (gy - HZ) / (SH - HZ)
        r = rnd.uniform(1.7, 2.5) * (0.8 + 0.7 * depth)                 # round white points (the user), bigger nearer
        # flat ovals (wider: the user), as the glints in Gemini's picture, white at 70% with a sharp edge, over a soft white glow that
        # fades out around them (the user); the two pulse together
        out += (f'<g class="n-flicker" style="animation-delay: {et - FLICKER_LOOP:.2f}s">'
                f'<ellipse cx="{gx:.1f}" cy="{gy:.1f}" rx="{r * 5.0:.1f}" ry="{r * 2.0:.1f}" fill="url(#nGlW)" fill-opacity="0.55"/>'
                f'<ellipse cx="{gx:.1f}" cy="{gy:.1f}" rx="{r * 2.9:.1f}" ry="{r * 0.75:.1f}" fill="#FFFFFF" fill-opacity="0.7"/></g>')
    return out + '</svg>'


# Sailor 1's birds (the user: "same as the birds in Sailor v1's hero"; web components/sailor/WelcomeScene, core
# lib/sailorScene): two thin strokes in a soft V, the scene's bird colour, at its place and size (in the drawn scene's
# units, 390 px = 362 units), crossing the sky slowly (U/9 s) and round again, bobbing, their wings beating twice
# then gliding (the outline morphs, the bird never turns over), out of step with each other.
UNIT = 390 / 362


def wings(w, pose):
    return (f'M{-2 * w} 0 q{w} {-w} {2 * w} {0.4 * w} q{w} {-w} {2 * w} {-0.4 * w}' if pose == 'up'
            else f'M{-2 * w} {0.9 * w} q{w} {-0.4 * w} {2 * w} {-0.5 * w} q{w} {0.1 * w} {2 * w} {0.5 * w}')


def birds():
    U = W / UNIT
    bx, by = U * 0.25, 60                                   # Arabic (the scene's rtl place)
    out = (f'<svg width="{W}" height="{SH}" viewBox="0 0 {W} {SH}" aria-hidden="true" style="position: absolute; inset: 0; pointer-events: none">'
           f'<g transform="scale({UNIT:.4f})"><g class="n-birds" style="--from: {-bx - 70:.0f}px; --to: {U - bx + 30:.0f}px; animation-duration: {round(U / 9)}s">')
    for x, y, w, delay in ((bx, by, 5, 0), (bx + 34, by + 18, 4, 0.45)):
        vals = ';'.join([wings(w, 'up'), wings(w, 'down'), wings(w, 'up'), wings(w, 'down'), wings(w, 'up'), wings(w, 'up')])
        out += (f'<g transform="translate({x + 2 * w:.1f} {y})"><g class="n-bob" style="animation-delay: {delay * 3}s">'
                f'<path d="{wings(w, "up")}" stroke="{SCENE_BIRDS}" stroke-width="1.6" fill="none" stroke-linecap="round">'
                f'<animate attributeName="d" dur="2.4s" begin="{delay}s" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.12;0.25;0.37;0.5;1" '
                f'keySplines="0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1" values="{vals}"/></path></g></g>')
    return out + '</g></g></svg>'


def board(mode='ripple'):
    defs, paths = zip(*(band(i, *b) for i, b in enumerate(BANDS)))
    wk = S['week']['light']
    week = f'''<div style="position: relative; z-index: 2; margin: -86px 16px 0; border-radius: 24px; background: linear-gradient(160deg, {wk['from']}, {wk['to']}); box-shadow: 0 0 0 1px {wk['ring']}, {FLOAT}; padding: 16px; display: flex; flex-direction: column; gap: 2px; color: {wk['ink']}">
      <span style="font-family: {FT}; font-size: 20px; font-weight: 600">أسبوعك</span>
      <span style="font-size: 13px; color: {wk['muted']}">3 أيام من 3 · أحسنت!</span>
      <span style="height: 52px"></span>
    </div>'''
    return f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>{dict(ripple='Sailor v2 · home, style N alive', strips='Sailor v2 · home, style N, swaying light', glints='Sailor v2 · home, style N, the reflection as glints')[mode]}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600;700&amp;family=IBM+Plex+Sans+Arabic:wght@400;500;600&amp;display=swap">
<style>
body{{margin:0}}
.n-drift{{animation: n-drift linear infinite}}
@keyframes n-drift{{from{{transform: translateX(0)}}to{{transform: translateX(var(--p))}}}}
.n-breathe{{animation: n-breathe 6s ease-in-out infinite}}
@keyframes n-breathe{{0%,100%{{transform: scale(1); opacity: 0.9}}50%{{transform: scale(1.045); opacity: 1}}}}
.n-shimmer{{animation: n-shimmer 4.5s ease-in-out infinite}}
@keyframes n-shimmer{{0%,100%{{transform: scaleX(1); opacity: 0.95}}50%{{transform: scaleX(1.04); opacity: 1}}}}
.n-twinkle{{position: absolute; opacity: 0; animation: n-twinkle 3s ease-in-out infinite}}
@keyframes n-twinkle{{0%,100%{{opacity: 0; transform: scale(0.5) rotate(0deg)}}45%,55%{{opacity: 1; transform: scale(1.1) rotate(20deg)}}}}
@keyframes n-sway{{0%,100%{{transform: translateX(calc(var(--a) * -1)); opacity: 0.88}}50%{{transform: translateX(var(--a)); opacity: 1}}}}
.n-sway{{animation: n-sway 3.6s ease-in-out infinite}}
.n-sweep{{background: linear-gradient(to bottom, transparent 0%, rgba(255,255,255,0.85) 50%, transparent 100%) no-repeat; background-size: 100% 40%; background-position: 0 -60%; animation: n-sweep 7s ease-in-out infinite}}
@keyframes n-sweep{{0%{{background-position: 0 -60%}}40%,100%{{background-position: 0 160%}}}}
.n-glint{{animation: n-glint 3s ease-in-out infinite}}
@keyframes n-glint{{0%,100%{{opacity: 0.25}}50%{{opacity: 1}}}}
.n-flicker{{opacity: 0; animation: n-flicker 30s linear infinite}}
@keyframes n-flicker{{0%{{opacity: 0}}1.5%,2.5%{{opacity: 1}}4%,100%{{opacity: 0}}}}   /* one soft pulse, ~1.2 s (the user: back to fading in and out, over a ray's entrance) */
.n-glint-row{{animation: n-glint-row 1.6s ease-in-out infinite}}
@keyframes n-glint-row{{0%,100%{{transform: scaleX(0.8); opacity: 0.78}}50%{{transform: scaleX(1.06); opacity: 1}}}}
.n-birds{{animation: n-birds linear infinite}}
@keyframes n-birds{{from{{transform: translateX(var(--from))}}to{{transform: translateX(var(--to))}}}}
.n-bob{{animation: n-bob 3.6s ease-in-out infinite}}
@keyframes n-bob{{50%{{transform: translateY(-4px)}}}}
@media (prefers-reduced-motion: reduce){{.n-drift,.n-breathe,.n-shimmer,.n-twinkle,.n-sway,.n-sweep,.n-glint,.n-glint-row,.n-flicker,.n-birds,.n-bob{{animation: none}}}}
</style>
</helmet>
<div dir="rtl" style="width: {W}px; height: 560px; position: relative; overflow: hidden; background: {T['bg']}; font-family: {FB}; color: {T['text']}">
  <svg width="0" height="0" aria-hidden="true" style="position: absolute">
    <filter id="nRipple" x="-5%" y="-10%" width="110%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.006 0.09" numOctaves="2" seed="4">
        <animate attributeName="baseFrequency" dur="8s" values="0.006 0.09;0.008 0.11;0.006 0.09" repeatCount="indefinite"/>
      </feTurbulence>
      <feDisplacementMap in="SourceGraphic" scale="6" xChannelSelector="R" yChannelSelector="G" result="moved"/>
      <feColorMatrix in="moved" type="matrix" values="0 0 0 0 1  0 0 0 0 0.93  0 0 0 0 0.68  0.7 0.9 0.2 0 0"/>
      <feComponentTransfer><feFuncA type="gamma" amplitude="1" exponent="1.6" offset="0"/></feComponentTransfer>
    </filter>
    <filter id="nGold" color-interpolation-filters="sRGB">
      <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 0.93  0 0 0 0 0.68  0.7 0.9 0.2 0 0"/>
      <feComponentTransfer><feFuncA type="gamma" amplitude="1" exponent="1.6" offset="0"/></feComponentTransfer>
    </filter>
    <filter id="nSunAlpha" color-interpolation-filters="sRGB">
      <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 0.90  0 0 0 0 0.55  0.6 0.9 0.1 0 0"/>
      <feComponentTransfer><feFuncA type="gamma" amplitude="1" exponent="2.2" offset="0"/></feComponentTransfer>
    </filter>
  </svg>
  <div style="position: relative; height: {SH}px; overflow: hidden">
    <img src="{PLATE}" alt="" style="position: absolute; left: {LEFT}px; top: {TOP}px; width: {PW}px; height: {PH}px; max-width: none">
    <svg width="{W}" height="{SH}" viewBox="0 0 {W} {SH}" aria-hidden="true" style="position: absolute; inset: 0">
      <defs>{''.join(defs)}</defs>
      {''.join(paths)}
    </svg>
    {light('sun') if mode == 'ripple' else sun_baked()}
    {light('sea') if mode == 'ripple' else sea_strips() if mode == 'strips' else sea_glints()}
    {sparkles() if mode != 'glints' else ''}
    {birds()}
    <div style="position: absolute; top: 0; left: 0; right: 0; padding: 14px 16px; display: flex; justify-content: space-between; align-items: flex-start">
      <span style="display: flex; flex-direction: column; gap: 4px">
        <span style="font-size: 15px; font-weight: 500">أهلاً بك</span>
        <span style="font-family: {FT}; font-size: 28px; font-weight: 600; line-height: 1.1">ليان</span>
      </span>
      <span aria-label="الحساب" style="width: 48px; height: 48px; border-radius: 24px; background: {S['avatar']['main']['fill']}; color: {S['avatar']['main']['ink']}; font-family: {FT}; font-size: 20px; font-weight: 700; display: flex; align-items: center; justify-content: center">ل</span>
    </div>
  </div>
  {week}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{W},"height":560}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''


write_board(os.path.join(OUT, 'SailorV2HomeN.dc.html'), board('ripple'), art=ART)
write_board(os.path.join(OUT, 'SailorV2HomeN2.dc.html'), board('strips'), art=ART)
write_board(os.path.join(OUT, 'SailorV2HomeN3.dc.html'), board('glints'), art=ART)
