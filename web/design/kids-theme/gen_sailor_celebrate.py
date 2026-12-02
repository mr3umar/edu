"""Sailor · the weekly goal reached: the live celebration (core's useWeekCelebration, once a week per device) in Sailor style.
As the live card: the learned days pop one after another, then the goal's tag and the praise line rise in. Sailor adds only
a few gold sparks round the star that reached the goal. A looping preview, then the four moments as stills. Light and night.
Usage: python3 gen_sailor_celebrate.py <canvas root>"""
import sys, json
here = __file__.rsplit('/', 1)[0]; sys.path.insert(0, here)
from sailor_tokens import SUNRISE, NIGHT_UI
ROOT = sys.argv[1]; P = f'{ROOT}/project'
STAR = 'M20 3.5l4.9 10 11 1.6-8 7.8 1.9 10.9L20 28.6l-9.8 5.2 1.9-10.9-8-7.8 11-1.6z'
DAYS = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج']; TILT = [-8, 6, -4, 8, -6, 4, -2]
# Saturday and Sunday learned, Monday missed, Tuesday = today: learning today reaches the goal of 3
LEARNED = [1, 1, 0, 0, 0, 0, 0]; TODAY = 3

def T(dark):
    i = 1 if dark else 0
    return dict(dark=dark, bg=NIGHT_UI['bg'] if dark else '#F3F4F8', text=NIGHT_UI['text'] if dark else '#12141C', muted=NIGHT_UI['text-muted'] if dark else '#5B6072',
                card=f'linear-gradient(180deg, {SUNRISE["tint"][i]} 0%, {SUNRISE["tint-end"][i]} 100%)', ring=SUNRISE['ring'][i], ink=SUNRISE['ink'][i],
                sub=SUNRISE['muted'][i], faint=SUNRISE['faint'][i], goal=SUNRISE['goal'][i], edge=SUNRISE['tint'][i] if dark else '#FFFFFF',
                offFill='rgba(255,255,255,0.1)' if dark else 'rgba(255,255,255,0.65)', offEdge=SUNRISE['star-off-edge'][i],
                shadow='0 16px 32px -14px rgba(0,0,0,0.7)' if dark else '0 0 0 1px #F6DCC2, 0 16px 32px -14px rgba(20,60,90,0.45)')

def star(t, on, tilt, cls='', delay=0, big=False):
    fill, edge = ('#FFC93D', t['edge']) if on else (t['offFill'], t['offEdge'])
    anim = f' class="{cls}" style="--r: {tilt}deg; animation-delay: {delay:.2f}s; transform: rotate({tilt}deg)"' if cls else f' style="transform: rotate({tilt}deg){" scale(1.25)" if big else ""}"'
    return f'<svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40"{anim}><path d="{STAR}" fill="{fill}" stroke="{edge}" stroke-width="3" stroke-linejoin="round"></path></svg>'

SPARK = 'M0 -7c.6 3.4 2.6 5.4 6 6-3.4.6-5.4 2.6-6 6-.6-3.4-2.6-5.4-6-6 3.4-.6 5.4-2.6 6-6z'
def sparks(cls=''):
    pts = [(-18, -16, 1.0), (18, -14, 0.8), (-20, 12, 0.7), (20, 14, 0.9)]
    s = ''.join(f'<path d="{SPARK}" fill="#FFC93D" transform="translate({x} {y}) scale({k})"></path>' for x, y, k in pts)
    return f'<svg aria-hidden="true" class="{cls}" width="72" height="72" viewBox="-36 -36 72 72" style="position: absolute; left: 50%; top: 20px; margin: -36px 0 0 -36px; pointer-events: none">{s}</svg>'

def card(t, stage, live=False):
    """stage: 0 before, 1 the days popping (today's mid-pop), 2 the tag and line rising, 3 settled"""
    done = stage >= 1
    cells = ''
    for i, (d, l, tl) in enumerate(zip(DAYS, LEARNED, TILT)):
        on = l or (i == TODAY and done)
        later = i > TODAY
        ink = t['ink'] if on else t['faint']
        today = '; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 5px; font-weight: 700' if i == TODAY else ''
        if live and (l or i == TODAY):
            n = sum(LEARNED[:i]) + (0 if l else sum(LEARNED))
            st = star(t, True, tl, 'pop', 0.25 + 0.16 * n)
            extra = sparks('spark') if i == TODAY else ''
        else:
            st = star(t, on, tl, big=(stage == 1 and i == TODAY))
            extra = sparks() if (stage == 1 and i == TODAY) else ''
        cells += (f'<span style="position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px{"; opacity: 0.45" if later else ""}">'
                  f'{st}{extra}<span style="font-size: 13px; font-weight: 600; color: {ink}{today}">{d}</span></span>')
    before, after = 'استمر، بقي يوم واحد لهدف الأسبوع', 'أحسنت! بلغت هدف الأسبوع'
    count = '3 أيام' if done else 'يومان'
    rise_cls = ' class="rise"' if live else ''
    tag = f'<span{rise_cls} style="padding: 6px 12px; border-radius: 999px; background: {t["goal"][0]}; color: {t["goal"][1]}; font-size: 13px; font-weight: 600{"; opacity: 0.5; transform: translateY(6px)" if stage == 2 else ""}">✓ هدف الأسبوع</span>'
    if live:
        line = (f'<span style="position: relative; display: block; height: 20px"><span class="fade" style="position: absolute; inset: 0; font-size: 13px; color: {t["sub"]}; white-space: nowrap">يومان · {before}</span>'
                f'<span class="rise" style="position: absolute; inset: 0; font-size: 13px; color: {t["sub"]}; white-space: nowrap">3 أيام · {after}</span></span>')
    else:
        line = f'<span style="font-size: 13px; color: {t["sub"]}{"; opacity: 0.5" if stage == 2 else ""}">{count} · {after if stage >= 2 else before}</span>'
    show_tag = live or stage >= 2
    return (f'<div style="border-radius: 24px; padding: 16px; display: flex; flex-direction: column; gap: 14px; background: {t["card"]}; color: {t["ink"]}; box-shadow: {t["shadow"]}">'
            f'<div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 32px">'
            f'<span style="display: flex; flex-direction: column; gap: 2px"><span style="font-size: 17px; font-weight: 600">أيام التعلّم هذا الأسبوع</span>{line}</span>{tag if show_tag else ""}</div>'
            f'<div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px">{cells}</div></div>')

CSS = '''
.live .pop{animation: pop 5s cubic-bezier(.2,0,0,1) infinite both}
@keyframes pop{0%{transform: rotate(var(--r)) scale(.55); opacity:.35}6%{transform: rotate(var(--r)) scale(1.25); opacity:1}10%{transform: rotate(var(--r)) scale(1)}88%{transform: rotate(var(--r)) scale(1); opacity:1}100%{transform: rotate(var(--r)) scale(1); opacity:1}}
.live .spark{animation: spark 5s ease-out infinite both; animation-delay: .85s}
@keyframes spark{0%{opacity:0; transform: scale(.4)}5%{opacity:1; transform: scale(1)}14%{opacity:0; transform: scale(1.3)}100%{opacity:0}}
.live .rise{animation: rise 5s cubic-bezier(.2,0,0,1) infinite both; animation-delay: 1.05s}
@keyframes rise{0%{opacity:0; transform: translateY(8px)}6%{opacity:1; transform: translateY(0)}80%{opacity:1}92%{opacity:0}100%{opacity:0}}
.live .fade{animation: fade 5s ease infinite both; animation-delay: 1.05s}
@keyframes fade{0%{opacity:1}4%{opacity:0}92%{opacity:0}100%{opacity:1}}
@media (prefers-reduced-motion: reduce){.live .pop,.live .rise{animation:none; opacity:1}.live .spark,.live .fade{animation:none; opacity:0}}
'''
NOTES = ['1 · قبل: يومان، والتعلّم اليوم يبلغ الهدف', '2 · الأيام المتعلَّمة تنبثق واحداً بعد الآخر، وشرارات ذهبية قليلة حول نجمة اليوم',
         '3 · الوسم والسطر يصعدان', '4 · الاستقرار: مرّة واحدة في الأسبوع على هذا الجهاز']

def board(dark):
    t = T(dark)
    head = lambda a, b: (f'<span style="display: flex; flex-direction: column; gap: 4px; padding: 0 4px"><span style="font-size: 20px; font-weight: 600; color: {t["text"]}">{a}</span>'
                         f'<span style="font-size: 13px; color: {t["muted"]}">{b}</span></span>')
    stills = ''.join(f'<div style="display: flex; flex-direction: column; gap: 8px"><span style="font-size: 13px; color: {t["muted"]}; padding: 0 4px">{n}</span>{card(t, k)}</div>' for k, n in enumerate(NOTES))
    H = 1180
    return f'''<!doctype html>
<html lang="ar" dir="rtl"{' data-theme="dark"' if dark else ''}>
<head>
<meta charset="utf-8">
<title>البحّار – احتفال هدف الأسبوع{' (داكن)' if dark else ''}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;600;700&amp;display=swap">
<style>
body{{margin:0}}{CSS}
</style>
</helmet>
<div dir="rtl" style="width: 390px; min-height: {H}px; box-sizing: border-box; background: {t['bg']}; font-family: 'Readex Pro', system-ui, sans-serif; color: {t['text']}; padding: 20px 16px 32px; display: flex; flex-direction: column; gap: 20px">
  {head('هدف الأسبوع · الاحتفال', 'كما في التطبيق: تنبثق الأيام المتعلَّمة ثم يصعد الوسم والسطر؛ يضيف البحّار شرارات ذهبية قليلة فقط. يتكرّر هنا للعرض')}
  <div class="live">{card(t, 3, live=True)}</div>
  {head('اللحظات', 'نحو ثانية ونصف كلّها؛ ومع تقليل الحركة: الحالة الأخيرة مباشرة')}
  {stills}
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
BOARDS = [('SailorWeekCelebrate', False, 'Sailor · weekly goal reached: the celebration (looping preview + 4 stills), light'),
          ('SailorWeekCelebrateNight', True, 'Sailor · weekly goal reached: the celebration, dark = night')]
for name, dark, _ in BOARDS: open(f'{P}/{name}.dc.html', 'w').write(board(dark))
c = json.load(open(f'{P}/canvas.json'))
X0 = 16580
if 'SailorWeekCelebrate.dc.html' not in c['boards']:
    for k, b in c['boards'].items():
        if b.get('page') == 'kids' and b['x'] >= X0 - 30: b['x'] += 940
    for k, nt in c['notes'].items():
        if nt.get('page') == 'kids' and nt['x'] >= X0 - 30: nt['x'] += 940
    for name, *_ in BOARDS: c['order'].append(name + '.dc.html')
for n, (name, _, t) in enumerate(BOARDS):
    c['boards'][name + '.dc.html'] = {"x": X0 + 470 * n, "y": 260, "w": 390, "h": 1180, "title": t, "radius": 28, "page": "kids"}
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok')
