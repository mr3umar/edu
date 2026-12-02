"""Sailor night · two small details side by side: the main buttons (near white now, or a softer moonlight) and the
practice progress bar (day water now, or a deeper sea). Usage: python3 gen_dark_details.py <canvas root>"""
import sys, json
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from sailor_tokens import NIGHT_UI as N
ROOT = sys.argv[1]; P = f'{ROOT}/project'
OPTS = [('الآن', 'الأزرار شبه بيضاء، والشريط بلون ماء النهار', dict(btn='#EEF1FA', ink='#0D1426', bar='#5CC3EE')),
        ('أهدأ ✓ المختار', 'الأزرار بلون ضوء القمر، والشريط بأزرق البحر الأعمق', dict(btn='#C9D3EA', ink='#0D1426', bar='#2E9BDA'))]
Q = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6"></path><circle cx="12" cy="17.5" r="0.6" fill="currentColor"></circle><circle cx="12" cy="12" r="9"></circle></svg>'
BOOK = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5C4.5 4 8 4 12 6c4-2 7.5-2 10-.5V19c-2.5-1.5-6-1.5-10 .5-4-2-7.5-2-10-.5z"></path><path d="M12 6v13.5"></path></svg>'

def block(name, line, o):
    carry = (f'<div style="display: flex; align-items: center; gap: 12px; border-radius: 24px; padding: 12px; background: {N["surface"]}">'
             f'<span style="flex: 0 0 52px; height: 52px; border-radius: 16px; background: #173352; color: #C9E8F5; display: flex; align-items: center; justify-content: center">{Q}</span>'
             f'<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px"><span style="display: flex; justify-content: space-between; gap: 8px">'
             f'<span style="font-size: 15px; font-weight: 600">أسئلة · الجبر</span><span style="font-size: 13px; color: {N["text-muted"]}">6 من 10</span></span>'
             f'<span style="height: 8px; border-radius: 999px; background: {N["surface-3"]}; overflow: hidden"><span style="display: block; width: 60%; height: 8px; border-radius: 999px; background: {o["bar"]}"></span></span></span>'
             f'<span style="height: 40px; padding: 0 14px; border-radius: 999px; background: {o["btn"]}; color: {o["ink"]}; display: inline-flex; align-items: center; font-size: 15px; font-weight: 600">أكمل</span></div>')
    cover = (f'<span style="position: relative; display: block; width: 120px; flex: none"><span style="display: flex; align-items: flex-end; aspect-ratio: 3 / 4; border-radius: 16px; border: 3px solid {N["surface"]}; '
             f'background: #3E7494; color: #FFFFFF; padding: 12px; box-sizing: border-box; transform: rotate(-3deg)"><span style="font-size: 17px; font-weight: 600">الرياضيات</span></span>'
             f'<span style="position: absolute; top: 128px; inset-inline-end: -6px; width: 44px; height: 44px; border-radius: 999px; background: {o["btn"]}; color: {o["ink"]}; '
             f'display: flex; align-items: center; justify-content: center; box-shadow: 0 6px 14px -8px rgba(0,0,0,0.6)">{BOOK}</span></span>')
    mapc = (f'<span style="flex: 1; position: relative; display: block; height: 170px; border-radius: 24px; background: linear-gradient(180deg, #2A6289, #1F4A78); overflow: hidden">'
            f'<span style="position: absolute; left: 50%; bottom: 12px; transform: translateX(-50%); height: 40px; padding: 0 16px; border-radius: 999px; background: {o["btn"]}; color: {o["ink"]}; '
            f'display: inline-flex; align-items: center; font-size: 15px; font-weight: 600; white-space: nowrap">افتح عالمك</span></span>')
    return (f'<div style="display: flex; flex-direction: column; gap: 10px"><span style="display: flex; flex-direction: column; gap: 2px; padding: 0 4px">'
            f'<span style="font-size: 17px; font-weight: 600">{name}</span><span style="font-size: 13px; color: {N["text-muted"]}">{line}</span></span>'
            f'{carry}<div style="display: flex; gap: 16px; align-items: flex-start">{cover}{mapc}</div></div>')

H = 980
html = f'''<!doctype html>
<html lang="ar" dir="rtl" data-theme="dark">
<head>
<meta charset="utf-8">
<title>البحّار – تفاصيل الداكن</title>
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
<div dir="rtl" style="width: 390px; min-height: {H}px; box-sizing: border-box; background: {N['bg']}; font-family: 'Readex Pro', system-ui, sans-serif; color: {N['text']}; padding: 20px 16px 32px; display: flex; flex-direction: column; gap: 28px">
  <span style="display: flex; flex-direction: column; gap: 4px; padding: 0 4px"><span style="font-size: 20px; font-weight: 600">الداكن · تفصيلان</span><span style="font-size: 13px; color: {N['text-muted']}">الأزرار الرئيسية وشريط التقدّم، كما في الرئيسية الليلية</span></span>
  {''.join(block(*o) for o in OPTS)}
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
open(f'{P}/SailorDarkDetails.dc.html', 'w').write(html)
c = json.load(open(f'{P}/canvas.json'))
X0 = 23008
if 'SailorDarkDetails.dc.html' not in c['boards']:
    for k, b in c['boards'].items():
        if b.get('page') == 'kids' and b['x'] >= X0 - 30: b['x'] += 470
    for k, nt in c['notes'].items():
        if nt.get('page') == 'kids' and nt['x'] >= X0 - 30: nt['x'] += 470
    c['order'].append('SailorDarkDetails.dc.html')
c['boards']['SailorDarkDetails.dc.html'] = {"x": X0, "y": 260, "w": 390, "h": H, "title": "Sailor night · main buttons and progress bar: now vs softer", "radius": 28, "page": "kids"}
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok')
