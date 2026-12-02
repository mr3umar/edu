"""Sailor · weekly stars card, three colour options side by side: 1 Sunrise, 2 Shallow water, 3 Sand. All from the kit palette."""
import json, sys, os, re
ROOT = sys.argv[1]
STAR = 'M20 3.5l4.9 10 11 1.6-8 7.8 1.9 10.9L20 28.6l-9.8 5.2 1.9-10.9-8-7.8 11-1.6z'
GEM = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" style="vertical-align: -3px"><path d="M6 3h12l4 6-10 12L2 9z" fill="#7C5CF0"></path><path d="M2 9h20M9 3l3 18 3-18" stroke="#FFFFFF" stroke-width="1.2" fill="none" opacity="0.55"></path></svg>'
DAYS = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج']; LEARNED = [1, 1, 0, 1, 1, 0, 0]; TILT = [-8, 6, -4, 8, -6, 4, -2]
OPTIONS = [
  dict(n='1 · شروق', note='يكمل مشهد الترحيب فوقه: سماء صباحية ونجوم ذهبية',
       bg='linear-gradient(180deg, #FFF1DA 0%, #FFE2CC 100%)', ring='#F6DCC2', title='#12141C', sub='#7A5A3A',
       on='#FFC93D', onEdge='#FFFFFF', off='rgba(255,255,255,0.65)', offEdge='#F1D3B6', day='#5A3A12', dayOff='#A88A6A',
       chipBg='#FFD9CC', chipInk='#A3402A', pillBg='rgba(255,255,255,0.75)', pillInk='#5A3A12'),
  dict(n='2 · مياه ضحلة', note='الأكثر إشراقاً، ويفصل البطاقة عن الأقسام البيضاء تحتها',
       bg='linear-gradient(180deg, #C4F1F7 0%, #8ADCF0 100%)', ring='#9FE2F1', title='#0D3346', sub='#24607A',
       on='#FFC93D', onEdge='#FFFFFF', off='rgba(255,255,255,0.45)', offEdge='#FFFFFF', day='#0D3346', dayOff='#3F7A92',
       chipBg='#FFFFFF', chipInk='#0B5C54', pillBg='rgba(255,255,255,0.8)', pillInk='#0D3346'),
  dict(n='3 · رمل', note='دافئ وهادئ مثل الشاطئ؛ نجوم ذهبية وحروف بلون الخشب',
       bg='linear-gradient(180deg, #FCF4DF 0%, #F6E6BE 100%)', ring='#EFDDB2', title='#12141C', sub='#7A5A3A',
       on='#F2B33D', onEdge='#FFFFFF', off='#F3E5C4', offEdge='#E6D1A4', day='#8A5A2B', dayOff='#B49A74',
       chipBg='#DDF2C9', chipInk='#2F6B1F', pillBg='#FFFFFF', pillInk='#8A5A2B'),
]
def card(O):
    stars = ''.join(
        f'<span style="display: flex; flex-direction: column; align-items: center; gap: 6px">'
        f'<svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40" style="transform: rotate({t}deg)"><path d="{STAR}" fill="{O["on"] if l else O["off"]}" stroke="{O["onEdge"] if l else O["offEdge"]}" stroke-width="3" stroke-linejoin="round"></path></svg>'
        f'<span style="font-size: 12px; font-weight: 600; color: {O["day"] if l else O["dayOff"]}">{d}</span></span>'
        for d, l, t in zip(DAYS, LEARNED, TILT))
    return f'''
    <div style="display: flex; flex-direction: column; gap: 8px">
      <span style="display: flex; flex-direction: column; gap: 2px; padding: 0 4px"><span style="font-size: 15px; font-weight: 700">{O['n']}</span><span style="font-size: 12px; color: #4F5468">{O['note']}</span></span>
      <div style="background: {O['bg']}; border-radius: 28px; padding: 16px; display: flex; flex-direction: column; gap: 14px; box-shadow: 0 0 0 1px {O['ring']}">
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px">
          <span style="display: flex; flex-direction: column; gap: 2px">
            <span style="font-size: 17px; font-weight: 600; color: {O['title']}">نجومي هذا الأسبوع</span>
            <span style="font-size: 13px; color: {O['sub']}">تعلّمتِ 4 أيام، وهدفك 3</span>
          </span>
          <span style="padding: 6px 12px; border-radius: 999px; background: {O['chipBg']}; color: {O['chipInk']}; font-size: 13px; font-weight: 600">✓ هدف الأسبوع</span>
        </div>
        <div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px">{stars}</div>
        <span style="display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-radius: 16px; background: {O['pillBg']}; font-size: 14px; color: {O['pillInk']}"><b style="font-size: 17px; font-weight: 600">+23</b>{GEM}<span>معلومة هذا الأسبوع</span></span>
      </div>
    </div>'''
H = 1000
html = f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>البحّار – ألوان بطاقة الأسبوع</title>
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
<div dir="rtl" style="width: 390px; min-height: {H}px; box-sizing: border-box; background: #F4F5FB; font-family: 'Readex Pro', system-ui, sans-serif; color: #12141C; padding: 20px 16px 32px; display: flex; flex-direction: column; gap: 24px">
  <span style="display: flex; flex-direction: column; gap: 4px; padding: 0 4px"><span style="font-size: 22px; font-weight: 600">بطاقة الأسبوع · ثلاثة ألوان</span><span style="font-size: 13px; color: #4F5468">كلها من ألوان البحّار</span></span>
  {''.join(card(O) for O in OPTIONS)}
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
P = f'{ROOT}/project'
open(f'{P}/SailorWeekOptions.dc.html', 'w').write(html)
c = json.load(open(f'{P}/canvas.json'))
if 'SailorWeekOptions.dc.html' not in c['boards']:
    for k in ('KidsShapesHome', 'KidsShapesScreen', 'KidsShapesSoft', 'KidsShapesSky', 'KidsShapesMosaic'):
        c['boards'][k + '.dc.html']['x'] += 470
    c['notes']['kidsM']['x'] += 470; c['notes']['kidsMvar']['x'] += 470
    c['order'].append('SailorWeekOptions.dc.html')
c['boards']['SailorWeekOptions.dc.html'] = {"x": 7180, "y": 260, "w": 390, "h": H, "title": "Sailor · weekly stars card, colour options: sunrise, shallow water, sand", "radius": 28, "page": "kids"}
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok')
