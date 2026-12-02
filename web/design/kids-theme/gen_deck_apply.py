"""Puts the chosen Sailor deck (sun companion; notes + search as option 2: coloured buttons, white symbols, captions) on the Sailor home boards.
Run last: gen_sailor.py → gen_sailor_merge.py → gen_layers.py → gen_deck_apply.py <canvas root>."""
import sys, re, importlib.util
ROOT = sys.argv[1]; P = f'{ROOT}/project'
here = __file__.rsplit('/', 1)[0]
src = open(f'{here}/gen_sun_moon.py').read().split('\nH = ')[0]
g = {'__name__': 'sm', '__file__': f'{here}/gen_sun_moon.py'}; sys.argv = ['x', ROOT]; exec(src, g)
for name in ('SailorHome', 'SailorHomeLayers'):
    f = f'{P}/{name}.dc.html'; s = open(f).read()
    i = s.find('<nav aria-label="رفيقك"'); j = s.find('</nav>', i) + 6
    nav = (f'<nav aria-label="رفيقك" style="position: absolute; bottom: 16px; left: calc(50% - 126px); box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; '
           f'width: 252px; height: 88px; padding: 0 14px; border-radius: 34px; background: #FFFFFF; box-shadow: 0 0 0 1.5px #B5E8FA, 0 1px 2px rgba(18,20,28,0.06), 0 16px 34px -12px rgba(30,90,140,0.38)">'
           f'{g["side"](1, False, "ملاحظاتي", "n")}{g["companion"]("H" + name[-3:], g["SUN"])}{g["side"](1, False, "ابحث في كتبي", "s")}</nav>')
    open(f, 'w').write(s[:i] + nav + s[j:])
print('ok')
