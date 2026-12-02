"""Sailor v2 · home's top, living water (the user, 2026-11-28: make home-day-1 alive: the sea's waves moving and
shining, the boat steady, the sail waving). The same board as home_live.py, scene A1 only, drawn in one SVG so the
painting can be filtered in place (free, no new images):
- the sea (below the horizon, minus the boat's hull) is a copy of the painting rippled by a moving displacement map
  (feTurbulence stretched sideways for waves, its offset drifting slowly back and forth), so the painted water and the
  reflections ripple while the islands and the boat stay put;
- the sun's light path pulses, sparkles come and go on it;
- the sail is a small copy rippled by a faster, finer map, so it flutters on a steady boat;
- depth while scrolling as before (the sky at half the scroll, the front at 0.15).
Usage: python3 home_water.py <out-dir>"""
import os, sys
OUT = sys.argv[1]
_here = os.path.dirname(os.path.abspath(__file__))
_s = open(os.path.join(_here, 'home_live.py'), encoding='utf-8').read()
_s = _s[:_s.index('os.makedirs(OUT')]
exec(_s)

A = SCENES['A1']
URL = A['url']
LEFT = round(W / 2 - A['cx'] * S); TOP = round(HZ - A['h'] * S)
HOR = A['h']                      # the horizon in the painting's px
BOAT_HULL = (670, 636, 84, 28)    # the hull's ellipse (cx, cy, rx, ry): kept out of the ripple
SAIL = (625, 495, 745, 620)       # the sail's box
SUN = A['sun']


def scene_svg():
    g = f'translate({LEFT} {TOP}) scale({S})'
    img = lambda extra='': f'<image href="{URL}" x="0" y="0" width="1536" height="1024" preserveAspectRatio="none" {extra}></image>'
    x0, y0, x1, y1 = SAIL
    return f'''<svg aria-hidden="true" width="{W}" height="{SH}" viewBox="0 0 {W} {SH}" style="position: absolute; inset: 0; display: block; overflow: hidden">
      <defs>
        <filter id="v2wSea" x="0" y="{HOR - 40}" width="1536" height="{1024 - HOR + 40}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse">
          <feTurbulence type="fractalNoise" baseFrequency="0.0035 0.045" numOctaves="2" seed="7" x="-700" y="{HOR - 40}" width="2936" height="{1024 - HOR + 40}" result="n"></feTurbulence>
          <feOffset in="n" dx="0" dy="0" result="m"><animate attributeName="dx" values="0;520;0" dur="34s" repeatCount="indefinite" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1"></animate></feOffset>
          <feDisplacementMap in="SourceGraphic" in2="m" scale="13" xChannelSelector="R" yChannelSelector="G"></feDisplacementMap>
        </filter>
        <filter id="v2wSail" x="{x0 - 10}" y="{y0 - 10}" width="{x1 - x0 + 20}" height="{y1 - y0 + 20}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse">
          <feTurbulence type="fractalNoise" baseFrequency="0.018 0.03" numOctaves="1" seed="3" x="{x0 - 200}" y="{y0 - 10}" width="{x1 - x0 + 400}" height="{y1 - y0 + 20}" result="n"></feTurbulence>
          <feOffset in="n" dx="0" dy="0" result="m"><animate attributeName="dx" values="0;120;0" dur="5.5s" repeatCount="indefinite" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1"></animate></feOffset>
          <feDisplacementMap in="SourceGraphic" in2="m" scale="7" xChannelSelector="R" yChannelSelector="G"></feDisplacementMap>
        </filter>
        <filter id="v2wSoft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="10"></feGaussianBlur></filter>
        <mask id="v2wSeaMask" maskUnits="userSpaceOnUse" x="0" y="0" width="1536" height="1024">
          <g filter="url(#v2wSoft)">
            <rect x="0" y="{HOR + 6}" width="1536" height="{1024 - HOR}" fill="#FFFFFF"></rect>
            <ellipse cx="{BOAT_HULL[0]}" cy="{BOAT_HULL[1]}" rx="{BOAT_HULL[2]}" ry="{BOAT_HULL[3]}" fill="#000000"></ellipse>
            <rect x="590" y="{y0}" width="160" height="{BOAT_HULL[1] - y0}" fill="#000000"></rect>
          </g>
        </mask>
        <mask id="v2wSailMask" maskUnits="userSpaceOnUse" x="0" y="0" width="1536" height="1024">
          <g filter="url(#v2wSoft)"><path d="M683 498 L740 504 L736 522 L702 522 L735 600 L690 614 L630 616 Z" fill="#FFFFFF"></path></g>
        </mask>
        <mask id="v2wFrontMask" maskUnits="userSpaceOnUse" x="0" y="0" width="1536" height="1024">
          <rect x="0" y="0" width="1536" height="1024" fill="url(#v2wFrontGrad)"></rect>
        </mask>
        <linearGradient id="v2wFrontGrad" x1="0" y1="0" x2="0" y2="1024" gradientUnits="userSpaceOnUse"><stop offset="{(A['front'] - 6) / 1024:.3f}" stop-color="#000000"></stop><stop offset="{(A['front'] + 34) / 1024:.3f}" stop-color="#FFFFFF"></stop></linearGradient>
        <radialGradient id="v2wPath" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#FFF6D8" stop-opacity="0.9"></stop><stop offset="1" stop-color="#FFF6D8" stop-opacity="0"></stop></radialGradient>
      </defs>
      <g class="drift"><g transform="translate(0 {{{{ skyY }}}})"><g transform="{g}">{img()}</g></g></g>
      <g transform="translate(0 {{{{ frontY }}}})"><g transform="{g}">
        {img('mask="url(#v2wFrontMask)"')}
        {img('filter="url(#v2wSea)" mask="url(#v2wSeaMask)"')}
        <ellipse cx="{SUN[0]}" cy="{(HOR + 1024) / 2 + 30}" rx="90" ry="{(1024 - HOR) / 2}" fill="url(#v2wPath)" style="mix-blend-mode: screen"><animate attributeName="opacity" values="0.15;0.55;0.15" dur="5s" repeatCount="indefinite"></animate></ellipse>
        {img('filter="url(#v2wSail)" mask="url(#v2wSailMask)"')}
      </g></g>
    </svg>'''


def sparks():
    import random
    rnd = random.Random(11)
    sx = SUN[0] * S + LEFT
    out = ''
    for _ in range(20):
        size = rnd.choice([3, 4, 5, 6])
        out += f'<span class="spark" style="left: {sx + rnd.uniform(-38, 38):.0f}px; top: {rnd.uniform(HZ + 8, SH - 30):.0f}px; width: {size}px; height: {size}px; animation-delay: {rnd.uniform(0, 3.4):.2f}s; animation-duration: {rnd.uniform(1.8, 3.4):.2f}s"></span>'
    return f'<div style="position: absolute; inset: 0; transform: translate3d(0, {{{{ frontY }}}}px, 0); pointer-events: none">{out}<span class="glow" style="left: {SUN[0] * S + LEFT - 70:.0f}px; top: {SUN[1] * S + TOP - 70:.0f}px"></span></div>'


html = board()
start = html.index('<sc-if value="{{ isA1 }}"')
end = html.index('<div style="position: absolute; z-index: 1; top: 0;')   # the greeting follows the scenes
html = html[:start] + scene_svg() + sparks() + '\n      ' + html[end:]
html = html.replace('<title>Sailor v2 · home, live</title>', '<title>Sailor v2 · home, living water</title>')
html = html.replace('"scene":{"editor":"enum","options":["B2","B1","A1","A2"],"default":"B2"},', '')
html = html.replace("const scene = this.props.scene || 'B2';", "const scene = 'A1';")
os.makedirs(OUT, exist_ok=True)
open(os.path.join(OUT, 'SailorV2HomeWater.dc.html'), 'w', encoding='utf-8').write(html)
print('wrote SailorV2HomeWater')
