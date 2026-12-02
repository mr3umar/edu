"""Sailor · practice (docs/practice.md, on the current functionality): a quiz question (choosing; checked, not quite),
the other question types, a card (front; back with the ratings), preparing, the summary (quiz; cards), all my practice.
Light on one row, dark = night on the row under it, on the "Kids theme" page under the Sailor home boards.
The progress at the top: the session as a route (as the plan cards'), a stop per question, the boat where you are, the flag at the end.
Usage: python3 gen_sailor_practice.py <canvas root>"""
import sys, re, json
here = __file__.rsplit('/', 1)[0]; sys.path.insert(0, here)
from night_art import nightify, night
ROOT = sys.argv[1]; P = f'{ROOT}/project'

LIGHT = dict(bg='#F3F4F8', sky='#DDF1FB', surface='#FFFFFF', s2='#F1F2F6', s3='#ECEEF3', ring='0 0 0 1px #E6E8EF', text='#12141C', muted='#5B6072', faint='#8A90A2',
             hair='#ECEEF3', primary='#263048', onPrimary='#FFFFFF', sea=('#E3F4FC', '#0D3346'), sand=('#FFF3DC', '#5A3A12'), violet=('#EEEAFF', '#2E1A78'),
             live=('#14B8A6', '#0F766E', '#E2F6F3'), warn=('#F59E0B', '#9A5800', '#FEF3E2'), seaSolid='#2E9BDA', strong='#C9CDD8',
             float='0 6px 14px -8px rgba(20,60,90,0.45)', gem='#7C5CF0', route='#B5E8FA', dark=False,
             pairs=[('#E3F4FC', '#0D3346'), ('#FFF3DC', '#5A3A12'), ('#EEEAFF', '#2E1A78')])
NIGHTT = dict(bg='#0D1426', sky='#132449', surface='#16203A', s2='#1E2A48', s3='#24325A', ring='0 0 0 1px transparent', text='#EEF1FA', muted='#A9B6D6', faint='#7F8DB0',
              hair='#24325A', primary='#C9D3EA', onPrimary='#0D1426', sea=('#173352', '#C9E8F5'), sand=('#2E2A44', '#F2DCA5'), violet=('#262447', '#D9D1FF'),
              live=('#3FBFB0', '#6FD6C9', '#173A3A'), warn=('#E0A44A', '#F0B866', '#3A3020'), seaSolid='#2E9BDA', strong='#2C3D66',
              float='0 6px 14px -8px rgba(0,0,0,0.6)', gem='#A996FF', route='#245A86', dark=True,
              pairs=[('#173352', '#C9E8F5'), ('#2E2A44', '#F2DCA5'), ('#262447', '#D9D1FF')])

SAILOR = open('/workspace/apps/web/src/components/sailor/SailorIcon.tsx').read()
SICON = {k: v for k, v in re.findall(r"\s(\w+): '([^']*)',", SAILOR)}
def sicon(name, size, T):
    art = nightify(SICON[name], 0.3) if T['dark'] else SICON[name]
    return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 32 32">{art}</svg>'
def icon(path, size=18, sw=2.1):
    return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{path}</svg>'
X = '<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>'
CHECK = '<path d="M20 6 9 17l-5-5"></path>'
TURN = '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path>'
CHEV = '<path d="m15 6-6 6 6 6"></path>'
BACK = '<path d="m9 6 6 6-6 6"></path>'
GRIP = '<circle cx="9" cy="6" r="1.3" fill="currentColor"></circle><circle cx="15" cy="6" r="1.3" fill="currentColor"></circle><circle cx="9" cy="12" r="1.3" fill="currentColor"></circle><circle cx="15" cy="12" r="1.3" fill="currentColor"></circle><circle cx="9" cy="18" r="1.3" fill="currentColor"></circle><circle cx="15" cy="18" r="1.3" fill="currentColor"></circle>'
LAMP = '<path d="M9 18h6"></path><path d="M10 22h4"></path><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2.3h6c0-1.1.4-1.8 1-2.3A7 7 0 0 0 12 2z"></path>'
REDO = '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"></path><path d="M3 3v5h5"></path>'

def gem(T, size=14, fill='full'):
    c = T['gem']
    if fill == 'empty':
        return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="none" stroke="{T["faint"]}" stroke-width="2" stroke-linejoin="round"></path></svg>'
    if fill == 'half':
        return (f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="none" stroke="{c}" stroke-width="2" stroke-linejoin="round"></path>'
                f'<path d="M2 9h20L12 21z" fill="{c}"></path></svg>')
    return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="{c}"></path><path d="M2 9h20M9 3l3 18 3-18" stroke="#FFFFFF" stroke-width="1.2" fill="none" opacity="0.55"></path></svg>'

def sun(T, size=64):
    a, b, f1, f2 = ('#F4F7FF', '#C9D3EA', '#2B3A5E', '#2B3A5E') if T['dark'] else ('#FFE08A', '#F2BE45', '#7A4A12', '#8C5A14')
    gid = f'sun{size}{int(T["dark"])}'
    glow = 'rgba(201,211,234,0.45)' if T['dark'] else 'rgba(255,214,110,0.55)'
    return (f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 64 64" style="filter: drop-shadow(0 0 {size // 5}px {glow})"><defs><radialGradient id="{gid}" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="{a}"></stop><stop offset="1" stop-color="{b}"></stop></radialGradient></defs>'
            f'<circle cx="32" cy="32" r="26" fill="url(#{gid})"></circle><circle cx="24" cy="30" r="2.6" fill="{f1}"></circle><circle cx="40" cy="30" r="2.6" fill="{f1}"></circle>'
            f'<path d="M25 39 Q32 44 39 39" stroke="{f2}" stroke-width="2.6" fill="none" stroke-linecap="round"></path></svg>')
def sun_resting(T, size=64):
    # Working alone: the companion's eyes closed (practice.md, Working alone).
    s = sun(T, size)
    eye = '#2B3A5E' if T['dark'] else '#7A4A12'
    return re.sub(r'<circle cx="(24|40)" cy="30" r="2.6" fill="[^"]+"></circle>', lambda m: f'<path d="M{int(m.group(1)) - 3} 30 Q{m.group(1)} 32.5 {int(m.group(1)) + 3} 30" stroke="{eye}" stroke-width="2.4" fill="none" stroke-linecap="round"></path>', s)

def boat(T, w=30):
    hull, sail, edge = ('#A9784A', '#EEF1FA', '#7FD3F5') if T['dark'] else ('#C98F55', '#FFFFFF', '#5CC3EE')
    # Facing its way (right to left: toward the left).
    return (f'<svg aria-hidden="true" width="{w}" height="{w * 0.85:.0f}" viewBox="0 0 30 26"><path d="M16 2 V17 H5 Z" fill="{sail}" stroke="{edge}" stroke-width="1.6" stroke-linejoin="round"></path>'
            f'<path d="M18 5 V17 H25 Z" fill="{sail}" stroke="{edge}" stroke-width="1.6" stroke-linejoin="round" opacity="0.9"></path><path d="M16 2 L20 3.5 L16 5z" fill="#8E78FF"></path>'
            f'<path d="M2 18 H28 L24 24 H7 Z" fill="{hull}"></path></svg>')

def flag(T, h=22):
    return (f'<svg aria-hidden="true" width="18" height="{h}" viewBox="0 0 18 22"><path d="M15 3 V21" stroke="{"#A9784A" if T["dark"] else "#7A4E29"}" stroke-width="2.2" stroke-linecap="round"></path>'
            f'<path d="M15 3 L2 7 L15 11z" fill="#8E78FF" stroke="{T["surface"]}" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke"></path><circle cx="15" cy="2.5" r="1.8" fill="#FFC93D"></circle></svg>')

def close_btn(T):
    return f'<button aria-label="إغلاق" style="flex: none; width: 44px; height: 44px; border-radius: 999px; border: 0; background: {T["surface"]}; box-shadow: {T["ring"]}; color: {T["muted"]}; display: inline-flex; align-items: center; justify-content: center">{icon(X, 20, 2.2)}</button>'

def top_quiz(T, results, current):
    # The route: a stop per question (right teal, not right orange, skipped grey), the boat at the current one, the flag at the end.
    n = len(results)
    stops = []
    for i, r in enumerate(results):
        x = 100 * (i + 0.5) / n
        if i == current:
            stops.append(f'<span style="position: absolute; top: -13px; right: calc({x:.1f}% - 15px)">{boat(T)}</span>')
            continue
        bg = {'right': T['live'][0], 'wrong': T['warn'][0], 'skip': T['strong']}.get(r)
        dot = (f'<span style="position: absolute; top: 6px; right: calc({x:.1f}% - 6px); width: 12px; height: 12px; border-radius: 999px; background: {bg}; box-shadow: 0 0 0 2.5px {T["surface"]}"></span>' if bg else
               f'<span style="position: absolute; top: 8px; right: calc({x:.1f}% - 4px); width: 8px; height: 8px; border-radius: 999px; background: {T["surface"]}; box-shadow: 0 0 0 2px {T["route"]}"></span>')
        stops.append(dot)
    done = sum(1 for r in results if r)
    return (f'<div style="display: flex; align-items: center; gap: 12px; height: 48px">'
            f'<div role="img" aria-label="السؤال {current + 1} من {n}" style="position: relative; flex: 1; height: 24px; margin-inline-end: 6px">'
            f'<span style="position: absolute; top: 11px; left: 6px; right: 0; border-top: 3px dotted {T["route"]}"></span>'
            f'<span style="position: absolute; top: 11px; right: 0; width: {100 * (current + 0.5) / n:.1f}%; border-top: 3px solid {T["route"]}"></span>'
            f'{"".join(stops)}<span style="position: absolute; left: -14px; top: -2px">{flag(T)}</span></div>{close_btn(T)}</div>')

def top_cards(T, index, total):
    f = index / total
    return (f'<div style="display: flex; align-items: center; gap: 12px; height: 48px"><span style="flex: none; min-width: 40px; text-align: center; font-size: 15px; font-weight: 600; color: {T["muted"]}">{index + 1}/{total}</span>'
            f'<div role="progressbar" aria-label="{index + 1} من {total}" style="position: relative; flex: 1; height: 24px">'
            f'<span style="position: absolute; top: 11px; left: 6px; right: 0; border-top: 3px dotted {T["route"]}"></span>'
            f'<span style="position: absolute; top: 11px; right: 0; width: {f * 100:.1f}%; border-top: 3px solid {T["route"]}"></span>'
            f'<span style="position: absolute; top: -13px; right: calc({f * 100:.1f}% - 15px)">{boat(T)}</span><span style="position: absolute; left: -14px; top: -2px">{flag(T)}</span></div>{close_btn(T)}</div>')

def btn_main(T, label, ic='', grow=1, disabled=False):
    bg, fg = (T['s3'], T['faint']) if disabled else (T['primary'], T['onPrimary'])
    return f'<button style="flex: {grow}; height: 56px; border: 0; border-radius: 18px; background: {bg}; color: {fg}; font: 600 17px \'Readex Pro\', sans-serif; display: inline-flex; align-items: center; justify-content: center; gap: 8px">{ic}{label}</button>'
def btn_tonal(T, pair, label, ic='', grow=1):
    return f'<button style="flex: {grow}; height: 56px; border: 0; border-radius: 18px; background: {pair[0]}; color: {pair[1]}; font: 600 17px \'Readex Pro\', sans-serif; display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 0 16px">{ic}{label}</button>'
def btn_plain(T, label, ic=''):
    return f'<button style="flex: 1; height: 56px; border: 0; border-radius: 18px; background: {T["surface"]}; box-shadow: {T["ring"]}; color: {T["text"]}; font: 600 17px \'Readex Pro\', sans-serif; display: inline-flex; align-items: center; justify-content: center; gap: 8px">{ic}{label}</button>'

def type_pill(T, text, pair='sea', art='quiz'):
    p = T[pair]
    return f'<span style="align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px 0 8px; border-radius: 999px; background: {p[0]}; color: {p[1]}; font-size: 13px; font-weight: 600">{sicon(art, 20, T)}{text}</span>'

def prompt_card(T, kind_text, prompt, art='quiz', pair='sea'):
    return (f'<div style="display: flex; flex-direction: column; gap: 12px; border-radius: 24px; background: {T["surface"]}; box-shadow: {T["ring"]}; padding: 16px 18px 20px">'
            f'{type_pill(T, kind_text, pair, art)}<p style="margin: 0; font-size: 20px; font-weight: 600; line-height: 32px">{prompt}</p></div>')

LETTERS = ['أ', 'ب', 'ج', 'د']
def option(T, i, text, state=''):
    # '' plain, 'chosen', 'right', 'wrong' (chosen, not right), 'answer' (the right one, not chosen)
    bg, ink, bub, bink, mark = T['surface'], T['text'], T['sea'][0], T['sea'][1], LETTERS[i]
    shadow = T['ring']
    if state == 'chosen': bg, bub, bink, shadow = T['sea'][0], T['seaSolid'], '#FFFFFF', 'none'
    if state in ('right', 'answer'): bg, ink, bub, bink, mark, shadow = T['live'][2], T['live'][1], T['live'][0], '#FFFFFF', icon(CHECK, 18, 3), 'none'
    if state == 'wrong': bg, ink, bub, bink, mark, shadow = T['warn'][2], T['warn'][1], T['warn'][0], '#FFFFFF', icon(X, 18, 3), 'none'
    return (f'<button style="display: flex; align-items: center; gap: 12px; min-height: 60px; width: 100%; border: 0; border-radius: 20px; background: {bg}; box-shadow: {shadow}; padding: 10px 12px; text-align: start; color: {ink}; font: 500 17px \'Readex Pro\', sans-serif">'
            f'<span style="flex: none; width: 36px; height: 36px; border-radius: 999px; background: {bub}; color: {bink}; display: inline-flex; align-items: center; justify-content: center; font-size: 15px; font-weight: 700">{mark}</span>{text}</button>')

def text_row(T, items):
    return '<div style="display: flex; justify-content: space-between; padding: 0 4px">' + ''.join(
        f'<button style="min-height: 44px; border: 0; background: transparent; color: {T["muted"]}; font: 600 15px \'Readex Pro\', sans-serif; display: inline-flex; align-items: center; gap: 6px; padding: 0 4px">{ic}{label}</button>' for ic, label in items) + '</div>'

def feedback(T, right, title, line):
    tint, ink = (T['live'][2], T['live'][1]) if right else (T['warn'][2], T['warn'][1])
    bang = icon('<path d="M12 7v6"></path><path d="M12 17h.01"></path>', 20, 3)
    art = sicon('star', 36, T) if right else f'<span style="flex: none; width: 36px; height: 36px; border-radius: 999px; background: {T["warn"][0]}; color: #FFFFFF; display: inline-flex; align-items: center; justify-content: center">{bang}</span>'
    return (f'<div role="status" style="display: flex; align-items: center; gap: 12px; border-radius: 20px; background: {tint}; color: {ink}; padding: 12px 14px">{art}'
            f'<span style="display: flex; flex-direction: column; gap: 2px"><span style="font-size: 17px; font-weight: 600">{title}</span><span style="font-size: 15px">{line}</span></span></div>')

def explain_btn(T):
    return btn_tonal(T, T['violet'], 'اشرح لي', sun(T, 26).replace('drop-shadow(0 0 5px', 'drop-shadow(0 0 0px'), 0)

def screen(T, H, top, body, actions='', companion='resting', title=''):
    corner = ''
    if companion:
        face = sun_resting(T, 56) if companion == 'resting' else sun(T, 56)
        corner = f'<button aria-label="رفيقك" style="position: absolute; bottom: 20px; left: 16px; width: 64px; height: 64px; border: 0; padding: 4px; border-radius: 999px; background: {T["surface"]}; box-shadow: 0 0 0 1.5px {"#2C3D66" if T["dark"] else "#B5E8FA"}, {T["float"]}; display: inline-flex">{face}</button>'
    acts = f'<div style="position: absolute; left: 0; right: 0; bottom: 0; padding: 12px 16px 20px 96px; display: flex; flex-direction: column; gap: 8px">{actions}</div>' if actions else ''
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
<div dir="rtl" style="position: relative; width: 390px; height: {H}px; box-sizing: border-box; font-family: 'Readex Pro', system-ui, sans-serif; color: {T["text"]}; font-variant-numeric: tabular-nums; overflow: hidden; background: linear-gradient(180deg, {T["sky"]} 0, {T["bg"]} 220px)">
<div style="padding: 12px 16px 0">{top}</div>
<div style="display: flex; flex-direction: column; gap: 12px; padding: 12px 16px 0">{body}</div>
{acts}{corner}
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

RES = ['right', 'right', 'wrong', '', '', '', '', '', '', '']
PROMPT = 'أيّ الكسور التالية يساوي <b style="font-weight: 700">نصفاً</b>؟'
OPTS = ['٢ / ٥', '٣ / ٦', '٤ / ٧', '٥ / ٨']

def quiz_choosing(T):
    body = (prompt_card(T, 'اختر إجابة واحدة', PROMPT) + ''.join(option(T, i, o, 'chosen' if i == 1 else '') for i, o in enumerate(OPTS))
            + text_row(T, [(icon(LAMP, 18), 'تلميح'), ('', 'تخطَّ')]))
    return screen(T, 844, top_quiz(T, RES, 3), body, btn_main(T, 'تحقّق'), 'resting', 'البحّار – سؤال')

def quiz_checked(T):
    res = RES[:]; res[3] = 'wrong'
    body = (prompt_card(T, 'اختر إجابة واحدة', PROMPT) + ''.join(option(T, i, o, 'answer' if i == 1 else 'wrong' if i == 3 else '') for i, o in enumerate(OPTS))
            + feedback(T, False, 'ليست هذه', 'الإجابة الصحيحة: ٣ / ٦، لأن ٣ نصف ٦'))
    return screen(T, 844, top_quiz(T, res, 3), body, f'<div style="display: flex; gap: 8px">{explain_btn(T)}{btn_main(T, "التالي")}</div>', 'awake', 'البحّار – سؤال بعد التحقق')

def quiz_right(T):
    res = RES[:]; res[3] = 'right'
    return (feedback(T, True, 'إجابة صحيحة', 'أحسنت! ٣ / ٦ يساوي نصفاً'))

def types_board(T):
    blocks = []
    # True / false
    tf = (f'<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px">'
          f'<button style="height: 88px; border: 0; border-radius: 22px; background: {T["sea"][0]}; color: {T["sea"][1]}; font: 600 19px \'Readex Pro\', sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px"><span style="width: 36px; height: 36px; border-radius: 999px; background: {T["seaSolid"]}; color: #FFFFFF; display: inline-flex; align-items: center; justify-content: center">{icon(CHECK, 20, 3)}</span>صح</button>'
          f'<button style="height: 88px; border: 0; border-radius: 22px; background: {T["surface"]}; box-shadow: {T["ring"]}; color: {T["text"]}; font: 600 19px \'Readex Pro\', sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px"><span style="width: 36px; height: 36px; border-radius: 999px; background: {T["sand"][0]}; color: {T["sand"][1]}; display: inline-flex; align-items: center; justify-content: center">{icon(X, 20, 3)}</span>خطأ</button></div>')
    blocks.append(('صح أم خطأ؟ (صح مختارة)', prompt_card(T, 'صح أم خطأ؟', 'الكسر ٤ / ٨ أكبر من الكسر ١ / ٢.') + tf))
    # Fill in the blanks
    blank_on = f'<span style="display: inline-flex; align-items: center; height: 36px; padding: 0 12px; margin: 0 2px; border-radius: 12px; background: {T["sea"][0]}; color: {T["sea"][1]}; font-weight: 600; vertical-align: middle">البسط</span>'
    blank_off = f'<span style="display: inline-block; width: 72px; height: 36px; margin: 0 2px; border-radius: 12px; border: 2px dashed {T["strong"]}; box-sizing: border-box; vertical-align: middle"></span>'
    chip = lambda w, used=False: f'<button style="height: 44px; padding: 0 16px; border: 0; border-radius: 14px; background: {T["s2"] if used else T["surface"]}; box-shadow: {"none" if used else T["ring"] + ", " + T["float"]}; color: {T["faint"] if used else T["text"]}; font: 600 16px \'Readex Pro\', sans-serif">{w}</button>'
    fb = (f'<div style="display: flex; flex-direction: column; gap: 12px; border-radius: 24px; background: {T["surface"]}; box-shadow: {T["ring"]}; padding: 16px 18px 20px">{type_pill(T, "أكمل الفراغات")}'
          f'<p style="margin: 0; font-size: 19px; line-height: 44px">العدد فوق الخط في الكسر هو {blank_on}، والعدد تحته هو {blank_off}.</p></div>'
          f'<div style="display: flex; flex-wrap: wrap; gap: 8px">{chip("البسط", True)}{chip("المقام")}{chip("الناتج")}{chip("الكسر")}</div>')
    blocks.append(('أكمل الفراغات (فراغ ممتلئ، وآخر ينتظر)', fb))
    # Order
    steps = ['اضرب البسط والمقام في العدد نفسه', 'اختر عدداً غير الصفر', 'اكتب الكسر الجديد', 'تأكد أنه يساوي الأول']
    rows = ''
    for i, s in enumerate(steps):
        lifted = i == 1
        rows += (f'<div style="display: flex; align-items: center; gap: 10px; min-height: 56px; border-radius: 18px; background: {T["surface"]}; padding: 6px 10px; '
                 f'box-shadow: {T["ring"] + ", " + "0 14px 24px -10px rgba(20,60,90,0.45)" if lifted else T["ring"]}; transform: {"rotate(-1.5deg) scale(1.02)" if lifted else "none"}">'
                 f'<span style="flex: none; width: 30px; height: 30px; border-radius: 999px; background: {T["sand"][0]}; color: {T["sand"][1]}; font-size: 14px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center">{i + 1}</span>'
                 f'<span style="flex: 1; font-size: 16px">{s}</span><span style="flex: none; width: 44px; height: 44px; color: {T["faint"]}; display: inline-flex; align-items: center; justify-content: center">{icon(GRIP, 20)}</span></div>')
    blocks.append(('رتّب الخطوات (خطوة مرفوعة تُسحب)', prompt_card(T, 'رتّب الخطوات بالترتيب الصحيح', 'كيف تكتب كسراً مكافئاً؟') + f'<div style="display: flex; flex-direction: column; gap: 8px">{rows}</div>'))
    # Match
    left = ['البسط', 'المقام', 'كسر مكافئ']
    right = ['العدد تحت الخط', 'كسر بالقيمة نفسها', 'العدد فوق الخط']
    pair_of_l = {0: 0, 1: 1}
    pair_of_r = {2: 0, 0: 1}
    cell = lambda text, pair, picked=False: (f'<button style="min-height: 52px; border: 0; border-radius: 16px; padding: 8px 12px; text-align: start; font: 500 15px \'Readex Pro\', sans-serif; '
                                             f'background: {T["pairs"][pair][0] if pair is not None else (T["s2"] if picked else T["surface"])}; color: {T["pairs"][pair][1] if pair is not None else T["text"]}; box-shadow: {"none" if pair is not None else T["ring"]}; transform: {"scale(1.03)" if picked else "none"}">{text}</button>')
    grid = '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px">' + ''.join(cell(left[i], pair_of_l.get(i), i == 2) + cell(right[i], pair_of_r.get(i)) for i in range(3)) + '</div>'
    blocks.append(('صِل (زوجان موصولان بلونين، وكلمة مختارة)', prompt_card(T, 'اختر كلمة، ثم معناها · وصلت 2 من 3', 'صِل كل كلمة بمعناها') + grid))
    # Short answer
    field = (f'<div style="display: flex; flex-direction: column; gap: 6px"><span style="font-size: 13px; font-weight: 600; color: {T["muted"]}; padding: 0 4px">إجابتك</span>'
             f'<div style="min-height: 112px; border-radius: 18px; background: {T["surface"]}; box-shadow: 0 0 0 1.5px {T["strong"]}; padding: 14px 16px; font-size: 17px; line-height: 28px">لأن البسط نصف المقام<span style="display: inline-block; width: 2px; height: 22px; background: {T["text"]}; vertical-align: -4px; margin-inline-start: 2px"></span></div></div>')
    blocks.append(('أجب بجملة (الحقل يُكتب فيه: حافة أقوى قليلاً، بلا لون التمييز)', prompt_card(T, 'أجب بجملة أو جملتين', 'لماذا يساوي ٣ / ٦ نصفاً؟') + field))
    blocks.append(('بعد التحقق: إجابة صحيحة', quiz_right(T)))
    body = ''.join(f'<span style="margin-top: 14px; padding: 0 4px; font-size: 13px; font-weight: 600; color: {T["muted"]}">{h}</span>{b}' for h, b in blocks)
    return screen(T, 2160, top_quiz(T, ['right', 'right', 'wrong', 'right', '', '', '', '', '', ''], 4), body, '', '', 'البحّار – أنواع الأسئلة')

def card_stack(T, inner, H=470):
    back1 = f'<span aria-hidden="true" style="position: absolute; inset: 10px 14px -10px 14px; border-radius: 28px; background: {T["sand"][0]}; transform: rotate(3deg)"></span>'
    back2 = f'<span aria-hidden="true" style="position: absolute; inset: 6px 8px -6px 8px; border-radius: 28px; background: {T["sea"][0]}; transform: rotate(-2.5deg)"></span>'
    wave = ('<svg aria-hidden="true" width="100%" height="56" viewBox="0 0 340 56" preserveAspectRatio="none" style="position: absolute; left: 0; right: 0; bottom: 0">'
            f'<path d="M0 22 C40 8 80 34 120 22 S200 8 240 22 S310 34 340 20 V56 H0Z" fill="{T["sea"][0]}"></path>'
            f'<path d="M0 36 C50 26 90 46 140 36 S230 26 270 38 S320 42 340 34 V56 H0Z" fill="{"#1B4466" if T["dark"] else "#C9EBFA"}"></path></svg>')
    return (f'<div style="position: relative; height: {H}px; margin: 8px 4px 0">{back1}{back2}'
            f'<button style="position: absolute; inset: 0; border: 0; border-radius: 28px; background: {T["surface"]}; box-shadow: {T["ring"]}, {T["float"]}; overflow: hidden; padding: 22px; display: flex; flex-direction: column; text-align: center; font-family: inherit; color: {T["text"]}">{inner}{wave}</button></div>')

def cards_front(T):
    inner = (f'<span style="align-self: center">{type_pill(T, "بطاقة", "sand", "cards")}</span>'
             f'<span style="flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px"><span style="font-size: 26px; font-weight: 600; line-height: 38px">ما الكسر المكافئ؟</span>'
             f'<span style="font-size: 15px; color: {T["muted"]}">فكّر في مثال من عندك</span></span>'
             f'<span style="position: relative; z-index: 1; display: inline-flex; align-items: center; justify-content: center; gap: 6px; font-size: 13px; color: {T["sea"][1]}; margin-bottom: 22px">{icon(TURN, 16)}اضغط على البطاقة لقلبها</span>')
    return screen(T, 844, top_cards(T, 3, 20), card_stack(T, inner), btn_main(T, 'اقلب البطاقة', icon(TURN, 20)), 'resting', 'البحّار – بطاقة')

RATINGS = [('لم أعرفها', 'تعود في آخر الجلسة', 'warn'), ('صعبة', 'تذكّرتها بجهد', 's2'), ('جيدة', 'تذكّرتها', 'live'), ('سهلة', 'فوراً', 'violet')]
def ratings(T):
    def tile(name, line, k):
        bg, ink = {'warn': (T['warn'][2], T['warn'][1]), 's2': (T['surface'], T['text']), 'live': (T['live'][2], T['live'][1]), 'violet': (T['violet'][0], T['violet'][1])}[k]
        sh = T['ring'] if k == 's2' else 'none'
        return f'<button style="height: 64px; border: 0; border-radius: 18px; background: {bg}; color: {ink}; box-shadow: {sh}; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; font-family: inherit"><span style="font-size: 16px; font-weight: 600">{name}</span><span style="font-size: 13px; opacity: 0.85">{line}</span></button>'
    return (f'<p style="margin: 0; text-align: center; font-size: 15px; font-weight: 600">كيف تذكّرتها؟</p>'
            f'<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px">{"".join(tile(*r) for r in RATINGS)}</div>')

def cards_back(T):
    inner = (f'<span style="font-size: 15px; color: {T["muted"]}; text-align: start">ما الكسر المكافئ؟</span>'
             f'<span style="flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 14px; text-align: start"><span style="font-size: 20px; font-weight: 500; line-height: 32px">كسر له القيمة نفسها بأعداد مختلفة: نضرب البسط والمقام في العدد نفسه.</span>'
             f'<span style="border-radius: 18px; background: {T["sand"][0]}; color: {T["sand"][1]}; padding: 14px; text-align: center; font-size: 17px; line-height: 28px">١ / ٢ = ٢ / ٤ = ٣ / ٦</span></span>'
             f'<span style="position: relative; z-index: 1; display: inline-flex; align-items: center; justify-content: center; gap: 6px; font-size: 13px; color: {T["sea"][1]}; margin-bottom: 22px">{icon(TURN, 16)}اضغط لترى الوجه مرة أخرى</span>')
    return screen(T, 844, top_cards(T, 3, 20), card_stack(T, inner, 420), ratings(T), 'awake', 'البحّار – ظهر البطاقة')

def preparing(T):
    sea = ('<svg aria-hidden="true" width="100%" height="120" viewBox="0 0 320 120" preserveAspectRatio="none">'
           f'<path d="M0 60 C40 48 80 72 120 60 S200 48 240 60 S300 72 320 58 V120 H0Z" fill="{"#245A86" if T["dark"] else "#B5E8FA"}"></path>'
           f'<path d="M0 80 C50 70 90 90 140 80 S230 70 270 82 S310 86 320 78 V120 H0Z" fill="{"#1B4466" if T["dark"] else "#5CC3EE"}"></path>'
           f'<path d="M0 100 C40 92 80 108 120 100 S200 92 240 100 S300 108 320 98 V120 H0Z" fill="{"#163A5C" if T["dark"] else "#2E9BDA"}"></path></svg>')
    dots = ''.join(f'<span style="width: 10px; height: 10px; border-radius: 999px; background: {T["seaSolid"]}; opacity: {o}"></span>' for o in (1, 0.6, 0.3))
    body = (f'<div style="margin-top: 96px; display: flex; flex-direction: column; align-items: center; gap: 16px; text-align: center">'
            f'<div style="position: relative; width: 300px; height: 210px; border-radius: 28px; overflow: hidden; background: linear-gradient(180deg, {T["sky"]} 0, {T["surface"]} 100%); box-shadow: {T["ring"]}">'
            f'<span style="position: absolute; top: 18px; left: 50%; transform: translateX(-50%)">{sun(T, 84)}</span>'
            f'<span style="position: absolute; top: 34px; right: 30px; display: inline-flex; gap: 5px; padding: 10px 12px; border-radius: 16px 16px 4px 16px; background: {T["surface"]}; box-shadow: {T["float"]}">{dots}</span>'
            f'<span style="position: absolute; left: 0; right: 0; bottom: 0">{sea}</span><span style="position: absolute; bottom: 52px; left: 92px; transform: rotate(-4deg)">{boat(T, 44)}</span></div>'
            f'<span style="font-size: 20px; font-weight: 600">يكتب رفيقك أسئلتك…</span><span style="font-size: 15px; color: {T["muted"]}">لحظات فقط</span>'
            f'<span style="font-size: 13px; color: {T["faint"]}">(الشمس تكتب، النقاط تتتابع، القارب يتمايل)</span></div>')
    return screen(T, 844, f'<div style="display: flex; justify-content: flex-end; height: 48px; align-items: center">{close_btn(T)}</div>', body, '', '', 'البحّار – التجهيز')

def summary_scene(T, H=176):
    sky_a, sky_b = ('#132449', '#1B3566') if T['dark'] else ('#BDE7F7', '#E3F4FC')
    sea = (f'<svg aria-hidden="true" width="100%" height="70" viewBox="0 0 358 70" preserveAspectRatio="none" style="position: absolute; left: 0; right: 0; bottom: 0">'
           f'<path d="M0 22 C50 10 90 34 140 22 S230 10 270 24 S330 30 358 20 V70 H0Z" fill="{"#245A86" if T["dark"] else "#5CC3EE"}"></path>'
           f'<path d="M0 42 C60 32 100 52 160 42 S250 32 300 44 S340 46 358 40 V70 H0Z" fill="{"#1B4466" if T["dark"] else "#2E9BDA"}"></path></svg>')
    island = (f'<svg aria-hidden="true" width="120" height="60" viewBox="0 0 120 60" style="position: absolute; left: 18px; bottom: 34px"><path d="M4 56 Q40 18 116 56z" fill="{night("#F4D58D") if T["dark"] else "#F4D58D"}"></path>'
              f'<path d="M22 56 Q50 30 100 56z" fill="{night("#7ACB5A") if T["dark"] else "#7ACB5A"}"></path></svg>')
    stars = ''.join(f'<span style="position: absolute; top: {t}px; right: {r}px; transform: rotate({a}deg)">{sicon("star", s, T)}</span>' for t, r, s, a in ((18, 40, 26, -12), (46, 96, 18, 10), (14, 150, 20, 6), (58, 200, 14, -8)))
    big_flag = flag(T, 30).replace('width="18"', 'width="24"')
    return (f'<div style="position: relative; height: {H}px; border-radius: 28px; overflow: hidden; background: linear-gradient(180deg, {sky_a}, {sky_b})">'
            f'<span style="position: absolute; top: 16px; left: 24px">{sun(T, 64)}</span>{stars}{island}'
            f'<span style="position: absolute; left: 56px; bottom: 82px">{big_flag}</span>'
            f'<span style="position: absolute; left: 112px; bottom: 30px; transform: rotate(-3deg)">{boat(T, 52)}</span>{sea}</div>')

def stat(T, pair, label, value, ic, line):
    return (f'<div style="flex: 1; display: flex; flex-direction: column; gap: 2px; border-radius: 22px; background: {pair[0]}; color: {pair[1]}; padding: 14px 16px">'
            f'<span style="font-size: 13px">{label}</span><span style="display: flex; align-items: center; gap: 8px"><span style="font-size: 30px; font-weight: 600; line-height: 38px">{value}</span>{ic}</span><span style="font-size: 13px">{line}</span></div>')

ITEMS = [('معنى الكسر المكافئ', 'half', 'full', True), ('مقارنة كسرين بالمقام نفسه', 'empty', 'full', True), ('تبسيط الكسور', 'empty', 'half', False), ('الكسر بوصفه قسمة', 'full', 'full', False)]
def items_card(T):
    rows = ''.join(
        f'<div style="display: flex; align-items: center; gap: 10px; min-height: 52px;{" border-top: 1px solid " + T["hair"] + ";" if i else ""}"><span style="flex: 1; font-size: 15px; font-weight: 500">{n}</span>'
        f'<span style="display: inline-flex; align-items: center; gap: 6px">{gem(T, 20, a)}<span style="font-size: 13px; color: {T["faint"]}">←</span>{gem(T, 20, b)}</span>'
        + (f'<span style="flex: none; padding: 3px 10px; border-radius: 999px; background: {T["live"][2]}; color: {T["live"][1]}; font-size: 13px; font-weight: 600">تعلّمتها</span>' if l else '<span style="width: 70px"></span>') + '</div>'
        for i, (n, a, b, l) in enumerate(ITEMS))
    return f'<div style="border-radius: 24px; background: {T["surface"]}; box-shadow: {T["ring"]}; padding: 14px 16px 4px"><span style="display: block; padding-bottom: 6px; font-size: 15px; font-weight: 600">المعلومات في هذا التدريب</span>{rows}</div>'

def summary_buttons(T):
    return f'<div style="display: flex; gap: 8px">{btn_plain(T, "تدرّب مرة أخرى", icon(REDO, 18))}{btn_main(T, "تم")}</div>'

def summary_quiz(T):
    head = (f'<div style="display: flex; flex-direction: column; align-items: center; gap: 2px; text-align: center; margin-top: -4px">'
            f'<span style="font-size: 15px; color: {T["muted"]}">أنهيت أسئلة الكسور</span>'
            f'<span style="font-size: 72px; font-weight: 600; line-height: 80px">8<span style="color: {T["faint"]}; font-weight: 400"> / 10</span></span>'
            f'<span style="font-size: 17px; font-weight: 600">أحسنت، تقدّم واضح</span></div>')
    stats = f'<div style="display: flex; gap: 10px">{stat(T, T["violet"], "صارت متعلَّمة", "+2", gem(T, 26), "معلومتان")}{stat(T, T["sand"], "الوقت", "6 دقائق", "", "من البداية")}</div>'
    body = summary_scene(T) + head + stats + items_card(T)
    return screen(T, 1000, f'<div style="display: flex; justify-content: flex-end; height: 48px; align-items: center">{close_btn(T)}</div>', body, summary_buttons(T), 'awake', 'البحّار – نتيجة الأسئلة')

def summary_cards(T):
    head = (f'<div style="display: flex; flex-direction: column; align-items: center; gap: 2px; text-align: center; margin-top: -4px">'
            f'<span style="font-size: 15px; color: {T["muted"]}">أنهيت بطاقات الكسور</span><span style="font-size: 72px; font-weight: 600; line-height: 80px">20</span>'
            f'<span style="font-size: 17px; font-weight: 600">بطاقة راجعتها</span></div>')
    rc = [('لم أعرفها', 3, T['warn'][0]), ('صعبة', 4, T['strong']), ('جيدة', 8, T['live'][0]), ('سهلة', 5, '#8E78FF')]
    bar = ''.join(f'<span style="flex: {n}; background: {c}; border-radius: 999px"></span>' for _, n, c in rc)
    legend = ''.join(f'<span style="display: inline-flex; align-items: center; gap: 6px; font-size: 13px"><span style="width: 10px; height: 10px; border-radius: 999px; background: {c}"></span>{nm} <b style="font-weight: 600">{n}</b></span>' for nm, n, c in rc)
    recall = (f'<div style="display: flex; flex-direction: column; gap: 12px; border-radius: 24px; background: {T["surface"]}; box-shadow: {T["ring"]}; padding: 16px">'
              f'<span style="font-size: 15px; font-weight: 600">كيف تذكّرتها</span><span style="display: flex; gap: 3px; height: 12px">{bar}</span><span style="display: flex; flex-wrap: wrap; gap: 8px 14px">{legend}</span></div>')
    stats = f'<div style="display: flex; gap: 10px">{stat(T, T["violet"], "صارت متعلَّمة", "+2", gem(T, 26), "معلومتان")}{stat(T, T["sand"], "الوقت", "9 دقائق", "", "من البداية")}</div>'
    body = summary_scene(T) + head + recall + stats + items_card(T)
    return screen(T, 1140, f'<div style="display: flex; justify-content: flex-end; height: 48px; align-items: center">{close_btn(T)}</div>', body, summary_buttons(T), 'awake', 'البحّار – نتيجة البطاقات')

def kind_mark(T, kind, large=False):
    pair = T['sea'] if kind == 'quiz' else T['sand']
    s, r, i = (52, 16, 36) if large else (36, 12, 28)
    return f'<span style="flex: 0 0 {s}px; height: {s}px; border-radius: {r}px; background: {pair[0]}; display: flex; align-items: center; justify-content: center">{sicon("quiz" if kind == "quiz" else "cards", i, T)}</span>'

def carry(T, kind, what, done, total):
    return (f'<a href="#" style="display: flex; align-items: center; gap: 12px; border-radius: 24px; padding: 12px; background: {T["surface"]}; text-decoration: none; color: {T["text"]}; box-shadow: {T["ring"]}">{kind_mark(T, kind, True)}'
            f'<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px"><span style="display: flex; justify-content: space-between; gap: 8px"><span style="font-size: 15px; font-weight: 600">{what}</span><span style="font-size: 13px; color: {T["muted"]}">{done} من {total}</span></span>'
            f'<span aria-hidden="true" style="height: 8px; border-radius: 999px; background: {T["s3"]}; overflow: hidden"><span style="display: block; width: {100 * done // total}%; height: 8px; border-radius: 999px; background: {"#2E9BDA" if T["dark"] else "#5CC3EE"}"></span></span></span>'
            f'<span style="flex: 0 0 auto; height: 40px; padding: 0 14px; border-radius: 16px; background: {T["primary"]}; color: {T["onPrimary"]}; display: inline-flex; align-items: center; font-size: 15px; font-weight: 600">أكمل</span></a>')

DONE = [('quiz', 'أسئلة · الهندسة', 'اليوم · 8 من 10 صحيحة', 3), ('flashcards', 'بطاقات · الكسور', 'أمس · 20 بطاقة', 2), ('quiz', 'أسئلة · العلوم', 'أمس · 6 من 10 صحيحة', 0),
        ('flashcards', 'بطاقات · كل ما تعلّمته', 'الأحد · 20 بطاقة', 1), ('quiz', 'أسئلة · 12 معلومة', 'السبت · 9 من 10 صحيحة', 4)]
def all_practice(T):
    seg = ''.join(f'<button style="flex: 1; height: 40px; border: 0; border-radius: 999px; font: 600 15px \'Readex Pro\', sans-serif; '
                  + (f'background: {T["surface"]}; color: {T["text"]}; box-shadow: {T["float"]}' if i == 0 else f'background: transparent; color: {T["muted"]}') + f'">{n}</button>'
                  for i, n in enumerate(['الكل', 'أسئلة', 'بطاقات']))
    rows = ''.join(
        f'<a href="#" style="display: flex; align-items: center; gap: 10px; padding: 10px 0; text-decoration: none; color: {T["text"]};{" border-top: 1px solid " + T["hair"] + ";" if i else ""}">{kind_mark(T, k)}'
        f'<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 15px; font-weight: 600">{w}</span><span style="font-size: 13px; color: {T["muted"]}">{line}</span></span>'
        + (f'<span style="display: inline-flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 600; color: {T["violet"][1]}">{gem(T, 14)}+{g}</span>' if g else '')
        + f'<span style="color: {T["muted"]}; display: inline-flex">{icon(CHEV, 18, 2.2)}</span></a>' for i, (k, w, line, g) in enumerate(DONE))
    h2 = lambda t: f'<h2 style="margin: 10px 0 0; padding: 0 4px; font-size: 20px; font-weight: 600">{t}</h2>'
    top = (f'<div style="display: flex; align-items: center; gap: 12px; height: 48px"><button aria-label="رجوع" style="width: 44px; height: 44px; border-radius: 999px; border: 0; background: {T["surface"]}; color: {T["text"]}; box-shadow: {T["ring"]}; display: inline-flex; align-items: center; justify-content: center">{icon(BACK, 20, 2.2)}</button>'
           f'<h1 style="margin: 0; font-size: 22px; font-weight: 600">تماريني</h1></div>')
    body = (f'<div style="display: flex; gap: 4px; padding: 4px; border-radius: 999px; background: {T["s3"]}">{seg}</div>'
            + h2('لم تكتمل') + carry(T, 'quiz', 'أسئلة · الكسور', 6, 10) + carry(T, 'flashcards', 'بطاقات · الهندسة', 12, 20)
            + h2('المكتملة') + f'<div style="border-radius: 24px; background: {T["surface"]}; box-shadow: {T["ring"]}; padding: 0 14px">{rows}</div>'
            + f'<button style="align-self: center; height: 44px; padding: 0 20px; border: 0; border-radius: 999px; background: {T["surface"]}; box-shadow: {T["ring"]}; color: {T["text"]}; font: 600 15px \'Readex Pro\', sans-serif">عرض المزيد</button>')
    return screen(T, 1060, top, body, '', '', 'البحّار – تماريني')

BOARDS = [  # key, maker, title
    ('SailorPracticeQuiz', quiz_choosing, 'Sailor · practice: a question, an answer chosen (route with the boat on top; companion resting)'),
    ('SailorPracticeQuizChecked', quiz_checked, 'Sailor · practice: checked, not quite (the right one shown; Explain, Next)'),
    ('SailorPracticeTypes', types_board, 'Sailor · practice: the other question types (true/false, blanks, order, match, short answer, right)'),
    ('SailorPracticeCard', cards_front, 'Sailor · practice: a card, its front (a deck, a wave at its foot)'),
    ('SailorPracticeCardBack', cards_back, 'Sailor · practice: a card turned, how well you recalled it'),
    ('SailorPracticePreparing', preparing, 'Sailor · practice: being written (the sun writing, the boat rocking)'),
    ('SailorPracticeQuizDone', summary_quiz, 'Sailor · practice: quiz result (the boat at the flag)'),
    ('SailorPracticeCardsDone', summary_cards, 'Sailor · practice: cards result (how you recalled them)'),
    ('SailorPracticeAll', all_practice, 'Sailor · all my practice (All / Quiz / Cards)'),
]
c = json.load(open(f'{P}/canvas.json'))
X0, Y_LIGHT, GAP = 12350, 3800, 470
heights = {}
for i, (key, make, title) in enumerate(BOARDS):
    for T, suffix, y in ((LIGHT, '', Y_LIGHT), (NIGHTT, 'Night', None)):
        html = make(T)
        H = int(re.search(r'height: (\d+)px; box-sizing', html).group(1))
        name = f'{key}{suffix}.dc.html'
        open(f'{P}/{name}', 'w').write(html)
        heights[name] = H
maxH = max(heights[f'{k}.dc.html'] for k, _, _ in BOARDS)
Y_NIGHT = Y_LIGHT + maxH + 200
for i, (key, make, title) in enumerate(BOARDS):
    for suffix, y, t in (('', Y_LIGHT, title + ', light'), ('Night', Y_NIGHT, title + ', dark = night')):
        name = f'{key}{suffix}.dc.html'
        if name not in c['boards']: c['order'].append(name)
        c['boards'][name] = {"x": X0 + i * GAP, "y": y, "w": 390, "h": heights[name], "title": t, "radius": 28, "page": "kids"}
c['notes']['sailorPractice'] = {'kind': 'title1', 'maxW': 860, 'page': 'kids', 'text': 'Sailor · practice', 'w': 240, 'x': X0, 'y': Y_LIGHT - 250}
if 'noteOrder' in c and 'sailorPractice' not in c['noteOrder']: c['noteOrder'].append('sailorPractice')
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok', sorted(heights.items())[:3], Y_NIGHT)
