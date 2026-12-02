"""Sailor map · topic close up with a switcher (the user, 2026-11-17): the footpath board (gen_map_topic_tablet.py path)
for each topic of the first island, in one board; a row of topic chips under the header, tapping one pans the land to
that topic (its footpath from the main trail, its gems and cards, its name and counts, its Practise button).
The land is drawn once; each topic's view is a transform of it, the plants and landmarks on its footpath hidden while
it's shown. CSS only (radios), like the other boards.
Usage: python3 gen_map_topic_switch.py <canvas root>   (after gen_map_zoomin_tablet.py ... sketch route)"""
import json, os, sys
ROOT = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
P = f'{ROOT}/project'
CHIPS = 64
code = open(f'{here}/gen_map_topic_tablet.py').read()
RUNS = []
for j in range(6):
    os.environ.update(TOPIC=str(j), SWITCH='1', TOPBAR=str(112 + CHIPS))
    sys.argv = ['x', ROOT, 'path']
    G = {'__name__': 'switch', '__file__': f'{here}/gen_map_topic_tablet.py'}
    try:
        exec(code, G)
    except SystemExit:
        pass
    RUNS.append(G)
G0 = RUNS[0]
land, WW, HH, VW, VH, Z, W, H, TOP, FOOT = (G0[k] for k in ('land', 'WW', 'HH', 'VW', 'VH', 'Z', 'W', 'H', 'TOP', 'FOOT'))
gem, ic, HELP, FACE, round_, BACK, ZIN, ZOUT, NOW_CSS = (G0[k] for k in ('gem', 'ic', 'HELP', 'FACE', 'round_', 'BACK', 'ZIN', 'ZOUT', 'NOW_CSS'))

radios = ''.join(f'<input type="radio" name="ztopic" id="zt-{j}"{" checked" if j == 0 else ""} style="position: absolute; opacity: 0; pointer-events: none">' for j in range(6))
css = ''
for j, R in enumerate(RUNS):
    css += f'#zt-{j}:checked ~ .map .land {{ transform: translate({R["tx"]:.1f}px, {R["ty"]:.1f}px) scale({Z}); }}\n'
    css += f'#zt-{j}:checked ~ * .tj{j} {{ opacity: 1; visibility: visible; transition-delay: 420ms; }}\n'
    css += f'#zt-{j}:checked ~ .chips label[for="zt-{j}"] {{ background: #263048; color: #FFFFFF; box-shadow: none; }}\n'
    hide = [f'.fk00-{j}'] + [f'.{t}' for t in R['CUT_IDS']]
    css += f'#zt-{j}:checked ~ .map :is({", ".join(hide)}) {{ display: none; }}\n'

def layer(j, R, inner, extra=''):
    return f'<div class="tl tj{j}" style="{extra}">{inner}</div>'

# the header's words, one set per topic, in the same place
titles = ''.join(layer(j, R, f'''<span style="display: flex; flex-direction: column; gap: 2px">
    <span style="font-size: 13px; color: #5B6072">الرياضيات · الوحدة 1</span>
    <span style="font-size: 24px; font-weight: 600; color: #12141C">{R["TNAME"]}</span>
    <span style="display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: #5B6072">{gem("full" if R["TL"] else None, 14)} {R["TL"]} من {R["TT"]} تعلّمتها</span></span>''',
    'position: absolute; inset-inline-start: 0; top: 50%; transform: translateY(-50%)') for j, R in enumerate(RUNS))
chips = ''.join(f'<label for="zt-{j}"><span class="dot" style="background: {"#7C5CF0" if R["TL"] else "transparent"}; box-shadow: inset 0 0 0 1.5px #7C5CF0"></span>{R["TNAME"]}</label>' for j, R in enumerate(RUNS))
overlays = ''.join(layer(j, R,
    f'<div aria-hidden="true" style="position: absolute; inset: 0; background: radial-gradient(ellipse 460px 540px at {R["cx"]:.0f}px {R["cy"]:.0f}px, rgba(13,51,70,0) 70%, rgba(13,51,70,0.38) 100%)"></div>'
    f'{R["PATH_SVG"]}{R["cards"]}{R["more"]}', 'position: absolute; inset: 0') for j, R in enumerate(RUNS))
practise = ''.join(layer(j, R, f'تدرّب على {R["TNAME"]}', 'position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; white-space: nowrap') for j, R in enumerate(RUNS))

body = f'''{radios}
<div style="position: absolute; top: 0; left: 0; right: 0; height: 112px; display: flex; align-items: center; justify-content: space-between; padding: 0 24px; background: #DDF1FB; z-index: 3">
  <span style="display: flex; align-items: center; gap: 12px">{round_(BACK, "الرياضيات")}<span style="position: relative; width: 260px; height: 72px">{titles}</span></span>
  <span style="display: flex; gap: 4px; padding: 4px; border-radius: 999px; background: rgba(255,255,255,0.7)">{round_(ZIN, "تقريب", True)}{round_(ZOUT, "إبعاد")}</span>
</div>
<div class="chips" style="position: absolute; top: 112px; left: 0; right: 0; height: {CHIPS}px; display: flex; align-items: center; gap: 8px; padding: 0 24px; background: #DDF1FB; border-bottom: 1px solid rgba(38,48,72,0.08); z-index: 3; overflow-x: auto">{chips}</div>
<div class="map" style="position: absolute; left: 0; right: 0; top: {TOP}px; height: {VH}px; overflow: hidden; background: #2E9BDA">
  <div class="land" style="position: absolute; left: 0; top: 0; width: {WW}px; height: {HH}px; transform-origin: 0 0; transform: translate({G0["tx"]:.1f}px, {G0["ty"]:.1f}px) scale({Z})">{land}</div>
  {overlays}
</div>
<div style="position: absolute; left: 0; right: 0; bottom: 0; height: {FOOT}px; display: flex; align-items: center; justify-content: center; gap: 12px; padding: 0 24px; background: #FFFFFF; box-shadow: 0 -12px 28px -16px rgba(20,60,90,0.45); border-radius: 28px 28px 0 0">
  <span style="height: 56px; padding: 0 24px; border-radius: 18px; background: #263048; color: #FFFFFF; font-size: 17px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px">{ic(HELP, 20)}<span style="position: relative; width: 150px; height: 24px">{practise}</span></span>
  <span style="height: 56px; padding: 0 20px 0 12px; border-radius: 18px; background: #EEEAFF; color: #2E1A78; font-size: 17px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px">{FACE}اشرح لي</span>
</div>
'''
html = f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>البحّار – مواضيع الجزيرة</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;600;700&amp;display=swap">
<style>
body{{margin:0}}
{NOW_CSS}
.land {{ transition: transform 750ms cubic-bezier(.4, 0, .2, 1); }}
.tl {{ opacity: 0; visibility: hidden; transition: opacity 280ms, visibility 0s linear 280ms; }}
.chips label {{ flex: none; height: 44px; padding: 0 16px; box-sizing: border-box; border-radius: 999px; background: #FFFFFF; color: #12141C; box-shadow: 0 0 0 1px #E1E6F2;
  font-size: 15px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; transition: background 200ms, color 200ms; }}
.chips label:active {{ transform: scale(0.97); }}
.chips .dot {{ width: 9px; height: 9px; border-radius: 999px; }}
.fcard {{ animation: fbob 2.8s ease-in-out infinite; }}
.fshadow {{ animation: fshade 2.8s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }}
@keyframes fbob {{ 0%, 100% {{ transform: translateY(0); }} 50% {{ transform: translateY(-8px); }} }}
@keyframes fshade {{ 0%, 100% {{ transform: scale(1); opacity: 1; }} 50% {{ transform: scale(0.84); opacity: 0.7; }} }}
@media (prefers-reduced-motion: reduce) {{ .fcard, .fshadow {{ animation: none; }} .land {{ transition: none; }} }}
{css}
</style>
</helmet>
<div dir="rtl" style="position: relative; width: {W}px; height: {H}px; overflow: hidden; font-family: 'Readex Pro', system-ui, sans-serif; background: #2E9BDA">
{body}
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
name = 'SailorMapTopicSwitchTablet.dc.html'
open(f'{P}/{name}', 'w').write(html)
c = json.load(open(f'{P}/canvas.json'))
pb = c['boards']['SailorMapTopicPathTablet.dc.html']
if name not in c['order']: c['order'].append(name)
c['boards'][name] = {"x": pb['x'] + pb['w'] + 120, "y": pb['y'], "w": W, "h": H, "radius": 28, "page": "sailor-map",
                     "title": "Sailor map · topic close up, tablet: switch between the island's topics (chips), the land pans to each one's footpath"}
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok', len(html), [len(R['CUT_IDS']) for R in RUNS])
