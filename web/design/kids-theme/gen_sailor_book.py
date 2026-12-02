"""Sailor · the book page (light, and dark = night), on the current functionality (docs/book-details.md):
header card (cover, title, learned panel, Practise / New plan / Open), the book's plans (option 3 cards),
its practice (carry-on card, last practice + see all), its contents (sections with learned and pages).
Contents: the sections as stops on a route (idea 2, the user's pick 2026-11-16; the list, idea 1, is contents()).
Usage: python3 gen_sailor_book.py <canvas root>"""
import sys, re, math, json
here = __file__.rsplit('/', 1)[0]; sys.path.insert(0, here)
from night_art import nightify, night
ROOT = sys.argv[1]; P = f'{ROOT}/project'

# The plan picture (the same as gen_plan_light's, which the app draws).
src = open(f'{here}/gen_plan_light.py').read()
exec(src[src.index('import sys'):src.index('def card1')].replace('ROOT = sys.argv[1]; P = f\'{ROOT}/project\'', ''))

LIGHT = dict(bg='#F3F4F8', sky='#DDF1FB', surface='#FFFFFF', s2='#F1F2F6', s3='#ECEEF3', ring='0 0 0 1px #E6E8EF', text='#12141C', muted='#5B6072', faint='#8A90A2',
             hair='#ECEEF3', primary='#263048', onPrimary='#FFFFFF', sea=('#E3F4FC', '#0D3346'), sand=('#FFF3DC', '#5A3A12'), violet=('#EEEAFF', '#2E1A78'),
             progress='#5CC3EE', float='0 6px 14px -8px rgba(20,60,90,0.45)', levels=['#2E9BDA', '#5CC3EE', '#B5E8FA', '#E6E8EF'],
             chip=('#E2F6F3', '#0F766E'), gem='#7C5CF0', deckRing='#B5E8FA', dark=False)
NIGHTT = dict(bg='#0D1426', sky='#132449', surface='#16203A', s2='#1E2A48', s3='#24325A', ring='0 0 0 1px transparent', text='#EEF1FA', muted='#A9B6D6', faint='#7F8BAA',
              hair='#24325A', primary='#C9D3EA', onPrimary='#0D1426', sea=('#163A55', '#BDE6FA'), sand=('#3A3020', '#F6D9A6'), violet=('#2A2552', '#D6CCFF'),
              progress='#2E9BDA', float='0 6px 14px -8px rgba(0,0,0,0.6)', levels=['#7FD3F5', '#2E9BDA', '#245A86', '#24325A'],
              chip=('#173A3A', '#6FD6C9'), gem='#A996FF', deckRing='#2C3D66', dark=True)
LEVELS = [('متقن', 30), ('متوسط', 18), ('مبتدئ', 22), ('لم يبدأ', 50)]

def gem(T, size=14, fill=1.0):
    # The learned icon, filled as far as the part is learned (an empty one: its outline).
    c = T['gem']
    if fill <= 0: return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="none" stroke="{T["faint"]}" stroke-width="2" stroke-linejoin="round"></path></svg>'
    return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="{c}" opacity="{0.45 + 0.55 * fill:.2f}"></path><path d="M2 9h20M9 3l3 18 3-18" stroke="#FFFFFF" stroke-width="1.2" fill="none" opacity="0.55"></path></svg>'

def icon(path, size=18, sw=2.1):
    return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{path}</svg>'
BOOK = '<path d="M2 4.5h6.5a3.5 3.5 0 0 1 3.5 3.5v12a2.5 2.5 0 0 0-2.5-2.5H2z"></path><path d="M22 4.5h-6.5A3.5 3.5 0 0 0 12 8v12a2.5 2.5 0 0 1 2.5-2.5H22z"></path>'
HELP = '<circle cx="12" cy="12" r="9.5"></circle><path d="M9.2 9.2a2.9 2.9 0 0 1 5.6 1c0 1.9-2.8 2.6-2.8 2.6"></path><path d="M12 17h.01"></path>'
FLAG = '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path><path d="M4 22v-7"></path>'
CHEV_L = '<path d="m15 6-6 6 6 6"></path>'
CHEV_D = '<path d="m6 9 6 6 6-6"></path>'
BACK = '<path d="m9 6 6 6-6 6"></path>'   # (right to left: back points right)
MORE = '<circle cx="5" cy="12" r="1.4" fill="currentColor"></circle><circle cx="12" cy="12" r="1.4" fill="currentColor"></circle><circle cx="19" cy="12" r="1.4" fill="currentColor"></circle>'

SAILOR = open('/workspace/apps/web/src/components/sailor/SailorIcon.tsx').read()
SICON = {k: v for k, v in re.findall(r"\s(\w+): '([^']*)',", SAILOR)}
def sicon(name, size, T):
    art = SICON[name]
    if T['dark']: art = nightify(art, 0.3)
    return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 32 32">{art}</svg>'

WAVE = re.search(r"SAILOR_WAVE_EDGE = '([^']*)'", open('/workspace/apps/web/src/components/h/home/Library.tsx').read()).group(1)

def cover_picture(T):
    # A stand-in for the book's own picture (its thumbnail): a sky, hills, a sun.
    s = ('<svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 100 80" preserveAspectRatio="xMidYMid slice"><rect width="100" height="80" fill="#BDE7F7"></rect>'
         '<circle cx="72" cy="24" r="11" fill="#FFD27A"></circle><path d="M0 58 Q24 38 50 54 T100 50 V80 H0z" fill="#9DDB78"></path><path d="M0 66 Q30 54 60 66 T100 64 V80 H0z" fill="#7ACB5A"></path>'
         '<rect x="22" y="44" width="16" height="14" rx="2" fill="#F07A5A"></rect><path d="M20 45 L30 36 L40 45z" fill="#C95C42"></path></svg>')
    return nightify(s, 0.42) if T['dark'] else s

def cover(T, w=104):
    c = '#5CC3EE'
    bg = night(c, 0.52, lights=False) if T['dark'] else c
    title_ink = '#FFFFFF' if T['dark'] else '#12141C'
    return (f'<span style="position: relative; flex: 0 0 {w}px; aspect-ratio: 3 / 4; border-radius: 16px; border: 3px solid {T["surface"]}; background: {bg}; overflow: hidden; box-sizing: border-box; transform: rotate(-3deg); box-shadow: {T["float"]}; display: flex; align-items: flex-end; padding: 8px">'
            f'<span style="position: absolute; left: 0; right: 0; top: 0; height: 54%; clip-path: {WAVE}">{cover_picture(T)}</span>'
            f'<span style="position: relative; font-size: 13px; font-weight: 600; line-height: 16px; color: {title_ink}">الرياضيات</span></span>')

def header(T):
    btn = lambda body, label: (f'<button aria-label="{label}" style="width: 44px; height: 44px; border-radius: 999px; border: 0; background: {T["surface"]}; color: {T["text"]}; box-shadow: {T["ring"]}; display: inline-flex; align-items: center; justify-content: center">{body}</button>')
    return (f'<div style="display: flex; align-items: center; justify-content: space-between; padding: 12px 16px 4px">{btn(icon(BACK, 20, 2.2), "رجوع")}{btn(icon(MORE, 20), "خيارات الكتاب")}</div>')

def learned_panel(T):
    total = sum(n for _, n in LEVELS); learned = LEVELS[0][1] + LEVELS[1][1]
    bar = ''.join(f'<span style="flex: {n}; background: {c}; border-radius: 999px"></span>' for (_, n), c in zip(LEVELS, T['levels']))
    legend = ''.join(f'<span style="display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: {T["muted"]}"><span style="width: 10px; height: 10px; border-radius: 4px; background: {c}"></span>{name} <b style="font-weight: 600; color: {T["text"]}">{n}</b></span>'
                     for (name, n), c in zip(LEVELS, T['levels']))
    return (f'<div style="display: flex; flex-direction: column; gap: 10px; border-radius: 20px; background: {T["sea"][0]}; padding: 14px 14px 12px">'
            f'<div style="display: flex; align-items: center; justify-content: space-between; gap: 8px">'
            f'<span style="display: flex; align-items: center; gap: 8px">{gem(T, 24)}<span style="font-size: 28px; font-weight: 600; line-height: 1">{learned}</span><span style="font-size: 13px; color: {T["muted"]}">تعلّمتها من {total}</span></span>'
            f'<a href="#" style="min-height: 44px; display: inline-flex; align-items: center; gap: 2px; font-size: 15px; font-weight: 600; color: {T["sea"][1]}; text-decoration: none">كل المعلومات{icon(CHEV_L, 16, 2.4)}</a></div>'
            f'<span aria-hidden="true" style="display: flex; gap: 3px; height: 12px">{bar}</span>'
            f'<span aria-hidden="true" style="display: flex; flex-wrap: wrap; gap: 6px 14px">{legend}</span></div>')

def actions(T):
    tonal = lambda pair, ic, label: (f'<a href="#" style="flex: 1; min-width: 0; height: 52px; border-radius: 18px; background: {pair[0]}; color: {pair[1]}; display: inline-flex; align-items: center; justify-content: center; gap: 6px; font-size: 15px; font-weight: 600; text-decoration: none">{icon(ic, 18)}{label}</a>')
    return (f'<div style="display: flex; gap: 8px">{tonal(T["sea"], HELP, "تدرّب")}{tonal(T["sand"], FLAG, "خطة جديدة")}'
            f'<a href="#" style="flex: 1.15; min-width: 0; height: 52px; border-radius: 18px; background: {T["primary"]}; color: {T["onPrimary"]}; display: inline-flex; align-items: center; justify-content: center; gap: 6px; font-size: 15px; font-weight: 600; text-decoration: none">{icon(BOOK, 18)}افتح الكتاب</a></div>')

def hero(T):
    return (f'<section style="position: relative; display: flex; flex-direction: column; gap: 14px; border-radius: 28px; background: {T["surface"]}; padding: 16px; box-shadow: {T["ring"]}">'
            f'<div style="display: flex; gap: 16px; align-items: flex-start">{cover(T)}'
            f'<div style="display: flex; flex-direction: column; gap: 4px; padding-top: 6px; min-width: 0"><h1 style="margin: 0; font-size: 22px; font-weight: 600; line-height: 1.35">الرياضيات · الصف الخامس</h1>'
            f'<span style="font-size: 15px; color: {T["muted"]}">الفصل الدراسي الأول</span><span style="font-size: 13px; color: {T["faint"]}">96 صفحة</span></div></div>'
            f'{learned_panel(T)}{actions(T)}</section>')

def section_head(T, title, line=None):
    sub = f'<span style="font-size: 13px; color: {T["muted"]}">{line}</span>' if line else ''
    return f'<div style="display: flex; flex-direction: column; gap: 2px; margin-top: 10px; padding: 0 4px"><h2 style="margin: 0; font-size: 20px; font-weight: 600">{title}</h2>{sub}</div>'

def plan_card(T):
    pic = picture('forest', 4, 358, 150, True, 0.45)
    if T['dark']: pic = re.sub(r'#[0-9A-Fa-f]{6}\b', lambda m: night(m.group(0), 0.32), pic)
    halo = ('text-shadow: 0 0 6px rgba(13,26,51,0.85), 0 0 2px rgba(13,26,51,0.85)' if T['dark'] else 'text-shadow: 0 0 6px rgba(255,255,255,0.9), 0 0 2px rgba(255,255,255,0.9)')
    ink, ink2 = ('#EEF1FA', '#C9D3EA') if T['dark'] else ('#12141C', '#3B4256')
    shadow = '0 0 0 1px #24325A' if T['dark'] else T['float']
    return (f'<a href="#" aria-label="خطة الصفحات 12–40: 18 من 40، بقيت 6 أيام، على المسار" style="position: relative; display: block; height: 150px; border-radius: 24px; overflow: hidden; text-decoration: none; box-shadow: {shadow}">{pic}'
            f'<span style="position: absolute; top: 12px; inset-inline: 16px; display: flex; flex-direction: column; gap: 4px">'
            f'<span style="display: flex; align-items: center; gap: 8px"><span style="font-size: 17px; font-weight: 600; color: {ink}; {halo}">الصفحات 12–40</span>'
            f'<span style="flex: none; font-size: 13px; font-weight: 600; color: {T["chip"][1]}; background: {T["chip"][0]}; padding: 2px 8px; border-radius: 999px">على المسار</span></span>'
            f'<span style="display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 500; color: {ink2}; {halo}">{gem(T, 14)} 18 من 40 · بقيت 6 أيام</span></span></a>')

def practice(T):
    carry = (f'<a href="#" style="display: flex; align-items: center; gap: 12px; border-radius: 24px; padding: 12px; background: {T["surface"]}; text-decoration: none; color: {T["text"]}; box-shadow: {T["ring"]}">'
             f'<span style="flex: 0 0 52px; height: 52px; border-radius: 16px; background: {T["sea"][0]}; display: flex; align-items: center; justify-content: center">{sicon("quiz", 28, T)}</span>'
             f'<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px"><span style="display: flex; justify-content: space-between; gap: 8px"><span style="font-size: 15px; font-weight: 600">أسئلة · الكسور</span><span style="font-size: 13px; color: {T["muted"]}">6 من 10</span></span>'
             f'<span aria-hidden="true" style="height: 8px; border-radius: 999px; background: {T["s3"]}; overflow: hidden"><span style="display: block; width: 60%; height: 8px; border-radius: 999px; background: {T["progress"]}"></span></span></span>'
             f'<span style="flex: 0 0 auto; height: 40px; padding: 0 14px; border-radius: 16px; background: {T["primary"]}; color: {T["onPrimary"]}; display: inline-flex; align-items: center; font-size: 15px; font-weight: 600">أكمل</span></a>')
    group = (f'<div style="border-radius: 18px; background: {T["surface"]}; box-shadow: {T["ring"]}; padding: 0 16px">'
             f'<a href="#" style="display: flex; align-items: center; gap: 10px; padding: 10px 0; text-decoration: none; color: {T["text"]}; border-bottom: 1px solid {T["hair"]}">'
             f'<span style="flex: 0 0 36px; height: 36px; border-radius: 12px; background: {T["sand"][0]}; display: flex; align-items: center; justify-content: center">{sicon("cards", 24, T)}</span>'
             f'<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 15px; font-weight: 600">آخر تمرين · الهندسة</span><span style="font-size: 13px; color: {T["muted"]}">أمس · 8 من 10 صحيحة</span></span>'
             f'<span style="display: inline-flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 600; color: {T["violet"][1]}">{gem(T, 14)}+3</span><span style="color: {T["muted"]}; display: inline-flex">{icon(CHEV_L, 18, 2.2)}</span></a>'
             f'<a href="#" style="min-height: 48px; display: flex; align-items: center; justify-content: space-between; text-decoration: none; color: {T["text"]}"><span style="font-size: 15px; font-weight: 600">عرض كل التمارين</span><span style="color: {T["muted"]}; display: inline-flex">{icon(CHEV_L, 18, 2.2)}</span></a></div>')
    return carry + group

SECTIONS = [('الأعداد والعمليات', 18, 30, 'ص 1–24', [('القيمة المنزلية', 'ص 2–9'), ('الجمع والطرح', 'ص 10–24')], True),
            ('الكسور', 12, 28, 'ص 25–48', [('الكسور المتكافئة', 'ص 26–35'), ('مقارنة الكسور', 'ص 36–48')], False),
            ('الهندسة', 18, 32, 'ص 49–70', [], None),
            ('القياس', 0, 30, 'ص 71–96', [], None)]

def page_pill(T, label, small=False):
    h, fs, ic = (32, 13, 14) if small else (36, 13, 16)
    return (f'<a href="#" aria-label="افتح في الكتاب، {label}" style="flex: none; height: {h}px; padding: 0 {10 if small else 12}px; border-radius: 999px; background: {T["sea"][0]}; color: {T["sea"][1]}; display: inline-flex; align-items: center; gap: 6px; font-size: {fs}px; font-weight: 600; text-decoration: none">{icon(BOOK, ic, 2.1)}{label}</a>')

def contents(T):
    rows = []
    SEP = f' border-top: 1px solid {T["hair"]};'
    for i, (name, l, t, pages, kids, open_) in enumerate(SECTIONS):
        chev = (f'<span style="display: inline-flex; color: {T["muted"]}; transform: rotate({180 if open_ else 0}deg)">{icon(CHEV_D, 18, 2.25)}</span>' if open_ is not None else '<span style="width: 18px"></span>')
        count = (f'<span style="display: inline-flex; align-items: center; gap: 4px; font-size: 13px"><b style="font-weight: 600">{l}</b><span style="color: {T["faint"]}">/{t}</span>{gem(T, 16, l / t)}</span>')
        head = (f'<div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 44px">'
                f'<span style="display: flex; align-items: center; gap: 8px; min-width: 0; font-size: 16px">{chev}{name}</span>'
                f'<span style="display: flex; align-items: center; gap: 10px">{count}{page_pill(T, pages)}</span></div>')
        sub = ''
        if kids and open_:
            sub = (f'<ul style="list-style: none; margin: 0; padding: 4px 26px 0 0">' + ''.join(
                f'<li style="display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 6px 0;{SEP if j else ""}"><span style="font-size: 15px; color: {T["muted"]}">{k}</span>{page_pill(T, p, True)}</li>'
                for j, (k, p) in enumerate(kids)) + '</ul>')
        rows.append(f'<div style="padding: 8px 0;{SEP if i else ""}">{head}{sub}</div>')
    return f'<div style="border-radius: 24px; background: {T["surface"]}; box-shadow: {T["ring"]}; padding: 2px 16px">{"".join(rows)}</div>'

def route_contents(T):
    # Idea B: the sections as stops on the book's route, a stop filled as its part is learned.
    out = []
    n = len(SECTIONS)
    for i, (name, l, t, pages, kids, _) in enumerate(SECTIONS):
        f = l / t
        done = f >= 1
        dot = (f'<span style="position: relative; z-index: 1; flex: 0 0 34px; height: 34px; border-radius: 999px; border: 3px solid {T["surface"]}; box-sizing: border-box; '
               f'background: conic-gradient({T["levels"][0]} {f * 360:.0f}deg, {T["s3"]} 0); box-shadow: {T["float"]}; display: flex; align-items: center; justify-content: center">'
               f'<span style="width: 20px; height: 20px; border-radius: 999px; background: {T["surface"]}; font-size: 12px; font-weight: 700; display: flex; align-items: center; justify-content: center; color: {T["text"]}">{i + 1}</span></span>')
        line = (f'<span aria-hidden="true" style="position: absolute; top: 34px; bottom: -14px; right: 16px; border-right: 3px dotted {T["levels"][2]}"></span>' if i < n - 1 else '')
        kids_txt = f'<span style="font-size: 13px; color: {T["muted"]}">{" · ".join(k for k, _ in kids)}</span>' if kids else ''
        out.append(f'<div style="position: relative; display: flex; gap: 12px; align-items: flex-start; padding: 10px 0">{line}{dot}'
                   f'<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; padding-top: 4px"><span style="font-size: 16px">{name}</span>{kids_txt}'
                   f'<span style="display: inline-flex; align-items: center; gap: 4px; font-size: 13px; color: {T["muted"]}">{gem(T, 14, f)} {l} من {t}</span></span>{page_pill(T, pages)}</div>')
    return f'<div style="border-radius: 24px; background: {T["surface"]}; box-shadow: {T["ring"]}; padding: 6px 16px">{"".join(out)}</div>'

def note(T, title, line):
    return (f'<div style="margin-top: 18px; padding: 14px 16px; border-radius: 20px; border: 2px dashed {T["faint"]}; display: flex; flex-direction: column; gap: 4px">'
            f'<span style="font-size: 15px; font-weight: 600">{title}</span><span style="font-size: 13px; color: {T["muted"]}">{line}</span></div>')

def deck(T):
    sun = (f'<svg aria-hidden="true" width="64" height="64" viewBox="0 0 64 64"><defs><radialGradient id="s{int(T["dark"])}" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="{"#F4F7FF" if T["dark"] else "#FFE08A"}"></stop><stop offset="1" stop-color="{"#C9D3EA" if T["dark"] else "#F2BE45"}"></stop></radialGradient></defs>'
           f'<circle cx="32" cy="32" r="26" fill="url(#s{int(T["dark"])})"></circle><circle cx="24" cy="30" r="2.6" fill="{"#2B3A5E" if T["dark"] else "#7A4A12"}"></circle><circle cx="40" cy="30" r="2.6" fill="{"#2B3A5E" if T["dark"] else "#7A4A12"}"></circle>'
           f'<path d="M25 39 Q32 44 39 39" stroke="{"#2B3A5E" if T["dark"] else "#8C5A14"}" stroke-width="2.6" fill="none" stroke-linecap="round"></path></svg>')
    notes, search = ('#C95C42', '#2589C7') if T['dark'] else ('#F07A5A', '#2E9BDA')
    side = lambda bg, art, label: (f'<span style="display: flex; flex-direction: column; align-items: center; gap: 3px"><button aria-label="{label}" style="width: 50px; height: 50px; border: 3px solid {T["surface"]}; padding: 0; display: flex; align-items: center; justify-content: center; border-radius: 999px; background: {bg}; box-shadow: {T["float"]}">{art}</button><span style="font-size: 13px; font-weight: 600; color: {T["muted"]}">{label}</span></span>')
    return (f'<span aria-hidden="true" style="position: absolute; left: 0; right: 0; bottom: 0; height: 132px; background: linear-gradient(180deg, {T["bg"]}00 0%, {T["bg"]}EB 55%, {T["bg"]} 100%); pointer-events: none"></span>'
            f'<nav aria-label="رفيقك" style="position: absolute; bottom: 16px; left: calc(50% - 126px); box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; width: 252px; height: 88px; padding: 0 14px; border-radius: 32px; background: {T["surface"]}; box-shadow: 0 0 0 1.5px {T["deckRing"]}, 0 16px 32px -14px rgba(20,60,90,0.45)">'
            + side(notes, f'<svg aria-hidden="true" width="30" height="30" viewBox="0 0 32 32"><rect x="8" y="5" width="16" height="22" rx="3.5" fill="#FFFFFF"></rect><path d="M12.5 11h7M12.5 15.5h7M12.5 20h4.5" stroke="{notes}" stroke-width="2.2" stroke-linecap="round"></path></svg>', 'ملاحظاتي')
            + f'<button aria-label="تحدّث مع رفيقك" style="width: 64px; height: 64px; border: 0; padding: 0; background: transparent; display: inline-flex; border-radius: 999px; filter: drop-shadow(0 0 14px {"rgba(201,211,234,0.45)" if T["dark"] else "rgba(255,214,110,0.55)"})">{sun}</button>'
            + side(search, '<svg aria-hidden="true" width="30" height="30" viewBox="0 0 32 32"><circle cx="14" cy="14" r="7.5" stroke="#FFFFFF" stroke-width="3.6" fill="none"></circle><path d="M19.6 19.6 L25.5 25.5" stroke="#FFFFFF" stroke-width="4.4" stroke-linecap="round"></path></svg>', 'ابحث')
            + '</nav>')

def page(T, H, extra=''):
    body = (f'{header(T)}<div style="display: flex; flex-direction: column; gap: 12px; padding: 4px 16px 0">{hero(T)}'
            f'{section_head(T, "خططي", "خطط هذا الكتاب")}{plan_card(T)}'
            f'{section_head(T, "تماريني", "أجب عن أسئلة أو راجع ببطاقات من هذا الكتاب")}{practice(T)}'
            f'{section_head(T, "المحتوى والمعلومات")}{route_contents(T)}{extra}</div>')
    return f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>البحّار – صفحة الكتاب{" ليلاً" if T["dark"] else ""}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;600;700&amp;display=swap">
<style>
body{{margin:0}}
</style>
</helmet>
<div dir="rtl" style="position: relative; width: 390px; min-height: {H}px; box-sizing: border-box; font-family: 'Readex Pro', system-ui, sans-serif; color: {T["text"]}; font-variant-numeric: tabular-nums; overflow: hidden; background: linear-gradient(180deg, {T["sky"]} 0, {T["bg"]} 260px); padding: 0 0 132px">
{body}
{deck(T)}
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

H_LIGHT, H_NIGHT = 1960, 1960
open(f'{P}/SailorBook.dc.html', 'w').write(page(LIGHT, H_LIGHT))
open(f'{P}/SailorBookNight.dc.html', 'w').write(page(NIGHTT, H_NIGHT))

c = json.load(open(f'{P}/canvas.json'))
X0 = 25828
new = ['SailorBook.dc.html', 'SailorBookNight.dc.html']
if new[0] not in c['boards']:
    for k, b in c['boards'].items():
        if b.get('page') == 'kids' and b['x'] >= X0 - 30: b['x'] += 940
    for k, nt in c['notes'].items():
        if nt.get('page') == 'kids' and nt['x'] >= X0 - 30: nt['x'] += 940
    c['order'] += new
c['boards'][new[0]] = {"x": X0, "y": 260, "w": 390, "h": H_LIGHT, "title": "Sailor · book page (light): header, plans, practice, contents as stops on a route (chosen)", "radius": 28, "page": "kids"}
c['boards'][new[1]] = {"x": X0 + 470, "y": 260, "w": 390, "h": H_NIGHT, "title": "Sailor · book page, dark = night", "radius": 28, "page": "kids"}
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok')
