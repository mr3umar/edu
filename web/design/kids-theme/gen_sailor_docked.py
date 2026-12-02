"""Sailor · the reader's docked sheet (docs/knowledge.md, design-system.md "Docked sheet"), suggestions:
on the panel's top edge, no scrim, at most 40% of the screen; Sailor tints it with the sea (H: the accent) and what sits on it is white.
The reader's header gem as a violet sticker (its count on it, its ring the section's progress).
Boards: brief (tiles; light, night), detailed (cards with Explain), an item open, a page not analysed yet.
Usage: python3 gen_sailor_docked.py <canvas root>"""
import sys, json
here = __file__.rsplit('/', 1)[0]; sys.path.insert(0, here)
ROOT = sys.argv[1]
src = open(f'{here}/gen_sailor_panel2.py').read()
exec(src[src.index('ROOT = sys.argv[1]'):src.index('\nBOARDS = [')])
P = f'{ROOT}/project'

X_ = '<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>'
OPEN = '<path d="M2 4.5h6.5a3.5 3.5 0 0 1 3.5 3.5v12a2.5 2.5 0 0 0-2.5-2.5H2z"></path><path d="M22 4.5h-6.5A3.5 3.5 0 0 0 12 8v12a2.5 2.5 0 0 1 2.5-2.5H22z"></path>'

def gem(T, size=18, fill='full'):
    c = '#A996FF' if T['dark'] else '#7C5CF0'
    if fill == 'empty':
        return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="none" stroke="{T["faint"]}" stroke-width="2" stroke-linejoin="round"></path></svg>'
    if fill == 'half':
        return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="none" stroke="{c}" stroke-width="2" stroke-linejoin="round"></path><path d="M2 9h20L12 21z" fill="{c}"></path></svg>'
    return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="{c}"></path><path d="M2 9h20M9 3l3 18 3-18" stroke="#FFFFFF" stroke-width="1.2" fill="none" opacity="0.55"></path></svg>'

def header_gem(T):
    # The reader's header gem: a violet sticker, the section's progress as its ring, the count on its corner.
    ring = '#A996FF' if T['dark'] else '#7C5CF0'
    return (f'<span style="position: absolute; top: 12px; left: 12px; width: 44px; height: 44px; border-radius: 999px; background: conic-gradient({ring} 0 230deg, {T["s3"]} 0); display: flex; align-items: center; justify-content: center">'
            f'<span style="width: 36px; height: 36px; border-radius: 999px; background: {T["surface"]}; display: flex; align-items: center; justify-content: center">{gem(T, 20)}</span>'
            f'<span style="position: absolute; top: -6px; right: -8px; min-width: 22px; height: 22px; padding: 0 6px; box-sizing: border-box; border-radius: 999px; border: 2px solid {T["surface"]}; background: {T["violet"][0]}; color: {T["violet"][1]}; font-size: 12px; font-weight: 700; display: flex; align-items: center; justify-content: center">8</span></span>')

def type_tag(T, t):
    pair = {'تعريف': (T['seaTint'], T['seaInk']), 'قاعدة': T['sand'], 'مثال': T['violet']}[t]
    return f'<span style="flex: none; padding: 2px 8px; border-radius: 8px; background: {pair[0]}; color: {pair[1]}; font-size: 13px; font-weight: 700">{t}</span>'

def sheet_head(T, title, view, back=False):
    seg = ''.join(f'<button style="height: 34px; padding: 0 12px; border: 0; border-radius: 999px; font: 600 13px \'Readex Pro\', sans-serif; '
                  + (f'background: {T["surface"]}; color: {T["text"]}; box-shadow: {T["float"]}' if v == view else f'background: transparent; color: {T["seaInk"]}') + f'">{v}</button>' for v in ('مختصر', 'مفصل'))
    lead = (f'<button aria-label="رجوع" style="width: 40px; height: 40px; border: 0; border-radius: 999px; background: {T["surface"]}; color: {T["text"]}; display: flex; align-items: center; justify-content: center">{ic(BACK, 18)}</button>' if back else '')
    end = '' if back else f'<div style="display: flex; gap: 2px; padding: 3px; border-radius: 999px; background: {"#1E3A5C" if T["dark"] else "#CBEAF8"}">{seg}</div>'
    return (f'<div style="display: flex; align-items: center; gap: 8px">{lead}<span style="flex: 1; font-size: 17px; font-weight: 600; color: {T["text"]}">{title}</span>{end}'
            f'<button aria-label="إغلاق" style="width: 40px; height: 40px; border: 0; border-radius: 999px; background: {T["surface"]}; color: {T["muted"]}; display: flex; align-items: center; justify-content: center">{ic(X_, 18)}</button></div>')

def topic_head(T, name, pages):
    pills = ''.join(f'<span style="height: 28px; padding: 0 10px; border-radius: 999px; font-size: 13px; font-weight: 600; display: inline-flex; align-items: center; gap: 4px; '
                    + (f'background: {T["sea"]}; color: #FFFFFF' if here_ else f'background: {T["surface"]}; color: {T["seaInk"]}') + f'">{p}</span>' for p, here_ in pages)
    return (f'<div style="display: flex; flex-direction: column; gap: 6px; margin-top: 4px"><span style="display: flex; align-items: center; gap: 8px"><span style="font-size: 15px; font-weight: 700; color: {T["text"]}">{name}</span>'
            f'<span style="flex: 1"></span>{pills}</span></div>')

ITEMS = [('تعريف', 'الكسر العشري', 'كسر مقامه 10 أو 100 أو 1000، يُكتب بفاصلة.', 'full'), ('قاعدة', 'التحويل إلى كسر عشري', 'نجعل المقام 10 أو 100 بالضرب ثم نكتب البسط.', 'half'),
         ('مثال', '¾ = 0.75', 'نضرب في 25: 75 / 100 = 0.75', 'empty'), ('تعريف', 'المنزلة العشرية', 'موقع الرقم بعد الفاصلة: أجزاء من عشرة، من مئة…', 'half')]

def tile(T, t, name, line, g):
    return (f'<button style="display: flex; flex-direction: column; gap: 6px; border: 0; border-radius: 20px; background: {T["surface"]}; box-shadow: {T["float"]}; padding: 12px; text-align: start; font-family: inherit; color: {T["text"]}; min-height: 112px">'
            f'<span style="display: flex; align-items: flex-start; gap: 6px">{type_tag(T, t)}</span><span style="font-size: 15px; font-weight: 600; line-height: 22px">{name}</span>'
            f'<span style="flex: 1; display: flex; align-items: flex-end; justify-content: space-between; gap: 6px"><span style="font-size: 13px; line-height: 20px; color: {T["muted"]}; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical">{line}</span>{gem(T, 20, g)}</span></button>')

def card(T, t, name, line, g):
    return (f'<div style="position: relative; display: flex; flex-direction: column; gap: 6px; border-radius: 22px; background: {T["surface"]}; box-shadow: {T["float"]}; padding: 14px; color: {T["text"]}">'
            f'<span style="display: flex; align-items: center; gap: 8px">{type_tag(T, t)}<span style="flex: 1"></span>{gem(T, 20, g)}</span>'
            f'<span style="font-size: 17px; font-weight: 600">{name}</span><span style="font-size: 16px; line-height: 27px">{line}</span>'
            f'<button style="align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; height: 40px; padding: 0 14px 0 8px; border: 0; border-radius: 999px; background: {T["violet"][0]}; color: {T["violet"][1]}; font: 600 15px \'Readex Pro\', sans-serif">{face(T, 26)}اشرح لي</button></div>')

def docked(T, inner, h=340):
    # Depth (the user, 2026-11-16): page → docked sheet → panel. The sheet tucks under the panel's rounded top (32 lower,
    # its foot hidden behind it) and lifts off the page with its own shadow; the panel, on top, casts its shadow over it.
    lift = '0 -14px 30px -14px rgba(0,0,0,0.65)' if T['dark'] else '0 -14px 30px -14px rgba(20,60,90,0.38)'
    return (f'<div style="position: absolute; left: 0; right: 0; bottom: 214px; height: {h + 32}px; box-sizing: border-box; border-radius: 28px 28px 0 0; background: {T["seaTint"]}; '
            f'box-shadow: {lift}; padding: 10px 16px 32px; display: flex; flex-direction: column; gap: 10px; overflow: hidden">'
            f'<span aria-hidden="true" style="align-self: center; width: 40px; height: 5px; border-radius: 999px; background: {"#2C4D73" if T["dark"] else "#B5DDF0"}"></span>{inner}</div>')

def screen_with(T, sheet):
    # The reader, the panel open at the bottom (the bar, the field, the deck), the docked sheet on its top edge.
    base = sheet2(T, '', 'chats')
    # Drawn before the panel, so the panel is over it.
    return base.replace(f'{page(T)}', page(T) + header_gem(T) + sheet, 1)

def brief(T):
    tiles = ''.join(tile(T, *x) for x in ITEMS)
    inner = (sheet_head(T, 'المعلومات في هذا القسم', 'مختصر') + '<div style="display: flex; flex-direction: column; gap: 10px; overflow: hidden">'
             + topic_head(T, 'الكسور العشرية', [('ص 42', True), ('ص 43', False)]) + f'<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px">{tiles}</div></div>')
    return screen_with(T, docked(T, inner))

def detailed(T):
    inner = (sheet_head(T, 'المعلومات في هذا القسم', 'مفصل') + '<div style="display: flex; flex-direction: column; gap: 10px; overflow: hidden">'
             + topic_head(T, 'الكسور العشرية', [('ص 42', True), ('ص 43', False)]) + card(T, *ITEMS[0]) + card(T, *ITEMS[1]) + '</div>')
    return screen_with(T, docked(T, inner))

def item_open(T):
    pres = (f'<div style="border-radius: 18px; background: {T["sand"][0]}; color: {T["sand"][1]}; padding: 14px; text-align: center; direction: ltr; font-size: 22px; font-weight: 600">3/4 = 75/100 = 0.75</div>')
    pages = ''.join(f'<span style="height: 32px; padding: 0 12px; border-radius: 999px; background: {T["surface"]}; color: {T["seaInk"]}; font-size: 13px; font-weight: 600; display: inline-flex; align-items: center; gap: 6px">{ic(OPEN, 14)}{p}</span>' for p in ('ص 43', 'ص 47'))
    body = (f'<div style="display: flex; flex-direction: column; gap: 10px; border-radius: 22px; background: {T["surface"]}; box-shadow: {T["float"]}; padding: 14px; color: {T["text"]}">'
            f'<span style="display: flex; align-items: center; gap: 8px">{type_tag(T, "مثال")}<span style="font-size: 13px; color: {T["muted"]}">لم يبدأ</span><span style="flex: 1"></span>{gem(T, 22, "empty")}</span>'
            f'<span style="font-size: 20px; font-weight: 600">تحويل ¾ إلى كسر عشري</span>{pres}<span style="display: flex; gap: 6px">{pages}</span>'
            f'<button style="align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; height: 44px; padding: 0 16px 0 8px; border: 0; border-radius: 999px; background: {T["violet"][0]}; color: {T["violet"][1]}; font: 600 15px \'Readex Pro\', sans-serif">{face(T, 28)}اشرح لي</button></div>')
    inner = sheet_head(T, 'الكسور العشرية', '', back=True) + body
    return screen_with(T, docked(T, inner))

def analyse(T):
    inner = (sheet_head(T, 'المعلومات في هذه الصفحة', 'مختصر') +
             f'<div style="flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; text-align: center; padding-bottom: 20px">'
             f'<span style="width: 72px; height: 72px; border-radius: 22px; background: {T["surface"]}; box-shadow: {T["float"]}; display: flex; align-items: center; justify-content: center">{gem(T, 36, "empty")}</span>'
             f'<span style="font-size: 17px; font-weight: 600; color: {T["text"]}">لم تُستخرج معلومات هذه الصفحة بعد</span>'
             f'<span style="font-size: 15px; color: {T["muted"]}">يقرؤها رفيقك ويستخرج ما فيها</span>'
             f'<button style="height: 48px; padding: 0 20px; border: 0; border-radius: 18px; background: {T["primary"]}; color: {T["onPrimary"]}; font: 600 16px \'Readex Pro\', sans-serif">حلّل هذه الصفحة</button>'
             f'<span style="display: flex; align-items: center; gap: 8px; width: 220px; font-size: 13px; color: {T["seaInk"]}"><span style="flex: 1; height: 8px; border-radius: 999px; background: {T["surface"]}; overflow: hidden"><span style="display: block; width: 40%; height: 8px; border-radius: 999px; background: {T["sea"]}"></span></span>(وهو يعمل)</span></div>')
    return screen_with(T, docked(T, inner))

def image_sheet(T):
    # An attachment open (the user, 2026-11-16): a docked sheet in the knowledge sheet's place, not full screen; opening it
    # closes the knowledge sheet if it's up (one docked sheet at a time). Its head: where it is (2 / 7) and ×; the image
    # with ‹ › on its sides (a swipe too); the dots under it.
    nav = lambda d, l, side: (f'<button aria-label="{l}" style="position: absolute; top: calc(50% - 22px); {side}: 8px; width: 44px; height: 44px; border: 0; border-radius: 999px; '
                              f'background: {T["surface"]}; color: {T["text"]}; box-shadow: {T["float"]}; display: flex; align-items: center; justify-content: center">{ic(d, 20)}</button>')
    img = photo(LIGHT, 1).replace('aspect-ratio: 1;', 'width: 100%; height: 100%;').replace('transform: rotate(1.5deg)', 'transform: none').replace(f'border: 3px solid {LIGHT["surface"]};', 'border: 0;')
    if T['dark']: img = img.replace('<svg ', '<svg style="filter: brightness(0.86)" ', 1)
    dots = ''.join(f'<span style="width: {16 if k == 1 else 6}px; height: 6px; border-radius: 999px; background: {T["sea"] if k == 1 else ("#2C4D73" if T["dark"] else "#B5DDF0")}"></span>' for k in range(7))
    inner = (f'<div style="display: flex; align-items: center; gap: 8px"><span style="flex: 1; font-size: 17px; font-weight: 600; color: {T["text"]}">المرفقات</span>'
             f'<span style="height: 32px; padding: 0 12px; border-radius: 999px; background: {T["surface"]}; color: {T["seaInk"]}; font-size: 13px; font-weight: 700; display: flex; align-items: center">2 / 7</span>'
             f'<button aria-label="إغلاق" style="width: 40px; height: 40px; border: 0; border-radius: 999px; background: {T["surface"]}; color: {T["muted"]}; display: flex; align-items: center; justify-content: center">{ic(X_, 18)}</button></div>'
             f'<div style="position: relative; height: 222px; border-radius: 20px; overflow: hidden; border: 3px solid {T["surface"]}; box-shadow: {T["float"]}">{img}'
             f'{nav(BACK, "السابقة", "right")}{nav("<path d=" + chr(34) + "m15 6-6 6 6 6" + chr(34) + "></path>", "التالية", "left")}</div>'
             f'<div aria-hidden="true" style="display: flex; justify-content: center; gap: 6px">{dots}</div>')
    return screen_with(T, docked(T, inner))

BOARDS = [('SailorDockedBrief', brief, LIGHT, 'brief: white tiles on the sea\'s tint, type tags, gems; the header gem a sticker (light)'),
          ('SailorDockedBriefNight', brief, NIGHT, 'brief (dark = night)'),
          ('SailorDockedDetailed', detailed, LIGHT, 'detailed: cards, reading-size text, Explain with the companion\'s face'),
          ('SailorDockedItem', item_open, LIGHT, 'an item open: Back and its topic, its presentation on sand, its pages, Explain'),
          ('SailorDockedImage', image_sheet, LIGHT, 'an attachment open: a docked sheet in the knowledge sheet\'s place (it closes that one), 2 / 7, ‹ ›, × (light)'),
          ('SailorDockedImageNight', image_sheet, NIGHT, 'an attachment open (dark = night)'),
          ('SailorDockedAnalyse', analyse, LIGHT, 'a page not analysed yet: Analyse this page, then its progress')]
c = json.load(open(f'{P}/canvas.json'))
row = [b for k, b in c['boards'].items() if k.startswith('SailorPanel') and k not in ('SailorPanelHistory.dc.html', 'SailorPanelHistoryNight.dc.html', 'SailorPanelBoard.dc.html', 'SailorPanelBoardNight.dc.html')]
X0 = max(b['x'] for b in row) + 470 + 200
Y = row[0]['y']
for i, (name, make, T, title) in enumerate(BOARDS):
    open(f'{P}/{name}.dc.html', 'w').write(doc2('البحّار – المعلومات في القسم', make(T), T['dark']))
    if name + '.dc.html' not in c['boards']: c['order'].append(name + '.dc.html')
    c['boards'][name + '.dc.html'] = {"x": X0 + i * 470, "y": Y, "w": 390, "h": 844, "title": 'Sailor · docked sheet suggestion: ' + title, "radius": 28, "page": "kids"}
c['notes']['sailorDocked'] = {'kind': 'title1', 'maxW': 860, 'page': 'kids', 'text': 'Sailor · docked sheet (the reader\'s knowledge)', 'w': 460, 'x': X0, 'y': Y - 250}
if 'sailorDocked' not in c['noteOrder']: c['noteOrder'].append('sailorDocked')
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok', X0, Y)
