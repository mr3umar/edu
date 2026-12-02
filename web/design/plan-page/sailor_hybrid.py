"""Plan page in Sailor, the hybrid trial (the user, 2026-11-28: the coded 2D art read as AI slop; the 3D map's art is
good but a live 3D page is overkill): the voyage is a still picture rendered from the app's real 3D islands (core's
sailorMap3d, by render3d/run.mjs: five islands down a portrait sea, their gems showing what's learned), and the page's
2D layer sits over it: a white tag per stop beside its island (its mark, name, stars, what's left), the route across
the sea between the islands (solid white sailed, dots ahead), then the current stop's quests and the finish below.
Day only. Mock only.  Usage: python3 sailor_hybrid.py <out-dir> <picture url>"""
import os, sys, json, math
OUT, PIC = sys.argv[1], sys.argv[2]
_here = os.path.dirname(os.path.abspath(__file__))
_k = open(os.path.join(_here, 'sailor_stations.py'), encoding='utf-8').read()
_k = _k[:_k.index('\ndef board():')].replace("os.path.dirname(os.path.abspath(__file__))", repr(_here))
sys.argv = [sys.argv[0], OUT]
exec(_k)

V = json.load(open(os.path.join(_here, 'render3d', 'voyage.json'), encoding='utf-8'))
PW, PH = 390, 1350                      # the picture on the page (rendered at 2×)
PTS = [(x / 2, y / 2) for x, y in V['screen']]
REACH = 86                              # from an island's middle to where the route leaves its shore


def route_svg():
    s = ''
    sx, sy = PTS[0][0] + 10, 18         # the start, above the first island
    legs = [f'M{sx} {sy} C{sx} {sy + 40} {PTS[0][0]} {PTS[0][1] - REACH - 40} {PTS[0][0]} {PTS[0][1] - REACH}']
    for i in range(len(PTS) - 1):
        (x0, y0), (x1, y1) = PTS[i], PTS[i + 1]
        a, b = y0 + REACH, y1 - REACH
        legs.append(f'M{x0} {a} C{x0} {a + (b - a) * 0.6} {x1} {b - (b - a) * 0.6} {x1} {b}')
    xl, yl = PTS[-1]
    legs.append(f'M{xl} {yl + REACH} C{xl} {yl + REACH + 30} {PW / 2} {PH - 40} {PW / 2} {PH + 4}')
    walked = 3                          # start, 1→2, 2→3 sailed; the third is where the learner is
    for k, d in enumerate(legs):
        if k < walked:
            s += f'<path d="{d}" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.95"></path>'
        else:
            s += f'<path d="{d}" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 11" opacity="0.95"></path>'
    s += f'<circle cx="{sx}" cy="{sy}" r="9" fill="#FFFFFF"></circle><circle cx="{sx}" cy="{sy}" r="4" fill="{FLAG_C}"></circle>'
    return f'<svg aria-hidden="true" width="{PW}" height="{PH}" viewBox="0 0 {PW} {PH}" style="position: absolute; inset: 0"><defs><filter id="sh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#0D3346" flood-opacity="0.35"></feDropShadow></filter></defs><g filter="url(#sh)">{s}</g></svg>'


def mark(kind, i):
    if kind == 'done':
        return f'<span aria-hidden="true" style="width: 30px; height: 30px; border-radius: 15px; background: {SEA}; color: #FFFFFF; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(CHECK, 16, 3)}</span>'
    if kind == 'now':
        return f'<span aria-hidden="true" style="width: 30px; height: 30px; border-radius: 15px; background: #FFFFFF; box-shadow: 0 0 0 1px {c["s3"]}, {c["sticker"]}; display: flex; align-items: center; justify-content: center; flex-shrink: 0"><span style="width: 14px; height: 14px; border-radius: 7px; background: {PIN}"></span></span>'
    return f'<span aria-hidden="true" style="width: 30px; height: 30px; border-radius: 15px; background: {c["s2"]}; color: {c["muted"]}; font-family: {T}; font-size: 15px; font-weight: 600; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{i + 1}</span>'


def tag(i):
    name, n, l, done, tasks = STOPS[i]
    kind = KIND[i]
    x, y = PTS[i]
    on_left = x > PW / 2                 # the island on the right: its tag on the left, over the sea
    w = 170
    pos = f'left: 14px' if on_left else f'right: 14px'
    if kind == 'done':
        line = f'رسوت {done}'
    elif kind == 'now':
        line = f'{l} من {n} معلومة'
    else:
        line = f'{n} معلومات'
    ring = f'box-shadow: 0 0 0 3px {PIN}, {c["sticker"]};' if False else f'box-shadow: 0 0 0 1px rgba(13,51,70,0.08), {c["sticker"]};'
    return f'''<button style="position: absolute; top: {y - 44}px; {pos}; width: {w}px; box-sizing: border-box; border: 0; text-align: start; background: #FFFFFF; border-radius: 18px; {ring} padding: 10px 12px; display: flex; flex-direction: column; gap: 6px; font-family: {B}; color: {c['ink']}">
      <span style="display: flex; align-items: center; gap: 8px">{mark(kind, i)}<span style="flex: 1; min-width: 0; font-size: 15px; font-weight: 600; line-height: 1.3">{name}</span></span>
      <span style="display: flex; align-items: center; justify-content: space-between; gap: 6px"><span style="font-size: 13px; color: {c['muted']}; white-space: nowrap">{line}</span>{stars_row(STARS[i], 16)}</span></button>'''


def voyage3():
    hud = f'''<span style="position: absolute; top: 12px; left: 14px; display: inline-flex; align-items: center; gap: 6px; height: 40px; padding: 0 14px 0 10px; border-radius: 20px; background: #FFFFFF; box-shadow: {c['sticker']}; font-family: {T}; font-size: 17px; font-weight: 600; color: {c['ink']}">{sicon('star', 24)}{GOT}<span style="color: {c['faint']}; font-size: 15px"> / {ALL}</span></span>'''
    tags = ''.join(tag(i) for i in range(len(STOPS)))
    return f'''<div role="img" aria-label="رحلتك: 5 جزر، رسوت في اثنتين، وأنت في الطريق إلى الثالثة" style="position: relative; width: {PW}px; height: {PH}px; margin: 8px -16px 0; border-radius: 32px 32px 0 0; overflow: hidden; background: #218CD1">
      <img src="{PIC}" alt="" style="position: absolute; inset: 0; width: {PW}px; height: {PH}px; display: block">
      {route_svg()}{tags}{hud}</div>'''


def below():
    name, n, l, _, tasks = STOPS[2]
    quest = box(c, f'''
      <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 10px">
        <span style="display: flex; flex-direction: column; gap: 4px"><span style="align-self: flex-start">{chip_("المحطة التالية", c['sea_t'], c['sea_i'])}</span><span style="font-family: {T}; font-size: 20px; font-weight: 600">{name}</span></span>
        {stars_row(STARS[2], 24)}
      </div>
      <div style="display: flex; align-items: center; gap: 8px"><span style="flex: 1; display: block; height: 8px; border-radius: 4px; background: {c['track']}; overflow: hidden"><span style="display: block; width: {100*l/n:.0f}%; height: 100%; border-radius: 4px; background: {c['prog']}"></span></span><span style="font-size: 13px; color: {c['muted']}">{l} من {n} معلومة</span></div>
      {quest_rows2(tasks)}''', pad='16px', gap=10)
    finish = box(c, f'''
      <div style="display: flex; align-items: center; gap: 14px">
        <span aria-hidden="true" style="width: 60px; height: 60px; border-radius: 20px; background: {c['sand_t']}; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{sicon('chest', 42)}</span>
        <span style="flex: 1; display: flex; flex-direction: column; gap: 2px"><span style="font-family: {T}; font-size: 17px; font-weight: 600">كنز الرحلة</span><span style="font-size: 13px; color: {c['muted']}">في خط النهاية، 19 ديسمبر · يُفتح بـ{CHEST_AT} نجمة</span></span>
      </div>
      <div style="display: flex; align-items: center; gap: 10px"><span style="flex: 1; display: block; height: 10px; border-radius: 5px; background: {c['sand_t']}; overflow: hidden"><span style="display: block; width: {100*GOT/CHEST_AT:.0f}%; height: 100%; border-radius: 5px; background: #FFC93D"></span></span><span style="display: flex; align-items: center; gap: 4px; font-family: {T}; font-size: 15px; font-weight: 600; color: {c['sand_i']}">{sicon('star', 20)}{GOT}/{CHEST_AT}</span></div>''', pad='16px', gap=12)
    return f'<div style="position: relative; margin: -28px 0 0; display: flex; flex-direction: column; gap: 12px">{quest}{finish}</div>'


def board():
    head_ = f'''<div style="display: flex; align-items: center; justify-content: space-between; height: 48px">{round_b(c, "رجوع", BACK)}{round_b(c, "خيارات", DOTS)}</div>
      <div style="display: flex; flex-direction: column; gap: 8px; padding: 4px 2px">
        <div style="display: flex; gap: 6px">{chip_("الرياضيات", c['sea_t'], c['sea_i'])}{chip_("في الموعد", c['goal_t'], c['goal_i'])}</div>
        <h1 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 28px; line-height: 1.3">{PLAN}</h1>
        <span style="font-size: 15px; color: {c['muted']}; display: flex; align-items: center; gap: 6px">{icon(CAL, 16, 2)}تنتهي في 19 ديسمبر · {DONE_STOPS} من {len(STOPS)} محطات · {LEARNED} من {TOTAL} معلومة</span>
      </div>
      <div style="display: flex; gap: 8px; padding-top: 4px">{main_btn(c, "تابع: النسبة المئوية").replace('<button style="', '<button style="flex: 1; ')}{soft_btn(c, "اقرأ", c['sea_t'], c['sea_i'])}</div>'''
    body = f'''{head_}
      <div style="display: flex; align-items: baseline; justify-content: space-between; padding: 18px 2px 0"><h2 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 20px">رحلتك</h2><span style="font-size: 13px; color: {c['faint']}">بأي ترتيب تشاء</span></div>
      {voyage3()}{below()}'''
    return sp(c, 'البحّار · رحلة من الجزر', 2330, body)


open(os.path.join(OUT, 'PlanPageASailorHybrid.dc.html'), 'w', encoding='utf-8').write(board())
print('wrote PlanPageASailorHybrid')
