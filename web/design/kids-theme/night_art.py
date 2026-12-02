"""Night version of painted art: every colour moves toward the night sea and loses some saturation;
lights (sun gold, flags, lamps) stay bright, whites become moonlit. Used by gen_sailor_night.py."""
import re, colorsys
NIGHT = (0x0D, 0x1A, 0x33)
LIGHTS = {'#FFC93D', '#FFD27A', '#FFE07A', '#FFE29A', '#8E78FF', '#7C5CF0', '#A996FF', '#FF8A6B', '#F07A5A'}
def _hex(c): return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
def night(c, k=0.46, sat=0.8, lights=True):
    cu = c.upper()
    if len(cu) != 7: return c
    if lights and cu in LIGHTS: k, sat = 0.14, 0.95
    elif cu == '#FFFFFF': k, sat = k * 0.4, 1   # moonlit paper stays light
    r, g, b = _hex(cu)
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    r, g, b = [int(x * 255) for x in colorsys.hls_to_rgb(h, l, s * sat)]
    r, g, b = [round(a + (n - a) * k) for a, n in zip((r, g, b), NIGHT)]
    return f'#{r:02X}{g:02X}{b:02X}'
def nightify(svg, k=0.46):
    svg = re.sub(r'#[0-9A-Fa-f]{6}\b', lambda m: night(m.group(0), k), svg)
    svg = re.sub(r'rgb\((\d+),\s*(\d+),\s*(\d+)\)', lambda m: night('#%02X%02X%02X' % tuple(map(int, m.groups())), k), svg)
    return mist(svg)

MIST = '#2E3D60'   # fog at night: unexplored places sink into the dark instead of glowing
def mist(svg):
    return re.sub(r'(<g opacity="[\d.]+" filter="url\(#\w*fogBlur\)">)(.*?)(</g>)',
                  lambda m: m.group(1) + re.sub(r'fill="#[0-9A-Fa-f]{6}"', f'fill="{MIST}"', m.group(2)) + m.group(3), svg, flags=re.S)
