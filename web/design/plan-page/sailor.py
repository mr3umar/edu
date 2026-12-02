"""Plan page concept A (milestone path) in Sailor, day and night. Mock only.
Usage: python3 sailor.py <out-dir>   (the plan data and line icons come from concepts.py)"""
import os, sys
OUT = sys.argv[1]
_here = os.path.dirname(os.path.abspath(__file__))
_c = open(os.path.join(_here, 'concepts.py'), encoding='utf-8').read()
_c = _c[:_c.index('BOARDS = [')].replace('OUT = sys.argv[1]', f'OUT = {OUT!r}')
exec(_c)

DAY = dict(bg='#F3F4F8', s1='#FFFFFF', s2='#F1F2F6', s3='#ECEEF3', ink='#12141C', muted='#5B6072', faint='#646A7E',
           hair='box-shadow: 0 0 0 1px #E6E8EF;', prim='#263048', prim_fg='#FFFFFF', prog='#5CC3EE', prog_deep='#2E9BDA',
           route='#B5E8FA', track='#E6E8EF', sky='#DDF1FB', sea_t='#E3F4FC', sea_i='#0D3346', sand_t='#FFF3DC', sand_i='#5A3A12',
           vio_t='#EEEAFF', vio_i='#2E1A78', star='#FFC93D', star_edge='#FFFFFF', star_off='#E6E8EF', sticker='0 6px 14px -8px rgba(20,60,90,0.45)',
           flag='#8E78FF', mound='#F4D58D', mound2='#7ACB5A', hull='#F07A5A', sail='#FFFFFF', goal_t='#DDF2C9', goal_i='#2F6B1F')
NIGHT = dict(bg='#0D1426', s1='#16203A', s2='#1E2A48', s3='#24325A', ink='#EEF1FA', muted='#A9B6D6', faint='#7F8DB0',
             hair='', prim='#C9D3EA', prim_fg='#0D1426', prog='#2E9BDA', prog_deep='#7FD3F5',
             route='#245A86', track='#24325A', sky='#132449', sea_t='#173352', sea_i='#C9E8F5', sand_t='#2E2A44', sand_i='#F2DCA5',
             vio_t='#262447', vio_i='#D9D1FF', star='#FFC93D', star_edge='#1A2A4F', star_off='#2C3D66', sticker='0 6px 14px -8px rgba(0,0,0,0.6)',
             flag='#B7A8FF', mound='#847C69', mound2='#4A734E', hull='#C95C42', sail='#EEF1FA', goal_t='#1F3A24', goal_i='#A6E08F')

STAR_P = 'M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z'


def sp(c, title, h, body):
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
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600&amp;family=IBM+Plex+Sans+Arabic:wght@400;500;600&amp;display=swap">
<style>
body{{margin:0}}
a{{color:#5B2BD0}}a:hover{{color:#4A1FB0}}
</style>
</helmet>
<div dir="rtl" style="width: {W}px; height: {h}px; box-sizing: border-box; position: relative; overflow: hidden; background: {c['bg']}; font-family: {B}; color: {c['ink']}; font-variant-numeric: tabular-nums">
<div aria-hidden="true" style="position: absolute; inset: 0 0 auto 0; height: 360px; background: linear-gradient(180deg, {c['sky']} 0%, {c['bg']} 100%)"></div>
<div style="position: relative; padding: 12px 16px 40px; display: flex; flex-direction: column; gap: 12px">
{body}
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{W},"height":{h}}}}}'>
class Component extends DCLogic {{
  renderVals() {{
    return {{}};
  }}
}}
</script>
</body>
</html>
'''


def star(c, size, on=True):
    fill = c['star'] if on else c['star_off']
    shadow = f'filter: drop-shadow({c["sticker"].replace(" -8px", "")});' if on else ''
    return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" style="flex-shrink: 0; {shadow}"><path d="{STAR_P}" fill="{fill}" stroke="{c["star_edge"] if on else "none"}" stroke-width="1.6" stroke-linejoin="round"></path><path d="M8.2 8.9l2.3-.4" stroke="#FFFFFF" stroke-opacity="{0.7 if on else 0}" stroke-width="1.6" stroke-linecap="round"></path></svg>'


def boat(c, size=30):
    # flat, two tones: a coral hull, a white sail; the pennant points to the leading side (right in Arabic)
    return f'''<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 32 32"><path d="M15 4v17" stroke="{c['ink']}" stroke-width="1.6" stroke-linecap="round"></path><path d="M15 6c5 3 8 8 8 13h-8z" fill="{c['sail']}" stroke="{c['route']}" stroke-width="1"></path><path d="M15 4h5l-1.6 1.6L20 7.2h-5z" fill="{c['flag']}"></path><path d="M5 21h22l-3.5 6.5h-15z" fill="{c['hull']}"></path></svg>'''


def flag_hill(c):
    return f'''<svg aria-hidden="true" width="64" height="56" viewBox="0 0 64 56"><ellipse cx="32" cy="50" rx="30" ry="7" fill="{c['route']}"></ellipse><path d="M6 50c6-14 16-20 26-20s20 6 26 20z" fill="{c['mound']}"></path><path d="M14 50c5-8 11-12 18-12s13 4 18 12z" fill="{c['mound2']}" opacity="0.9"></path><path d="M30 38V8" stroke="{c['ink']}" stroke-width="2" stroke-linecap="round"></path><path d="M30 9h18l-5 6 5 6H30z" fill="{c['flag']}"></path></svg>'''


def round_b(c, label, d):
    return f'<button aria-label="{label}" style="width: 44px; height: 44px; flex-shrink: 0; border: 0; border-radius: 22px; background: {c["s1"]}; {c["hair"]} color: {c["ink"]}; display: flex; align-items: center; justify-content: center">{icon(d)}</button>'


def chip_(text, bg, ink):
    return f'<span style="display: inline-flex; align-items: center; height: 28px; padding: 0 12px; border-radius: 14px; background: {bg}; color: {ink}; font-size: 13px; font-weight: 500; white-space: nowrap">{text}</span>'


def box(c, inner, pad='16px', gap=12, extra=''):
    return f'<div style="background: {c["s1"]}; border-radius: 24px; {c["hair"]} padding: {pad}; display: flex; flex-direction: column; gap: {gap}px; {extra}">{inner}</div>'


def ring_(c, pct, size, sw, color, inner):
    r = (size - sw) / 2; cc = 2 * 3.14159 * r
    return f'''<span style="position: relative; width: {size}px; height: {size}px; flex-shrink: 0; display: flex; align-items: center; justify-content: center">
      <svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 {size} {size}" style="position: absolute; inset: 0; transform: rotate(-90deg)"><circle cx="{size/2}" cy="{size/2}" r="{r}" fill="none" stroke="{c['track']}" stroke-width="{sw}"></circle><circle cx="{size/2}" cy="{size/2}" r="{r}" fill="none" stroke="{color}" stroke-width="{sw}" stroke-linecap="round" stroke-dasharray="{cc*pct/100:.1f} {cc:.1f}"></circle></svg>
      {inner}</span>'''


def main_btn(c, text, small=False):
    h = 44 if small else 52
    return f'<button style="height: {h}px; border: 0; border-radius: {16 if small else 18}px; background: {c["prim"]}; color: {c["prim_fg"]}; font-family: {B}; font-size: 15px; font-weight: 600; padding: 0 {16 if small else 20}px; white-space: nowrap">{text}</button>'


def soft_btn(c, text, bg, ink):
    return f'<button style="height: 44px; border: 0; border-radius: 16px; background: {bg}; color: {ink}; font-family: {B}; font-size: 15px; font-weight: 600; padding: 0 16px; white-space: nowrap">{text}</button>'


def task_tile(c, i):
    # the task's kind on its pair (as Sailor's practice: cards on sand, questions on the sea's tint); line icons, no companion character
    bg, ink = [(c['vio_t'], c['vio_i']), (c['sand_t'], c['sand_i']), (c['sea_t'], c['sea_i'])][i]
    return bg, ink


def task_rows_s(c, tasks):
    rows = ''
    for i, ((d, name, opt), t) in enumerate(zip(TASKS, tasks)):
        bg, ink = task_tile(c, i)
        top = '' if i == 0 else f'border-top: 1px solid {c["s3"]};'
        if isinstance(t, tuple) and t[0] == 'done':
            mark = f'<span aria-label="تمّت" style="width: 44px; height: 44px; border-radius: 15px; background: {c["prog_deep"] if c is DAY else c["prog"]}; color: #FFFFFF; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(CHECK, 22, 2.8)}</span>'
            end = star(c, 22)
            line = opt
        elif isinstance(t, tuple) and t[0] == 'part':
            mark = ring_(c, t[1] * 10, 44, 4, c['prog'], f'<span style="color: {ink}">{icon(d, 18, 2.2)}</span>')
            end = main_btn(c, 'تابع', True)
            line = f'{t[1]} من 10 بطاقات'
        else:
            mark = f'<span aria-hidden="true" style="width: 44px; height: 44px; border-radius: 15px; background: {bg}; color: {ink}; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(d, 20, 2.2)}</span>'
            end = soft_btn(c, 'ابدأ', bg, ink)
            line = opt
        rows += f'''<div style="{top} display: flex; align-items: center; gap: 12px; padding: 12px 0">{mark}
          <span style="flex: 1; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 15px; font-weight: 600">{name}</span><span style="font-size: 13px; color: {c['muted']}">{line}</span></span>{end}</div>'''
    return f'<div style="display: flex; flex-direction: column">{rows}</div>'


def hero_s(c):
    stars = ''.join(star(c, 30, bool(s[3])) for s in STOPS)
    pct_in = f'<span style="font-family: {T}; font-size: 28px; font-weight: 500; line-height: 1">{PCT}%</span>'
    return box(c, f'''
      <div style="display: flex; align-items: center; gap: 16px">
        {ring_(c, PCT, 104, 11, c['prog'], pct_in)}
        <div style="flex: 1; display: flex; flex-direction: column; gap: 8px">
          <span style="font-family: {T}; font-size: 17px; font-weight: 600">{DONE_STOPS} من {len(STOPS)} نجوم</span>
          <div style="display: flex; gap: 2px">{stars}</div>
          <span style="font-size: 13px; color: {c['muted']}">{LEARNED} من {TOTAL} معلومة</span>
        </div>
      </div>
      <span style="align-self: flex-start">{chip_("متقدّم بيومين، أحسنت!", c['goal_t'], c['goal_i'])}</span>
      <div style="display: flex; gap: 8px"><span style="flex: 1; display: flex">{main_btn(c, "تابع: النسبة المئوية")}</span>{soft_btn(c, "اقرأ", c['sea_t'], c['sea_i'])}</div>''', pad='18px', gap=14)


def node_s(c, kind, label=''):
    if kind == 'done':
        return f'<span style="width: 44px; height: 44px; border-radius: 22px; background: {c["s1"]}; {c["hair"]} display: flex; align-items: center; justify-content: center; flex-shrink: 0">{star(c, 30)}</span>'
    if kind == 'now':
        # the plan card's pin: white, violet in the middle (the boat is the practice session's only)
        return f'<span style="width: 44px; height: 44px; border-radius: 22px; background: #FFFFFF; box-shadow: {c["sticker"]}; display: flex; align-items: center; justify-content: center; flex-shrink: 0"><span style="width: 22px; height: 22px; border-radius: 11px; background: #8E78FF"></span></span>'
    return f'<span aria-hidden="true" style="width: 44px; height: 44px; border-radius: 22px; background: {c["s1"]}; {c["hair"]} color: {c["faint"]}; font-family: {T}; font-size: 15px; font-weight: 600; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{label}</span>'


def route_seg(c, walked):
    # walked: a solid line in the progress colour; ahead: the route's dots
    if walked:
        return f'<span aria-hidden="true" style="position: absolute; top: 46px; bottom: -14px; inset-inline-start: 20px; width: 4px; border-radius: 2px; background: {c["prog"]}"></span>'
    return f'<span aria-hidden="true" style="position: absolute; top: 50px; bottom: -10px; inset-inline-start: 20px; width: 4px; background-image: radial-gradient(circle, {c["route"]} 2px, transparent 2.4px); background-size: 4px 11px; background-repeat: repeat-y"></span>'


def row_s(c, kind, label, content, walked):
    return f'<div style="position: relative; display: flex; gap: 12px; align-items: flex-start">{route_seg(c, walked)}{node_s(c, kind, label)}<div style="flex: 1; min-width: 0">{content}</div></div>'


def done_chips(c, tasks):
    out = ''
    for i, ((d, _, _), t) in enumerate(zip(TASKS, tasks)):
        bg, ink = task_tile(c, i)
        out += f'<span style="display: inline-flex; align-items: center; gap: 5px; height: 30px; padding: 0 10px; border-radius: 15px; background: {bg}; color: {ink}; font-size: 13px; font-weight: 500">{icon(d, 14, 2.2)}{t[1]}</span>'
    return f'<div style="display: flex; gap: 6px; flex-wrap: wrap">{out}</div>'


def board_s(c, night):
    rows = ''
    for i, (name, n, l, done, tasks) in enumerate(STOPS):
        if done:
            content = box(c, f'''<div style="display: flex; align-items: baseline; justify-content: space-between; gap: 8px"><span style="font-size: 17px; font-weight: 600">{name}</span><span style="font-size: 13px; color: {c['muted']}">{done}</span></div>
              {done_chips(c, tasks)}''', pad='14px 16px', gap=10)
            rows += row_s(c, 'done', '', content, True)
        elif i == 2:
            content = box(c, f'''<div style="display: flex; flex-direction: column; gap: 6px">
                <span style="align-self: flex-start">{chip_("المحطة التالية", c['sea_t'], c['sea_i'])}</span>
                <span style="font-family: {T}; font-size: 20px; font-weight: 600">{name}</span></div>
              <div style="display: flex; align-items: center; gap: 10px"><span style="flex: 1; display: block; height: 10px; border-radius: 5px; background: {c['track']}; overflow: hidden"><span style="display: block; width: {100*l/n:.0f}%; height: 100%; border-radius: 5px; background: {c['prog']}"></span></span><span style="font-size: 13px; color: {c['muted']}">{l} من {n}</span></div>
              {task_rows_s(c, tasks)}
              <span style="font-size: 13px; color: {c['faint']}; display: flex; align-items: center; gap: 6px">{star(c, 16, False)}أكمل المهام لتربح نجمة المحطة</span>''', pad='16px', gap=12)
            rows += row_s(c, 'now', '', content, False)
        else:
            content = box(c, f'''<div style="display: flex; align-items: center; justify-content: space-between; gap: 8px"><span style="font-size: 17px; font-weight: 600">{name}</span>{star(c, 22, False)}</div>
              <span style="font-size: 13px; color: {c['muted']}">{n} معلومات · 3 مهام</span>''', pad='14px 16px', gap=6)
            rows += row_s(c, 'todo', str(i + 1), content, False)
    end = f'''<div style="display: flex; align-items: center; gap: 12px">{flag_hill(c)}<span style="display: flex; flex-direction: column; gap: 2px"><span style="font-size: 17px; font-weight: 600">خط النهاية</span><span style="font-size: 13px; color: {c['muted']}">19 ديسمبر · بعد 21 يوماً</span></span></div>'''
    head_ = f'''<div style="display: flex; align-items: center; justify-content: space-between; height: 48px">{round_b(c, "رجوع", BACK)}{round_b(c, "خيارات", DOTS)}</div>
      <div style="display: flex; flex-direction: column; gap: 8px; padding: 4px 2px">
        <div style="display: flex; gap: 6px">{chip_("الرياضيات", c['sea_t'], c['sea_i'])}{chip_("في الموعد", c['goal_t'], c['goal_i'])}</div>
        <h1 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 28px; line-height: 1.3">{PLAN}</h1>
        <span style="font-size: 15px; color: {c['muted']}; display: flex; align-items: center; gap: 6px">{icon(CAL, 16, 2)}تنتهي في 19 ديسمبر</span>
      </div>'''
    body = f'''{head_}{hero_s(c)}
      <div style="display: flex; align-items: baseline; justify-content: space-between; padding: 22px 2px 0"><h2 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 20px">رحلتك</h2><span style="font-size: 13px; color: {c['faint']}">بأي ترتيب تشاء</span></div>
      <div style="display: flex; flex-direction: column; gap: 14px; padding-top: 4px">{rows}<div style="padding-inline-start: 0">{end}</div></div>'''
    return sp(c, 'A · البحّار' + (' · ليلاً' if night else ''), 1440, body)


for name, c, night in [('PlanPageASailor', DAY, False), ('PlanPageASailorNight', NIGHT, True)]:
    open(os.path.join(OUT, name + '.dc.html'), 'w', encoding='utf-8').write(board_s(c, night))
print('wrote Sailor A, day and night')
