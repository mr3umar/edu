"""The plan trail, simple paper islands, in dark mode (mock only), with the user's 2026-11-07 decisions:
no chest or «جمعت» box at the end (the flag only), any order, top to bottom.

Usage: python3 dark.py <out-dir>   (writes PlanTrailSimpleDark.dc.html, PlanIslandSheetDark.dc.html,
and the light board without the chest, PlanTrailSimple.dc.html, PlanIslandSheet.dc.html)

Runs simple.py (which runs plan.py and gen.py) up to its output, swaps the finish for the flag
alone, then maps the light palette to the dark one: the app's dark tokens (packages/tokens) for the
page and its cards, a night sea (deep navy bands), the white paper (shores, surf, pills, dots)
as dark grey paper, the islands' colours dimmed so they don't glare, shadows deeper.
"""
import os, re, sys
OUT = sys.argv[1]
_here = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(_here, 'simple.py'), encoding='utf-8').read()
_src = _src[:_src.index('body, th = plan_page()')]
_src = _src.replace("OUT = sys.argv[1]", "")
_src = _src.replace("_here = os.path.dirname(os.path.abspath(__file__))", f"_here = {_here!r}")
exec(_src)


def party_island(x, y):  # noqa: F811 - the end: the flag where the route ends, no chest (2026-11-07)
    flag = (f'<g filter="url(#paperS)">'
            f'<rect x="{x - 2}" y="{y - 96}" width="4" height="96" rx="2" fill="#4A5160"></rect>'
            f'<path d="M{x + 2} {y - 96} L{x + 54} {y - 80} L{x + 2} {y - 64}Z" fill="#7C5CFA"></path>'
            f'<circle cx="{x}" cy="{y - 98}" r="4" fill="#4A5160"></circle></g>')
    return flag + route_dot(x, y)


def no_box(html):
    """Drop the «جمعت 27» pill under the finish."""
    i = html.index('جمعت')
    a = html.rindex('<div style="position: absolute; top:', 0, i)
    b = html.index('</div>', i) + len('</div>')
    return html[:a] + html[b:]


def dim(hexc, k=0.7, sat=0.9):
    """An island colour for the night: darker, a little less saturated."""
    r, g, b = (int(hexc[i:i + 2], 16) for i in (1, 3, 5))
    m = (r + g + b) / 3
    r, g, b = (m + (c - m) * sat for c in (r, g, b))
    return '#%02X%02X%02X' % tuple(max(0, min(255, round(c * k))) for c in (r, g, b))


# The page and its cards: the app's dark tokens.
UI = {
    'background: #F3F4F8': 'background: #0F1012',
    'background: #FFFFFF': 'background: #1A1B1F',
    'background: #F1F2F6': 'background: #26282D',
    'background: #ECEEF3': 'background: #2A2C31',
    'background: #E2F6F3': 'background: #1B2D2B',
    'background: #EEEAFF': 'background: #25213A',
    'color: #12141C': 'color: #ECEDF0',
    'color: #5B6072': 'color: #A0A3AD',
    'color: #646A7E': 'color: #8E919B',
    'color: #0F766E': 'color: #6FD6C9',
    'color: #5B2BD0': 'color: #B7A8FF',
    'color: #2E1A78': 'color: #D9D1FF',
    'a{color:#5B2BD0}a:hover{color:#4A1FB0}': 'a{color:#B7A8FF}a:hover{color:#D9D1FF}',
    'background: #12141C; color: #FFFFFF': 'background: #ECEDF0; color: #0F1012',  # the primary button
    'stroke="#9AA0B2"': 'stroke="#6F7380"',  # the gem's outline (none learned yet)
    '0 0 0 1px #E6E8EF': '0 0 0 1px #2A2C31',
    'rgba(15,16,18,0.42)': 'rgba(0,0,0,0.6)',
    'rgba(18,20,28,0.45)': 'rgba(0,0,0,0.75)',
    'rgba(18,20,28,0.35)': 'rgba(0,0,0,0.6)',
    # the pills on the sea (labels, section names): dark paper
    'background: rgba(255,255,255,0.92)': 'background: rgba(30,32,38,0.94)',
    'background: rgba(255,255,255,0.94)': 'background: rgba(30,32,38,0.94)',
    'background: rgba(255,255,255,0.96)': 'background: rgba(30,32,38,0.96)',
    'rgba(28,58,96,0.35)': 'rgba(0,0,0,0.5)',
}

# The world: a night sea, grey paper, deeper shadows.
WORLD = {
    # sea bands, lightest to deepest
    '#D9EEF8': '#1B2C42', '#CBE7F5': '#172738', '#BCDFF2': '#132233', '#AED7EE': '#101D2C',
    # white paper (shores, the route's dots, discs' rims) as dark grey paper
    'fill="#FFFFFF"': 'fill="#2B2E35"',
    '#EEF2F7': '#22252B',                      # the cliffs' pale step
    'flood-color="#FFFFFF" flood-opacity="0.6"': 'flood-color="#9FB4CC" flood-opacity="0.22"',  # surf edge
    'rgba(255,255,255,0.98)': 'rgba(200,214,232,0.55)',  # the route's dots
    'rgba(255,255,255,0.85)': 'rgba(170,190,215,0.28)',  # waves and foam
    'rgba(255,255,255,0.9)': 'rgba(170,190,215,0.3)',
    'rgba(255,255,255,0.8)': 'rgba(170,190,215,0.26)',
    'rgba(255,255,255,0.55)': 'rgba(200,214,232,0.3)',
    'rgba(28,58,96,0.30)': 'rgba(0,0,0,0.55)',     # paper shadows
    'rgba(90,100,120,0.45)': 'rgba(150,170,195,0.3)',  # gulls
    'rgba(50,60,80,0.16)': 'rgba(0,0,0,0.4)',
}
# Each island's shore and land, and the objects' colours, dimmed for the night.
ISLAND = ['#F6E3B6', '#93CF7C', '#F3E2BC', '#6FB28A', '#F1D49A', '#E6BC72', '#B9DE86', '#E3DED6', '#9DB89A', '#DCEAF5', '#F7FBFE',
          '#8C96A3', '#A9B2BD', '#A3ABB5', '#9FA6AE']
for c in ISLAND:
    WORLD[c] = dim(c)


def darken(html):
    for table in (UI, WORLD):
        for a, b in table.items():
            html = html.replace(a, b)
    # the islands' objects drawn with rgba fills: dim them alike
    def rgba(m):
        r, g, b, a = (float(v) for v in m.group(1).split(','))
        if min(r, g, b) > 230:  # whites handled above
            return m.group(0)
        return f'rgba({round(r * 0.66)},{round(g * 0.66)},{round(b * 0.66)},{a:g})'
    return re.sub(r'rgba\(([0-9.]+,[0-9.]+,[0-9.]+,[0-9.]+)\)(?=")', rgba, html)


body, th = plan_page()
light_sheet = no_box(neutral_route(page('الخطة – جزيرة مفتوحة', 1280, 980, body + island_sheet())))
light = no_box(neutral_route(page('الخطة – قص ورق، جزر بسيطة', 1280, th + 420, body)))
for name, html in (('PlanTrailSimple.dc.html', light), ('PlanIslandSheet.dc.html', light_sheet),
                   ('PlanTrailSimpleDark.dc.html', darken(light).replace('قص ورق، جزر بسيطة', 'قص ورق، جزر بسيطة – داكن')),
                   ('PlanIslandSheetDark.dc.html', darken(light_sheet).replace('جزيرة مفتوحة', 'جزيرة مفتوحة – داكن'))):
    with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
        f.write(html)
print('ok', th + 420)
