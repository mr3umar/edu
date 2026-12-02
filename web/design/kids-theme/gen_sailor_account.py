"""Sailor · choosing the theme in the account sheet, right after the appearance (user, 2026-11-15).
The sheet as the live one (apps/web/src/components/h/account/AccountSheet.tsx; core PROFILE_WORDS): the profile, the profiles,
المظهر (تلقائي / فاتح / داكن), then the new «النمط» (القياسي / البحّار, each with a small preview), then اللغة and the rows.
Selected = a check and a tint, never a ring (CLAUDE.md). Light (sun) and night.  Usage: python3 gen_sailor_account.py <canvas root>"""
import sys, json, re
here = __file__.rsplit('/', 1)[0]; sys.path.insert(0, here)
from sailor_tokens import NIGHT_UI
ROOT = sys.argv[1]; P = f'{ROOT}/project'
h = {'__name__': 'sm', '__file__': f'{here}/gen_sun_moon.py'}; argv = sys.argv; sys.argv = ['x', ROOT]
exec(open(f'{here}/gen_sun_moon.py').read().split('\nH = ')[0], h); sys.argv = argv

L = dict(bg='#F3F4F8', surface='#FFFFFF', s2='#F1F2F6', s3='#ECEEF3', text='#12141C', muted='#5B6072', faint='#646A7E', primary='#263048', onPrimary='#FFFFFF',
         seaTint='#E3F4FC', seaInk='#0D3346', danger='#B42318', scrim='rgba(18,20,28,0.4)', dark=False)
N = dict(bg=NIGHT_UI['bg'], surface=NIGHT_UI['surface'], s2=NIGHT_UI['surface-2'], s3=NIGHT_UI['surface-3'], text=NIGHT_UI['text'], muted=NIGHT_UI['text-muted'],
         faint=NIGHT_UI['text-faint'], primary=NIGHT_UI['primary'], onPrimary=NIGHT_UI['primary-foreground'], seaTint='#173352', seaInk='#C9E8F5', danger='#F97066',
         scrim='rgba(0,0,0,0.6)', dark=True)

def ic(d, size=20, sw=2.1, color='currentColor'): return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="{color}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{d}</svg>'
X = '<path d="M6 6l12 12M18 6L6 18"></path>'; CHECK = '<path d="M5 12.5l4.5 4.5L19 7.5"></path>'; PLUS = '<path d="M12 5v14"></path><path d="M5 12h14"></path>'
BAT = '<rect x="2" y="7" width="17" height="10" rx="2"></rect><path d="M22 11v2"></path><path d="M6 10v4M9.5 10v4"></path>'
PEN = '<path d="M4 20h4L19 9l-4-4L4 16z"></path><path d="M13.5 6.5l4 4"></path>'

def avatar(T, ch, size, bg='#FFC93D', ink='#5A3A12'):
    return (f'<span style="width: {size}px; height: {size}px; flex: none; box-sizing: border-box; border-radius: 999px; border: 3px solid {T["surface"]}; background: {bg}; color: {ink}; '
            f'display: flex; align-items: center; justify-content: center; font-weight: 600; font-size: {int(size * 0.4)}px">{ch}</span>')
def section(T, title, body, plain=False):
    inner = body if plain else f'<div style="border-radius: 16px; background: {T["s2"]}; overflow: hidden">{body}</div>'
    return f'<div style="display: flex; flex-direction: column; gap: 8px"><span style="font-size: 13px; font-weight: 600; color: {T["muted"]}; padding: 0 4px">{title}</span>{inner}</div>'
def row(T, start, label, end='', first=False, ink=None):
    return (f'<div style="min-height: 56px; display: flex; align-items: center; gap: 12px; padding: 0 14px; {"" if first else "border-top: 1px solid " + T["s3"] + ";"}">'
            f'{start}<span style="flex: 1; font-size: 15px; font-weight: 600; color: {ink or T["text"]}">{label}</span>{end}</div>')
def segmented(T, options, on):
    b = ''.join(f'<span style="flex: 1; height: 40px; border-radius: 999px; display: flex; align-items: center; justify-content: center; font-size: 15px; font-weight: {600 if o == on else 400}; '
                f'background: {T["surface"] if o == on else "transparent"}; color: {T["text"] if o == on else T["muted"]}; {"box-shadow: 0 1px 2px rgba(18,20,28,0.12);" if o == on and not T["dark"] else ""}">{o}</span>'
                for o in options)
    return f'<div role="radiogroup" style="display: flex; gap: 2px; padding: 3px; border-radius: 999px; background: {T["s2"]}">{b}</div>'

def preview_standard(T):
    bg, card, ink = ('#0F1012', '#1A1B1F', '#ECEDF0') if T['dark'] else ('#F3F4F8', '#FFFFFF', '#12141C')
    bar = lambda w, c, hgt=6: f'<span style="display: block; width: {w}; height: {hgt}px; border-radius: 999px; background: {c}"></span>'
    line = '#2A2C31' if T['dark'] else '#E3E5EC'
    return (f'<span style="display: flex; flex-direction: column; gap: 6px; height: 104px; padding: 10px; box-sizing: border-box; background: {bg}">'
            f'{bar("45%", ink, 8)}<span style="display: flex; flex-direction: column; gap: 5px; padding: 8px; border-radius: 10px; background: {card}">{bar("60%", line)}{bar("85%", line)}</span>'
            f'<span style="display: flex; gap: 6px"><span style="flex: 1; height: 30px; border-radius: 10px; background: {card}"></span><span style="flex: 1; height: 30px; border-radius: 10px; background: {card}"></span></span></span>')
def preview_sailor(T, tag):
    sc = h['night'](h['SCENE']) if T['dark'] else h['SCENE']
    for k in set(re.findall(r'id="([^"]+)"', sc)): sc = sc.replace(f'id="{k}"', f'id="{k}{tag}"').replace(f'url(#{k})', f'url(#{k}{tag})')
    sc = sc.replace('width="100%"', 'width="100%" preserveAspectRatio="xMidYMid slice" height="104"', 1).replace('viewBox="0 0 362 300"', 'viewBox="20 60 330 220"', 1)
    week = '#1A2A4F' if T['dark'] else '#FFF1DA'
    star = '<svg aria-hidden="true" width="12" height="12" viewBox="0 0 40 40"><path d="M20 3.5l4.9 10 11 1.6-8 7.8 1.9 10.9L20 28.6l-9.8 5.2 1.9-10.9-8-7.8 11-1.6z" fill="#FFC93D"></path></svg>'
    return (f'<span style="position: relative; display: block; height: 104px; overflow: hidden">{sc}'
            f'<span style="position: absolute; left: 10px; right: 10px; bottom: 8px; height: 26px; border-radius: 10px; background: {week}; display: flex; align-items: center; justify-content: center; gap: 4px">{star * 4}</span></span>')
def theme_cards(T, tag):
    def card(name, prev, on):
        check = (f'<span style="position: absolute; top: 8px; inset-inline-start: 8px; width: 26px; height: 26px; border-radius: 999px; background: {T["primary"]}; color: {T["onPrimary"]}; '
                 f'display: flex; align-items: center; justify-content: center">{ic(CHECK, 16, 2.6)}</span>' if on else '')
        return (f'<div role="radio" aria-checked="{str(on).lower()}" style="flex: 1; position: relative; border-radius: 16px; overflow: hidden; background: {T["seaTint"] if on else T["s2"]}">'
                f'{prev}{check}<span style="display: block; padding: 10px 12px; font-size: 15px; font-weight: {600 if on else 400}; color: {T["seaInk"] if on else T["text"]}">{name}</span></div>')
    return f'<div role="radiogroup" aria-label="النمط" style="display: flex; gap: 12px">{card("القياسي", preview_standard(T), False)}{card("البحّار", preview_sailor(T, tag), True)}</div>'

def screen(T, tag):
    tile = lambda d: f'<span style="width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; color: {T["muted"]}">{ic(d, 18)}</span>'
    prof = (row(T, avatar(T, 'س', 36), 'سارة', f'<span style="color: {T["text"]}">{ic(CHECK, 18, 2.4)}</span>', True)
            + row(T, avatar(T, 'أ', 36, '#5CC3EE', '#0D3346'), 'أحمد')
            + row(T, f'<span style="width: 36px; height: 36px; box-sizing: border-box; border-radius: 999px; border: 1.5px dashed {T["faint"]}; color: {T["muted"]}; display: flex; align-items: center; justify-content: center">{ic(PLUS, 16)}</span>', 'إضافة ملف شخصي'))
    rows = (row(T, tile(BAT), 'رصيد الطاقة', first=True) + row(T, tile(PEN), 'تعديل الملف الشخصي') + row(T, '<span style="width: 36px"></span>', 'تسجيل الخروج', ink=T['danger']))
    behind = h['night'](h['SCENE']) if T['dark'] else h['SCENE']
    for k in set(re.findall(r'id="([^"]+)"', behind)): behind = behind.replace(f'id="{k}"', f'id="{k}b{tag}"').replace(f'url(#{k})', f'url(#{k}b{tag})')
    return f'''<div dir="rtl" style="width: 390px; height: 844px; position: relative; overflow: hidden; background: {T['bg']}; font-family: 'Readex Pro', system-ui, sans-serif; color: {T['text']}; color-scheme: {'dark' if T['dark'] else 'light'}">
  <div aria-hidden="true" style="position: absolute; inset: 0 0 auto">{behind}</div>
  <div aria-hidden="true" style="position: absolute; inset: 0; background: {T['scrim']}"></div>
  <div role="dialog" aria-label="الملفات الشخصية" style="position: absolute; left: 0; right: 0; bottom: 0; top: 70px; background: {T['surface']}; border-radius: 32px 32px 0 0; padding: 12px 20px 24px; box-sizing: border-box; display: flex; flex-direction: column; gap: 20px; overflow: hidden">
    <span aria-hidden="true" style="align-self: center; width: 40px; height: 5px; border-radius: 999px; background: {T['s3']}"></span>
    <div style="display: flex; align-items: center; gap: 14px">{avatar(T, 'س', 56)}<span style="flex: 1; font-size: 20px; font-weight: 600">سارة</span>
      <span aria-label="إلغاء" style="width: 40px; height: 40px; border-radius: 999px; background: {T['s2']}; color: {T['muted']}; display: flex; align-items: center; justify-content: center">{ic(X, 20)}</span></div>
    {section(T, 'الملفات الشخصية', prof)}
    {section(T, 'المظهر', segmented(T, ['تلقائي', 'فاتح', 'داكن'], 'داكن' if T['dark'] else 'فاتح'), True)}
    {section(T, 'النمط', theme_cards(T, tag), True)}
    {section(T, 'اللغة', segmented(T, ['العربية', 'English'], 'العربية'), True)}
    <div style="border-radius: 16px; background: {T['s2']}; overflow: hidden">{rows}</div>
  </div>
</div>'''

def doc(title, body, dark):
    return f'''<!doctype html>
<html lang="ar" dir="rtl"{' data-theme="dark"' if dark else ''}>
<head>
<meta charset="utf-8">
<title>{title}</title>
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
{body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":390,"height":844}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
BOARDS = [('SailorAccountTheme', 'البحّار – اختيار النمط', L, 'Sailor · account sheet: «النمط» (القياسي / البحّار) right after المظهر, light'),
          ('SailorAccountThemeNight', 'البحّار – اختيار النمط (داكن)', N, 'Sailor · account sheet: choosing the theme, dark = night')]
for name, title, T, _ in BOARDS: open(f'{P}/{name}.dc.html', 'w').write(doc(title, screen(T, name[-5:]), T['dark']))
c = json.load(open(f'{P}/canvas.json'))
X0 = 15640
if 'SailorAccountTheme.dc.html' not in c['boards']:
    for k, b in c['boards'].items():
        if b.get('page') == 'kids' and b['x'] >= X0 - 30: b['x'] += 940
    for k, nt in c['notes'].items():
        if nt.get('page') == 'kids' and nt['x'] >= X0 - 30: nt['x'] += 940
    for name, *_ in BOARDS: c['order'].append(name + '.dc.html')
for n, (name, _, _, t) in enumerate(BOARDS):
    c['boards'][name + '.dc.html'] = {"x": X0 + 470 * n, "y": 260, "w": 390, "h": 844, "title": t, "radius": 28, "page": "kids"}
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok')
