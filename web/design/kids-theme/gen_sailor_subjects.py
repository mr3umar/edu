"""Sailor · the plan wizard's subject step: three ideas for the subject tiles (not tied to the knowledge map: the user, 2026-11-16).
1 · sticker tiles in the world's colours (as the book covers, in turn), the subject's icon in a white badge
2 · white tiles, the subject's icon on a tilted sticker in its tint, a wave of the tint at the foot
3 · a list, as the books step: a tilted icon tile, the name, what's learned, a tick
Light and night boards, after the wizard boards.
Usage: python3 gen_sailor_subjects.py <canvas root>"""
import sys, re, json, math
here = __file__.rsplit('/', 1)[0]; sys.path.insert(0, here)
ROOT = sys.argv[1]
wsrc = open(f'{here}/gen_sailor_wizards.py').read()
exec(wsrc[wsrc.index('ROOT = sys.argv[1]'):wsrc.index('\nBOARDS = [')])
P = f'{ROOT}/project'

# The subjects' line icons (as the app's: Lucide's sigma, flask, globe, languages).
SIGMA = '<path d="M18 7V4H6l6 8-6 8h12v-3"></path>'
FLASK = '<path d="M10 2v7.5L4.5 19a2 2 0 0 0 1.7 3h11.6a2 2 0 0 0 1.7-3L14 9.5V2"></path><path d="M8.5 2h7"></path><path d="M7 16h10"></path>'
GLOBE = '<circle cx="12" cy="12" r="10"></circle><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"></path><path d="M2 12h20"></path>'
LANG = '<path d="m5 8 6 6"></path><path d="m4 14 6-6 2-3"></path><path d="M2 5h12"></path><path d="M7 2h1"></path><path d="m22 22-5-10-5 10"></path><path d="M14 18h6"></path>'
SUBS = [('الرياضيات', SIGMA, 48, '#5CC3EE', ('#E3F4FC', '#0D3346')), ('العلوم', FLASK, 31, '#7ACB5A', ('#E6F5DA', '#2F6B1F')),
        ('الجغرافيا', GLOBE, 0, '#F07A5A', ('#FFE9E2', '#7A2E1A')), ('لغتي', LANG, 12, '#FFC93D', ('#FFF3DC', '#5A3A12'))]
NIGHT_TINT = {'#E3F4FC': ('#173352', '#C9E8F5'), '#E6F5DA': ('#1C3A2A', '#BFE8A8'), '#FFE9E2': ('#3A2430', '#FFC9B8'), '#FFF3DC': ('#2E2A44', '#F2DCA5')}
TILTS = [-4, 3, -3, 4]

def tint_of(T, pair):
    return NIGHT_TINT[pair[0]] if T['dark'] else pair

def learned_line(T, n, ink=None):
    col = ink or T['muted']
    return f'<span style="display: flex; align-items: center; gap: 6px; font-size: 13px; color: {col}">{gem(T, 14, "full" if n else "empty")} {n} تعلّمتها</span>' if n else f'<span style="font-size: 13px; color: {col}">لم تبدأ بعد</span>'

def option1(T):
    tiles = ''
    for i, (name, ic, n, col, pair) in enumerate(SUBS):
        on = i == 0
        bg = _night(col, 0.52, lights=False) if T['dark'] else col
        ink = '#FFFFFF' if T['dark'] else '#12141C'
        check = f'<span style="position: absolute; top: 10px; left: 10px">{tick(T, True).replace(T["seaSolid"], T["primary"]).replace("color: #FFFFFF", "color: " + T["onPrimary"])}</span>' if on else ''
        tiles += (f'<button role="radio" style="position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 10px; border: 3px solid {T["surface"]}; border-radius: 24px; padding: 14px; text-align: start; font-family: inherit; background: {bg}; color: {ink}; '
                  f'box-shadow: {T["float"]}; transform: rotate({TILTS[i] / 2 if not on else 0}deg) {"scale(1.03)" if on else ""}">{check}'
                  f'<span style="width: 52px; height: 52px; border-radius: 999px; background: #FFFFFF; color: {col if not T["dark"] else bg}; display: inline-flex; align-items: center; justify-content: center">{icon(ic, 26, 2.2)}</span>'
                  f'<span style="font-size: 17px; font-weight: 600">{name}</span>{learned_line(T, n, ink)}</button>')
    return f'<div role="radiogroup" style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px">{tiles}</div>'

def option2(T):
    tiles = ''
    for i, (name, ic, n, col, pair) in enumerate(SUBS):
        on = i == 0
        tint, ink = tint_of(T, pair)
        wave = (f'<svg aria-hidden="true" width="100%" height="34" viewBox="0 0 160 34" preserveAspectRatio="none" style="position: absolute; left: 0; right: 0; bottom: 0">'
                f'<path d="M0 14 C30 4 60 22 90 12 S140 4 160 12 V34 H0Z" fill="{tint}"></path></svg>')
        check = f'<span style="position: absolute; top: 10px; left: 10px">{tick(T, True)}</span>' if on else ''
        box = f'background: {tint}; box-shadow: {T["float"]}; transform: scale(1.03)' if on else f'background: {T["surface"]}; box-shadow: {T["ring"]}'
        badge_bg = T['surface'] if on else tint
        tiles += (f'<button role="radio" style="position: relative; overflow: hidden; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; border: 0; border-radius: 24px; padding: 14px 14px 30px; text-align: start; font-family: inherit; color: {T["text"]}; {box}">{check}'
                  f'<span style="width: 56px; height: 56px; border-radius: 18px; background: {badge_bg}; color: {ink}; transform: rotate({TILTS[i]}deg); box-shadow: {T["float"] if not on else "none"}; display: inline-flex; align-items: center; justify-content: center">{icon(ic, 28, 2.2)}</span>'
                  f'<span style="font-size: 17px; font-weight: 600">{name}</span>{learned_line(T, n)}{"" if on else wave}</button>')
    return f'<div role="radiogroup" style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px">{tiles}</div>'

def option3(T):
    rows = ''
    for i, (name, ic, n, col, pair) in enumerate(SUBS):
        on = i == 0
        tint, ink = tint_of(T, pair)
        rows += (f'<button role="radio" style="display: flex; align-items: center; gap: 12px; border: 0; border-radius: 20px; padding: 10px 12px; text-align: start; font-family: inherit; color: {T["text"]}; {row_box(T, on)}">'
                 f'<span style="flex: none; width: 48px; height: 48px; border-radius: 16px; background: {tint if not on else T["surface"]}; color: {ink}; transform: rotate({TILTS[i]}deg); display: inline-flex; align-items: center; justify-content: center">{icon(ic, 24, 2.2)}</span>'
                 f'<span style="flex: 1; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 16px; font-weight: 600">{name}</span>{learned_line(T, n)}</span>{tick(T, on)}</button>')
    return f'<div role="radiogroup" style="display: flex; flex-direction: column; gap: 8px">{rows}</div>'

def heading(T, title, line):
    return (f'<div style="display: flex; flex-direction: column; gap: 2px; margin-top: 18px; padding: 0 2px"><span style="font-size: 15px; font-weight: 700; color: {T["text"]}">{title}</span>'
            f'<span style="font-size: 13px; color: {T["muted"]}">{line}</span></div>')

def board(T):
    body = (ask(T, 'أي مادة تريد أن تخطط لها؟')
            + heading(T, '١ · ملصقات بألوان العالم', 'كل مادة بلون من ألوان العالم بالتناوب (كأغلفة الكتب)، أيقونتها في دائرة بيضاء؛ المختارة مرفوعة وعليها علامة') + option1(T)
            + heading(T, '٢ · بطاقات بيضاء وملصق المادة', 'أيقونة المادة على ملصق مائل بلونها، وموجة من لونها في الأسفل؛ المختارة تمتلئ بلونها') + option2(T)
            + heading(T, '٣ · قائمة كخطوة الكتب', 'صف لكل مادة: مربع أيقونتها المائل، اسمها وما تعلّمته، والعلامة المستديرة') + option3(T))
    return sheet(T, 'خطة جديدة · الخطوة 1 من 5', 'اختر المادة', PLAN_GROUPS, 0, body, f'{gem(T, 14)} الرياضيات', 'التالي', back=False)

H = 1640
c = json.load(open(f'{P}/canvas.json'))
wz = [b for k, b in c['boards'].items() if k.startswith('SailorWiz')]
X0 = max(b['x'] for b in wz) + 470 + 200
for T, suffix, y, t in ((LIGHT, '', min(b['y'] for b in wz), 'light'), (NIGHTT, 'Night', max(b['y'] for b in wz), 'dark = night')):
    name = f'SailorWizSubjects{suffix}.dc.html'
    open(f'{P}/{name}', 'w').write(page(T, H, board(T), 'البحّار – المواد في إنشاء الخطة'))
    if name not in c['boards']: c['order'].append(name)
    c['boards'][name] = {"x": X0, "y": y, "w": 390, "h": H, "title": f"Sailor · plan wizard: subject tiles, 3 ideas (world-colour stickers, white + tilted sticker, a list), {t}", "radius": 28, "page": "kids"}
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok', X0)
