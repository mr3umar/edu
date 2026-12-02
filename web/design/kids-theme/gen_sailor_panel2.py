"""Sailor · the companion panel, suggestions (docs/tutor-panel.md; on the current functionality, Sailor's own look):
the panel rises from the sea (a sea-tint top fading to the surface); tabs as Sailor's switch (the chosen a raised white pill);
the field white with the hairline, the mic a round coral button (talking is the main act for a child), + on sand;
the companion's answers in white bubbles with the hairline (its face at a group's start), the learner's on the sea's tint;
a step's board as a small board card in the answer; the word being said lit in the sun's gold (the moon's silver by night).
Boards: a conversation (light, night), the companion asking with options (light, night), a new conversation, listening, search, notes coming soon.
Usage: python3 gen_sailor_panel2.py <canvas root>"""
import sys, json
here = __file__.rsplit('/', 1)[0]; sys.path.insert(0, here)
ROOT = sys.argv[1]
src = open(f'{here}/gen_sailor_panel.py').read()
exec(src[src.index('from sailor_tokens'):src.index('\nBOARDS = [')].replace("ROOT = sys.argv[1]; P = f'{ROOT}/project'", ''))
P = f'{ROOT}/project'

for T, extra in ((LIGHT, dict(coral='#F07A5A', sand=('#FFF3DC', '#5A3A12'), violet=('#EEEAFF', '#2E1A78'), sun='rgba(255,201,61,0.38)', ring='0 0 0 1px #E6E8EF', sea='#2E9BDA', float='0 6px 14px -8px rgba(20,60,90,0.45)')),
                 (NIGHT, dict(coral='#C95C42', sand=('#2E2A44', '#F2DCA5'), violet=('#262447', '#D9D1FF'), sun='rgba(201,211,234,0.28)', ring='0 0 0 1px transparent', sea='#2E9BDA', float='0 6px 14px -8px rgba(0,0,0,0.6)'))):
    T.update(extra)

SEARCH = '<circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path>'
STOP = '<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"></rect>'
SEND = '<path d="M5 12h14"></path><path d="m12 5-7 7 7 7"></path>'

def face(T, size=28):
    a, b, f = ('#ECEDF0', '#C9D0D8', '#1E3F7A') if T['dark'] else ('#FFE08A', '#F2BE45', '#7A4A12')
    gid = f'f{size}{int(T["dark"])}'
    return (f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 64 64"><defs><radialGradient id="{gid}" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="{a}"></stop><stop offset="1" stop-color="{b}"></stop></radialGradient></defs>'
            f'<circle cx="32" cy="32" r="28" fill="url(#{gid})"></circle><circle cx="24" cy="30" r="3" fill="{f}"></circle><circle cx="40" cy="30" r="3" fill="{f}"></circle><path d="M24 39 Q32 45 40 39" stroke="{f}" stroke-width="3" fill="none" stroke-linecap="round"></path></svg>')

def tabs(T, tab):
    def t(d, label, on):
        st = f'background: {T["surface"]}; color: {T["text"]}; box-shadow: {T["float"]}' if on else f'background: transparent; color: {T["muted"]}'
        return f'<button aria-label="{label}" aria-pressed="{str(on).lower()}" style="width: 52px; height: 40px; border: 0; border-radius: 999px; display: flex; align-items: center; justify-content: center; {st}">{ic(d)}</button>'
    return f'<div role="group" style="display: flex; gap: 2px; padding: 3px; border-radius: 999px; background: {T["s3"]}">{t(CHAT, "المحادثات", tab == "chats")}{t(BOARD, "السبورة", tab == "board")}</div>'

def bar2(T, tab):
    round_ = lambda d, l: f'<button aria-label="{l}" style="width: 44px; height: 44px; border: 0; border-radius: 999px; background: {T["surface"]}; box-shadow: {T["ring"]}; color: {T["text"]}; display: flex; align-items: center; justify-content: center">{ic(d)}</button>'
    return f'<div style="display: flex; align-items: center; gap: 8px">{tabs(T, tab)}<span style="flex: 1"></span>{round_(SPEED, "سرعة التشغيل")}{round_(MUTE, "كتم صوت الرفيق")}</div>'

def field2(T, text='', listening=False):
    # The mic is hands-free (docs/mobile.md, Voice in): a tap turns listening on, each question is found by itself and
    # sent at a pause, a tap again turns it off. On: the coral button lit with soft rings, the field says it's listening.
    if listening:
        ph = f'<span style="flex: 1; font-size: 16px; color: {T["seaInk"]}">أستمع إليك… اسأل متى شئت</span>'
        mic = (f'<button aria-label="أوقف الميكروفون" aria-pressed="true" style="position: relative; width: 44px; height: 44px; border: 0; border-radius: 999px; background: {T["coral"]}; color: #FFFFFF; display: flex; align-items: center; justify-content: center; '
               f'box-shadow: 0 0 0 5px {T["coral"]}40, 0 0 0 10px {T["coral"]}1F">{ic(MIC, 20)}</button>')
        bg = f'background: {T["seaTint"]}; box-shadow: none'
    else:
        ph = f'<span style="flex: 1; font-size: 16px; color: {T["text"]}">{text}</span>' if text else f'<span style="flex: 1; font-size: 16px; color: {T["faint"]}">اكتب أو تحدّث..</span>'
        mic = (f'<button aria-label="أرسل" style="width: 44px; height: 44px; border: 0; border-radius: 999px; background: {T["primary"]}; color: {T["onPrimary"]}; display: flex; align-items: center; justify-content: center">{ic(SEND, 20)}</button>' if text else
               f'<button aria-label="شغّل الميكروفون" aria-pressed="false" style="width: 44px; height: 44px; border: 0; border-radius: 999px; background: {T["coral"]}; color: #FFFFFF; display: flex; align-items: center; justify-content: center; box-shadow: {T["float"]}">{ic(MIC, 20)}</button>')
        bg = f'background: {T["surface"]}; box-shadow: 0 0 0 1.5px {T["edge"]}'
    return (f'<label style="height: 56px; border-radius: 999px; {bg}; display: flex; align-items: center; gap: 6px; padding-inline: 6px 10px">'
            f'<button aria-label="أضف" style="width: 44px; height: 44px; border: 0; border-radius: 999px; background: {T["sand"][0]}; color: {T["sand"][1]}; display: flex; align-items: center; justify-content: center">{ic(PLUS, 18)}</button>'
            f'{ph}{mic}</label>')

def bubble_me(T, text):
    return f'<div style="align-self: flex-start; max-width: 78%; border-radius: 20px 20px 6px 20px; background: {T["seaTint"]}; color: {T["seaInk"]}; padding: 10px 14px; font-size: 16px; line-height: 26px">{text}</div>'

def bubble_ai(T, html, first=True):
    who = f'<span style="flex: none; width: 28px">{face(T) if first else ""}</span>'
    return (f'<div style="align-self: flex-end; display: flex; flex-direction: row-reverse; align-items: flex-end; gap: 8px; max-width: 88%">{who}'
            f'<div style="border-radius: 20px 20px 20px 6px; background: {T["surface"]}; box-shadow: {T["ring"] if not T["dark"] else "0 0 0 1px " + T["edge"]}; color: {T["text"]}; padding: 10px 14px; font-size: 16px; line-height: 26px">{html}</div></div>')

def mini_board(T):
    return (f'<span style="display: flex; flex-direction: column; gap: 8px; margin-top: 8px"><span style="height: 84px; border-radius: 14px; background: #FFFFFF; filter: {T["pageFilter"]}; box-shadow: 0 0 0 1px {T["edge"]}; display: flex; align-items: center; justify-content: center; direction: ltr; color: #1A1A1A; font-size: 20px; font-weight: 500; gap: 8px">'
            f'<span>3/4</span><span>=</span><span>75/100</span><span>=</span><span style="color: #0F766E; font-weight: 700">0.75</span></span>'
            f'<span style="align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; border-radius: 999px; background: {T["seaTint"]}; color: {T["seaInk"]}; font-size: 13px; font-weight: 600">{ic(BOARD, 16)}شاهد على السبورة</span></span>')

def said(T, words, at):
    return ' '.join(f'<span style="background: {T["sun"]}; border-radius: 6px; padding: 0 3px">{w}</span>' if i == at else
                    f'<span style="color: {T["text"] if i < at else T["faint"]}">{w}</span>' for i, w in enumerate(words))

def sheet2(T, area, tab='chats', listening=False, text=''):
    top = 'linear-gradient(180deg, ' + T['seaTint'] + ' 0, ' + T['surface'] + ' 64px)'
    # Depth (the user, 2026-11-16): the panel lifts off what's under it (the page, or the docked sheet): a stronger long
    # soft shadow over its 1px edge (no tight shadow at the edge: it read as a gap and a double line, docs/tutor-panel.md).
    depth = '0 -18px 40px -12px rgba(0,0,0,0.75)' if T['dark'] else '0 -18px 40px -12px rgba(20,60,90,0.38)'
    return f'''<div dir="rtl" style="width: 390px; height: 844px; position: relative; overflow: hidden; background: {T['bg']}; font-family: 'Readex Pro', system-ui, sans-serif; color: {T['text']}">
  {page(T)}
  <div style="position: absolute; z-index: 1; left: 0; right: 0; bottom: 0; background: {top}; border-radius: 32px 32px 0 0; border-top: 1px solid {T['edge']}; box-shadow: {depth}; padding: 0 16px 20px; display: flex; flex-direction: column; gap: 10px">
    <span aria-hidden="true" style="align-self: center; margin-top: 8px; width: 40px; height: 5px; border-radius: 999px; background: {T['s3']}"></span>
    {area}
    {bar2(T, tab)}
    {field2(T, text, listening)}
    {deck_row(T, ('N' if T['dark'] else 'L') + 'p2' + tab + str(listening) + text[:3])}
  </div>
</div>'''

def head2(T, title, end=''):
    return (f'<div style="height: 44px; display: flex; align-items: center; gap: 8px">'
            f'<button aria-label="رجوع" style="width: 44px; height: 44px; border: 0; border-radius: 999px; background: {T["surface"]}; box-shadow: {T["ring"]}; color: {T["text"]}; display: flex; align-items: center; justify-content: center">{ic(BACK)}</button>'
            f'<span style="flex: 1; font-size: 17px; font-weight: 600">{title}</span>{end}</div>')

X = '<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>'
FWD = '<path d="m15 6-6 6 6 6"></path>'
CLIP = '<path d="m21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"></path>'

def conv_head(T, tab='chat'):
    # Inside a conversation (the app's ConversationHeader): back to all conversations, then its tabs, Chat and
    # Attachments, filling the rest; in Sailor the switch with the chosen a raised white pill.
    def t(d, label, on):
        st = f'background: {T["surface"]}; color: {T["text"]}; box-shadow: {T["float"]}' if on else f'background: transparent; color: {T["muted"]}'
        return f'<button role="tab" aria-selected="{str(on).lower()}" style="height: 34px; padding: 0 18px; border: 0; border-radius: 999px; font: 600 15px \'Readex Pro\', sans-serif; display: flex; align-items: center; justify-content: center; gap: 6px; {st}">{ic(d, 18)}{label}</button>'
    return (f'<div style="height: 46px; display: flex; align-items: center; gap: 8px">'
            f'<button aria-label="المحادثات" style="flex: none; width: 44px; height: 44px; border: 0; border-radius: 999px; background: {T["surface"]}; box-shadow: {T["ring"]}; color: {T["text"]}; display: flex; align-items: center; justify-content: center">{ic(BACK)}</button>'
            f'<div role="tablist" aria-label="المحادثة" style="margin-inline: auto; display: flex; gap: 3px; padding: 3px; border-radius: 999px; background: {T["s3"]}">{t(CHAT, "المحادثة", tab == "chat")}{t(CLIP, "المرفقات", tab == "files")}</div><span style="flex: none; width: 44px"></span></div>')

def photo(T, i):
    # Stand-ins for the learner's photos: a page snapped, a worksheet, a drawing.
    kinds = [('#F6F1DE', '#C9B98A'), ('#FFFFFF', '#9FB4D0'), ('#E3F4FC', '#5CC3EE'), ('#FFF3DC', '#F2BE45'), ('#EEEAFF', '#8E78FF'), ('#F1F2F6', '#A7B0BC'), ('#E6F5DA', '#7ACB5A')]
    bg, ln = kinds[i % len(kinds)]
    lines = ''.join(f'<rect x="12" y="{14 + k * 11}" width="{60 - (k * 7) % 22}" height="4" rx="2" fill="{ln}"></rect>' for k in range(5))
    art = f'<svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 84 84" preserveAspectRatio="xMidYMid slice"><rect width="84" height="84" fill="{bg}"></rect>{lines}<circle cx="64" cy="66" r="9" fill="{ln}" opacity="0.6"></circle></svg>'
    if T['dark']: art = art.replace('<svg ', '<svg style="filter: brightness(0.86)" ')
    return f'<button aria-label="صورة {i + 1}" style="aspect-ratio: 1; border: 3px solid {T["surface"]}; border-radius: 18px; padding: 0; overflow: hidden; background: {T["s2"]}; box-shadow: {T["float"]}; transform: rotate({[-2, 1.5, -1, 2, -1.5, 1][i % 6]}deg)">{art}</button>'

def files(T):
    grid = ''.join(photo(T, i) for i in range(7))
    area = conv_head(T, 'files') + f'<div style="height: 330px; overflow: hidden; padding: 6px 2px"><div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px">{grid}</div></div>'
    return sheet2(T, area)

def files_empty(T):
    art = (f'<span style="width: 84px; height: 84px; border-radius: 26px; background: {T["sand"][0]}; color: {T["sand"][1]}; display: flex; align-items: center; justify-content: center; transform: rotate(-6deg); box-shadow: {T["float"]}">{ic(CLIP, 40, 2)}</span>')
    area = (conv_head(T, 'files') + f'<div style="height: 330px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; text-align: center">{art}'
            f'<span style="font-size: 17px; font-weight: 600">لا توجد مرفقات بعد</span><span style="font-size: 15px; color: {T["muted"]}; max-width: 270px">تظهر هنا الصور التي ترفعها أو تلتقطها</span>'
            f'<button style="height: 44px; padding: 0 16px; border: 0; border-radius: 999px; background: {T["sand"][0]}; color: {T["sand"][1]}; font: 600 15px \'Readex Pro\', sans-serif; display: flex; align-items: center; gap: 6px">{ic(PLUS, 16)}أضف صورة</button></div>')
    return sheet2(T, area)

def viewer(T):
    # The image viewer: full screen, the night sea instead of black; ‹ › and "2 / 5", close; a swipe moves between them.
    chev = lambda d, l: f'<button aria-label="{l}" style="width: 48px; height: 48px; border: 0; border-radius: 999px; background: rgba(255,255,255,0.14); color: #FFFFFF; display: flex; align-items: center; justify-content: center">{ic(d, 22)}</button>'
    return (f'<div dir="rtl" style="width: 390px; height: 844px; position: relative; overflow: hidden; background: linear-gradient(180deg, #0D1A33, #0A1226); font-family: \'Readex Pro\', system-ui, sans-serif; color: #FFFFFF">'
            f'<div style="position: absolute; top: 16px; left: 16px; right: 16px; display: flex; align-items: center; justify-content: space-between">'
            f'<span style="height: 36px; padding: 0 14px; border-radius: 999px; background: rgba(255,255,255,0.14); font-size: 15px; font-weight: 600; display: flex; align-items: center">2 / 7</span>'
            f'<button aria-label="إغلاق" style="width: 48px; height: 48px; border: 0; border-radius: 999px; background: rgba(255,255,255,0.14); color: #FFFFFF; display: flex; align-items: center; justify-content: center">{ic(X, 22)}</button></div>'
            f'<div style="position: absolute; top: 120px; left: 24px; right: 24px; height: 520px; border-radius: 22px; overflow: hidden; box-shadow: 0 24px 60px -20px rgba(0,0,0,0.8)">{photo(LIGHT, 1).replace("aspect-ratio: 1;", "width: 100%; height: 100%;").replace("border: 3px solid #FFFFFF;", "border: 0;").replace("transform: rotate(1.5deg)", "transform: none")}</div>'
            f'<div style="position: absolute; bottom: 48px; left: 0; right: 0; display: flex; justify-content: center; gap: 24px">{chev(BACK, "السابقة")}<span style="width: 48px"></span>{chev(FWD, "التالية")}</div>'
            f'<span aria-hidden="true" style="position: absolute; bottom: 20px; left: 50%; transform: translateX(-50%); display: flex; gap: 6px">'
            + ''.join(f'<span style="width: {16 if k == 1 else 6}px; height: 6px; border-radius: 999px; background: {"#FFFFFF" if k == 1 else "rgba(255,255,255,0.35)"}"></span>' for k in range(7)) + '</span></div>')

def answer(T, steps, options=None):
    # One answer (one request) = one companion bubble, as the app's ConversationHistory: each step its own section
    # (a thin line between, no tint on the one playing), a step's board floating at its end with the text wrapping beside it; the question's
    # options last in the bubble. The face at the bubble's start.
    edge = T['ring'] if not T['dark'] else '0 0 0 1px ' + T['edge']
    secs = ''
    for i, (html, board, playing) in enumerate(steps):
        thumb = ''
        if board:
            thumb = (f'<span style="float: left; width: 124px; margin: 2px 10px 6px 0; display: flex; flex-direction: column; gap: 6px">'
                     f'<span style="height: 74px; border-radius: 12px; background: #FFFFFF; filter: {T["pageFilter"]}; box-shadow: 0 0 0 1px {T["edge"]}; display: flex; align-items: center; justify-content: center; direction: ltr; color: #1A1A1A; font-size: 14px; font-weight: 600; gap: 4px">'
                     f'<span>3/4</span><span>=</span><span style="color: #0F766E">0.75</span></span>'
                     f'<span style="display: inline-flex; align-items: center; justify-content: center; gap: 4px; height: 30px; border-radius: 999px; background: {T["seaTint"]}; color: {T["seaInk"]}; font-size: 13px; font-weight: 600">{ic(BOARD, 14)}{"على السبورة الآن" if playing else "افتح السبورة"}</span></span>')
        sep = f'border-top: 1px solid {T["s3"]}; padding-top: 10px; margin-top: 10px;' if i else ''
        # Steps apart by a thin line only, as the standard theme; no tint on the one playing (the user, 2026-11-16).
        secs += f'<div style="{sep} overflow: hidden">{thumb}<span>{html}</span></div>'
    if options:
        secs += ('<div style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px">' + ''.join(
            f'<span style="height: 36px; padding: 0 12px; border-radius: 999px; background: {T["s2"]}; color: {T["text"]}; font-size: 15px; font-weight: 600; display: inline-flex; align-items: center">{o}</span>' for o in options) + '</div>')
    # No face beside the bubble (the user, 2026-11-16).
    return (f'<div style="align-self: flex-end; display: flex; max-width: 94%">'
            f'<div style="border-radius: 20px 20px 20px 6px; background: {T["surface"]}; box-shadow: {edge}; color: {T["text"]}; padding: 12px 14px; font-size: 16px; line-height: 26px">{secs}</div></div>')

def bubble_voice(T, text):
    # A spoken question: the mic mark before its words (the app's).
    return bubble_me(T, f'<span style="display: inline-flex; vertical-align: -3px; margin-inline-end: 6px">{ic(MIC, 16)}</span>{text}')

def conversation(T):
    words = 'نضرب البسط والمقام في 25 فيصبح المقام 100'.split()
    area = (conv_head(T) +
            f'<div style="height: 330px; overflow: hidden; display: flex; flex-direction: column; justify-content: flex-end; gap: 10px; padding: 4px 0">'
            + bubble_me(T, 'كيف أحوّل ¾ إلى كسر عشري؟')
            + answer(T, [('سؤال جميل! الكسر العشري مقامه 10 أو 100، فنبحث عن عدد نضرب فيه 4 ليصبح 100.', False, False),
                         (said(T, words, 5), True, True)]) + '</div>')
    return sheet2(T, area)

def asking(T):
    # As in the standard theme (docs/tutor-panel.md, Options and captions): the options in a bubble over the AI icon
    # (the deck's companion), its tail pointing down at it; no second face in the bubble. Picking one sends it.
    opts = [('أ', '0.34', 'sea'), ('ب', '0.75', 'sand'), ('ج', '7.5', 'violet')]
    def opt(l, v, k):
        tint, ink = (T['seaTint'], T['seaInk']) if k == 'sea' else T[k]
        return (f'<button style="display: flex; align-items: center; gap: 10px; min-height: 52px; border: 0; border-radius: 18px; background: {tint}; color: {ink}; padding: 6px 12px; font: 600 17px \'Readex Pro\', sans-serif; text-align: start">'
                f'<span style="width: 32px; height: 32px; border-radius: 999px; background: {T["surface"]}; display: inline-flex; align-items: center; justify-content: center; font-size: 15px; font-weight: 700">{l}</span>{v}</button>')
    bubble = (f'<div role="dialog" aria-label="أيّها يساوي ¾؟" style="position: absolute; left: 32px; right: 32px; bottom: 104px; z-index: 2; border-radius: 24px; background: {T["surface"]}; '
              f'box-shadow: 0 0 0 1px {T["edge"]}, 0 16px 32px -12px rgba(20,60,90,0.45); padding: 14px; display: flex; flex-direction: column; gap: 8px">'
              f'<span style="font-size: 17px; font-weight: 600; padding: 0 2px">أيّها يساوي ¾؟</span>'
              + ''.join(opt(*o) for o in opts)
              + f'<span aria-hidden="true" style="position: absolute; bottom: -8px; left: calc(50% - 8px); width: 16px; height: 16px; background: {T["surface"]}; transform: rotate(45deg); '
              f'box-shadow: 1px 1px 0 0 {T["edge"]}"></span></div>')
    area = (conv_head(T) + f'<div style="height: 330px; display: flex; flex-direction: column; justify-content: flex-end; gap: 10px; padding: 4px 0">'
            + bubble_me(T, 'كيف أحوّل ¾ إلى كسر عشري؟') + answer(T, [('نضرب البسط والمقام في 25 فيصبح المقام 100.', True, False), ('لنتأكد أنك فهمتها: أيّها يساوي ¾؟', False, False)], ['0.34', '0.75', '7.5']) + '</div>')
    out = sheet2(T, area)
    i = out.rindex('</div>')
    return out[:i] + bubble + out[i:]

def convs(T):
    # The conversations list in the suggestions' look: grouped by day, each group one white card with hairline rows;
    # the open one on the sea's tint with «الحالية»; New conversation on sand at the head; Show more a white pill.
    groups = [('اليوم', [('كيف أحوّل ¾ إلى كسر عشري؟', '10:42', True), ('لماذا تطفو السفن على الماء؟', '9:15', False)]),
              ('أمس', [('جمع الكسور بمقامات مختلفة', '18:30', False), ('دورة الماء في الطبيعة', '17:05', False)]),
              ('سابقاً', [('ما الفرق بين الطقس والمناخ؟', '9 نوفمبر', False)])]
    edge = T['ring'] if not T['dark'] else '0 0 0 1px ' + T['edge']
    out = ''
    for g, rows in groups:
        r = ''.join(
            f'<button style="width: 100%; min-height: 60px; display: flex; align-items: center; gap: 12px; padding: 8px 10px; border: 0; border-radius: 16px; text-align: start; font-family: inherit; color: {T["text"]}; '
            f'background: {T["seaTint"] if cur else "transparent"};{" border-top: 1px solid " + T["s3"] + ";" if i and not cur and not rows[i - 1][2] else ""}">'
            f'<span style="flex: none; width: 36px; height: 36px; border-radius: 12px; background: {T["surface"] if cur else T["seaTint"]}; color: {T["seaInk"]}; display: flex; align-items: center; justify-content: center">{ic(CHAT, 18)}</span>'
            f'<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 15px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{t}</span>'
            f'<span style="font-size: 13px; color: {T["faint"]}">{d}</span></span>'
            + (f'<span style="flex: none; padding: 3px 10px; border-radius: 999px; background: {T["surface"]}; color: {T["seaInk"]}; font-size: 13px; font-weight: 600">الحالية</span>' if cur else '')
            + '</button>' for i, (t, d, cur) in enumerate(rows))
        out += (f'<span style="font-size: 13px; font-weight: 600; color: {T["muted"]}; padding: 0 6px">{g}</span>'
                f'<div style="border-radius: 22px; background: {T["surface"]}; box-shadow: {edge}; padding: 4px">{r}</div>')
    new = (f'<button style="height: 40px; padding: 0 14px; border: 0; border-radius: 999px; background: {T["sand"][0]}; color: {T["sand"][1]}; font: 600 15px \'Readex Pro\', sans-serif; display: flex; align-items: center; gap: 6px">'
           f'{ic(PLUS, 16)}محادثة جديدة</button>')
    more = f'<button style="align-self: center; height: 40px; padding: 0 18px; border: 0; border-radius: 999px; background: {T["surface"]}; box-shadow: {edge}; color: {T["text"]}; font: 600 15px \'Readex Pro\', sans-serif">عرض المزيد</button>'
    area = (f'<div style="height: 44px; display: flex; align-items: center; gap: 8px"><span style="flex: 1; font-size: 17px; font-weight: 600; padding: 0 4px">المحادثات</span>{new}</div>'
            f'<div style="height: 360px; overflow: hidden; display: flex; flex-direction: column; gap: 6px">{out}{more}</div>')
    return sheet2(T, area)

def new_chat(T):
    chips = ['اشرح لي هذه الصفحة', 'اسألني سؤالاً عنها', 'لخّص لي الدرس']
    c = ''.join(f'<button style="height: 44px; padding: 0 16px; border: 0; border-radius: 999px; background: {T["surface"]}; box-shadow: {T["ring"]}, {T["float"]}; color: {T["text"]}; font: 500 15px \'Readex Pro\', sans-serif">{x}</button>' for x in chips)
    area = (conv_head(T) + f'<div style="height: 330px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; text-align: center">'
            f'<span style="filter: drop-shadow(0 0 16px {"rgba(201,211,234,0.45)" if T["dark"] else "rgba(255,214,110,0.55)"})">{face(T, 84)}</span>'
            f'<span style="font-size: 20px; font-weight: 600">بماذا نبدأ اليوم؟</span><span style="font-size: 15px; color: {T["muted"]}">اسألني عن أي شيء في الصفحة، بصوتك أو بالكتابة</span>'
            f'<div style="display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 4px">{c}</div>'
            f'<span style="font-size: 13px; color: {T["faint"]}">(الأزرار المقترحة فكرة: لا توجد في التطبيق بعد)</span></div>')
    return sheet2(T, area)

def listening(T):
    # The mic on: the companion listens; the question just asked shows as the learner's bubble once it's sent (at the pause).
    area = (conv_head(T) + f'<div style="height: 330px; display: flex; flex-direction: column; justify-content: flex-end; gap: 10px; padding: 4px 0">'
            + bubble_voice(T, 'كيف أحوّل ¾ إلى كسر عشري؟') + answer(T, [('نريد مقاماً يساوي 100.', False, False), ('ما العدد الذي نضرب فيه 4؟', False, False)])
            + bubble_voice(T, 'نضرب في 25') + '</div>')
    return sheet2(T, area, listening=True)

def search(T):
    sw = (f'<div style="display: flex; gap: 3px; padding: 3px; border-radius: 999px; background: {T["s3"]}">'
          f'<button style="flex: 1; height: 40px; border: 0; border-radius: 999px; background: {T["surface"]}; box-shadow: {T["float"]}; color: {T["text"]}; font: 600 15px \'Readex Pro\', sans-serif">هذا الكتاب</button>'
          f'<button style="flex: 1; height: 40px; border: 0; border-radius: 999px; background: transparent; color: {T["muted"]}; font: 600 15px \'Readex Pro\', sans-serif">كل الكتب</button></div>')
    hits = [('شرح', 'ص 42', 'الكسر <mark>العشري</mark> هو كسر مقامه 10 أو 100 أو 1000…'), ('مثال', 'ص 43', 'نحوّل ¾ إلى كسر <mark>عشري</mark> بضرب البسط والمقام في 25…'), ('تمرين', 'ص 47', 'اكتب كل كسر في صورة <mark>عشرية</mark>…')]
    mark = f'<mark style="background: {T["sun"]}; color: inherit; border-radius: 4px; padding: 0 2px">'
    rows = ''.join(
        f'<button style="display: flex; flex-direction: column; gap: 6px; border: 0; border-radius: 20px; background: {T["surface"]}; box-shadow: {T["ring"] if not T["dark"] else "0 0 0 1px " + T["edge"]}; padding: 12px 14px; text-align: start; font-family: inherit; color: {T["text"]}">'
        f'<span style="display: flex; gap: 6px"><span style="padding: 2px 10px; border-radius: 999px; background: {T["sand"][0]}; color: {T["sand"][1]}; font-size: 13px; font-weight: 600">{k}</span>'
        f'<span style="padding: 2px 10px; border-radius: 999px; background: {T["seaTint"]}; color: {T["seaInk"]}; font-size: 13px; font-weight: 600">{p}</span></span>'
        f'<span style="font-size: 15px; line-height: 24px">{x.replace("<mark>", mark)}</span></button>' for k, p, x in hits)
    area = (head2(T, 'ابحث في كتبي') + f'<div style="height: 340px; overflow: hidden; display: flex; flex-direction: column; gap: 8px; padding-top: 2px">{rows}</div>{sw}')
    return sheet2(T, area, text='عشري').replace(bar2(T, 'chats'), '')

def notes(T):
    art = (f'<svg aria-hidden="true" width="120" height="104" viewBox="0 0 120 104"><rect x="22" y="14" width="64" height="82" rx="12" fill="{T["coral"]}" transform="rotate(-6 54 55)"></rect>'
           f'<rect x="34" y="8" width="64" height="82" rx="12" fill="#FFFFFF" stroke="{T["edge"]}" stroke-width="2" transform="rotate(5 66 49)"></rect>'
           f'<path d="M48 32h32M48 46h32M48 60h20" stroke="{T["coral"]}" stroke-width="5" stroke-linecap="round" transform="rotate(5 66 49)"></path></svg>')
    area = (head2(T, 'ملاحظاتي') + f'<div style="height: 330px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; text-align: center">{art}'
            f'<span style="font-size: 20px; font-weight: 600">قريباً</span><span style="font-size: 15px; color: {T["muted"]}; max-width: 260px">ستكتب هنا ما تريد أن تتذكّره من كتبك</span></div>')
    return sheet2(T, area).replace(bar2(T, 'chats'), '')

def doc2(title, body, dark):
    return doc(title, body, dark).replace('&amp;family=Noto+Naskh+Arabic', '&amp;family=Noto+Naskh+Arabic')

BOARDS = [('SailorPanelChat', conversation, LIGHT, 'a conversation: an answer\'s steps in one bubble (a section each, a board floating at its end), the word said lit (light)'),
          ('SailorPanelChatNight', conversation, NIGHT, 'a conversation (dark = night)'),
          ('SailorPanelAsk', asking, LIGHT, 'the companion asks: options as big tinted tiles in a bubble over the AI icon, as the standard theme (light)'),
          ('SailorPanelAskNight', asking, NIGHT, 'the companion asks (dark = night)'),
          ('SailorPanelConvs', convs, LIGHT, 'the conversations list: by day, white cards with hairline rows, the open one on the sea\'s tint (light)'),
          ('SailorPanelConvsNight', convs, NIGHT, 'the conversations list (dark = night)'),
          ('SailorPanelFiles', files, LIGHT, 'a conversation\'s attachments tab: its images three across as tilted white-edged stickers (light)'),
          ('SailorPanelFilesNight', files, NIGHT, 'the attachments tab (dark = night)'),
          ('SailorPanelFilesEmpty', files_empty, LIGHT, 'the attachments tab, none yet'),
          ('SailorPanelNew', new_chat, LIGHT, 'a new conversation: the companion greets (starter chips an idea)'),
          ('SailorPanelListen', listening, LIGHT, 'the mic on (hands-free): the coral mic lit with rings, the field says it listens; a tap turns it off'),
          ('SailorPanelSearch', search, LIGHT, 'search: the place switch, results with their kind and page, the words lit'),
          ('SailorPanelNotes', notes, LIGHT, 'notes: coming soon')]
c = json.load(open(f'{P}/canvas.json'))
X0 = 12350
Y = max(b['y'] + b['h'] for k, b in c['boards'].items() if b.get('page') == 'kids' and not k.startswith('SailorPanel') and not k.startswith('SailorDocked')) + 400
for i, (name, make, T, title) in enumerate(BOARDS):
    open(f'{P}/{name}.dc.html', 'w').write(doc2('البحّار – اللوحة', make(T), T['dark']))
    if name + '.dc.html' not in c['boards']: c['order'].append(name + '.dc.html')
    c['boards'][name + '.dc.html'] = {"x": X0 + i * 470, "y": Y, "w": 390, "h": 844, "title": 'Sailor · panel suggestion: ' + title, "radius": 28, "page": "kids"}
c['notes']['sailorPanel2'] = {'kind': 'title1', 'maxW': 860, 'page': 'kids', 'text': 'Sailor · companion panel suggestions', 'w': 420, 'x': X0, 'y': Y - 250}
if 'sailorPanel2' not in c['noteOrder']: c['noteOrder'].append('sailorPanel2')
# The full-screen viewer board is replaced by the docked image sheet (gen_sailor_docked.py; the user, 2026-11-16).
c['boards'].pop('SailorPanelViewer.dc.html', None)
c['order'] = [o for o in c['order'] if o != 'SailorPanelViewer.dc.html']
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok', Y)
