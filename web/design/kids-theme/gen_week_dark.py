"""Sailor · dark weekly card, three colour options over the night scene. Usage: python3 gen_week_dark.py <canvas root>"""
import sys, re, json
ROOT = sys.argv[1]; P = f'{ROOT}/project'
s = open(f'{P}/SailorHomeDark.dc.html').read()
i = s.find('<div style="position: relative; z-index: 1; margin: -86px'); depth = 0
for m in re.finditer(r'<div\b|</div>', s[i:]):
    depth += 1 if m.group(0) == '<div' else -1
    if depth == 0: CARD = s[i:i + m.end()]; break
SCENE = re.search(r'<svg\b.*?</svg>', s, flags=re.S).group(0)
# what SailorHomeDark has now (option 1, chosen)
CUR = dict(bg='linear-gradient(180deg, #1A2A4F 0%, #16223F 100%)', ink='#ECEDF0', muted='#A9B6D6', faint='#6F7FA3', chip=('#3A2C17', '#F0B866'), edge='#1A2A4F', off='#2C3D66')
OPTS = [('1 · سماء الليل ✓ المختار', 'يكمل سماء المشهد فوقه كما يكمل الشروق سماء الصباح في الفاتح؛ نجوم ذهبية على كحلي',
         dict(bg='linear-gradient(180deg, #1A2A4F 0%, #16223F 100%)', ink='#ECEDF0', muted='#A9B6D6', faint='#6F7FA3', chip=('#3A2C17', '#F0B866'), edge='#1A2A4F', off='#2C3D66')),
        ('2 · رمادي التطبيق', 'مثل باقي البطاقات في الداكن؛ الأهدأ، والنجوم الذهبية وحدها تلمع',
         dict(bg='#1A1B1F', ink='#ECEDF0', muted='#A0A3AD', faint='#8E919B', chip=('#1B2D2B', '#6FD6C9'), edge='#1A1B1F', off='#34363C')),
        ('3 · بحر عميق', 'أزرق مخضرّ مثل الماء ليلاً؛ يربط البطاقة بالبحر تحتها',
         dict(bg='linear-gradient(180deg, #18303A 0%, #132830 100%)', ink='#ECEDF0', muted='#9EC3CF', faint='#5F8794', chip=('#3A2C17', '#F0B866'), edge='#18303A', off='#2A4A56'))]
def recolour(c, n, O):
    c = c.replace(CUR['bg'], O['bg']).replace(f'background: {CUR["chip"][0]}; color: {CUR["chip"][1]}', f'background: {O["chip"][0]}; color: {O["chip"][1]}')
    c = c.replace(f'color: {CUR["muted"]}', f'color: {O["muted"]}').replace(f'color: {CUR["faint"]}', f'color: {O["faint"]}').replace(f'color: {CUR["ink"]}', f'color: {O["ink"]}')
    c = c.replace(f'stroke="{CUR["edge"]}"', f'stroke="{O["edge"]}"').replace(f'stroke="{CUR["off"]}"', f'stroke="{O["off"]}"')
    c = c.replace('font-size: 17px; font-weight: 600">نجومي', f'font-size: 17px; font-weight: 600; color: {O["ink"]}">نجومي')
    return c.replace('margin: -86px 16px 0', 'margin: -86px 12px 0')
def scene(n): return re.sub(r'id="(\w+)"', lambda m: f'id="{m.group(1)}w{n}"', SCENE).replace('url(#', f'url(#').replace('")', '")')
def scene_ids(n):
    v = SCENE
    for k in set(re.findall(r'id="([^"]+)"', v)): v = v.replace(f'id="{k}"', f'id="{k}w{n}"').replace(f'url(#{k})', f'url(#{k}w{n})')
    return v
blocks = ''.join(f'''
  <div style="display: flex; flex-direction: column; gap: 8px">
    <span style="display: flex; flex-direction: column; gap: 2px; padding: 0 4px"><span style="font-size: 17px; font-weight: 600">{t}</span><span style="font-size: 13px; color: #A0A3AD">{d}</span></span>
    <div style="border-radius: 24px; overflow: hidden; background: #0F1012; padding-bottom: 16px">
      <div style="height: 150px; overflow: hidden; position: relative; background: #13355B"><div style="position: absolute; left: 0; right: 0; bottom: 0">{scene_ids(n)}</div></div>
      {recolour(CARD, n, O)}
    </div>
  </div>''' for n, (t, d, O) in enumerate(OPTS))
H = 1500
html = f'''<!doctype html>
<html lang="ar" dir="rtl" data-theme="dark">
<head>
<meta charset="utf-8">
<title>البحّار – بطاقة الأسبوع في الداكن</title>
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
<div dir="rtl" style="width: 390px; min-height: {H}px; box-sizing: border-box; background: #0F1012; font-family: 'Readex Pro', system-ui, sans-serif; color: #ECEDF0; padding: 20px 16px 32px; display: flex; flex-direction: column; gap: 24px">
  <span style="display: flex; flex-direction: column; gap: 4px; padding: 0 4px"><span style="font-size: 20px; font-weight: 600">بطاقة الأسبوع في الداكن · ثلاثة ألوان</span><span style="font-size: 13px; color: #A0A3AD">فوق مشهد الليل كما في الرئيسية</span></span>
  {blocks}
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
open(f'{P}/SailorWeekDark.dc.html', 'w').write(html)
c = json.load(open(f'{P}/canvas.json'))
if 'SailorWeekDark.dc.html' not in c['boards']:
    for k, b in c['boards'].items():
        if b.get('page') == 'kids' and b['x'] >= 11400: b['x'] += 470
    for k, nt in c['notes'].items():
        if nt.get('page') == 'kids' and nt['x'] >= 11400: nt['x'] += 470
    c['order'].append('SailorWeekDark.dc.html')
c['boards']['SailorWeekDark.dc.html'] = {"x": 11410, "y": 260, "w": 390, "h": H, "title": "Sailor · dark weekly card, colour options: night sky, graphite, deep sea", "radius": 28, "page": "kids"}
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok')
