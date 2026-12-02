"""Sailor · the practice and plan wizards (docs/plan-wizard.md, on the current functionality), as phone sheets:
practice: the type, the options; plan: the subject, the books, the sections, the topics, your plan.
The steps as a route (a stop per step, a pin at this one — no boat: the session's only, the user's call — the flag at the end), the group names under it.
Light on one row, dark = night under it, on the "Kids theme" page, after the practice boards.
Usage: python3 gen_sailor_wizards.py <canvas root>"""
import sys, re, json, math
here = __file__.rsplit('/', 1)[0]; sys.path.insert(0, here)
ROOT = sys.argv[1]
psrc = open(f'{here}/gen_plan_light.py').read()
exec(psrc[psrc.index('OBJ_SRC'):psrc.index('def card1')])
src = open(f'{here}/gen_sailor_practice.py').read()
exec(src[src.index('import sys'):src.index('BOARDS = [')].replace("ROOT = sys.argv[1]; P = f'{ROOT}/project'", ''))
P = f'{ROOT}/project'
from night_art import night as _night

PLUS = '<path d="M12 5v14"></path><path d="M5 12h14"></path>'
MINUS = '<path d="M5 12h14"></path>'
CAL = '<rect x="3" y="4.5" width="18" height="17" rx="3"></rect><path d="M3 9.5h18M8 2.5v4M16 2.5v4"></path>'
CLOCK = '<circle cx="12" cy="12" r="9.5"></circle><path d="M12 7v5l3 2"></path>'

def round_btn(T, body, label):
    return f'<button aria-label="{label}" style="flex: none; width: 44px; height: 44px; border-radius: 999px; border: 0; background: {T["s2"]}; color: {T["text"]}; display: inline-flex; align-items: center; justify-content: center">{body}</button>'

def steps_route(T, groups, current):
    # groups: [(label, n_steps)]; current: index over all steps
    total = sum(n for _, n in groups)
    at = (current + 0.5) / total
    stops = ''
    for i in range(total):
        if i == current: continue
        x = 100 * (i + 0.5) / total
        stops += (f'<span style="position: absolute; top: 6px; right: calc({x:.1f}% - 6px); width: 12px; height: 12px; border-radius: 999px; background: {T["seaSolid"]}; box-shadow: 0 0 0 2.5px {T["surface"]}"></span>' if i < current else
                  f'<span style="position: absolute; top: 8px; right: calc({x:.1f}% - 4px); width: 8px; height: 8px; border-radius: 999px; background: {T["surface"]}; box-shadow: 0 0 0 2px {T["route"]}"></span>')
    labels = ''.join(f'<span style="flex: {n}; min-width: 0; font-size: 13px; color: {T["faint"]}; text-align: center">{l}</span>' for l, n in groups)
    return (f'<div aria-hidden="true" style="display: flex; flex-direction: column; gap: 4px; padding: 0 8px 0 14px"><div style="position: relative; height: 24px">'
            f'<span style="position: absolute; top: 11px; left: 6px; right: 0; border-top: 3px dotted {T["route"]}"></span>'
            f'<span style="position: absolute; top: 11px; right: 0; width: {at * 100:.1f}%; border-top: 3px solid {T["route"]}"></span>{stops}'
            f'<span style="position: absolute; top: 2px; right: calc({at * 100:.1f}% - 10px); width: 20px; height: 20px; border-radius: 999px; background: {T["surface"]}; box-shadow: 0 0 0 2px {T["route"]}, {T["float"]}; display: flex; align-items: center; justify-content: center"><span style="width: 10px; height: 10px; border-radius: 999px; background: {T["seaSolid"]}"></span></span>'
            f'<span style="position: absolute; left: -14px; top: -2px">{flag(T)}</span></div>'
            f'<div style="display: flex">{labels}</div></div>')

def sheet(T, step_line, title, groups, current, body, footer_line, action, back=True, title_html=''):
    lead = round_btn(T, icon(BACK, 18, 2.25), 'رجوع') if back else '<span style="width: 44px"></span>'
    dim = 'rgba(4,8,20,0.6)' if T['dark'] else 'rgba(18,20,28,0.32)'
    head = (f'<div style="display: flex; flex-direction: column; gap: 14px; padding: 20px 20px 14px">'
            f'<div style="display: flex; align-items: center; gap: 12px">{lead}'
            f'<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px"><span style="font-size: 13px; color: {T["faint"]}">{step_line}</span>'
            f'<span style="font-size: 22px; font-weight: 600; line-height: 32px">{title}</span></span>{round_btn(T, icon(X, 18, 2.25), "إغلاق")}</div>'
            f'{steps_route(T, groups, current)}</div>')
    foot = (f'<div style="position: absolute; left: 0; right: 0; bottom: 0; display: flex; align-items: center; gap: 14px; padding: 14px 20px 22px; background: {T["surface"]}; border-top: 1px solid {T["hair"]}">'
            f'<span style="flex: 1; min-width: 0; display: flex; align-items: center; gap: 6px; font-size: 15px; line-height: 22px; color: {T["muted"]}">{footer_line}</span>'
            f'<button style="flex: none; min-width: 150px; height: 56px; padding: 0 22px; border: 0; border-radius: 18px; background: {T["primary"]}; color: {T["onPrimary"]}; font: 600 17px \'Readex Pro\', sans-serif">{action}</button></div>')
    return (f'<div aria-hidden="true" style="position: absolute; inset: 0; background: linear-gradient(180deg, {T["sky"]} 0, {T["bg"]} 220px)"></div>'
            f'<div aria-hidden="true" style="position: absolute; inset: 0; background: {dim}"></div>'
            f'<div role="dialog" style="position: absolute; left: 0; right: 0; top: 40px; bottom: 0; border-radius: 32px 32px 0 0; background: {T["surface"]}; overflow: hidden">'
            f'<span aria-hidden="true" style="position: absolute; top: 8px; left: calc(50% - 20px); width: 40px; height: 5px; border-radius: 999px; background: {T["s3"]}"></span>'
            f'{head}<div style="display: flex; flex-direction: column; gap: 12px; padding: 4px 20px 120px">{body}</div>{foot}</div>')

def page(T, H, inner, title):
    return f'''<!doctype html>
<html lang="ar" dir="rtl">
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
body{{margin:0}} button{{cursor:pointer}}
</style>
</helmet>
<div dir="rtl" style="position: relative; width: 390px; height: {H}px; box-sizing: border-box; font-family: 'Readex Pro', system-ui, sans-serif; color: {T["text"]}; font-variant-numeric: tabular-nums; overflow: hidden">
{inner}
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

def ask(T, text, action=''):
    a = f'<button style="flex: none; height: 40px; border: 0; background: transparent; color: {T["sea"][1]}; font: 600 15px \'Readex Pro\', sans-serif">{action}</button>' if action else ''
    return f'<div style="display: flex; align-items: center; justify-content: space-between; gap: 12px"><p style="margin: 0; font-size: 15px; line-height: 24px; color: {T["muted"]}">{text}</p>{a}</div>'

def tick(T, on):
    # The picked mark: a round sea bubble with a tick; not picked, an empty ring.
    return (f'<span style="flex: none; width: 28px; height: 28px; border-radius: 999px; background: {T["seaSolid"]}; color: #FFFFFF; display: inline-flex; align-items: center; justify-content: center">{icon(CHECK, 16, 3)}</span>' if on else
            f'<span style="flex: none; width: 28px; height: 28px; border-radius: 999px; box-shadow: inset 0 0 0 2px {T["strong"]}"></span>')

def row_box(T, on):
    return f'background: {T["sea"][0]}' if on else f'background: {T["surface"]}; box-shadow: {T["ring"]}'

# --- Practice ---------------------------------------------------------------------
PRACTICE_GROUPS = [('النوع', 1), ('التمرين', 1)]

def practice_kind(T):
    def tile(kind, name, line, on):
        pair = T['sea'] if kind == 'quiz' else T['sand']
        art = sicon('quiz' if kind == 'quiz' else 'cards', 64, T)
        check = (f'<span style="position: absolute; top: 12px; left: 12px; width: 28px; height: 28px; border-radius: 999px; background: {T["primary"]}; color: {T["onPrimary"]}; display: inline-flex; align-items: center; justify-content: center">{icon(CHECK, 16, 3)}</span>' if on else '')
        box = f'background: {pair[0]}; color: {pair[1]}; box-shadow: {T["float"]}' if on else f'background: {T["surface"]}; color: {T["text"]}; box-shadow: {T["ring"]}'
        return (f'<button role="radio" aria-checked="{str(on).lower()}" style="position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; border: 0; border-radius: 24px; padding: 16px; text-align: start; font-family: inherit; {box}">{check}'
                f'<span style="width: 84px; height: 84px; border-radius: 22px; background: {pair[0] if not on else T["surface"]}; display: flex; align-items: center; justify-content: center">{art}</span>'
                f'<span style="font-size: 17px; font-weight: 600">{name}</span><span style="font-size: 13px; line-height: 20px; opacity: 0.85">{line}</span></button>')
    body = (ask(T, 'كيف تريد أن تتدرّب؟') + '<div role="radiogroup" style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px">'
            + tile('quiz', 'أسئلة', 'أسئلة تُصحَّح لك، مع السبب', True) + tile('cards', 'بطاقات', 'تذكّر، ثم قيّم نفسك', False) + '</div>')
    return sheet(T, 'تمرين جديد · الخطوة 1 من 2', 'اختر نوع التمرين', PRACTICE_GROUPS, 0, body, 'أسئلة', 'التالي', back=False)

def scope_card(T, tags, line):
    t = ''.join(f'<span style="display: inline-flex; align-items: center; height: 32px; padding: 0 12px; border-radius: 999px; background: {T["surface"]}; font-size: 13px; font-weight: 500">{x}</span>' for x in tags)
    return (f'<div style="display: flex; flex-direction: column; gap: 8px; border-radius: 22px; background: {T["sea"][0]}; color: {T["sea"][1]}; padding: 12px 14px 14px">'
            f'<span style="display: flex; align-items: center; justify-content: space-between; min-height: 32px"><span style="font-size: 13px; font-weight: 600">النطاق</span>'
            f'<button style="height: 32px; border: 0; background: transparent; color: {T["sea"][1]}; font: 600 15px \'Readex Pro\', sans-serif; text-decoration: underline; text-underline-offset: 4px">عدّل</button></span>'
            f'<span style="display: flex; flex-wrap: wrap; gap: 6px">{t}</span><span style="display: flex; align-items: center; gap: 6px; font-size: 13px">{gem(T, 14)} {line}</span></div>')

def segmented(T, items, on, gems=None):
    out = ''
    for i, label in enumerate(items):
        g = f'{gem(T, 16, gems[i])} ' if gems else ''
        st = f'background: {T["surface"]}; color: {T["text"]}; box-shadow: {T["float"]}' if i == on else f'background: transparent; color: {T["muted"]}'
        out += f'<button role="radio" style="flex: 1; height: 44px; border: 0; border-radius: 999px; font: 600 15px \'Readex Pro\', sans-serif; display: inline-flex; align-items: center; justify-content: center; gap: 6px; {st}">{g}{label}</button>'
    return f'<div role="radiogroup" style="display: flex; gap: 4px; padding: 4px; border-radius: 999px; background: {T["s3"]}">{out}</div>'

def stepper(T, value, size=22):
    b = lambda ic, label: f'<button aria-label="{label}" style="width: 44px; height: 44px; border: 0; border-radius: 999px; background: {T["sea"][0]}; color: {T["sea"][1]}; display: inline-flex; align-items: center; justify-content: center">{icon(ic, 18, 2.6)}</button>'
    return (f'<span style="display: inline-flex; align-items: center; gap: 6px; padding: 6px; border-radius: 999px; background: {T["surface"]}; box-shadow: {T["ring"]}">'
            f'{b(MINUS, "أقل")}<span style="min-width: 48px; text-align: center; font-size: {size}px; font-weight: 600">{value}</span>{b(PLUS, "أكثر")}</span>')

def label(T, text):
    return f'<span style="font-size: 15px; font-weight: 600; color: {T["muted"]}; padding: 0 2px">{text}</span>'

def practice_options(T):
    body = (scope_card(T, ['الرياضيات', 'الرياضيات · الصف الخامس', 'الكسور'], '24 معلومة تعلّمتها')
            + f'<div style="display: flex; flex-direction: column; gap: 8px; margin-top: 6px">{label(T, "ركّز على")}{segmented(T, ["الأضعف", "ما تعلّمته", "الكل"], 0, ["half", "full", "empty"])}</div>'
            + f'<div style="display: flex; align-items: center; justify-content: space-between; margin-top: 6px">{label(T, "عدد الأسئلة")}{stepper(T, 10)}</div>')
    return sheet(T, 'تمرين جديد · الخطوة 2 من 2', 'تمرينك', PRACTICE_GROUPS, 1, body, '10 أسئلة · الأضعف', 'ابدأ')

# --- Plan -------------------------------------------------------------------------
PLAN_GROUPS = [('النطاق', 4), ('الخطة', 1)]
SUBJECTS = [('الرياضيات', 'quiz', ('#E3F4FC', '#0D3346'), ('#173352', '#C9E8F5'), 48), ('العلوم', 'plans', ('#E6F5DA', '#2F6B1F'), ('#1C3A2A', '#BFE8A8'), 31),
            ('الجغرافيا', 'library', ('#FFE9E2', '#7A2E1A'), ('#3A2430', '#FFC9B8'), 24), ('لغتي', 'chest', ('#FFF3DC', '#5A3A12'), ('#2E2A44', '#F2DCA5'), 12)]

def plan_subject(T):
    tiles = ''
    for i, (name, art, light, dark, n) in enumerate(SUBJECTS):
        tint, ink = dark if T['dark'] else light
        on = i == 0
        check = (f'<span style="width: 28px; height: 28px; border-radius: 999px; background: {T["primary"]}; color: {T["onPrimary"]}; display: inline-flex; align-items: center; justify-content: center">{icon(CHECK, 16, 3)}</span>' if on else '<span style="width: 28px"></span>')
        tiles += (f'<button role="radio" style="display: flex; flex-direction: column; align-items: flex-start; gap: 10px; border: 0; border-radius: 24px; padding: 14px; text-align: start; font-family: inherit; background: {tint}; color: {ink}; box-shadow: {T["float"] if on else "none"}; transform: {"scale(1.02)" if on else "none"}">'
                  f'<span style="display: flex; width: 100%; align-items: flex-start; justify-content: space-between">{sicon(art, 44, T)}{check}</span>'
                  f'<span style="font-size: 17px; font-weight: 600">{name}</span><span style="display: flex; align-items: center; gap: 6px; font-size: 13px">{gem(T, 14)} {n} تعلّمتها</span></button>')
    body = ask(T, 'أي مادة تريد أن تخطط لها؟') + f'<div role="radiogroup" style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px">{tiles}</div>'
    return sheet(T, 'خطة جديدة · الخطوة 1 من 5', 'اختر المادة', PLAN_GROUPS, 0, body, f'{gem(T, 14)} الرياضيات', 'التالي', back=False)

def mini_cover(T, color, title, tilt):
    c = _night(color, 0.52, lights=False) if T['dark'] else color
    ink = '#FFFFFF' if T['dark'] else '#12141C'
    return (f'<span style="flex: none; width: 44px; height: 58px; border-radius: 10px; border: 2px solid {T["surface"]}; background: {c}; transform: rotate({tilt}deg); box-shadow: {T["float"]}; display: flex; align-items: flex-end; padding: 4px; box-sizing: border-box">'
            f'<span style="font-size: 8px; font-weight: 700; line-height: 10px; color: {ink}">{title}</span></span>')

BOOKS = [('الرياضيات · الصف الخامس', '96 صفحة · 120 معلومة', '#5CC3EE', True, -3), ('الرياضيات · تمارين', '64 صفحة · 40 معلومة', '#7ACB5A', False, 2), ('الهندسة المصوّرة', '48 صفحة · 22 معلومة', '#F07A5A', False, -2)]
def plan_books(T):
    rows = ''.join(
        f'<button role="checkbox" style="display: flex; align-items: center; gap: 12px; border: 0; border-radius: 20px; padding: 10px 12px; text-align: start; font-family: inherit; color: {T["text"]}; {row_box(T, on)}">'
        f'{mini_cover(T, c, n.split(" · ")[0], tl)}<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 15px; font-weight: 600">{n}</span>'
        f'<span style="font-size: 13px; color: {T["muted"]}">{m}</span></span>{tick(T, on)}</button>' for n, m, c, on, tl in BOOKS)
    body = ask(T, 'من أي كتاب؟ اختر كتاباً أو أكثر.', 'اختر الكل') + f'<div style="display: flex; flex-direction: column; gap: 8px">{rows}</div>'
    return sheet(T, 'خطة جديدة · الخطوة 2 من 5', 'اختر المصادر', PLAN_GROUPS, 1, body, 'كتاب واحد · تحدّد أقسامه في الخطوة التالية', 'التالي')

SECS = [('الأعداد والعمليات', 'ص 1–24', False), ('الكسور', 'ص 25–48', True), ('الهندسة', 'ص 49–70', True), ('القياس', 'ص 71–96', False)]
def plan_sections(T):
    rows = ''.join(
        f'<button role="checkbox" style="display: flex; align-items: center; gap: 12px; width: 100%; border: 0; background: transparent; padding: 12px 2px; text-align: start; font-family: inherit; color: {T["text"]};{" border-top: 1px solid " + T["hair"] + ";" if i else ""}">'
        f'{tick(T, on)}<span style="flex: 1; font-size: 16px">{n}</span><span style="font-size: 13px; color: {T["faint"]}">{p}</span></button>' for i, (n, p, on) in enumerate(SECS))
    switch = (f'<button role="switch" aria-checked="false" style="display: flex; align-items: center; gap: 12px; border: 0; border-radius: 20px; padding: 12px 14px; text-align: start; font-family: inherit; background: {T["surface"]}; box-shadow: {T["ring"]}; color: {T["text"]}">'
              f'<span style="flex: 1; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 15px; font-weight: 600">حدّد الصفحات بدلاً من ذلك</span><span style="font-size: 13px; color: {T["muted"]}">لتحديد أدق من الأقسام</span></span>'
              f'<span style="position: relative; width: 48px; height: 28px; border-radius: 999px; background: {T["strong"]}"><span style="position: absolute; top: 3px; right: 3px; width: 22px; height: 22px; border-radius: 999px; background: #FFFFFF; box-shadow: 0 1px 3px rgba(0,0,0,0.2)"></span></span></button>')
    body = (ask(T, 'أي أقسام الكتاب؟') + f'<div style="border-radius: 24px; background: {T["surface"]}; box-shadow: {T["ring"]}; padding: 2px 14px">{rows}</div>' + switch)
    return sheet(T, 'خطة جديدة · الخطوة 3 من 5', 'اختر الأقسام', PLAN_GROUPS, 2, body, 'قسمان · 46 صفحة', 'التالي')

TOPICS = [('الكسور', [('معنى الكسر', 'full', True), ('الكسور المتكافئة', 'half', True), ('مقارنة الكسور', 'empty', True), ('الكسور العشرية', 'empty', False)]),
          ('الهندسة', [('الزوايا', 'half', True), ('المثلثات', 'empty', True), ('المضلعات', 'empty', True)])]
def plan_topics(T):
    groups = ''
    for gi, (g, ts) in enumerate(TOPICS):
        n_on = sum(1 for *_, on in ts if on)
        chips = ''.join(
            f'<button role="checkbox" style="display: inline-flex; align-items: center; gap: 6px; height: 40px; padding: 0 14px; border: 0; border-radius: 999px; font: 500 15px \'Readex Pro\', sans-serif; '
            + (f'background: {T["sea"][0]}; color: {T["sea"][1]}' if on else f'background: {T["surface"]}; color: {T["muted"]}; box-shadow: {T["ring"]}') + f'">{gem(T, 14, f)}{n}</button>' for n, f, on in ts)
        groups += (f'<div style="display: flex; flex-direction: column; gap: 10px; padding: 12px 0;{" border-top: 1px solid " + T["hair"] + ";" if gi else ""}">'
                   f'<span style="display: flex; align-items: center; gap: 10px">{tick(T, n_on == len(ts))}<span style="flex: 1; font-size: 16px; font-weight: 600">{g}</span><span style="font-size: 13px; color: {T["faint"]}">{n_on} من {len(ts)}</span></span>'
                   f'<span style="display: flex; flex-wrap: wrap; gap: 6px; padding-inline-start: 38px">{chips}</span></div>')
    body = ask(T, 'المواضيع في نطاقك، كلها مختارة. أزل ما لا تريده.') + f'<div style="border-radius: 24px; background: {T["surface"]}; box-shadow: {T["ring"]}; padding: 0 14px">{groups}</div>'
    return sheet(T, 'خطة جديدة · الخطوة 4 من 5', 'المواضيع', PLAN_GROUPS, 3, body, f'6 مواضيع · {gem(T, 14)} 38 معلومة', 'التالي')

def plan_preview(T, name):
    pic = picture('forest', 3, 350, 132, True, 0.0)
    if T['dark']: pic = re.sub(r'#[0-9A-Fa-f]{6}\b', lambda m: _night(m.group(0), 0.32), pic)
    halo = 'text-shadow: 0 0 6px rgba(13,26,51,0.85), 0 0 2px rgba(13,26,51,0.85)' if T['dark'] else 'text-shadow: 0 0 6px rgba(255,255,255,0.9), 0 0 2px rgba(255,255,255,0.9)'
    ink, ink2 = ('#EEF1FA', '#C9D3EA') if T['dark'] else ('#12141C', '#3B4256')
    return (f'<div aria-label="معاينة الخطة" style="position: relative; height: 132px; border-radius: 24px; overflow: hidden; box-shadow: {"0 0 0 1px #24325A" if T["dark"] else T["float"]}">{pic}'
            f'<span style="position: absolute; top: 12px; inset-inline: 16px; display: flex; flex-direction: column; gap: 2px">'
            f'<span style="font-size: 17px; font-weight: 600; color: {ink}; {halo}">{name}</span><span style="font-size: 13px; font-weight: 500; color: {ink2}; {halo}">{gem(T, 14)} 38 معلومة · حتى 30 نوفمبر</span></span></div>')

def plan_final(T):
    field = (f'<label style="display: flex; flex-direction: column; gap: 6px">{label(T, "اسم الخطة")}'
             f'<span style="height: 52px; border-radius: 18px; background: {T["surface"]}; box-shadow: 0 0 0 1.5px {T["strong"]}; display: flex; align-items: center; padding: 0 16px; font-size: 17px">الكسور والهندسة</span></label>')
    units = segmented(T, ['أيام', 'أسابيع', 'أشهر'], 1)
    lines = (f'<div style="display: flex; flex-direction: column; gap: 8px">'
             f'<span style="display: flex; align-items: center; gap: 10px; font-size: 15px"><span style="width: 36px; height: 36px; border-radius: 12px; background: {T["sand"][0]}; color: {T["sand"][1]}; display: inline-flex; align-items: center; justify-content: center">{icon(CAL, 18)}</span>تنتهي في الأحد 30 نوفمبر</span>'
             f'<span style="display: flex; align-items: center; gap: 10px; font-size: 15px"><span style="width: 36px; height: 36px; border-radius: 12px; background: {T["sea"][0]}; color: {T["sea"][1]}; display: inline-flex; align-items: center; justify-content: center">{icon(CLOCK, 18)}</span>نحو 3 معلومات في اليوم</span></div>')
    body = (plan_preview(T, 'الكسور والهندسة') + scope_card(T, ['الرياضيات', 'الرياضيات · الصف الخامس', 'الكسور، الهندسة'], '38 معلومة') + field
            + f'<div style="display: flex; flex-direction: column; gap: 8px">{label(T, "في كم من الوقت؟")}<div style="display: flex; align-items: center; gap: 10px">{stepper(T, 2)}<div style="flex: 1">{units}</div></div></div>' + lines)
    return sheet(T, 'خطة جديدة · الخطوة 5 من 5', 'خطتك', PLAN_GROUPS, 4, body, 'أسبوعان · حتى 30 نوفمبر', 'أنشئ الخطة')

BOARDS = [
    ('SailorWizPracticeKind', practice_kind, 844, 'Sailor · practice wizard: the type (picture tiles; chosen tinted and raised, a tick)'),
    ('SailorWizPracticeOptions', practice_options, 844, 'Sailor · practice wizard: the options (scope card, focus switch, count stepper)'),
    ('SailorWizPlanSubject', plan_subject, 844, 'Sailor · plan wizard: the subject'),
    ('SailorWizPlanBooks', plan_books, 844, 'Sailor · plan wizard: the books (Sailor covers, sea tint picked)'),
    ('SailorWizPlanSections', plan_sections, 844, 'Sailor · plan wizard: the sections (or pages)'),
    ('SailorWizPlanTopics', plan_topics, 844, 'Sailor · plan wizard: the topics (chips)'),
    ('SailorWizPlanFinal', plan_final, 1000, 'Sailor · plan wizard: your plan (its card as a preview, name, how long)'),
]
c = json.load(open(f'{P}/canvas.json'))
pr = [b for k, b in c['boards'].items() if k.startswith('SailorPractice')]
X0 = max(b['x'] for b in pr) + 470 + 200
Y_LIGHT = min(b['y'] for b in pr)
Y_NIGHT = max(b['y'] for b in pr)
for i, (key, make, H, title) in enumerate(BOARDS):
    for T, suffix, y, t in ((LIGHT, '', Y_LIGHT, title + ', light'), (NIGHTT, 'Night', Y_NIGHT, title + ', dark = night')):
        name = f'{key}{suffix}.dc.html'
        open(f'{P}/{name}', 'w').write(page(T, H, make(T), 'البحّار – ' + title.split(': ')[1].split(' (')[0]))
        if name not in c['boards']: c['order'].append(name)
        c['boards'][name] = {"x": X0 + i * 470, "y": y, "w": 390, "h": H, "title": t, "radius": 28, "page": "kids"}
c['notes']['sailorWizards'] = {'kind': 'title1', 'maxW': 860, 'page': 'kids', 'text': 'Sailor · practice and plan wizards', 'w': 420, 'x': X0, 'y': Y_LIGHT - 250}
if 'sailorWizards' not in c['noteOrder']: c['noteOrder'].append('sailorWizards')
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok', X0, Y_LIGHT, Y_NIGHT)
