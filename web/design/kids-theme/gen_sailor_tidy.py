"""Puts Sailor boards on the tokens (sailor_tokens.py): colours, type sizes, corner sizes, shadows, sticker frames, link colour.
Touches only UI styles outside <svg> (the painted art keeps its own colours). Idempotent.
Run last: gen_sailor.py → gen_sailor_merge.py → gen_layers.py → gen_deck_apply.py → gen_sailor_tidy.py <canvas root> [boards…]"""
import sys, re
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from sailor_tokens import COLOUR_MAP, FONT_MAP, SHADOW, PRIMARY
ROOT = sys.argv[1]
BOARDS = sys.argv[2:] or ['SailorHome', 'SailorHomeLayers', 'SailorSunMoon']

def radius(st):
    m = re.search(r'border-radius: (\d+(?:\.\d+)?)px', st)
    if not m: return st
    r = float(m.group(1))
    h = re.search(r'(?<![-\w])height: (\d+)px', st)
    if r >= 999 or (h and r >= int(h.group(1)) / 2 - 1): new = 999
    elif r <= 13: new = 12
    elif r <= 19: new = 16
    elif r <= 29: new = 24
    else: new = 32
    return st[:m.start()] + f'border-radius: {new}px' + st[m.end():]

def shadow(st, tag):
    m = re.search(r'box-shadow: ([^;]+)', st)
    if not m: return st
    v = m.group(1).strip()
    if tag == 'nav': new = f'0 0 0 1.5px #B5E8FA, {SHADOW["float"]}'
    elif '#F6DCC2' in v: new = f'0 0 0 1px #F6DCC2, {SHADOW["float"]}'
    elif re.fullmatch(r'0 0 0 1px #[0-9A-Fa-f]{6}', v) and '#D3E4F1' not in v: new = v
    elif v in (SHADOW['sticker'], SHADOW['float']) or v.startswith('0 0 0 1px #E6E8EF'): new = v
    else: new = SHADOW['sticker']
    return st[:m.start()] + f'box-shadow: {new}' + st[m.end():]

def fonts(st):
    def f(m):
        v = float(m.group(1)); v = int(v) if v == int(v) else v
        return f'font-size: {FONT_MAP.get(v, v)}px'
    return re.sub(r'font-size: (\d+(?:\.\d+)?)px', f, st)

def tidy_ui(seg):
    for a, b in COLOUR_MAP.items():
        seg = re.sub(re.escape(a), b, seg, flags=re.I)
    def style(m):
        tag, st = m.group(1), m.group(3)
        st = radius(shadow(fonts(st), tag)).replace('border: 4px solid #FFFFFF', 'border: 3px solid #FFFFFF')
        return f'<{tag}{m.group(2)}style="{st}"'
    seg = re.sub(r'<(\w+)([^>]*?)style="([^"]*)"', style, seg)
    seg = seg.replace('background: #12141C; color: #FFFFFF', f'background: {PRIMARY[0]}; color: #FFFFFF')   # the main action: a softer black
    # every «عرض الكل» link in the accent
    def link(m):
        st = m.group(2)
        if 'color:' not in st: st += '; color: #5B2BD0'
        return f'<a{m.group(1)}style="{st}"{m.group(3)}>عرض الكل'
    return re.sub(r'<a([^>]*?)style="([^"]*)"([^>]*)>عرض الكل', link, seg)

for name in BOARDS:
    f = f'{ROOT}/project/{name}.dc.html'; s = open(f).read()
    parts = re.split(r'(<svg\b.*?</svg>)', s, flags=re.S)
    s = ''.join(p if p.startswith('<svg') else tidy_ui(p) for p in parts)
    open(f, 'w').write(s)
    print('tidied', name)
