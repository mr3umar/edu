"""Sailor home in English, left to right: SailorHomeCurrentEN from SailorHomeCurrent, the app's English words (core's home, plan,
library, practice words). Layout mirrors (logical properties), the drawings don't (the light stays top-left), except the plan cards'
nature bands: they run from the start (left in English) to the destination, so their art flips.
Run after gen_sailor_current.py; SAILOR_DARK=night gen_sailor_dark.py builds the night one.  Usage: python3 gen_sailor_en.py <canvas root>"""
import sys, re, json
ROOT = sys.argv[1]; P = f'{ROOT}/project'
s = open(f'{P}/SailorHomeCurrent.dc.html').read()
s = s.replace('<html lang="ar" dir="rtl">', '<html lang="en" dir="ltr">', 1).replace('<div dir="rtl"', '<div dir="ltr"', 1)
s = re.sub(r'<title>[^<]*</title>', '<title>Sailor – home (English)</title>', s, count=1)

# the week's days from Saturday, as the Arabic board's
for ar, en in zip('سحنثرخج', ['S', 'S', 'M', 'T', 'W', 'T', 'F']):
    s = re.sub(r'(font-size: 13px; font-weight: 600; color: #[0-9A-F]{6}[^"]*">)' + ar + '</span>', r'\g<1>' + en + '</span>', s, count=1)
s = re.sub(r'aria-label="خطة العلوم:[^"]*"', 'aria-label="Science plan: 14 of 46, 5 days left, Behind"', s)
s = re.sub(r'aria-label="خطة الجغرافيا:[^"]*"', 'aria-label="Geography plan: 13 of 21, 9 days left, On track"', s)
WORDS = [('صباح الخير', 'Good morning'), ('>سارة<', '>Sara<'), ('>س</button>', '>S</button>'), ('aria-label="الحساب"', 'aria-label="Account"'),
         ('أيام التعلّم هذا الأسبوع', 'Learning days this week'), ('4 أيام · رائع، أكثر من هدفك', '4 days · Great, beyond your goal'), ('✓ هدف الأسبوع', '✓ Weekly goal'),
         ('صفحات تنهيها بحلول موعد تختاره', 'Pages to finish by a date you choose'), ('>خططي<', '>Plans<'), ('خطة جديدة', 'New plan'),
         ('الصفحات 12–40 · 14 من 46 · بقيت 5 أيام', 'Pages 12–40 · 14 of 46 · 5 days left'), ('الصفحات 3–18 · 13 من 21 · بقيت 9 أيام', 'Pages 3–18 · 13 of 21 · 9 days left'),
         ('>متأخر<', '>Behind<'), ('>على المسار<', '>On track<'), ('>العلوم<', '>Science<'), ('>الجغرافيا<', '>Geography<'),
         ('>مكتبتي<', '>Library<'), ('إضافة كتاب', 'Add book'), ('aria-label="افتح الكتاب"', 'aria-label="Open the book"'),
         ("title: 'الرياضيات'", "title: 'Maths'"), ("title: 'العلوم'", "title: 'Science'"), ("title: 'الجغرافيا'", "title: 'Geography'"), ("title: 'لغتي'", "title: 'Arabic'"),
         ("'96 صفحة'", "'96 pages'"), ("'64 صفحة'", "'64 pages'"), ("'120 صفحة'", "'120 pages'"), ("'جارٍ تحليل المحتوى'", "'Analyzing content'"),
         ('أجب عن أسئلة أو راجع ببطاقات', 'Quiz yourself or review with cards'), ('>تماريني<', '>Practice<'), (' تدرّب</a>', ' Practice</a>'),
         ('أسئلة · الجبر', 'Quiz · Algebra'), ('6 من 10', '6 of 10'), ('>أكمل<', '>Carry on<'), ('عرض كل التمارين', 'See all practice'),
         ('>خريطة معرفتي<', '>Knowledge map<'), ('>عرض الكل<', '>See all<'), ('افتح خريطة عالمك', 'Open your world map'), ('افتح عالمك', 'Open your world'),
         ('aria-label="رفيقك"', 'aria-label="Your companion"'), ('aria-label="ملاحظاتي"', 'aria-label="Notes"'), ('>ملاحظاتي<', '>Notes<'),
         ('aria-label="ابحث في كتبي"', 'aria-label="Search my books"'), ('>ابحث<', '>Search<'), ('aria-label="تحدّث مع رفيقك"', 'aria-label="Talk to your companion"')]
for a, b in WORDS:
    if a not in s: raise SystemExit('not found: ' + a)
    s = s.replace(a, b)

# physical sides that follow the reading direction
s = s.replace('top: -10px; left: -8px', 'top: -10px; right: -8px')        # the gem chip on a cover's end corner
s = s.replace('<path d="m15 6-6 6 6 6"></path>', '<path d="m9 6 6 6-6 6"></path>')  # «See all practice» points forward
# the plan cards' nature bands run start → destination: left to right in English
s = s.replace('viewBox="0 0 330 150" style="display: block; position: absolute; inset: 0"', 'viewBox="0 0 330 150" style="display: block; position: absolute; inset: 0; transform: scaleX(-1)"')

body = re.sub(r'<svg\b.*?</svg>', '', s, flags=re.S)
left = sorted(set(re.findall(r'[؀-ۿ][؀-ۿ\s·،]*', body[body.find('<div dir'):])))
if left: print('Arabic left:', left)
open(f'{P}/SailorHomeCurrentEN.dc.html', 'w').write(s)
c = json.load(open(f'{P}/canvas.json'))
X0 = 17520
new = [('SailorHomeCurrentEN', 'Sailor home · English, left to right (current functionality), light'), ('SailorHomeCurrentENNight', 'Sailor home · English, left to right, dark = night')]
if 'SailorHomeCurrentEN.dc.html' not in c['boards']:
    for k, b in c['boards'].items():
        if b.get('page') == 'kids' and b['x'] >= X0 - 30: b['x'] += 940
    for k, nt in c['notes'].items():
        if nt.get('page') == 'kids' and nt['x'] >= X0 - 30: nt['x'] += 940
    for name, _ in new: c['order'].append(name + '.dc.html')
for n, (name, t) in enumerate(new):
    c['boards'][name + '.dc.html'] = {"x": X0 + 470 * n, "y": 260, "w": 390, "h": 2400, "title": t, "radius": 28, "page": "kids"}
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok')
