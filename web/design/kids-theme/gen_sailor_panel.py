"""Sailor · the companion panel, open over the reader: the conversation history and the board, in light and night.
Follows the live panel (docs/tutor-panel.md): a 48 head (back, the tab's name), the tab's area, the bar (tabs at the start,
a step's Previous / Play / Next in the middle, speed and mute), the field (اكتب.., mic and + at its end), and the deck as the
panel's bottom row (notes, the companion, search). Sailor tokens; the sun companion in light, the moon in night.
Usage: python3 gen_sailor_panel.py <canvas root>"""
import sys, json
here = __file__.rsplit('/', 1)[0]; sys.path.insert(0, here)
from sailor_tokens import SHADOW
ROOT = sys.argv[1]; P = f'{ROOT}/project'
h = {'__name__': 'sm', '__file__': f'{here}/gen_sun_moon.py'}; sys.argv = ['x', ROOT]
exec(open(f'{here}/gen_sun_moon.py').read().split('\nH = ')[0], h)

LIGHT = dict(bg='#F3F4F8', surface='#FFFFFF', s2='#F1F2F6', s3='#ECEEF3', text='#12141C', muted='#5B6072', faint='#646A7E', edge='#E6E8EF',
             primary='#263048', onPrimary='#FFFFFF', accent='#5B2BD0', accentTint='#EEEAFF', seaTint='#E3F4FC', seaInk='#0D3346',
             shadow='0 -16px 40px -18px rgba(20,60,90,0.35)', pageFilter='none', dark=False)
NIGHT = dict(bg='#0D1426', surface='#16203A', s2='#1E2A48', s3='#24325A', text='#EEF1FA', muted='#A9B6D6', faint='#7F8DB0', edge='#24325A',
             primary='#C9D3EA', onPrimary='#0D1426', accent='#B7A8FF', accentTint='#262447', seaTint='#173352', seaInk='#C9E8F5',
             shadow='0 -16px 40px -14px rgba(0,0,0,0.7)', pageFilter='brightness(0.86)', dark=True)

def ic(d, size=20, sw=2.1): return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{d}</svg>'
CHAT = '<path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z"></path>'
BOARD = '<rect x="3" y="4" width="18" height="13" rx="2"></rect><path d="M7 13c2-3 4 1 6-2s3-1 4-2"></path><path d="M9 21l3-4 3 4"></path>'
BACK = '<path d="m9 6 6 6-6 6"></path>'
SPEED = '<path d="M4 16a8 8 0 1 1 16 0"></path><path d="m12 16 4-5"></path>'
MUTE = '<path d="M4 9v6h4l5 4V5L8 9z"></path><path d="M16.5 8.5a5 5 0 0 1 0 7"></path>'
MIC = '<rect x="9" y="3" width="6" height="11" rx="3"></rect><path d="M5 11a7 7 0 0 0 14 0"></path><path d="M12 18v3"></path>'
PLUS = '<path d="M12 5v14"></path><path d="M5 12h14"></path>'
PREV = '<path d="M6 5v14"></path><path d="M18 6 9 12l9 6z" fill="currentColor"></path>'
NEXT = '<path d="M18 5v14"></path><path d="M6 6l9 6-9 6z" fill="currentColor"></path>'
PAUSE = '<path d="M8 5v14M16 5v14" stroke-width="3"></path>'

def page(T):
    sq = ''.join(f'<span style="width: 12px; height: 12px; background: {"#4A7FC4" if i < 7 else "#D5E0F0"}"></span>' for i in range(10))
    return f'''
  <div aria-hidden="true" style="position: absolute; inset: 0; padding: 60px 12px 0; box-sizing: border-box">
    <div style="position: absolute; top: 12px; left: 12px; right: 12px; height: 40px; display: flex; align-items: center; justify-content: space-between">
      <span style="width: 40px; height: 40px; border-radius: 999px; background: {T['surface']}; color: {T['text']}; display: flex; align-items: center; justify-content: center; box-shadow: {SHADOW['sticker'] if not T['dark'] else 'none'}">{ic(BACK)}</span>
      <span style="font-size: 15px; font-weight: 600; color: {T['text']}">الرياضيات · الكسور العشرية</span>
      <span style="width: 40px"></span>
    </div>
    <div style="height: 100%; background: #FFFFFF; border-radius: 12px; padding: 24px 22px; box-sizing: border-box; filter: {T['pageFilter']}; color: #1A1A1A; font-family: 'Noto Naskh Arabic', 'Readex Pro', serif; display: flex; flex-direction: column; gap: 12px; overflow: hidden">
      <span style="font-size: 13px; color: #777">الوحدة الثانية · الدرس الثالث</span>
      <span style="font-size: 22px; font-weight: 700; color: #1F4E8C">الكسور العشرية</span>
      <span style="font-size: 15px; line-height: 1.9">الكسر العشري هو كسر مقامه 10 أو 100 أو 1000، ويُكتب باستخدام الفاصلة العشرية.</span>
      <div style="display: flex; gap: 10px; align-items: center; background: #F2F6FC; border-radius: 8px; padding: 10px"><div style="display: grid; grid-template-columns: repeat(10, 12px); gap: 2px">{sq}</div><span style="font-size: 14px">7 من 10 = 0.7</span></div>
    </div>
  </div>'''

def btn(T, d, label, bg=None, fg=None, size=44):
    return (f'<button aria-label="{label}" style="width: {size}px; height: {size}px; border: 0; border-radius: 999px; background: {bg or T["s2"]}; color: {fg or T["text"]}; '
            f'display: flex; align-items: center; justify-content: center; flex-shrink: 0">{ic(d)}</button>')

def bar(T, tab, playback):
    def t(d, label, on):
        return (f'<button aria-label="{label}" aria-pressed="{str(on).lower()}" style="width: 48px; height: 40px; border: 0; border-radius: 999px; '
                f'background: {T["primary"] if on else "transparent"}; color: {T["onPrimary"] if on else T["text"]}; display: flex; align-items: center; justify-content: center">{ic(CHAT if label == "المحادثات" else BOARD)}</button>')
    tabs = f'<div role="group" aria-label="اللوحة" style="display: flex; gap: 2px; padding: 2px; border-radius: 999px; background: {T["s2"]}">{t(CHAT, "المحادثات", tab == "chats")}{t(BOARD, "السبورة", tab == "board")}</div>'
    mid = ''
    if playback:
        b = lambda d, l, main=False: (f'<button aria-label="{l}" style="width: 32px; height: 32px; border: 0; border-radius: 999px; background: {T["primary"] if main else "transparent"}; '
                                      f'color: {T["onPrimary"] if main else T["text"]}; display: flex; align-items: center; justify-content: center">{ic(d, 16)}</button>')
        mid = f'<span style="display: flex; align-items: center; gap: 4px; height: 40px; padding: 0 4px; border-radius: 999px; background: {T["s2"]}">{b(NEXT, "التالي")}{b(PAUSE, "إيقاف مؤقت", True)}{b(PREV, "السابق")}</span>'
    return (f'<div style="display: flex; align-items: center; gap: 8px">{tabs}<span style="flex: 1; display: flex; justify-content: center">{mid}</span>'
            f'{btn(T, SPEED, "سرعة التشغيل: عادي")}{btn(T, MUTE, "كتم صوت الرفيق")}</div>')

def field(T):
    return (f'<label style="height: 48px; border-radius: 999px; background: {T["s2"]}; display: flex; align-items: center; gap: 4px; padding-inline: 18px 4px">'
            f'<span style="flex: 1; font-size: 15px; color: {T["faint"]}">اكتب..</span>'
            f'<span style="width: 40px; height: 40px; border-radius: 999px; color: {T["muted"]}; display: flex; align-items: center; justify-content: center">{ic(MIC, 20)}</span>'
            f'<span style="width: 40px; height: 40px; border-radius: 999px; color: {T["muted"]}; display: flex; align-items: center; justify-content: center">{ic(PLUS, 18)}</span></label>')

def deck_row(T, tag):
    # the deck stays as the panel's bottom row: a quiet pill, the icons where they were
    side = lambda w, l: h['side'](1, T['dark'], l, w).replace('#1A1B1F', T['surface']).replace('#A0A3AD', T['muted']).replace('#3B3F52', T['muted']).replace('color: #5B6072', f'color: {T["muted"]}').replace('font-size: 11px', 'font-size: 13px')
    comp = h['companion'](tag, h['MOON'] if T['dark'] else h['SUN'])
    # Open, the deck is the panel's bottom row with no box (docs/tutor-panel.md; the user, 2026-11-16).
    return (f'<div style="align-self: center; width: 252px; height: 88px; box-sizing: border-box; padding: 0 14px; '
            f'display: flex; align-items: center; justify-content: space-between">{side("n", "ملاحظاتي")}{comp}{side("s", "ابحث في كتبي")}</div>')

def head(T, title, end=''):
    return (f'<div style="height: 48px; display: flex; align-items: center; gap: 8px; margin: 0 -16px; padding: 0 8px; border-bottom: 1px solid {T["s3"]}">'
            f'<button aria-label="رجوع" style="width: 44px; height: 44px; border: 0; border-radius: 999px; background: transparent; color: {T["text"]}; display: flex; align-items: center; justify-content: center">{ic(BACK)}</button>'
            f'<span style="flex: 1; font-size: 17px; font-weight: 600; color: {T["text"]}">{title}</span>{end}</div>')

CONVS = [('لماذا تطفو السفن على الماء؟', 'اليوم', False), ('كيف أحوّل ¾ إلى كسر عشري؟', 'اليوم', True), ('جمع الكسور بمقامات مختلفة', 'أمس', False),
         ('دورة الماء في الطبيعة', 'الإثنين', False), ('ما الفرق بين الطقس والمناخ؟', '9 نوفمبر', False), ('الكسور المتكافئة', '7 نوفمبر', False)]
def history(T):
    rows = ''.join(
        f'<button style="min-height: 60px; display: flex; align-items: center; gap: 12px; padding: 10px 4px; border: 0; background: transparent; text-align: start; '
        f'{"border-top: 1px solid " + T["s3"] + ";" if i else ""} color: {T["text"]}; font-family: inherit">'
        f'<span style="width: 36px; height: 36px; border-radius: 12px; background: {T["seaTint"] if cur else T["s2"]}; color: {T["seaInk"] if cur else T["muted"]}; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{ic(CHAT, 18)}</span>'
        f'<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 15px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{t}</span>'
        f'<span style="font-size: 13px; color: {T["faint"]}">{d}</span></span>'
        + (f'<span style="padding: 4px 10px; border-radius: 999px; background: {T["seaTint"]}; color: {T["seaInk"]}; font-size: 13px; font-weight: 600">الحالية</span>' if cur else '')
        + '</button>' for i, (t, d, cur) in enumerate(CONVS))
    more = f'<span style="align-self: center; margin-top: 4px; height: 40px; padding: 0 16px; border-radius: 999px; background: {T["s2"]}; color: {T["text"]}; font-size: 15px; display: flex; align-items: center">عرض المزيد</span>'
    new = (f'<span style="height: 40px; padding: 0 14px; border-radius: 999px; background: {T["s2"]}; color: {T["text"]}; font-size: 15px; display: flex; align-items: center; gap: 6px">'
           f'{ic(PLUS, 16)}محادثة جديدة</span>')
    return head(T, 'المحادثات', new) + f'<div style="height: 360px; overflow: hidden; display: flex; flex-direction: column; padding-top: 4px">{rows}{more}</div>'

def board(T):
    frac = lambda a, b: (f'<span style="display: inline-flex; flex-direction: column; align-items: center; line-height: 1.1"><span>{a}</span>'
                         f'<span style="width: {14 + 6 * len(b)}px; height: 2px; background: #1A1A1A; margin: 3px 0"></span><span>{b}</span></span>')
    sq = ''.join(f'<span style="width: 13px; height: 13px; border-radius: 2px; background: {"#4A7FC4" if i < 75 else "#D5E0F0"}"></span>' for i in range(100))
    brd = (f'<div style="height: 268px; border-radius: 16px; background: #FFFFFF; filter: {T["pageFilter"]}; box-shadow: 0 0 0 1px {T["edge"]}; color: #1A1A1A; '
           f'display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; padding: 16px; box-sizing: border-box; direction: ltr">'
           f'<div style="display: flex; align-items: center; gap: 12px; font-size: 26px; font-weight: 500">{frac("3", "4")}<span>=</span>{frac("3 × 25", "4 × 25")}<span>=</span>'
           f'{frac("75", "100")}<span>=</span><span style="color: #0F766E; font-weight: 700">0.75</span></div>'
           f'<div style="display: grid; grid-template-columns: repeat(20, 13px); gap: 2px">{sq}</div></div>')
    words = 'نضرب البسط والمقام في 25 فيصبح المقام 100'.split()
    said = 5
    cap = ' '.join((f'<span style="background: {T["accentTint"]}; color: {T["text"]}; border-radius: 6px; padding: 0 3px">{w}</span>' if i == said
                    else f'<span style="color: {T["text"] if i < said else T["faint"]}">{w}</span>') for i, w in enumerate(words))
    return (head(T, 'السبورة') + f'<div style="height: 360px; display: flex; flex-direction: column; gap: 14px; padding-top: 12px">{brd}'
            f'<p style="margin: 0; padding: 0 4px; font-size: 17px; line-height: 1.8">{cap}</p></div>')

def screen(T, tab):
    area = history(T) if tab == 'chats' else board(T)
    return f'''<div dir="rtl" style="width: 390px; height: 844px; position: relative; overflow: hidden; background: {T['bg']}; font-family: 'Readex Pro', system-ui, sans-serif; color: {T['text']}; color-scheme: {'dark' if T['dark'] else 'light'}">
  {page(T)}
  <div style="position: absolute; left: 0; right: 0; bottom: 0; background: {T['surface']}; border-radius: 32px 32px 0 0; border-top: 1px solid {T['edge']}; box-shadow: {T['shadow']}; padding: 0 16px 20px; display: flex; flex-direction: column; gap: 10px">
    {area}
    <div style="height: 1px; background: {T['s3']}; margin: 0 -16px"></div>
    {bar(T, tab, tab == 'board')}
    {field(T)}
    {deck_row(T, ('N' if T['dark'] else 'L') + tab)}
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
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;600;700&amp;family=Noto+Naskh+Arabic:wght@400;700&amp;display=swap">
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

BOARDS = [('SailorPanelHistory', 'البحّار – سجلّ المحادثات', LIGHT, 'chats', 'Sailor · companion panel: conversation history (light, sun)'),
          ('SailorPanelHistoryNight', 'البحّار – سجلّ المحادثات (داكن)', NIGHT, 'chats', 'Sailor · companion panel: conversation history (dark, night, moon)'),
          ('SailorPanelBoard', 'البحّار – السبورة', LIGHT, 'board', 'Sailor · companion panel: the board, a step playing (light, sun)'),
          ('SailorPanelBoardNight', 'البحّار – السبورة (داكن)', NIGHT, 'board', 'Sailor · companion panel: the board, a step playing (dark, night, moon)')]
for name, title, T, tab, _ in BOARDS:
    open(f'{P}/{name}.dc.html', 'w').write(doc(title, screen(T, tab), T['dark']))
c = json.load(open(f'{P}/canvas.json'))
X0 = 12820
if 'SailorPanelHistory.dc.html' not in c['boards']:
    for k, b in c['boards'].items():
        if b.get('page') == 'kids' and b['x'] >= X0 - 30: b['x'] += 470 * len(BOARDS)
    for k, nt in c['notes'].items():
        if nt.get('page') == 'kids' and nt['x'] >= X0 - 30: nt['x'] += 470 * len(BOARDS)
    for name, *_ in BOARDS: c['order'].append(name + '.dc.html')
for n, (name, _, _, _, t) in enumerate(BOARDS):
    c['boards'][name + '.dc.html'] = {"x": X0 + 470 * n, "y": 260, "w": 390, "h": 844, "title": t, "radius": 28, "page": "kids"}
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok')
