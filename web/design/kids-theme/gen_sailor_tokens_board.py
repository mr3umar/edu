"""Sailor · tokens board (colours by role, world palette, tint/ink pairs, type, corners, shadows, spacing, icon families, sticker frame).
Usage: python3 gen_sailor_tokens_board.py <canvas root>"""
import sys, json
here = __file__.rsplit('/', 1)[0]; sys.path.insert(0, here)
from sailor_tokens import COVERS, COVER_INK, NIGHT_UI, UI, WORLD, PAIRS, TYPE, RADIUS, SHADOW, SPACE, SUNRISE, DECK
ROOT = sys.argv[1]; P = f'{ROOT}/project'
g = {'__name__': 'x', '__file__': f'{here}/gen_deck_icons.py'}; sys.argv = ['x', ROOT]
exec(open(f'{here}/gen_deck_icons.py').read().split('# ── plain system icons')[0], g)
I, svg = g['I'], g['svg']
h = {'__name__': 'y', '__file__': f'{here}/gen_sun_moon.py'}
exec(open(f'{here}/gen_sun_moon.py').read().split('\nH = ')[0], h)

MUTED = UI['text-muted'][0]
def head(t, s=''): return (f'<span style="display: flex; flex-direction: column; gap: 4px; padding: 0 4px"><span style="font-size: 20px; font-weight: 600">{t}</span>'
                           + (f'<span style="font-size: 13px; color: {MUTED}">{s}</span>' if s else '') + '</span>')
CARD = f'background: #FFFFFF; border-radius: 24px; padding: 16px; box-shadow: {SHADOW["ring"]}'
def sw(c, size=28, r=8):
    edge = 'box-shadow: inset 0 0 0 1px rgba(18,20,28,0.12);' if c in ('#FFFFFF', 'transparent') or c.startswith('#F') else ''
    bg = 'repeating-linear-gradient(45deg, #ECEEF3 0 4px, #FFFFFF 4px 8px)' if c == 'transparent' else c
    return f'<span style="width: {size}px; height: {size}px; border-radius: {r}px; background: {bg}; {edge} flex: none"></span>'
def row(*cells, cols='1fr auto auto'):
    return f'<div style="display: grid; grid-template-columns: {cols}; gap: 12px; align-items: center">{"".join(cells)}</div>'
def t(x, size=13, color='#12141C', w=400, mono=False):
    ff = "font-family: ui-monospace, monospace; direction: ltr; unicode-bidi: isolate;" if mono else ''
    return f'<span style="font-size: {size}px; font-weight: {w}; color: {color}; {ff}">{x}</span>'

ui_rows = ''.join(row(t(k, 13, '#12141C', 600, True), sw(l), sw(NIGHT_UI.get(k, d))) for k, (l, d) in UI.items())
sun_rows = ''.join(row(t('sunrise-' + k, 13, '#12141C', 600, True), sw(l), sw(d)) for k, (l, d) in SUNRISE.items() if isinstance(l, str))
deck_rows = ''.join(row(t('deck-' + k, 13, '#12141C', 600, True), sw(l), sw(d)) for k, (l, d) in DECK.items())
world = ''.join(f'<span style="display: flex; flex-direction: column; align-items: center; gap: 4px">{sw(v, 40, 12)}{t(k, 11.5 if False else 13, MUTED, 400, True)}</span>' for k, v in WORLD.items())
pairs = ''.join(f'<span style="display: inline-flex; align-items: center; height: 32px; padding: 0 12px; border-radius: 999px; background: {a}; color: {b}; font-size: 13px; font-weight: 600">{k}</span>' for k, (a, b) in PAIRS.items())
types = ''.join(f'<div style="display: flex; align-items: baseline; justify-content: space-between; gap: 12px"><span style="font-size: {s}px; font-weight: {w}">{d}</span>{t(n + " · " + str(s) + "/" + str(w), 13, MUTED, 400, True)}</div>' for n, s, w, d in TYPE)
radii = ''.join(f'<span style="display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center"><span style="width: 56px; height: 40px; border-radius: {min(r, 20)}px; background: {WORLD["waterHi"]}"></span>'
                f'{t(n + " · " + (str(r) if r < 999 else "∞"), 13, "#12141C", 600, True)}{t(d, 13, MUTED)}</span>' for n, r, d in RADIUS)
shadows = ''.join(f'<span style="display: flex; flex-direction: column; gap: 8px"><span style="height: 56px; border-radius: 16px; background: #FFFFFF; box-shadow: {SHADOW[k]}"></span>{t(k, 13, "#12141C", 600, True)}{t(d, 13, MUTED)}</span>'
                  for k, d in [('ring', 'بطاقات الواجهة المسطّحة'), ('sticker', 'ما فوق الرسم: رقائق، صور، أغلفة، أزرار الشريط'), ('float', 'ما يطفو: الشريط، بطاقة الأسبوع فوق المشهد')])
space = ''.join(f'<span style="display: flex; align-items: center; gap: 12px"><span style="width: {s * 4}px; height: 12px; border-radius: 999px; background: {WORLD["violet"]}"></span>{t(str(s) + "px", 13, MUTED, 400, True)}</span>' for s in SPACE)
fam = lambda art, n, d: (f'<span style="display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center"><span style="height: 56px; display: flex; align-items: center">{art}</span>'
                         f'{t(n, 13, "#12141C", 600)}{t(d, 13, MUTED)}</span>')
chev = '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#12141C" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"></path><path d="M6 6"></path></svg>'
families = (fam(svg(I['chest'], 44), 'أيقونات البحّار', 'اختيار، مكافآت، صفحات فارغة، احتفالات') +
            fam(h['side'](1, False, 'ملاحظاتي', 'n').split('<span style="font-size: 11px')[0].replace('<span style="display: flex; flex-direction: column; align-items: center; gap: 3px">', ''), 'رمز أبيض على زر ملوّن', 'أزرار الشريط فقط') +
            fam(chev, 'أيقونات النظام', 'رجوع، إغلاق، أسهم، حساب، إعدادات'))
avatar = f'<span style="width: 48px; height: 48px; box-sizing: border-box; border-radius: 999px; border: 3px solid #FFFFFF; background: {WORLD["sun"]}; color: #5A3A12; display: flex; align-items: center; justify-content: center; font-weight: 600; font-size: 17px; box-shadow: {SHADOW["sticker"]}">س</span>'

BOOK = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5C4.5 4 8 4 12 6c4-2 7.5-2 10-.5V19c-2.5-1.5-6-1.5-10 .5-4-2-7.5-2-10-.5z"></path><path d="M12 6v13.5"></path></svg>'
covers = ''.join(f'<span style="position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px"><span style="width: 64px; height: 86px; border-radius: 16px; border: 3px solid #FFFFFF; background: {c}; box-shadow: {SHADOW["sticker"]}"></span>'
                 f'<span style="position: absolute; top: 44px; width: 36px; height: 36px; border-radius: 999px; background: #FFFFFF; color: {COVER_INK}; display: flex; align-items: center; justify-content: center; box-shadow: {SHADOW["sticker"]}">{BOOK}</span>'
                 f'{t(c, 13, MUTED, 400, True)}</span>' for c in COVERS)
H = 3200
html = f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>البحّار – الرموز</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;600;700&amp;display=swap">
<style>
body{{margin:0}}
</style>
</helmet>
<div dir="rtl" style="width: 390px; min-height: {H}px; box-sizing: border-box; background: {UI['bg'][0]}; font-family: 'Readex Pro', system-ui, sans-serif; color: #12141C; padding: 20px 16px 32px; display: flex; flex-direction: column; gap: 24px">
  {head('رموز البحّار', 'طبقتان: عالم مرسوم وواجهة مسطّحة. ألوان الواجهة هي رموز التطبيق نفسها؛ البحّار يضيف ألوان العالم وبعض الأزواج')}
  {head('ألوان الواجهة', 'الفاتح من packages/tokens؛ والداكن ليلي أزرق للبحّار (بدل الرمادي)')}
  <div style="{CARD}; display: flex; flex-direction: column; gap: 10px">{ui_rows}</div>
  {head('بطاقة الأسبوع والشريط', 'الشروق خلف بطاقة الأسبوع؛ أزرار الشريط مرجان وبحر، وتغمق درجة في الداكن')}
  <div style="{CARD}; display: flex; flex-direction: column; gap: 10px">{sun_rows}{deck_rows}</div>
  {head('ألوان العالم', 'للرسم وللأغلفة وللأزرار الملوّنة؛ لا تُخترع ألوان خارجها')}
  <div style="{CARD}; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px 8px">{world}</div>
  {head('خلفية وحبر', 'كل نص على لون يأخذ حبر زوجه، لا الرمادي')}
  <div style="{CARD}; display: flex; flex-wrap: wrap; gap: 8px">{pairs}</div>
  {head('الخطوط', 'خمسة أحجام فقط، ولا شيء أصغر من 13 للأطفال · 600 للعناوين و400 للنص')}
  <div style="{CARD}; display: flex; flex-direction: column; gap: 14px">{types}</div>
  {head('الزوايا', 'أربعة أحجام ودائري')}
  <div style="{CARD}; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px 8px">{radii}</div>
  {head('الظلال', 'ثلاثة مستويات بلون واحد مائل للبحر')}
  <div style="{CARD}; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px">{shadows}</div>
  {head('المسافات', 'هوامش الجانبين 16، وبين الأقسام 24، وداخل البطاقة 16')}
  <div style="{CARD}; display: flex; flex-direction: column; gap: 10px">{space}</div>
  {head('ثلاث عائلات أيقونات', 'لكل عائلة مكانها، ولا تختلط')}
  <div style="{CARD}; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px">{families}</div>
  {head('الأغلفة وزر الغلاف', 'ألوان الأغلفة بالتناوب. زر الغلاف أبيض ورمزه بالكحلي الهادئ نفسه على كل غلاف؛ على الموجة إن كان للكتاب صورة')}
  <div style="{CARD}; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px 6px">{covers}</div>
  {head('إطار الملصق', 'إطار أبيض 3 فقط للأشياء الدائرية فوق لون أو رسم: الصورة الشخصية، أزرار الشريط، الرقائق فوق الأغلفة. البطاقات بلا إطار')}
  <div style="{CARD}; display: flex; align-items: center; gap: 16px; background: {WORLD['waterHi']}">{avatar}<span style="display: inline-flex; align-items: center; height: 32px; padding: 0 12px; border-radius: 999px; border: 3px solid #FFFFFF; background: {PAIRS['violet'][0]}; color: {PAIRS['violet'][1]}; font-size: 13px; font-weight: 600; box-shadow: {SHADOW['sticker']}">3 من 8</span></div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":390,"height":{H}}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
open(f'{P}/SailorTokens.dc.html', 'w').write(html)
c = json.load(open(f'{P}/canvas.json'))
if 'SailorTokens.dc.html' not in c['boards']:
    for k in ('KidsShapesHome', 'KidsShapesScreen', 'KidsShapesSoft', 'KidsShapesSky', 'KidsShapesMosaic'):
        c['boards'][k + '.dc.html']['x'] += 470
    c['notes']['kidsM']['x'] += 470; c['notes']['kidsMvar']['x'] += 470
    c['order'].append('SailorTokens.dc.html')
c['boards']['SailorTokens.dc.html'] = {"x": 10000, "y": 260, "w": 390, "h": H, "title": "Sailor · tokens: colours by role, world palette, pairs, type, corners, shadows, spacing, icon families", "radius": 28, "page": "kids"}
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok')
