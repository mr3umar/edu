"""Sailor · sun companion in light mode, moon companion in dark mode, with the welcome scene turning to night.
Usage: python3 gen_sun_moon.py <canvas root>  (reads the scene and the companion from project/SailorHome.dc.html)"""
import json, sys, re
ROOT = sys.argv[1]; P = f'{ROOT}/project'
home = open(f'{P}/SailorHome.dc.html').read()
COMP = open(__file__.rsplit('/', 1)[0] + '/companion_deck.html').read()  # the I5 deck's companion (dark), recoloured below
CIDS = sorted(set(re.findall(r'id="([^"]+)"', COMP)))
a = home.find('<svg aria-hidden="true" width="100%" viewBox="0 0 362 300"'); b = home.find('</svg>', a) + 6
SCENE = home[a:b]
SIDS = sorted(set(re.findall(r'id="([^"]+)"', SCENE)))

def retag(s, ids, tag):
    for k in ids: s = s.replace(f'id="{k}"', f'id="{k}{tag}"').replace(f'url(#{k})', f'url(#{k}{tag})')
    return s

# sun: a warmer, orange-leaning gold than the stars (#FFC93D) and a soft glow; moon: pale moonlight, night-blue face
SUN = dict(t0='#FFE08A', t1='#F2BE45', f0='#7A4A12', f1='#8C5A14', light='#FFFFFF', lop='0.45', glow='0 0 14px rgba(255,214,110,0.55)')  # a softer gold (user: the first too orange; a paler one tried, this kept)
MOON = dict(t0='#ECEDF0', t1='#C9D0D8', f0='#1E3F7A', f1='#2E1A78', light='#FFFFFF', lop='0.5', glow='0 0 16px rgba(201,216,245,0.45)')
def companion(tag, m, size=64):
    s = retag(COMP, CIDS, tag)
    s = (s.replace('rgb(38,40,52)', m['t0']).replace('rgb(18,19,26)', m['t1']).replace('rgb(96,225,210)', m['f0']).replace('rgb(168,150,255)', m['f1'])
          .replace('rgb(255,196,128)', m['light']).replace('stop-opacity="0.26"', f'stop-opacity="{m["lop"]}"'))
    s = s.replace('width="64" height="64"', f'width="{size}" height="{size}"').replace('width: 64px; height: 64px', f'width: {size}px; height: {size}px')
    return s.replace('display: inline-flex">', f'display: inline-flex; border-radius: {size // 2}px; filter: drop-shadow({m["glow"]})">', 1)

def night(scene):
    s = retag(scene, SIDS, 'N')
    rep = [('#FFF1DA', '#0E1630'), ('#E4F1FA', '#1A2A4F'), ('#CBE9F7', '#24406C'),
           ('stop-color="#FFE2A6" stop-opacity="0.95"', 'stop-color="#DCE6FF" stop-opacity="0.45"'), ('stop-color="#FFE2A6" stop-opacity="0"', 'stop-color="#DCE6FF" stop-opacity="0"'),
           ('fill="#FFD27A"', 'fill="#ECEDF0"'),
           ('<circle cx="85" cy="111" r="9" fill="#FFE6AE" opacity="0.8"></circle>',
            '<circle cx="101" cy="110" r="6" fill="#C9D0D8"></circle><circle cx="84" cy="126" r="4.5" fill="#C9D0D8"></circle><circle cx="99" cy="131" r="2.6" fill="#C9D0D8"></circle>'),
           ('#7FCFF0', '#2A5B8C'), ('#4DB4E6', '#1F4A78'), ('#5DBDE9', '#22507F'), ('#45ACE0', '#1C4672'), ('#3A9FD8', '#173D66'), ('fill="#2E9BDA"', 'fill="#13355B"'),
           # far islands: opaque, hazy (user, 2026-11-15: the sea's line showed through them)
           ('#81C19A', '#2B564B'), ('#98CFAD', '#2F5C52'), ('#A8D6BA', '#2F5855'), ('stroke="#E8D497" stroke-width="3"', 'stroke="#71868C" stroke-width="3"'),
           ('stroke-linecap="round" opacity="0.7"', 'stroke-linecap="round" opacity="0.3"'),
           ('#8E78FF', '#7A68D8'), ('#A996FF', '#8E7EE6'), ('#FF8A6B', '#C8664F'), ('#E86E52', '#A85441')]
    for x, y in rep: s = s.replace(x, y)
    s = re.sub(r'<path d="M196 60[^>]*></path>', ''.join(
        f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"></circle>' for x, y, r, c in
        [(196, 40, 1.6, '#FFFFFF'), (230, 70, 1.2, '#FFFFFF'), (262, 34, 1.8, '#FFE07A'), (300, 62, 1.3, '#FFFFFF'), (330, 30, 1.1, '#FFFFFF'),
         (160, 96, 1.2, '#FFFFFF'), (40, 50, 1.4, '#FFFFFF'), (20, 100, 1.1, '#FFFFFF'), (150, 30, 1.0, '#FFFFFF'), (280, 108, 1.2, '#FFE07A')]), s)
    glint = ''.join(f'<path d="M{92 - w} {y} h{2 * w}" stroke="#ECEDF0" stroke-width="2" stroke-linecap="round" opacity="{o}"></path>'
                    for y, w, o in [(158, 16, 0.5), (168, 22, 0.4), (182, 14, 0.35), (198, 20, 0.28), (216, 12, 0.22)])
    return s.replace('</svg>', glint + '</svg>')

GEM = ('<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" style="vertical-align: -3px"><path d="M6 3h12l4 6-10 12L2 9z" fill="#7C5CF0"></path>'
       '<path d="M2 9h20M9 3l3 18 3-18" stroke="#FFFFFF" stroke-width="1.2" fill="none" opacity="0.55"></path></svg>')
NOTES = ('<svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32"><rect x="5" y="4" width="18" height="25" rx="3" fill="#FFFFFF"></rect><rect x="5" y="4" width="5" height="25" rx="2.5" fill="#F07A5A"></rect>'
         '<path d="M13 11h6M13 16h6M13 21h4" stroke="#5CC3EE" stroke-width="2.2" stroke-linecap="round"></path><g transform="rotate(38 24 18)"><rect x="21.5" y="5" width="5" height="17" rx="1.2" fill="#FFC93D"></rect>'
         '<rect x="21.5" y="5" width="2.5" height="17" fill="#FFE07A"></rect><rect x="21.5" y="5" width="5" height="3.2" rx="1.2" fill="#F07A5A"></rect><path d="M21.5 22 H26.5 L24 27.5z" fill="#E0AC70"></path><path d="M23 25.3 H25 L24 27.5z" fill="#6B4A2B"></path></g></svg>')
SEARCH = ('<svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32"><path d="M19.5 19.5 L27 27" stroke="#A06D3C" stroke-width="5.5" stroke-linecap="round"></path><circle cx="13" cy="13" r="10" fill="#FFC93D"></circle>'
          '<circle cx="13" cy="13" r="7" fill="#B5E8FA"></circle><path d="M8.6 12 a4.6 4.6 0 0 1 4.4 -4.4" stroke="#FFFFFF" stroke-width="2.2" fill="none" stroke-linecap="round"></path></svg>')

def screen(dark):
    T = (dict(bg='#0F1012', surf='#1A1B1F', surf2='#26282D', text='#ECEDF0', muted='#A0A3AD', ring='transparent', pill='#1A1B1F', pillRing='#26282D',
              notesBg='#332A17', searchBg='#18303A', tileEdge='#1A1B1F', capInk='#A0A3AD', gemBg='rgba(26,27,31,0.88)', top='#13355B', fade='#0F1012',
              week='linear-gradient(180deg, #1A2A4F 0%, #16223F 100%)', weekRing='transparent', shadow='0 16px 34px -12px rgba(0,0,0,0.7)') if dark else
         dict(bg='#F4F5FB', surf='#FFFFFF', surf2='#F1F2F6', text='#12141C', muted='#4F5468', ring='#E8E9F1', pill='#FFFFFF', pillRing='#B5E8FA',
              notesBg='#FBE7B5', searchBg='rgba(181,232,250,0.55)', tileEdge='#FFFFFF', capInk='#3B3F52', gemBg='rgba(255,255,255,0.92)', top='#2E9BDA', fade='#F4F5FB',
              week='linear-gradient(180deg, #FFF1DA 0%, #FFE2CC 100%)', weekRing='#F6DCC2', shadow='0 16px 34px -12px rgba(30,90,140,0.38)'))
    tag = 'D' if dark else 'L'
    sc = night(SCENE) if dark else retag(SCENE, SIDS, 'L')
    def tile(label, bg, icon): return (f'<span style="display: flex; flex-direction: column; align-items: center; gap: 3px"><button aria-label="{label}" style="width: 50px; height: 50px; border: 3px solid {T["tileEdge"]}; padding: 0; '
                                       f'display: flex; align-items: center; justify-content: center; border-radius: 26px; background: {bg}">{icon}</button><span style="font-size: 11px; font-weight: 600; color: {T["capInk"]}">{label.split()[0]}</span></span>')
    stub = lambda h, w='100%': f'<span style="display: block; height: {h}px; width: {w}; border-radius: 10px; background: {T["surf2"]}"></span>'
    return f'''
    <div style="position: relative; height: 640px; border-radius: 32px; overflow: hidden; background: {T['bg']}; color: {T['text']}; box-shadow: 0 0 0 1px #E8E9F1">
      <div style="position: relative; overflow: hidden; background: {T['top']}">{sc}
        <div style="position: absolute; top: 20px; left: 16px; right: 16px; display: flex; align-items: center; justify-content: space-between">
          <span style="display: flex; flex-direction: column"><span style="font-size: 14px; color: {T['muted']}">مساء الخير</span><span style="font-size: 28px; font-weight: 600">سارة</span></span>
          <span style="width: 48px; height: 48px; border-radius: 24px; border: 3px solid {T['tileEdge']}; box-sizing: border-box; background: #FFD66B; color: #4A3500; display: flex; align-items: center; justify-content: center; font-weight: 600; font-size: 18px">س</span>
        </div>
        <span style="position: absolute; top: 96px; right: 16px; display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 12px; border-radius: 18px; background: {T['gemBg']}; font-size: 16px; font-weight: 600">{GEM}136</span>
      </div>
      <div style="position: relative; margin: -86px 16px 0; padding: 16px; border-radius: 28px; background: {T['week']}; box-shadow: 0 0 0 1px {T['weekRing']}; display: flex; flex-direction: column; gap: 10px">
        <span style="font-size: 17px; font-weight: 600">نجومي هذا الأسبوع</span>{stub(40)}{stub(36)}
      </div>
      <div style="margin: 24px 16px 0; padding: 16px; border-radius: 24px; background: {T['surf']}; box-shadow: 0 0 0 1px {T['ring']}; display: flex; flex-direction: column; gap: 10px">
        <span style="font-size: 20px; font-weight: 600">خططي</span>{stub(64)}
      </div>
      <span style="position: absolute; left: 0; right: 0; bottom: 0; height: 150px; background: linear-gradient(180deg, {T['fade']}00 0%, {T['fade']}EB 55%, {T['fade']} 100%)"></span>
      <nav aria-label="رفيقك" style="position: absolute; left: 50%; transform: translateX(-50%); bottom: 16px; box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; width: 252px; height: 88px; padding: 0 14px; border-radius: 34px; background: {T['pill']}; box-shadow: 0 0 0 1.5px {T['pillRing']}, {T['shadow']}">
        {side(1, dark, 'ملاحظاتي', 'n')}{companion(tag, MOON if dark else SUN)}{side(1, dark, 'ابحث في كتبي', 's')}
      </nav>
    </div>'''

def sizes(dark):
    m, bg, ink = (MOON, '#1A1B1F', '#A0A3AD') if dark else (SUN, '#FFFFFF', '#4F5468')
    t = 'M' if dark else 'S'
    return (f'<div style="flex: 1; padding: 16px 8px; border-radius: 24px; background: {bg}; box-shadow: 0 0 0 1px #E8E9F1; display: flex; flex-direction: column; align-items: center; gap: 10px">'
            f'<span style="display: flex; align-items: center; gap: 14px">{companion(t + "1", m, 64)}{companion(t + "2", m, 40)}{companion(t + "3", m, 28)}</span>'
            f'<span style="font-size: 12px; color: {ink}">{"القمر · الوضع الداكن" if dark else "الشمس · الوضع الفاتح"}</span></div>')

def head(t, s): return f'<span style="display: flex; flex-direction: column; gap: 4px; padding: 0 4px"><span style="font-size: 20px; font-weight: 600">{t}</span><span style="font-size: 13px; color: #4F5468">{s}</span></span>'

# ── notes & search, three options (user: they need improving) ──
NB = ('<rect x="6" y="4" width="20" height="25" rx="4" fill="#F07A5A"></rect><rect x="6" y="4" width="20" height="5" rx="2.5" fill="#F59A80"></rect>'
      '<rect x="6" y="4" width="5" height="25" rx="2.5" fill="#C95C42"></rect><rect x="12" y="8" width="11" height="18" rx="2" fill="#FFFFFF"></rect>'
      '<path d="M14.5 13h6M14.5 17h6M14.5 21h4" stroke="#6B4A2B" stroke-width="2" stroke-linecap="round"></path>')
MG = ('<path d="M19.5 19.5 L27.5 27.5" stroke="#A06D3C" stroke-width="6" stroke-linecap="round"></path><path d="M19.5 19.5 L23 23" stroke="#C98F55" stroke-width="6" stroke-linecap="round"></path>'
      '<circle cx="13" cy="13" r="10.5" fill="#2589C7"></circle><circle cx="13" cy="13" r="7" fill="#B5E8FA"></circle>'
      '<path d="M8.4 12.2 a4.8 4.8 0 0 1 4.6 -4.6" stroke="#FFFFFF" stroke-width="2.4" fill="none" stroke-linecap="round"></path>')
NBW = ('<rect x="8" y="5" width="16" height="22" rx="3.5" fill="#FFFFFF"></rect><path d="M12.5 11h7M12.5 15.5h7M12.5 20h4.5" stroke="#F07A5A" stroke-width="2.2" stroke-linecap="round"></path>')
MGW = ('<circle cx="14" cy="14" r="7.5" stroke="#FFFFFF" stroke-width="3.6" fill="none"></circle><path d="M19.6 19.6 L25.5 25.5" stroke="#FFFFFF" stroke-width="4.4" stroke-linecap="round"></path>')
def ic(body, n=32): return f'<svg aria-hidden="true" width="{n}" height="{n}" viewBox="0 0 32 32">{body}</svg>'
OPTS2 = [('1 · أوضح على خلفية فاتحة', 'دفتر مرجاني بصفحة بيضاء وخطوط داكنة، وعدسة بإطار أزرق ومقبض خشبي؛ رسم أبسط وألوان أقوى'),
         ('2 · أزرار ملوّنة ورمز أبيض ✓ المختار', 'الزرّ نفسه ملوّن (مرجان للملاحظات، بحر للبحث) والرمز أبيض عريض؛ الأوضح من بعيد'),
         ('3 · بلا خلفية، أكبر', 'رسم الخيار 1 بحجم أكبر يقف على الشريط مباشرة، مثل قطع العالم')]
def side(n, dark, label, word):
    edge = '#1A1B1F' if dark else '#FFFFFF'; ink = '#A0A3AD' if dark else '#3B3F52'
    if n == 0:
        bg = ('#332A17' if dark else '#FFF3DC') if word == 'n' else ('#18303A' if dark else 'rgba(181,232,250,0.55)')
        btn = f'<button aria-label="{label}" style="width: 50px; height: 50px; border: 3px solid {edge}; padding: 0; display: flex; align-items: center; justify-content: center; border-radius: 26px; background: {bg}">{ic(NB if word == "n" else MG)}</button>'
    elif n == 1:
        bg = '#F07A5A' if word == 'n' else '#2E9BDA'
        if dark: bg = '#C95C42' if word == 'n' else '#2589C7'
        btn = f'<button aria-label="{label}" style="width: 50px; height: 50px; border: 3px solid {edge}; padding: 0; display: flex; align-items: center; justify-content: center; border-radius: 26px; background: {bg}; box-shadow: 0 6px 12px -8px rgba(30,60,90,0.6)">{ic(NBW if word == "n" else MGW, 30)}</button>'
    else:
        btn = f'<button aria-label="{label}" style="width: 52px; height: 52px; border: 0; padding: 0; display: flex; align-items: center; justify-content: center; background: transparent">{ic(NB if word == "n" else MG, 42)}</button>'
    return f'<span style="display: flex; flex-direction: column; align-items: center; gap: 3px">{btn}<span style="font-size: 11px; font-weight: 600; color: {ink}">{label.split()[0]}</span></span>'
def strip(n, dark):
    bg, pill, ring = ('#0F1012', '#1A1B1F', '#26282D') if dark else ('#F4F5FB', '#FFFFFF', '#B5E8FA')
    tag = f'o{n}{"d" if dark else "l"}'
    return (f'<div style="position: relative; height: 112px; border-radius: 22px; background: {bg}; box-shadow: 0 0 0 1px #E8E9F1">'
            f'<nav aria-label="رفيقك" style="position: absolute; left: 50%; top: 12px; transform: translateX(-50%); box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; width: 252px; height: 88px; padding: 0 14px; border-radius: 34px; background: {pill}; box-shadow: 0 0 0 1.5px {ring}">'
            f'{side(n, dark, "ملاحظاتي", "n")}{companion(tag, MOON if dark else SUN)}{side(n, dark, "ابحث في كتبي", "s")}</nav></div>')
OPTIONS2 = ''.join(f'<div style="display: flex; flex-direction: column; gap: 8px"><span style="display: flex; flex-direction: column; gap: 2px; padding: 0 4px">'
                   f'<span style="font-size: 15px; font-weight: 700">{t}</span><span style="font-size: 12px; color: #4F5468">{d}</span></span>{strip(n, False)}{strip(n, True)}</div>'
                   for n, (t, d) in enumerate(OPTS2))

H = 2740
html = f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>البحّار – شمس وقمر</title>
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
  {head('الرفيق: شمس في الفاتح، قمر في الداكن', 'الشكل والوجه نفسهما، يتغيّر اللون فقط. يتبع وضع التطبيق لا الساعة؛ ومشهد الترحيب يصير ليلاً معه')}
  {head('الوضع الفاتح', 'ذهبي أدفأ من النجوم والمكافآت، يميل إلى البرتقالي، مع توهّج خفيف')}
  {screen(False)}
  {head('الوضع الداكن', 'ضوء قمر شاحب ووجه بلون الليل؛ السماء ليلية بنجوم وانعكاس القمر على الماء')}
  {screen(True)}
  {head('بأحجام مختلفة', 'حالات الحركة (يفكّر، يتكلّم، يتّصل، غير متّصل) تُفحص على اللونين قبل القرار')}
  <div style="display: flex; gap: 12px">{sizes(False)}{sizes(True)}</div>
  {head('الملاحظات والبحث · ثلاثة خيارات', 'اختير 2 وهو في الشاشتين أعلاه؛ كل خيار في الوضعين الفاتح والداكن')}
  {OPTIONS2}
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
open(f'{P}/SailorSunMoon.dc.html', 'w').write(html)
c = json.load(open(f'{P}/canvas.json'))
if 'SailorSunMoon.dc.html' not in c['boards']:
    for k in ('KidsShapesHome', 'KidsShapesScreen', 'KidsShapesSoft', 'KidsShapesSky', 'KidsShapesMosaic'):
        c['boards'][k + '.dc.html']['x'] += 470
    c['notes']['kidsM']['x'] += 470; c['notes']['kidsMvar']['x'] += 470
    c['order'].append('SailorSunMoon.dc.html')
c['boards']['SailorSunMoon.dc.html'] = {"x": 9530, "y": 260, "w": 390, "h": H, "title": "Sailor · sun companion (light) and moon companion (dark), welcome scene by night", "radius": 28, "page": "kids"}
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
# previews for a quick look
open(f'{ROOT}/../sunmoon_scene.svg', 'w').write('<svg xmlns="http://www.w3.org/2000/svg" width="724" height="300" viewBox="0 0 724 300">'
    + SCENE.replace('<svg aria-hidden="true" width="100%"', '<svg x="0" width="362" height="300"', 1)
    + night(SCENE).replace('<svg aria-hidden="true" width="100%"', '<svg x="362" width="362" height="300"', 1) + '</svg>')
def bare(m, x, tag):
    s = companion(tag, m); s = s[s.find('<svg'):s.rfind('</svg>') + 6]
    return s.replace('<svg ', f'<svg x="{x}" y="8" ', 1)
open(f'{ROOT}/../sunmoon_comp.svg', 'w').write('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="80" viewBox="0 0 200 80"><rect width="100" height="80" fill="#FFFFFF"></rect><rect x="100" width="100" height="80" fill="#1A1B1F"></rect>'
    + bare(SUN, 18, 'p1') + bare(MOON, 118, 'p2') + '</svg>')
print('ok')
