"""Plan page in H (adults): three new concepts for milestones, tasks and progress. Mock only.
Usage: python3 concepts.py <out-dir>"""
import os, sys
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)

T = "'Readex Pro', system-ui, sans-serif"
B = "'IBM Plex Sans Arabic', 'Readex Pro', sans-serif"
INK = '#12141C'; MUTED = '#5B6072'; FAINT = '#646A7E'
BG = '#F3F4F8'; S1 = '#FFFFFF'; S2 = '#F1F2F6'; S3 = '#ECEEF3'; TRACK = '#E3E5EC'
HAIR = 'box-shadow: 0 0 0 1px #E6E8EF'
ACC = '#5B2BD0'; DONE = '#6D28D9'; DONE_T = '#EEEAFF'; DONE_INK = '#4C1D95'
LIVE = '#14B8A6'; LIVE_INK = '#0F766E'; LIVE_T = '#E2F6F3'
SUBJ_T = '#EAF0FC'; SUBJ_INK = '#1E3F7A'
W = 390


def page(title, h, body, w=W, logic='renderVals() {\n    return {};\n  }'):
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
a{{color:{ACC}}}a:hover{{color:#4A1FB0}}
</style>
</helmet>
<div dir="rtl" style="width: {w}px; height: {h}px; box-sizing: border-box; position: relative; overflow: hidden; background: {BG}; font-family: {B}; color: {INK}; font-variant-numeric: tabular-nums; padding: 12px 16px 40px; display: flex; flex-direction: column; gap: 10px">
{body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
  {logic}
}}
</script>
</body>
</html>
'''


def icon(d, size=20, sw=2.2):
    return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{d}</svg>'


BACK = '<path d="m9 6 6 6-6 6"></path>'
DOTS = '<circle cx="5" cy="12" r="1.6"></circle><circle cx="12" cy="12" r="1.6"></circle><circle cx="19" cy="12" r="1.6"></circle>'
CHECK = '<path d="m5 12.5 4.5 4.5L19 7.5"></path>'
FLAG = '<path d="M5 21V4"></path><path d="M5 4h11l-2 4 2 4H5"></path>'
BOOK = '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"></path><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"></path>'
SPARK = '<path d="M12 3l1.8 4.9L19 9.7l-5.2 1.8L12 16.4l-1.8-4.9L5 9.7l5.2-1.8z"></path><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"></path>'
CARDS = '<rect x="3" y="6" width="13" height="15" rx="2.5"></rect><path d="M8 3h10.5A2.5 2.5 0 0 1 21 5.5V17"></path>'
QUIZ = '<circle cx="12" cy="12" r="9"></circle><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6"></path><path d="M12 17h.01"></path>'
CAL = '<rect x="3" y="5" width="18" height="16" rx="2"></rect><path d="M16 3v4M8 3v4M3 11h18"></path>'
TREND = '<path d="M3 17l6-6 4 4 8-8"></path><path d="M15 7h6v6"></path>'
STAR = '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"></path>'
LOCK_OPEN = '<rect x="4" y="11" width="16" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 7.7-1.5"></path>'
CHEV = '<path d="m15 6-6 6 6 6"></path>'

# --- the plan ------------------------------------------------------------------
PLAN = 'الرياضيات – الصف الخامس، الفصل الأول'
# name, items, learned, done date, tasks: (companion, cards, quiz) each None / ('done', note) / ('part', n) / 'todo'
STOPS = [
    ('الكسور', 10, 10, '18 نوفمبر', [('done', 'سريع'), ('done', '10 من 10'), ('done', '9 من 10')]),
    ('الكسور العشرية', 10, 10, '24 نوفمبر', [('done', 'سريع'), ('done', '10 من 10'), ('done', '8 من 10')]),
    ('النسبة المئوية', 10, 6, None, [('done', 'سريع'), ('part', 7), 'todo']),
    ('القياس', 10, 2, None, ['todo', 'todo', 'todo']),
    ('الهندسة', 10, 0, None, ['todo', 'todo', 'todo']),
]
TASKS = [(SPARK, 'ادرس مع رفيقك', 'سريع'), (CARDS, 'تدرّب بالبطاقات', '10 بطاقات'), (QUIZ, 'تدرّب بالأسئلة', '10 أسئلة')]
TOTAL = sum(s[1] for s in STOPS); LEARNED = sum(s[2] for s in STOPS)
PCT = round(100 * LEARNED / TOTAL)
DONE_STOPS = sum(1 for s in STOPS if s[3])
TASKS_DONE = sum(1 for s in STOPS for t in s[4] if isinstance(t, tuple) and t[0] == 'done')


def round_btn(label, d):
    return f'<button aria-label="{label}" style="width: 44px; height: 44px; flex-shrink: 0; border: 0; border-radius: 22px; background: {S1}; {HAIR}; color: {INK}; display: flex; align-items: center; justify-content: center">{icon(d)}</button>'


def topbar():
    return f'<div style="display: flex; align-items: center; justify-content: space-between; height: 48px">{round_btn("رجوع", BACK)}{round_btn("خيارات", DOTS)}</div>'


def chip(text, bg, ink, d=None):
    ic = icon(d, 14, 2.4) if d else ''
    return f'<span style="display: inline-flex; align-items: center; gap: 5px; height: 26px; padding: 0 10px; border-radius: 13px; background: {bg}; color: {ink}; font-size: 12.5px; font-weight: 500; white-space: nowrap">{ic}{text}</span>'


def head(sub_line):
    return f'''<div style="display: flex; flex-direction: column; gap: 8px; padding: 6px 2px 4px">
      <div style="display: flex; gap: 6px">{chip("الرياضيات", SUBJ_T, SUBJ_INK)}{chip("في الموعد", LIVE_T, LIVE_INK)}</div>
      <h1 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 26px; line-height: 1.3">{PLAN}</h1>
      <span style="font-size: 13.5px; color: {MUTED}; display: flex; align-items: center; gap: 6px">{icon(CAL, 15, 2)}{sub_line}</span>
    </div>'''


def ring(pct, size, sw, color, inner):
    r = (size - sw) / 2; c = 2 * 3.14159 * r
    return f'''<span style="position: relative; width: {size}px; height: {size}px; flex-shrink: 0; display: flex; align-items: center; justify-content: center">
      <svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 {size} {size}" style="position: absolute; inset: 0; transform: rotate(-90deg)"><circle cx="{size/2}" cy="{size/2}" r="{r}" fill="none" stroke="{TRACK}" stroke-width="{sw}"></circle><circle cx="{size/2}" cy="{size/2}" r="{r}" fill="none" stroke="{color}" stroke-width="{sw}" stroke-linecap="round" stroke-dasharray="{c*pct/100:.1f} {c:.1f}"></circle></svg>
      {inner}</span>'''


def bar(pct, color, h=6, track=TRACK):
    return f'<span style="display: block; height: {h}px; border-radius: {h/2}px; background: {track}; overflow: hidden"><span style="display: block; width: {pct}%; height: 100%; border-radius: {h/2}px; background: {color}"></span></span>'


def btn(text, primary=True, small=False):
    h = 40 if small else 52
    bg, fg = (INK, '#FFFFFF') if primary else (S2, INK)
    return f'<button style="height: {h}px; border: 0; border-radius: {14 if small else 18}px; background: {bg}; color: {fg}; font-family: {B}; font-size: {13.5 if small else 15}px; font-weight: 600; padding: 0 {14 if small else 20}px; white-space: nowrap">{text}</button>'


def section_title(t, end=''):
    return f'<div style="display: flex; align-items: baseline; justify-content: space-between; padding: 22px 2px 0"><h2 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 19px">{t}</h2><span style="font-size: 13px; color: {FAINT}">{end}</span></div>'


def card(inner, pad='16px', gap=12, bg=S1, extra=''):
    return f'<div style="background: {bg}; border-radius: 24px; padding: {pad}; display: flex; flex-direction: column; gap: {gap}px; {extra}">{inner}</div>'


def seal(size=28):
    return f'<span aria-hidden="true" style="width: {size}px; height: {size}px; border-radius: {size/2}px; background: {DONE}; color: #FFFFFF; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(CHECK, size*0.55, 2.8)}</span>'


def task_state_mark(t):
    if isinstance(t, tuple) and t[0] == 'done':
        return f'<span aria-label="تمّت" style="width: 26px; height: 26px; border-radius: 13px; background: {DONE}; color: #FFFFFF; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(CHECK, 15, 2.8)}</span>'
    if isinstance(t, tuple) and t[0] == 'part':
        return ring(t[1] * 10, 26, 3.5, LIVE, '')
    return f'<span aria-label="لم تبدأ" style="width: 26px; height: 26px; border-radius: 13px; box-shadow: inset 0 0 0 2px #D3D6DF; flex-shrink: 0"></span>'


def mini_task_chips(tasks):
    out = ''
    for (d, name, _), t in zip(TASKS, tasks):
        if isinstance(t, tuple) and t[0] == 'done':
            out += f'<span style="display: inline-flex; align-items: center; gap: 4px; height: 26px; padding: 0 9px; border-radius: 13px; background: {DONE_T}; color: {DONE_INK}; font-size: 12px; font-weight: 500">{icon(d, 13, 2.2)}{t[1]}</span>'
        else:
            out += f'<span style="display: inline-flex; align-items: center; gap: 4px; height: 26px; padding: 0 9px; border-radius: 13px; background: {S2}; color: {FAINT}; font-size: 12px">{icon(d, 13, 2.2)}</span>'
    return f'<div style="display: flex; gap: 6px; flex-wrap: wrap">{out}</div>'


def task_rows(tasks):
    rows = ''
    for i, ((d, name, opt), t) in enumerate(zip(TASKS, tasks)):
        top = '' if i == 0 else f'border-top: 1px solid {S3};'
        if isinstance(t, tuple) and t[0] == 'done':
            end = f'<span style="font-size: 12.5px; color: {DONE_INK}; font-weight: 500">تمّت</span>'
            line = opt
        elif isinstance(t, tuple) and t[0] == 'part':
            end = btn('تابع', True, True)
            line = f'{t[1]} من 10 بطاقات'
        else:
            end = btn('ابدأ', False, True)
            line = opt
        rows += f'''<div style="{top} display: flex; align-items: center; gap: 12px; padding: 11px 0">
          {task_state_mark(t)}
          <span style="flex: 1; display: flex; flex-direction: column; gap: 1px"><span style="font-size: 14.5px; font-weight: 600">{name}</span><span style="font-size: 12.5px; color: {MUTED}">{line}</span></span>
          {end}</div>'''
    return f'<div style="background: {S2}; border-radius: 18px; padding: 2px 12px">{rows}</div>'


# =============================================================================
# A · Milestone path: a stepper down the page, the open stop's tasks as a checklist
# =============================================================================
def segs_row(gap=4, h=8):
    out = ''
    for name, n, l, done, _ in STOPS:
        if done:
            out += f'<span style="flex: {n}; height: {h}px; border-radius: {h/2}px; background: {DONE}"></span>'
        else:
            out += f'<span style="flex: {n}; height: {h}px; border-radius: {h/2}px; background: {TRACK}; overflow: hidden"><span style="display: block; width: {100*l/n:.0f}%; height: 100%; background: {LIVE}; border-radius: {h/2}px"></span></span>'
    return f'<div style="display: flex; gap: {gap}px">{out}</div>'


def hero_a():
    inner = f'<span style="display: flex; flex-direction: column; align-items: center"><span style="font-family: {T}; font-size: 30px; font-weight: 500; line-height: 1">{PCT}%</span></span>'
    return card(f'''
      <div style="display: flex; align-items: center; gap: 16px">
        {ring(PCT, 104, 10, LIVE, inner)}
        <div style="flex: 1; display: flex; flex-direction: column; gap: 8px">
          <span style="font-family: {T}; font-size: 17px; font-weight: 600">{DONE_STOPS} من {len(STOPS)} محطات</span>
          <span style="font-size: 13.5px; color: {MUTED}; line-height: 1.5">{TASKS_DONE} من {3 * len(STOPS)} مهمة · {LEARNED} من {TOTAL} معلومة</span>
          <span style="font-size: 13px; color: {LIVE_INK}; display: flex; align-items: center; gap: 5px">{icon(TREND, 15, 2.2)}متقدّم بيومين عن خطتك</span>
        </div>
      </div>
      {segs_row()}
      <div style="display: flex; gap: 8px">{btn("تابع: النسبة المئوية")}<button style="height: 52px; flex-shrink: 0; border: 0; border-radius: 18px; background: {S2}; color: {INK}; font-family: {B}; font-size: 15px; font-weight: 600; padding: 0 18px">اقرأ</button></div>''', pad='18px', gap=16)


def node(kind, label=''):
    if kind == 'done':
        return seal(32)
    if kind == 'now':
        return f'<span aria-hidden="true" style="width: 32px; height: 32px; border-radius: 16px; background: {S1}; box-shadow: inset 0 0 0 3px {LIVE}; display: flex; align-items: center; justify-content: center; flex-shrink: 0"><span style="width: 12px; height: 12px; border-radius: 6px; background: {LIVE}"></span></span>'
    if kind == 'end':
        return f'<span aria-hidden="true" style="width: 32px; height: 32px; border-radius: 16px; background: {INK}; color: #FFFFFF; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(FLAG, 16, 2.2)}</span>'
    return f'<span aria-hidden="true" style="width: 32px; height: 32px; border-radius: 16px; background: {S1}; box-shadow: inset 0 0 0 2px #D3D6DF; color: {FAINT}; font-family: {T}; font-size: 13px; font-weight: 600; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{label}</span>'


def step_row(kind, content, last=False, line_done=False):
    line = '' if last else f'<span aria-hidden="true" style="position: absolute; top: 34px; bottom: -12px; inset-inline-start: 15px; width: 2px; border-radius: 1px; background: {DONE if line_done else TRACK}"></span>'
    return f'''<div style="position: relative; display: flex; gap: 12px; align-items: flex-start">{line}{node(kind, content[1])}<div style="flex: 1; min-width: 0">{content[0]}</div></div>'''


# --- A's tasks (the user, 2026-11-28, from Sailor v2's plan page): each task's own icon in a ring of how far it got
# (the companion's task: the AI icon, a stand-in for the app's), a done one can be redone («أعد»).
import re as _re
_COMP = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kids-theme', 'companion_deck.html'), encoding='utf-8').read()
_CIDS = sorted(set(_re.findall(r'id="([^"]+)"', _COMP)))
_ncomp = [0]
REDO = '<path d="M3 12a9 9 0 1 0 3-6.7"></path><path d="M3 4v5h5"></path>'


def ai_icon(size=26):
    _ncomp[0] += 1
    s = _COMP
    for k in _CIDS:
        s = s.replace(f'id="{k}"', f'id="{k}h{_ncomp[0]}"').replace(f'url(#{k})', f'url(#{k}h{_ncomp[0]})')
    s = s.replace('<button aria-label="تحدّث مع رفيقك"', '<span aria-hidden="true"', 1).replace('</button>', '</span>')
    s = s.replace('display: inline-flex">', f'display: inline-flex; position: absolute; left: 0; top: 0; transform: scale({size / 64:.4f}); transform-origin: 0 0">', 1)
    return f'<span dir="ltr" style="position: relative; width: {size}px; height: {size}px; display: inline-block; flex-shrink: 0">{s}</span>'


def task_ring_h(pct, inner, size=44, sw=3.5):
    r = (size - sw) / 2; c = 2 * 3.14159 * r
    arc = f'<circle cx="{size/2}" cy="{size/2}" r="{r}" fill="none" stroke="{LIVE if pct < 100 else DONE}" stroke-width="{sw}" stroke-linecap="round" stroke-dasharray="{c*pct/100:.1f} {c:.1f}"></circle>' if pct else ''
    return f'''<span aria-label="{pct}%" style="position: relative; width: {size}px; height: {size}px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; color: {INK}">
      <svg aria-hidden="true" width="{size}" height="{size}" style="position: absolute; inset: 0; transform: rotate(-90deg)"><circle cx="{size/2}" cy="{size/2}" r="{r}" fill="none" stroke="{TRACK}" stroke-width="{sw}"></circle>{arc}</svg>{inner}</span>'''


def task_rows_a(tasks):
    """An open stop's tasks as A1's sheet has them: plain rows in the card (no grey box), each task's icon in its ring,
    its name and how far, then Redo / Continue / Start."""
    rows = ''
    for i, ((d, name, opt), t) in enumerate(zip(TASKS, tasks)):
        ok = isinstance(t, tuple) and t[0] == 'done'
        part = isinstance(t, tuple) and t[0] == 'part'
        pct = 100 if ok else (t[1] * 10 if part else 0)
        inner = ai_icon(24) if i == 0 else icon(d, 18, 2)
        tonal = lambda label, extra='': f'<span style="height: 36px; padding: 0 14px; border-radius: 14px; background: {S2}; color: {INK}; font-size: 13px; font-weight: 600; display: flex; align-items: center; gap: 4px; flex-shrink: 0">{extra}{label}</span>'
        if ok:
            end = tonal('أعد', icon(REDO, 15, 2.2)); line = f'تمّت · {t[1]}'
        elif part:
            end = f'<span style="height: 36px; padding: 0 14px; border-radius: 14px; background: {INK}; color: #FFFFFF; font-size: 13px; font-weight: 600; display: flex; align-items: center; flex-shrink: 0">تابع</span>'; line = f'{t[1]} من 10 بطاقات'
        else:
            end = tonal('ابدأ'); line = opt
        rows += f'''<div style="min-height: 60px; display: flex; align-items: center; gap: 12px; padding: 4px 0">
          {task_ring_h(pct, inner)}
          <span style="flex: 1; min-width: 0; display: flex; flex-direction: column"><span style="font-size: 15px; font-weight: 500">{name}</span><span style="font-size: 13px; color: {MUTED}">{line}</span></span>
          {end}</div>'''
    return f'<div style="display: flex; flex-direction: column">{rows}</div>'



def tasks_count(tasks):
    done = sum(1 for t in tasks if isinstance(t, tuple) and t[0] == 'done')
    return f'{done} من {len(tasks)} مهام'


GEM_H = ('<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" style="flex-shrink: 0"><path d="M6 3h12l4 6-10 13L2 9z" fill="#8B6CFF"></path>'
         '<path d="M2 9h20L12 22z" fill="#6D45F0"></path><path d="M6 3l3 6h6l3-6z" fill="#B9A6FF"></path><path d="M9 9l3 13 3-13z" fill="#5B2BD0" opacity="0.5"></path></svg>')


def head_a():
    """A's header laid out as Sailor v2's A1 (the user, 2026-11-28: the overview card's information out of its card):
    the date line with the stops, the pace under it, then Continue and Read. The % ring and the split bar are gone."""
    return f'''<div style="display: flex; flex-direction: column; gap: 8px; padding: 6px 2px 4px">
      <div style="display: flex; gap: 6px">{chip("الرياضيات", SUBJ_T, SUBJ_INK)}{chip("في الموعد", LIVE_T, LIVE_INK)}</div>
      <h1 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 26px; line-height: 1.3">{PLAN}</h1>
      <span style="font-size: 13.5px; color: {MUTED}; display: flex; align-items: center; gap: 6px">{icon(CAL, 15, 2)}تنتهي في 19 ديسمبر · بعد 21 يوماً · {DONE_STOPS} من {len(STOPS)} محطات</span>
      <span style="font-size: 13.5px; font-weight: 500; color: {LIVE_INK}; display: flex; align-items: center; gap: 6px">{icon(TREND, 15, 2.2)}متقدّم بيومين عن خطتك</span>
    </div>
    <div style="display: flex; gap: 8px">{btn("تابع: النسبة المئوية").replace('<button style="', '<button style="flex: 1; ')}<button style="height: 52px; flex-shrink: 0; border: 0; border-radius: 18px; background: {S1}; {HAIR}; color: {INK}; font-family: {B}; font-size: 15px; font-weight: 600; padding: 0 18px">اقرأ</button></div>'''


def stops_title_a():
    """«المحطات» with «بأي ترتيب تشاء» under it; on the other side the tasks done, then the items learned (as A1)."""
    return f'''<div style="display: flex; align-items: flex-start; justify-content: space-between; padding: 22px 2px 0">
      <span style="display: flex; flex-direction: column; gap: 4px"><h2 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 19px">المحطات</h2><span style="font-size: 13px; color: {FAINT}">بأي ترتيب تشاء</span></span>
      <span style="display: flex; flex-direction: column; align-items: flex-start; gap: 4px; font-size: 13px; color: {MUTED}">
        <span style="display: inline-flex; align-items: center; gap: 5px"><span style="color: {DONE}; display: flex">{icon(CHECK, 16, 2.6)}</span>{TASKS_DONE} من {3 * len(STOPS)} مهمة</span>
        <span style="display: inline-flex; align-items: center; gap: 5px">{GEM_H}{LEARNED} من {TOTAL} معلومة</span>
      </span></div>'''


def stop_sheet(i):
    """A stop's details as a `small-sheet` (docs/overlays.md; as A1's): the grabber, the name (17), its status with its
    tasks, the items learned, its tasks (each in its ring: Redo / Continue / Start), the completion rule."""
    name, n, l, done, tasks = STOPS[i]
    status = (f'أنجزتها {done}' if done else ('المحطة التالية' if i == 2 else 'محطة قادمة')) + f' · {tasks_count(tasks)}'
    return f'''<div style="background: {S1}; border-radius: 28px 28px 0 0; padding: 8px 16px 28px; display: flex; flex-direction: column; gap: 4px">
      <span aria-hidden="true" style="display: block; width: 40px; height: 4px; border-radius: 2px; background: {S3}; margin: 0 auto 8px"></span>
      <span style="padding: 0 4px 2px; font-family: {T}; font-size: 17px; font-weight: 600">{name}</span>
      <span style="padding: 0 4px; font-size: 13px; color: {DONE_INK if done else (LIVE_INK if i == 2 else MUTED)}">{status}</span>
      <span style="padding: 2px 4px 6px; display: flex; align-items: center; gap: 6px; font-size: 13px; color: {MUTED}">{GEM_H}<span><b style="font-family: {T}; font-weight: 600; color: {INK}">{l}</b> من {n} معلومة</span></span>
      {task_rows_a(tasks)}
      {'' if done else f'<span style="padding: 8px 4px 0; font-size: 13px; color: {FAINT}">تكتمل المحطة حين تصل معلوماتها إلى مستوى متوسط</span>'}
    </div>'''


def board_a():
    """A · Milestone path. Each stop's card opens in place (a tap on its head): the items learned, its tasks (each in
    its ring, Redo / Continue / Start) and the completion rule, laid out as A1's sheet; the current one starts open.
    Each head says how many of its tasks are done. (The sheet version is its own board: board_a_sheet.)"""
    rows = ''
    chev = lambda i: f'<span style="display: flex; color: {FAINT}; transform: rotate({{{{ rot{i} }}}}deg); transition: transform 0.2s">{icon(CHEV, 18, 2.2)}</span>'
    for i, (name, n, l, done, tasks) in enumerate(STOPS):
        cur = i == 2
        if done:
            sub = f'<span style="font-size: 12.5px; color: {DONE_INK}">أنجزتها {done} · {tasks_count(tasks)}</span>'
        elif cur:
            sub = f'<span style="font-size: 12.5px; color: {LIVE_INK}">المحطة التالية · {tasks_count(tasks)}</span>'
        else:
            sub = f'<span style="font-size: 12.5px; color: {MUTED}">{tasks_count(tasks)} · {l} من {n} معلومة</span>'
        head_ = f'''<button onClick="{{{{ tap{i} }}}}" style="all: unset; cursor: pointer; display: flex; align-items: center; gap: 8px; width: 100%">
          <span style="flex: 1; display: flex; flex-direction: column; gap: 3px"><span style="font-family: {T}; font-size: {19 if cur else 15.5}px; font-weight: 600">{name}</span>{sub}</span>{chev(i)}</button>'''
        body_ = f'''<sc-if value="{{{{ open{i} }}}}" hint-placeholder-val="{{{{ {'true' if cur else 'false'} }}}}">
          <div style="display: flex; flex-direction: column; gap: 6px; padding-top: 10px">
            <span style="display: flex; align-items: center; gap: 6px; font-size: 13px; color: {MUTED}">{GEM_H}<span><b style="font-family: {T}; font-weight: 600; color: {INK}">{l}</b> من {n} معلومة</span></span>
            {task_rows_a(tasks)}
            {'' if done else f'<span style="padding-top: 6px; font-size: 13px; color: {FAINT}">تكتمل المحطة حين تصل معلوماتها إلى مستوى متوسط</span>'}
          </div></sc-if>'''
        c = card(head_ + body_, pad='14px 16px', gap=0)
        rows += step_row('done' if done else ('now' if cur else 'todo'), (c, ''), line_done=bool(done))
    end = f'<div style="display: flex; flex-direction: column; gap: 2px; padding-top: 4px"><span style="font-size: 15px; font-weight: 600">خط النهاية</span><span style="font-size: 12.5px; color: {MUTED}">19 ديسمبر · بعد 21 يوماً</span></div>'
    rows += step_row('end', (end, ''), last=True)
    body = f'''{topbar()}{head_a()}
      {stops_title_a()}
      <div style="display: flex; flex-direction: column; gap: 12px; padding-top: 4px">{rows}</div>'''
    n = len(STOPS)
    logic = ("renderVals() {\n    const open = (this.state && this.state.open) || { 2: true };\n    const v = {};\n"
             f"    for (let i = 0; i < {n}; i++) {{ v['open' + i] = !!open[i]; v['rot' + i] = open[i] ? 90 : -90;"
             " v['tap' + i] = () => this.setState({ open: { ...open, [i]: !open[i] } }); }\n    return v;\n  }")
    return page('A · مسار المحطات', 1900, body, logic=logic)


def a_sheet_page_rows():
    rows = ''
    for i, (name, n, l, done, tasks) in enumerate(STOPS):
        cur = i == 2
        if done:
            sub = f'<span style="font-size: 12.5px; color: {DONE_INK}">أنجزتها {done} · {tasks_count(tasks)}</span>'
        elif cur:
            sub = f'<span style="font-size: 12.5px; color: {LIVE_INK}">المحطة التالية · {tasks_count(tasks)}</span>'
        else:
            sub = f'<span style="font-size: 12.5px; color: {MUTED}">{tasks_count(tasks)} · {l} من {n} معلومة</span>'
        head_ = f'''<div style="display: flex; align-items: center; gap: 8px">
          <span style="flex: 1; display: flex; flex-direction: column; gap: 3px"><span style="font-family: {T}; font-size: {19 if cur else 15.5}px; font-weight: 600">{name}</span>{sub}</span><span style="display: flex; color: {FAINT}">{icon(CHEV, 18, 2.2)}</span></div>'''
        rows += step_row('done' if done else ('now' if cur else 'todo'), (card(head_, pad='14px 16px', gap=0), ''), line_done=bool(done))
    end = f'<div style="display: flex; flex-direction: column; gap: 2px; padding-top: 4px"><span style="font-size: 15px; font-weight: 600">خط النهاية</span><span style="font-size: 12.5px; color: {MUTED}">19 ديسمبر · بعد 21 يوماً</span></div>'
    rows += step_row('end', (end, ''), last=True)
    return f'''{topbar()}{head_a()}
      {stops_title_a()}
      <div style="display: flex; flex-direction: column; gap: 12px; padding-top: 4px">{rows}</div>'''


def board_a_sheet_page():
    """A · Milestone path, sheet version, 1 of 2 (the user, 2026-11-28: the page and its sheet as two still boards):
    the page, each stop a closed card (name, status, how many of its tasks are done, a chevron); a tap opens its sheet."""
    return page('A · مسار المحطات · الصفحة', 900, a_sheet_page_rows())


def board_a_sheet_open():
    """2 of 2: a phone with a stop tapped (the current one): its `small-sheet` from the bottom over the dimmed page
    (as Sailor v2's A1)."""
    body = f'''<div style="position: absolute; inset: 0; overflow: hidden; padding: 12px 16px 40px; display: flex; flex-direction: column; gap: 10px">{a_sheet_page_rows()}</div>
    <div aria-hidden="true" style="position: absolute; inset: 0; background: rgba(18,20,28,0.4)"></div>
    <div style="position: absolute; left: 0; right: 0; bottom: 0">{stop_sheet(2)}</div>'''
    return page('A · مسار المحطات · ورقة المحطة', 844, body)


# =============================================================================
# B · Mosaic: a segmented scale up top, the next task, then stops as tiles
# =============================================================================
def tile_stat(value, label, d, color):
    return f'''<div style="flex: 1; background: {S1}; border-radius: 20px; padding: 12px; display: flex; flex-direction: column; gap: 6px">
      <span style="color: {color}">{icon(d, 18, 2.2)}</span>
      <span style="font-family: {T}; font-size: 22px; font-weight: 500; line-height: 1">{value}</span>
      <span style="font-size: 12px; color: {MUTED}">{label}</span></div>'''


def hero_b():
    labels = ''
    for name, n, l, done, _ in STOPS:
        mark = seal(18) if done else f'<span style="font-size: 11px; color: {FAINT}">{l}/{n}</span>'
        labels += f'<span style="flex: {n}; display: flex; justify-content: center; height: 18px; align-items: center">{mark}</span>'
    return card(f'''
      <div style="display: flex; align-items: flex-end; justify-content: space-between; gap: 12px">
        <span style="display: flex; flex-direction: column; gap: 4px"><span style="font-family: {T}; font-size: 48px; font-weight: 500; line-height: 1">{LEARNED}<span style="font-size: 22px; color: {FAINT}"> / {TOTAL}</span></span><span style="font-size: 13.5px; color: {MUTED}">معلومة تعلّمتها في هذه الخطة</span></span>
      </div>
      <div style="display: flex; flex-direction: column; gap: 6px"><div style="display: flex; gap: 4px">{labels}</div>{segs_row(4, 14)}</div>
      <span style="font-size: 13px; color: {LIVE_INK}; display: flex; align-items: center; gap: 5px">{icon(TREND, 15, 2.2)}نحو معلومتين في اليوم · يكفيك واحدة</span>''', pad='18px', gap=14)


def next_card():
    return card(f'''
      <div style="display: flex; align-items: center; gap: 12px">
        <span aria-hidden="true" style="width: 48px; height: 48px; border-radius: 16px; background: {LIVE_T}; color: {LIVE_INK}; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(CARDS, 24, 2)}</span>
        <span style="flex: 1; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 12px; font-weight: 600; color: {FAINT}">التالي · النسبة المئوية</span><span style="font-size: 16px; font-weight: 600">أكمل البطاقات</span><span style="font-size: 12.5px; color: {MUTED}">بقيت 3 من 10 · نحو دقيقتين</span></span>
      </div>
      {btn("تابع")}''', pad='16px', gap=14)


def stop_tile(i, s):
    name, n, l, done, tasks = s
    pips = ''
    for (d, _, _), t in zip(TASKS, tasks):
        on = isinstance(t, tuple) and t[0] == 'done'
        part = isinstance(t, tuple) and t[0] == 'part'
        bg, fg = (DONE_T, DONE) if on else (LIVE_T, LIVE_INK) if part else (S2, '#A3A8B6')
        pips += f'<span aria-hidden="true" style="width: 30px; height: 30px; border-radius: 10px; background: {bg}; color: {fg}; display: flex; align-items: center; justify-content: center">{icon(d, 15, 2.2)}</span>'
    if done:
        mark = ring(100, 46, 5, DONE, f'<span style="color: {DONE}">{icon(CHECK, 20, 2.8)}</span>')
        line = f'<span style="font-size: 12px; color: {DONE_INK}">أنجزتها {done}</span>'
    else:
        pct = round(100 * l / n)
        mark = ring(pct, 46, 5, LIVE, f'<span style="font-family: {T}; font-size: 12px; font-weight: 600; color: {MUTED}">{pct}%</span>')
        line = f'<span style="font-size: 12px; color: {MUTED}">{l} من {n} معلومة</span>'
    return f'''<button style="border: 0; text-align: start; background: {S1}; border-radius: 22px; padding: 14px; display: flex; flex-direction: column; gap: 10px; font-family: {B}; color: {INK}">
      <span style="display: flex; justify-content: space-between; align-items: flex-start; width: 100%">{mark}<span style="font-family: {T}; font-size: 12px; color: {FAINT}">{i + 1}</span></span>
      <span style="display: flex; flex-direction: column; gap: 2px"><span style="font-size: 15px; font-weight: 600">{name}</span>{line}</span>
      <span style="display: flex; gap: 5px">{pips}</span></button>'''


def board_b():
    tiles = ''.join(stop_tile(i, s) for i, s in enumerate(STOPS))
    finish = f'''<div style="background: {S2}; border-radius: 22px; padding: 14px; display: flex; flex-direction: column; justify-content: space-between; gap: 10px">
      <span aria-hidden="true" style="width: 46px; height: 46px; border-radius: 23px; background: {S1}; color: {INK}; display: flex; align-items: center; justify-content: center">{icon(FLAG, 20, 2.2)}</span>
      <span style="display: flex; flex-direction: column; gap: 2px"><span style="font-size: 15px; font-weight: 600">خط النهاية</span><span style="font-size: 12px; color: {MUTED}">19 ديسمبر</span></span></div>'''
    body = f'''{topbar()}{head("تنتهي في 19 ديسمبر · بعد 21 يوماً")}{hero_b()}
      <div style="display: flex; gap: 10px">{tile_stat(f"{DONE_STOPS}/{len(STOPS)}", "محطات", CHECK, DONE)}{tile_stat(f"{TASKS_DONE}/15", "مهام", CARDS, MUTED)}{tile_stat("9/10", "أفضل نتيجة", STAR, '#B45309')}</div>
      {section_title("التالي")}
      {next_card()}
      {section_title("المحطات", "بأي ترتيب تشاء")}
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px">{tiles}{finish}</div>'''
    return page('B · لوحة المحطات', 1390, body)


# =============================================================================
# C · Pace: a time track from start to due date, then the plan by week
# =============================================================================
def pace_track():
    # 5 weeks: 14 Nov → 19 Dec; today = 28 Nov (40%). Learned 56%, expected 40%.
    weeks = ''.join(f'<span style="position: absolute; top: 0; bottom: 0; inset-inline-start: {p}%; width: 1px; background: #DADDE6"></span>' for p in (20, 40, 60, 80))
    stops_marks = ''.join(f'<span aria-hidden="true" style="position: absolute; top: -9px; inset-inline-start: calc({p}% - 9px)">{seal(18)}</span>' for p in (11, 29))
    return f'''<div style="display: flex; flex-direction: column; gap: 8px">
      <div style="position: relative; height: 36px">
        <span style="position: absolute; inset-inline-start: 40%; top: 0; transform: translateX(50%); font-size: 11.5px; font-weight: 600; color: {INK}; white-space: nowrap">اليوم</span>
      </div>
      <div style="position: relative; height: 14px; border-radius: 7px; background: {TRACK}">
        {weeks}
        <span style="position: absolute; top: 0; bottom: 0; inset-inline-start: 0; width: 56%; border-radius: 7px; background: {LIVE}"></span>
        <span style="position: absolute; top: -30px; bottom: -6px; inset-inline-start: 40%; width: 2px; background: {INK}; border-radius: 1px"></span>
        {stops_marks}
      </div>
      <div style="display: flex; justify-content: space-between; font-size: 11.5px; color: {FAINT}"><span>14 نوفمبر</span><span>19 ديسمبر</span></div>
    </div>'''


def hero_c():
    return card(f'''
      <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 12px">
        <span style="display: flex; flex-direction: column; gap: 4px"><span style="font-size: 12.5px; font-weight: 600; color: {LIVE_INK}">متقدّم بيومين</span><span style="font-family: {T}; font-size: 44px; font-weight: 500; line-height: 1">{PCT}%</span><span style="font-size: 13px; color: {MUTED}">من الخطة، و40% من وقتها</span></span>
        <span style="display: flex; flex-direction: column; gap: 6px; align-items: flex-end; padding-top: 4px">{chip("الأسبوع 3 من 5", S2, INK)}</span>
      </div>
      {pace_track()}
      <div style="display: flex; gap: 8px">
        <span style="flex: 1; background: {S2}; border-radius: 16px; padding: 10px 12px; display: flex; flex-direction: column; gap: 2px"><span style="font-family: {T}; font-size: 18px; font-weight: 500">1.9</span><span style="font-size: 12px; color: {MUTED}">معلومة في اليوم، معدّلك</span></span>
        <span style="flex: 1; background: {S2}; border-radius: 16px; padding: 10px 12px; display: flex; flex-direction: column; gap: 2px"><span style="font-family: {T}; font-size: 18px; font-weight: 500">1.0</span><span style="font-size: 12px; color: {MUTED}">في اليوم تكفيك للنهاية</span></span>
      </div>''', pad='18px', gap=16)


def week_done(title, dates, line, stops_):
    names = ''.join(f'<span style="display: flex; align-items: center; gap: 8px; font-size: 14px">{seal(20)}{s}</span>' for s in stops_)
    return card(f'''<div style="display: flex; align-items: baseline; justify-content: space-between"><span style="font-size: 15px; font-weight: 600">{title}</span><span style="font-size: 12px; color: {FAINT}">{dates}</span></div>
      <div style="display: flex; flex-direction: column; gap: 8px">{names}</div>
      <span style="font-size: 12.5px; color: {DONE_INK}">{line}</span>''', pad='14px 16px', gap=10)


def week_now():
    name, n, l, done, tasks = STOPS[2]
    return card(f'''<div style="display: flex; align-items: baseline; justify-content: space-between"><span style="display: flex; align-items: center; gap: 8px"><span style="font-family: {T}; font-size: 19px; font-weight: 600">هذا الأسبوع</span>{chip("الآن", LIVE_T, LIVE_INK)}</span><span style="font-size: 12px; color: {FAINT}">28 نوفمبر – 4 ديسمبر</span></div>
      <div style="display: flex; flex-direction: column; gap: 6px"><span style="display: flex; justify-content: space-between; font-size: 14.5px; font-weight: 600"><span>{name}</span><span style="font-size: 12.5px; font-weight: 400; color: {MUTED}">{l} من {n}</span></span>{bar(100*l/n, LIVE)}</div>
      {task_rows(tasks)}''', pad='16px', gap=12)


def week_next(title, dates, s):
    name, n, l, _, _ = s
    return card(f'''<div style="display: flex; align-items: baseline; justify-content: space-between"><span style="font-size: 15px; font-weight: 600">{title}</span><span style="font-size: 12px; color: {FAINT}">{dates}</span></div>
      <div style="display: flex; align-items: center; justify-content: space-between; font-size: 14px"><span style="display: flex; align-items: center; gap: 8px"><span aria-hidden="true" style="width: 20px; height: 20px; border-radius: 10px; box-shadow: inset 0 0 0 2px #D3D6DF"></span>{name}</span><span style="font-size: 12.5px; color: {FAINT}">{n} معلومات · 3 مهام</span></div>''', pad='14px 16px', gap=10)


def board_c():
    body = f'''{topbar()}{head("5 أسابيع · تنتهي في 19 ديسمبر")}{hero_c()}
      {section_title("أسبوعاً بأسبوع", "اقتراح، وتقدّم بما شئت")}
      {week_done("الأسبوع 1", "14 – 20 نوفمبر", "20 معلومة · 6 مهام · أفضل أسابيعك", [STOPS[0][0]])}
      {week_done("الأسبوع 2", "21 – 27 نوفمبر", "أنجزت المحطة قبل موعدها بثلاثة أيام", [STOPS[1][0]])}
      {week_now()}
      {week_next("الأسبوع 4", "5 – 11 ديسمبر", STOPS[3])}
      {week_next("الأسبوع 5", "12 – 19 ديسمبر", STOPS[4])}'''
    return page('C · إيقاع الخطة', 1380, body)


BOARDS = [('PlanPageA', board_a), ('PlanPageASheetPage', board_a_sheet_page), ('PlanPageASheetOpen', board_a_sheet_open), ('PlanPageB', board_b), ('PlanPageC', board_c)]
for name, fn in BOARDS:
    open(os.path.join(OUT, name + '.dc.html'), 'w', encoding='utf-8').write(fn())
print('wrote', [b[0] for b in BOARDS])
