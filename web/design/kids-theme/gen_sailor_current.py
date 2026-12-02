"""Sailor home on the app's current functionality (user, 2026-11-15: "use current functionality for now"):
the live home's words, actions and states (apps/mobile/src/app/index.tsx, core's home/plan/practice/library words);
the Sailor-only extras dropped (gem total, weekly learned count, two start cards, cards due, «نلحق بها؟», feminine wording).
The knowledge map is left as it is until the map and plan pages are final (user, same day).
Run after gen_sailor_tidy.py, before gen_sailor_dark.py:  python3 gen_sailor_current.py <canvas root>"""
import sys, re
import json
# a new board from the chosen one (user: keep the chosen boards as the reference)
ROOT = sys.argv[1]; SRC = f'{ROOT}/project/SailorHomeLayers.dc.html'; F = f'{ROOT}/project/SailorHomeCurrent.dc.html'
s = open(SRC).read()
if 'أيام التعلّم هذا الأسبوع' in s:
    raise SystemExit('SailorHomeLayers already has the current functionality: restore it first')

def sub(pat, rep, count=1, flags=re.S):
    global s
    s2, n = re.subn(pat, rep, s, count=count, flags=flags)
    if not n: raise SystemExit(f'not found: {pat[:70]}')
    s = s2
def rep(a, b, count=1):
    global s
    if a not in s: raise SystemExit(f'not found: {a[:70]}')
    s = s.replace(a, b, count)

MUTED = '#5B6072'
plus = re.search(r'<a href="FinalTarget\.dc\.html"[^>]*>(<svg\b.*?</svg>)', s, flags=re.S).group(1)
PILL = 'height: 44px; padding: 0 16px; border-radius: 999px; background: #FFFFFF; box-shadow: 0 0 0 1px #E6E8EF; font-size: 15px; font-weight: 600; text-decoration: none; display: inline-flex; align-items: center; gap: 6px; color: #12141C'
def head_title(title, line):
    return (f'<span style="display: flex; flex-direction: column; gap: 2px"><h2 style="margin: 0; font-size: 20px; font-weight: 600">{title}</h2>'
            f'<span style="font-size: 13px; color: {MUTED}">{line}</span></span>')

# the top: the greeting by the clock (a morning here), no gem total
rep('مساء الخير', 'صباح الخير')
sub(r'\s*<span style="position: absolute; top: 96px[^>]*>.*?</svg>136</span>', '')

# learning days: the live card's title, count and line; today marked, the days to come faint; no weekly learned count
rep('نجومي هذا الأسبوع', 'أيام التعلّم هذا الأسبوع')
rep('تعلّمتِ 4 أيام، وهدفك 3', '4 أيام · رائع، أكثر من هدفك')
rep('✓ هدف الأسبوع', '✓ هدف الأسبوع')
sub(r'\s*<span style="display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-radius: 16px; background: rgba\(255,255,255,0\.75\).*?معلومة هذا الأسبوع</span></span>', '')
for d in ('خ', 'ج'):
    sub(r'<span style="display: flex; flex-direction: column; align-items: center; gap: 6px">(<svg\b(?:(?!</svg>).)*</svg><span style="[^"]*">' + d + '</span>)</span>',
        r'<span style="display: flex; flex-direction: column; align-items: center; gap: 6px; opacity: 0.45">\1</span>')
sub(r'(<span style="font-size: 13px; font-weight: 600; color: #[0-9A-F]{6})(">ر</span>)',
    r'\1; font-weight: 700; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 5px\2')

# plans: the subtitle, the app's statuses and words, what each plan covers
rep('<h2 style="margin: 0; font-size: 20px; font-weight: 600">خططي</h2>', head_title('خططي', 'صفحات تنهيها بحلول موعد تختاره'))
rep('نلحق بها؟</span>', 'متأخر</span>'); rep('، نلحق بها؟"', '، متأخر"')
rep('14 من 46 · بقي 5 أيام', 'الصفحات 12–40 · 14 من 46 · بقيت 5 أيام'); rep('بقي 5 أيام،', 'بقيت 5 أيام،')
rep('13 من 21 · بقي 9 أيام', 'الصفحات 3–18 · 13 من 21 · بقيت 9 أيام'); rep('بقي 9 أيام،', 'بقيت 9 أيام،')

# library: add a book; a book's pages and what's learned; the round button that opens the reader; one still being prepared
sub(r'<a href="BookCardB\.dc\.html"[^>]*>عرض الكل</a>', f'<a href="#" style="{PILL}">{plus} إضافة كتاب</a>')
BOOK_OPEN = ('<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">'
             '<path d="M2 5.5C4.5 4 8 4 12 6c4-2 7.5-2 10-.5V19c-2.5-1.5-6-1.5-10 .5-4-2-7.5-2-10-.5z"></path><path d="M12 6v13.5"></path></svg>')
rep('          <span style="font-size: 13px; color: #5B6072; padding: 0 4px">{{b.meta}}</span>',
    '          <span style="font-size: 13px; color: #5B6072; padding: 0 4px">{{b.meta}}</span>\n'
    '          <span aria-hidden="true" style="display: {{b.proc}}; height: 6px; margin: 0 4px; border-radius: 999px; background: #ECEEF3; overflow: hidden"><span style="display: block; width: 40%; height: 6px; border-radius: 999px; background: #5B2BD0"></span></span>\n'
    f'          <span aria-label="افتح الكتاب" style="position: absolute; top: 128px; inset-inline-end: -6px; width: 44px; height: 44px; border-radius: 999px; background: #263048; color: #FFFFFF; display: {{{{b.open}}}}; align-items: center; justify-content: center; box-shadow: 0 6px 14px -8px rgba(20,60,90,0.45)">{BOOK_OPEN}</span>')
k = s.find('data-dc-script')
js = s[k:]
for a, b in [("meta: 'صفحة 34'", "meta: '96 صفحة', open: 'flex', proc: 'none'"), ("meta: 'صفحة 18'", "meta: '64 صفحة', open: 'flex', proc: 'none'"),
             ("meta: 'انتهى'", "meta: '120 صفحة', open: 'flex', proc: 'none'"), ("meta: 'لم تبدأ بعد'", "meta: 'جارٍ تحليل المحتوى', open: 'none', proc: 'block'")]:
    if a not in js: raise SystemExit('book data: ' + a)
    js = js.replace(a, b)
s = s[:k] + js

# practice: the subtitle and «+ تدرّب»; a session to carry on, then the row to every session (no start cards, no last session)
rep('<h2 style="margin: 0; font-size: 20px; font-weight: 600">تماريني</h2>', head_title('تماريني', 'أجب عن أسئلة أو راجع ببطاقات'))
sub(r'<a href="#" style="[^"]*">عرض الكل ›</a>', f'<a href="#" style="{PILL}">{plus} تدرّب</a>')
rep('اختبار · الجبر', 'أسئلة · الجبر'); rep('>تابعي</span>', '>أكمل</span>')
sub(r'<div style="display: grid; grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); gap: 12px"><a href="#".*?10 أسئلة من ما تعلّمتِه</span></span></a></div>', '')
CHEV = ('<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5B6072" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"></path></svg>')
sub(r'<a href="#" style="display: flex; align-items: center; gap: 10px; border-radius: 16px; padding: 10px 12px;(?:(?!</a>).)*آخر تمرين.*?</a>',
    f'<a href="#" style="min-height: 48px; display: flex; align-items: center; justify-content: space-between; border-radius: 24px; padding: 0 16px; background: #FFFFFF; '
    f'box-shadow: 0 0 0 1px #E6E8EF; text-decoration: none; color: #12141C"><span style="font-size: 15px; font-weight: 600">عرض كل التمارين</span>{CHEV}</a>')

# the board is shorter now
s = s.replace('min-height: 2520px', 'min-height: 2400px').replace('"height":2520', '"height":2400')
s = re.sub(r'<title>[^<]*</title>', '<title>البحّار – الرئيسية بالوظائف الحالية</title>', s, count=1)
open(F, 'w').write(s)
c = json.load(open(f'{ROOT}/project/canvas.json'))
new = [('SailorHomeCurrent', 'Sailor home · on the current functionality (from the chosen layer home), light'),
       ('SailorHomeCurrentNight', 'Sailor home · on the current functionality, dark = night')]
if 'SailorHomeCurrent.dc.html' not in c['boards']:
    for k, b in c['boards'].items():
        if b.get('page') == 'kids' and b['x'] >= 12800: b['x'] += 940
    for k, nt in c['notes'].items():
        if nt.get('page') == 'kids' and nt['x'] >= 12800: nt['x'] += 940
    for name, _ in new: c['order'].append(name + '.dc.html')
for n, (name, t) in enumerate(new):
    c['boards'][name + '.dc.html'] = {"x": 12820 + 470 * n, "y": 260, "w": 390, "h": 2400, "title": t, "radius": 28, "page": "kids"}
json.dump(c, open(f'{ROOT}/project/canvas.json', 'w'), ensure_ascii=False)
print('ok')
