"""Sailor home states, from SailorHomeCurrent (the current functionality): first use (nothing yet) and loading (+ one section's error).
The knowledge map section is left as it is (on hold until the map and plan pages are final).
Run after gen_sailor_current.py, then SAILOR_DARK=night gen_sailor_dark.py builds the night ones.
Usage: python3 gen_sailor_states.py <canvas root>"""
import sys, re, json
here = __file__.rsplit('/', 1)[0]; sys.path.insert(0, here)
ROOT = sys.argv[1]; P = f'{ROOT}/project'
g = {'__name__': 'x', '__file__': f'{here}/gen_deck_icons.py'}; argv = sys.argv; sys.argv = ['x', ROOT]
exec(open(f'{here}/gen_deck_icons.py').read().split('# ── plain system icons')[0], g); sys.argv = argv
I, svg = g['I'], g['svg']
BASE = open(f'{P}/SailorHomeCurrent.dc.html').read()

def cut(s, start, end_pat):
    """the span from `start` (exact text) to the end of the first `end_pat` match after it"""
    i = s.find(start)
    if i < 0: raise SystemExit('not found: ' + start[:60])
    m = re.compile(end_pat, re.S).search(s, i)
    if not m: raise SystemExit('end not found: ' + end_pat[:60])
    return i, m.end()
def replace_span(s, start, end_pat, new):
    i, j = cut(s, start, end_pat); return s[:i] + new + s[j:]

PLANS_START = '<a href="#" aria-label="خطة العلوم'
PLANS_END = r'بقيت 9 أيام</span></span></a>'
LIB_START = '<div style="display: flex; gap: 14px; margin: -2px -16px 0;'
LIB_END = r'</sc-for>\s*</div>'
CARRY_START = '<a href="#" style="display: flex; align-items: center; gap: 12px; border-radius: 24px; padding: 12px;'
CARRY_END = r'>أكمل</span></a>'
CARD = 'border-radius: 24px; background: #FFFFFF; box-shadow: 0 0 0 1px #E6E8EF'

def empty_card(icon, title, text, button=None):
    b = (f'<span style="align-self: flex-start; height: 44px; padding: 0 18px; border-radius: 999px; background: #263048; color: #FFFFFF; display: inline-flex; align-items: center; font-size: 15px; font-weight: 600">{button}</span>' if button else '')
    t = f'<span style="font-size: 17px; font-weight: 600">{title}</span>' if title else ''
    return (f'<div style="{CARD}; padding: 16px; display: flex; align-items: center; gap: 16px">'
            f'<span style="flex: 0 0 auto">{svg(I[icon], 64)}</span>'
            f'<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px">{t}'
            f'<span style="font-size: 13px; line-height: 1.6; color: #5B6072">{text}</span>{b}</span></div>')

# ── first use: nothing learned, no plans, no books, no practice ──
def first_use(s):
    # the week: nothing yet, the goal ahead (no tag)
    s = s.replace('4 أيام · رائع، أكثر من هدفك', 'ابدأ، هدفك 3 أيام هذا الأسبوع', 1)
    s = re.sub(r'<span style="padding: 6px 12px; border-radius: 999px; background: #DDF2C9[^>]*>✓ هدف الأسبوع</span>', '', s, count=1)
    s = s.replace('fill="#FFC93D" stroke="#FFFFFF" stroke-width="3"', 'fill="rgba(255,255,255,0.65)" stroke="#F1D3B6" stroke-width="3"')
    s = re.sub(r'(font-size: 13px; font-weight: 600; color: )#5A3A12(">(?:س|ح|ث)</span>)', r'\1#A88A6A\2', s)
    # plans: none yet, the invitation (no «+ خطة جديدة» in the head, as the live home)
    s = re.sub(r'<a href="FinalTarget\.dc\.html"[^>]*>.*?خطة جديدة</a>', '', s, count=1, flags=re.S)
    s = replace_span(s, PLANS_START, PLANS_END, empty_card('plans', 'ضع لنفسك خطة', 'اختر صفحات من كتاب وموعد إنهائها: ترى هنا إن كنت على المسار.', 'خطة جديدة'))
    # library: none yet (the head keeps «+ إضافة كتاب»)
    s = replace_span(s, LIB_START, LIB_END, empty_card('library', '', 'لا توجد كتب في مكتبتك بعد.'))
    # practice: nothing to carry on, only the row to every session
    s = replace_span(s, CARRY_START, CARRY_END, '')
    return s.replace('min-height: 2400px', 'min-height: 2060px').replace('"height":2400', '"height":2060')

# ── loading: placeholders where each section's content goes; practice failed to load ──
SK = '#ECEEF3'
def sk(w, h, r=16, extra=''): return f'<span aria-hidden="true" style="display: block; width: {w}; height: {h}px; border-radius: {r}px; background: {SK}; {extra}"></span>'
def loading(s):
    i = s.find('<div style="position: relative; z-index: 1; margin: -86px'); depth = 0
    for m in re.finditer(r'<div\b|</div>', s[i:]):
        depth += 1 if m.group(0) == '<div' else -1
        if depth == 0: j = i + m.end(); break
    s = s[:i] + ('<div aria-hidden="true" style="position: relative; z-index: 1; margin: -86px 16px 0; height: 176px; border-radius: 24px; background: #FFFFFF; '
                 'box-shadow: 0 16px 32px -14px rgba(20,60,90,0.45); padding: 16px; box-sizing: border-box; display: flex; flex-direction: column; gap: 14px">'
                 f'{sk("55%", 18, 999)}{sk("35%", 12, 999)}<span style="display: flex; justify-content: space-between">' + ''.join(sk("36px", 52, 12) for _ in range(7)) + '</span></div>') + s[j:]
    s = replace_span(s, PLANS_START, PLANS_END, sk('100%', 150, 24) + sk('100%', 150, 24))
    s = replace_span(s, LIB_START, LIB_END,
                     '<div aria-hidden="true" style="display: flex; gap: 14px; margin: -2px -16px 0; padding: 14px 16px 4px; overflow: hidden">'
                     + ''.join(f'<span style="flex: 0 0 120px; display: flex; flex-direction: column; gap: 10px">{sk("120px", 160, 16)}{sk("70%", 12, 999)}</span>' for _ in range(4)) + '</div>')
    retry = ('<span style="align-self: flex-start; height: 40px; padding: 0 16px; border-radius: 999px; background: #F1F2F6; color: #12141C; display: inline-flex; align-items: center; '
             'font-size: 15px; font-weight: 600">حاول مرة أخرى</span>')
    s = replace_span(s, CARRY_START, CARRY_END,
                     f'<div role="alert" style="{CARD}; padding: 16px; display: flex; flex-direction: column; gap: 10px"><span style="font-size: 15px; color: #12141C">خطأ في الخادم، حاول مرة أخرى لاحقاً</span>{retry}</div>')
    s = re.sub(r'<a href="#" style="min-height: 48px; display: flex; align-items: center; justify-content: space-between;(?:(?!</a>).)*عرض كل التمارين.*?</a>', '', s, count=1, flags=re.S)
    return s

OUT = [('SailorHomeFirstUse', first_use, 'البحّار – أول استخدام', 'Sailor home · first use: nothing learned, no plans, books or practice (map on hold)'),
       ('SailorHomeLoading', loading, 'البحّار – التحميل', 'Sailor home · loading placeholders, practice failed to load (map on hold)')]
c = json.load(open(f'{P}/canvas.json'))
X0 = 13760
names = [n for n, *_ in OUT] + [n + 'Night' for n, *_ in OUT]
if 'SailorHomeFirstUse.dc.html' not in c['boards']:
    for k, b in c['boards'].items():
        if b.get('page') == 'kids' and b['x'] >= X0 - 30: b['x'] += 470 * 4
    for k, nt in c['notes'].items():
        if nt.get('page') == 'kids' and nt['x'] >= X0 - 30: nt['x'] += 470 * 4
    for n in names: c['order'].append(n + '.dc.html')
for n, (name, fn, title, t) in enumerate(OUT):
    s = re.sub(r'<title>[^<]*</title>', f'<title>{title}</title>', fn(BASE), count=1)
    open(f'{P}/{name}.dc.html', 'w').write(s)
    H = 2060 if name == 'SailorHomeFirstUse' else 2400
    c['boards'][name + '.dc.html'] = {"x": X0 + 940 * n, "y": 260, "w": 390, "h": H, "title": t, "radius": 28, "page": "kids"}
    c['boards'][name + 'Night.dc.html'] = {"x": X0 + 940 * n + 470, "y": 260, "w": 390, "h": H, "title": t + ', dark = night', "radius": 28, "page": "kids"}
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok')
