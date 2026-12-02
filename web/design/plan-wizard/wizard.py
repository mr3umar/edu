"""Plan creation as a scope wizard (mock only): subject, books, sections/pages, topics, then the plan's options."""
import os, sys
OUT = sys.argv[1]
_here = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(_here, 'gen.py'), encoding='utf-8').read()
exec(_src[:_src.index('files = {')].replace('OUT = sys.argv[1]', ''))

W, H = 1280, 900
STEPS = ['المادة', 'المصادر', 'الأقسام', 'المواضيع', 'الخطة']
BACK_I = '<path d="m9 6 6 6-6 6"></path>'  # RTL back points right
CHECK_I = '<path d="m5 12 5 5 9-10"></path>'
CAL_I = '<rect x="3" y="5" width="18" height="16" rx="2"></rect><path d="M16 3v4M8 3v4M3 11h18"></path>'
PACE_I = '<path d="M12 21a9 9 0 1 1 9-9"></path><path d="M12 7v5l3 2"></path>'
SUBJECT_ICONS = {
    'math': '<path d="M5 12h14M12 5v14"></path>',
    'science': '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"></path>',
    'arabic': '<path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"></path>',
    'social': '<circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"></path>',
}


def gem(size=16):
    return (f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 13L2 9z" fill="#8B6CFF"></path>'
            f'<path d="M2 9h20L12 22z" fill="#6D45F0"></path><path d="M6 3l3 6h6l3-6z" fill="#B9A6FF"></path></svg>')


def backdrop():
    blocks = ''.join(f'<div style="height: {h}px; border-radius: 24px; background: {S1}"></div>' for h in (120, 200, 160, 220))
    return f'''<div aria-hidden="true" style="position: absolute; inset: 0; padding: 40px 255px; display: flex; flex-direction: column; gap: 14px">{blocks}</div>
  <div aria-hidden="true" style="position: absolute; inset: 0; background: rgba(15,16,18,0.42)"></div>'''


def progress(step, skipped=()):
    """Five segments: the scope's four, then the plan's; done violet, current ink, skipped hatched, ahead grey."""
    segs = ''
    for i in range(5):
        if i in skipped:
            bg = f'repeating-linear-gradient(135deg, {S3} 0 4px, #FFFFFF 4px 7px)'
        elif i < step:
            bg = '#7C5CFA'
        elif i == step:
            bg = INK
        else:
            bg = S3
        gap = 'margin-inline-start: 10px;' if i == 4 else ''
        segs += f'<span style="flex: 1; height: 5px; border-radius: 3px; background: {bg}; {gap}"></span>'
    return f'''<div style="display: flex; flex-direction: column; gap: 6px">
        <div style="display: flex; gap: 4px">{segs}</div>
        <div style="display: flex; font-size: 11.5px; color: {FAINT}"><span style="flex: 4">النطاق</span><span style="flex: 1; margin-inline-start: 10px">الخطة</span></div>
      </div>'''


def sheet(step, title_line, body, footer_line, cta='التالي', skipped=(), back=True):
    back_btn = f'<button aria-label="رجوع" style="width: 40px; height: 40px; border: 0; border-radius: 20px; background: {S2}; color: {INK}; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(BACK_I, 18, 2.2)}</button>' if back else '<span style="width: 40px"></span>'
    return f'''<div role="dialog" aria-label="خطة جديدة" style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 600px; max-height: 820px; background: {S1}; border-radius: 28px; box-shadow: 0 24px 60px -20px rgba(18,20,28,0.45); display: flex; flex-direction: column; overflow: hidden">
    <div style="padding: 20px 22px 14px; display: flex; flex-direction: column; gap: 14px">
      <div style="display: flex; align-items: center; gap: 12px">
        {back_btn}
        <span style="flex: 1; display: flex; flex-direction: column; gap: 1px">
          <span style="font-size: 12.5px; color: {FAINT}">خطة جديدة · الخطوة {step + 1 - len([s for s in skipped if s < step])} من {5 - len(skipped)}</span>
          <h2 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 22px">{title_line}</h2>
        </span>
        <button aria-label="إغلاق" style="width: 40px; height: 40px; border: 0; border-radius: 20px; background: {S2}; color: {INK}; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(X, 18, 2.2)}</button>
      </div>
      {progress(step, skipped)}
    </div>
    <div style="padding: 4px 22px 18px; display: flex; flex-direction: column; gap: 12px; overflow: hidden">{body}</div>
    <div style="margin-top: auto; padding: 14px 22px 20px; border-top: 1px solid {S3}; display: flex; align-items: center; gap: 14px">
      <span style="flex: 1; font-size: 13.5px; color: {MUTED}">{footer_line}</span>
      <button style="height: 52px; min-width: 180px; border: 0; border-radius: 18px; background: {INK}; color: #FFFFFF; font-family: {B}; font-size: 15px; font-weight: 600; padding: 0 22px">{cta}</button>
    </div>
  </div>'''


def checkbox(on, part=False):
    if not on and not part:
        return '<span aria-hidden="true" style="width: 22px; height: 22px; border-radius: 7px; box-shadow: inset 0 0 0 1.5px #C9CCD6; flex-shrink: 0"></span>'
    mark = CHECK_I if on else '<path d="M6 12h12"></path>'
    return f'<span aria-hidden="true" style="width: 22px; height: 22px; border-radius: 7px; background: {INK}; color: #FFFFFF; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(mark, 15, 2.6)}</span>'


def chip(label, on, count=None):
    c = f'<span style="opacity: 0.7">{count}</span>' if count is not None else ''
    style = f'background: {INK}; color: #FFFFFF' if on else f'background: {S2}; color: {INK}'
    return f'<button style="height: 36px; border: 0; border-radius: 18px; padding: 0 12px; {style}; font-family: {B}; font-size: 13.5px; font-weight: 500; display: inline-flex; align-items: center; gap: 6px">{label}{c}</button>'


# --- Step 1: subject -------------------------------------------------------------

def step_subject():
    subjects = [('الرياضيات', 'math', '#EEEAFF', '#2E1A78', 42, True), ('العلوم', 'science', '#E2F6F3', '#0B4F48', 18, False),
                ('لغتي', 'arabic', '#E8EFFB', '#1E3F7A', 0, False), ('الاجتماعيات', 'social', '#FEF3E2', '#7A4B00', 6, False)]
    tiles = ''
    for name, key, tint, ink, n, on in subjects:
        ring = f'box-shadow: 0 0 0 2.5px {INK};' if on else ''
        tiles += f'''<button aria-pressed="{str(on).lower()}" style="border: 0; text-align: start; background: {tint}; color: {ink}; border-radius: 22px; padding: 16px; display: flex; flex-direction: column; gap: 12px; font-family: {B}; {ring}">
          <span style="display: flex; align-items: center; justify-content: space-between"><span style="width: 40px; height: 40px; border-radius: 14px; background: #FFFFFF; display: flex; align-items: center; justify-content: center">{icon(SUBJECT_ICONS[key], 20, 2)}</span>{checkbox(True) if on else ''}</span>
          <span style="font-size: 17px; font-weight: 600">{name}</span>
          <span style="display: flex; align-items: center; gap: 6px; font-size: 13px">{gem(14)} {n} تعلّمتها</span>
        </button>'''
    body = f'<p style="margin: 0; font-size: 14.5px; color: {MUTED}">أي مادة تريد أن تخطط لها؟</p><div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px">{tiles}</div>'
    return sheet(0, 'اختر المادة', body, 'الرياضيات')


# --- Step 2: books (one or more) -------------------------------------------------

BOOKS = [('الرياضيات – الصف الخامس، الفصل الأول', '148 صفحة · 76 معلومة', '#EEEAFF', True),
         ('كتاب التمارين – الرياضيات، الصف الخامس', '96 صفحة · 40 معلومة', '#E2F6F3', False),
         ('الرياضيات – الصف الخامس، الفصل الثاني', '132 صفحة · 64 معلومة', '#E8EFFB', False)]


def book_rows(picked):
    rows = ''
    for i, (title, meta_, tint, _) in enumerate(BOOKS):
        on = i in picked
        rows += f'''<button role="checkbox" aria-checked="{str(on).lower()}" style="border: 0; text-align: start; background: {S2 if not on else '#F2EFFF'}; border-radius: 18px; padding: 10px 12px; display: flex; align-items: center; gap: 12px; font-family: {B}; color: {INK}">
          <span aria-hidden="true" style="width: 40px; height: 52px; border-radius: 8px; background: {tint}; flex-shrink: 0"></span>
          <span style="flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0"><span style="font-size: 15px; font-weight: 600">{title}</span><span style="font-size: 12.5px; color: {MUTED}">{meta_}</span></span>
          {checkbox(on)}
        </button>'''
    return rows


def step_books(picked=(0,)):
    body = f'''<div style="display: flex; align-items: center; justify-content: space-between"><p style="margin: 0; font-size: 14.5px; color: {MUTED}">من أي كتاب؟ اختر كتاباً أو أكثر.</p><button style="border: 0; background: transparent; color: {ACC}; font-family: {B}; font-size: 14px; font-weight: 500">اختر الكل</button></div>
      <div style="display: flex; flex-direction: column; gap: 8px">{book_rows(picked)}</div>'''
    line = 'كتاب واحد · تحدّد أقسامه في الخطوة التالية' if len(picked) == 1 else f'{len(picked)} كتب · تُتخطّى خطوة الأقسام'
    return sheet(1, 'اختر المصادر', body, line)


# --- Step 3: sections (one book), or a page range ------------------------------------

SECTIONS = [('الكسور', 'ص 8–41', True), ('الكسور العشرية', 'ص 42–77', True), ('الهندسة', 'ص 78–112', False), ('القياس', 'ص 113–130', False), ('الإحصاء', 'ص 131–148', False)]


def toggle(on):
    knob = 'inset-inline-end: 3px' if on else 'inset-inline-start: 3px'
    return f'<span aria-hidden="true" style="position: relative; width: 44px; height: 26px; border-radius: 13px; background: {INK if on else "#D5D9E2"}; flex-shrink: 0"><span style="position: absolute; top: 3px; {knob}; width: 20px; height: 20px; border-radius: 10px; background: #FFFFFF"></span></span>'


def page_toggle(on):
    return f'''<button role="switch" aria-checked="{str(on).lower()}" style="border: 0; background: {S2}; border-radius: 16px; padding: 12px 14px; display: flex; align-items: center; gap: 12px; font-family: {B}; color: {INK}; text-align: start">
        <span style="flex: 1; display: flex; flex-direction: column; gap: 1px"><span style="font-size: 14.5px; font-weight: 600">حدّد الصفحات بدلاً من ذلك</span><span style="font-size: 12.5px; color: {MUTED}">لتحديد أدق من الأقسام</span></span>
        {toggle(on)}
      </button>'''


def preset_line():
    return f'<div style="display: flex; flex-wrap: wrap; gap: 6px">{chip("الرياضيات", False)}{chip("الرياضيات – الصف الخامس، الفصل الأول", False)}</div>'


def step_sections(preset=False):
    rows = ''.join(f'''<button role="checkbox" aria-checked="{str(on).lower()}" style="border: 0; text-align: start; background: transparent; border-top: {'0' if i == 0 else f'1px solid {S3}'}; padding: 12px 4px; display: flex; align-items: center; gap: 12px; font-family: {B}; color: {INK}">
          {checkbox(on)}<span style="flex: 1; font-size: 15px; font-weight: 600">{name}</span><span style="font-size: 13px; color: {FAINT}">{pages}</span></button>''' for i, (name, pages, on) in enumerate(SECTIONS))
    top = preset_line() if preset else ''
    body = f'''{top}<p style="margin: 0; font-size: 14.5px; color: {MUTED}">أي أقسام الكتاب؟</p>
      <div style="display: flex; flex-direction: column; background: {S1}; border-radius: 18px; box-shadow: 0 0 0 1px #E6E8EF; padding: 2px 14px">{rows}</div>
      {page_toggle(False)}'''
    return sheet(2, 'اختر الأقسام', body, 'قسمان · ص 8–77 · 70 صفحة')


def stepper_field(label, value):
    return f'''<label style="flex: 1; display: flex; flex-direction: column; gap: 6px"><span style="font-size: 13px; font-weight: 500; color: {MUTED}">{label}</span>
          <span style="display: flex; align-items: center; gap: 6px; background: {S2}; border-radius: 16px; padding: 6px">
            <button aria-label="أقل" style="width: 40px; height: 40px; border: 0; border-radius: 12px; background: {S1}; color: {INK}">−</button>
            <span style="flex: 1; text-align: center; font-family: {T}; font-size: 22px; font-weight: 600">{value}</span>
            <button aria-label="أكثر" style="width: 40px; height: 40px; border: 0; border-radius: 12px; background: {S1}; color: {INK}">+</button>
          </span></label>'''


def step_pages():
    body = f'''<p style="margin: 0; font-size: 14.5px; color: {MUTED}">من أي صفحة إلى أي صفحة؟</p>
      {page_toggle(True)}
      <div style="display: flex; gap: 12px">{stepper_field('من صفحة', '16')}{stepper_field('إلى صفحة', '35')}</div>
      <div style="display: flex; align-items: center; gap: 8px; background: {ACC_T}; color: #2E1A78; border-radius: 16px; padding: 12px 14px; font-size: 14px">{icon(BOOK_OPEN, 18, 2)} 20 صفحة · من «الكسور» إلى «الكسور»</div>'''
    return sheet(2, 'حدّد الصفحات', body, 'ص 16–35 · 20 صفحة')


# --- Step 4: topics -------------------------------------------------------------

def step_topics():
    groups = [('الكسور', [('الكسور المتكافئة', 9, True), ('جمع الكسور وطرحها', 12, True), ('ضرب الكسور', 8, True), ('قسمة الكسور', 7, False)]),
              ('الكسور العشرية', [('القيمة المكانية', 6, True), ('مقارنة الكسور العشرية', 5, True), ('العمليات على الكسور العشرية', 10, True)])]
    blocks = ''
    for title, topics in groups:
        n = sum(1 for t in topics if t[2])
        chips = ''.join(chip(name, on, count) for name, count, on in topics)
        state = 'on' if n == len(topics) else 'part'
        blocks += f'''<div style="display: flex; flex-direction: column; gap: 10px; padding: 12px 0; border-top: 1px solid {S3}">
          <span style="display: flex; align-items: center; gap: 10px">{checkbox(state == 'on', state == 'part')}<span style="flex: 1; font-size: 15px; font-weight: 600">{title}</span><span style="font-size: 12px; color: {FAINT}">{n} من {len(topics)}</span></span>
          <div style="display: flex; flex-wrap: wrap; gap: 6px; padding-inline-start: 32px">{chips}</div>
        </div>'''
    body = f'''<div style="display: flex; align-items: center; justify-content: space-between"><p style="margin: 0; font-size: 14.5px; color: {MUTED}">المواضيع في نطاقك، كلها مختارة. أزل ما لا تريده.</p><button style="border: 0; background: transparent; color: {ACC}; font-family: {B}; font-size: 14px; font-weight: 500">اختر الكل</button></div>
      <div style="display: flex; flex-direction: column">{blocks}</div>'''
    return sheet(3, 'المواضيع', body, f'{gem(14)} 6 مواضيع · 50 معلومة')


# --- Step 5: the plan's own options -------------------------------------------------

def scope_card(chips_html, line):
    return f'''<div style="background: {S2}; border-radius: 18px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px">
        <span style="display: flex; align-items: center; justify-content: space-between"><span style="font-size: 12.5px; font-weight: 600; color: {FAINT}">النطاق</span><button style="border: 0; background: transparent; color: {ACC}; font-family: {B}; font-size: 13.5px; font-weight: 500">عدّل</button></span>
        <div style="display: flex; flex-wrap: wrap; gap: 6px">{chips_html}</div>
        <span style="display: flex; align-items: center; gap: 6px; font-size: 13.5px; color: {MUTED}">{gem(14)} {line}</span>
      </div>'''


def white_chip(label):
    return f'<span style="height: 30px; border-radius: 15px; padding: 0 11px; background: {S1}; font-size: 13px; display: inline-flex; align-items: center">{label}</span>'


def seg(labels, on):
    return '<div style="display: flex; gap: 4px; padding: 4px; border-radius: 16px; background: ' + S2 + '">' + ''.join(
        f'<button aria-pressed="{str(i == on).lower()}" style="flex: 1; height: 40px; border: 0; border-radius: 12px; background: {S1 if i == on else "transparent"}; {"box-shadow: 0 1px 2px rgba(18,20,28,0.12);" if i == on else ""} color: {INK if i == on else MUTED}; font-family: {B}; font-size: 15px; font-weight: {600 if i == on else 500}">{label}</button>'
        for i, label in enumerate(labels)) + '</div>'


def plan_options(scope_html, footer):
    body = f'''{scope_html}
      <div style="display: flex; flex-direction: column; gap: 8px">
        <span style="font-size: 14px; font-weight: 600; color: {MUTED}">في كم من الوقت؟</span>
        <div style="display: flex; gap: 10px; align-items: stretch">
          <div style="width: 180px">{stepper_field('', '3')}</div>
          <div style="flex: 1; display: flex; flex-direction: column; justify-content: flex-end">{seg(['أيام', 'أسابيع', 'أشهر'], 1)}</div>
        </div>
      </div>
      <div style="display: flex; flex-direction: column; gap: 8px; font-size: 14px; color: {MUTED}">
        <span style="display: flex; align-items: center; gap: 8px">{icon(CAL_I, 16, 2)} تنتهي في 28 نوفمبر</span>
        <span style="display: flex; align-items: center; gap: 8px">{icon(PACE_I, 16, 2)} نحو 3 معلومات في اليوم</span>
      </div>'''
    return sheet(4, 'خطتك', body, footer, cta='أنشئ الخطة')


def step_plan():
    chips_ = white_chip('الرياضيات') + white_chip('الفصل الأول') + white_chip('الكسور، الكسور العشرية') + white_chip('6 مواضيع')
    return plan_options(scope_card(chips_, '50 معلومة · ص 8–77'), '3 أسابيع · حتى 28 نوفمبر')


# --- Entry points ---------------------------------------------------------------

def from_book():
    return sheet(2, 'اختر الأقسام', f'''{preset_line()}<p style="margin: 0; font-size: 14.5px; color: {MUTED}">أي أقسام الكتاب؟</p>
      <div style="display: flex; flex-direction: column; background: {S1}; border-radius: 18px; box-shadow: 0 0 0 1px #E6E8EF; padding: 2px 14px">''' +
      ''.join(f'''<button role="checkbox" aria-checked="{str(on).lower()}" style="border: 0; text-align: start; background: transparent; border-top: {'0' if i == 0 else f'1px solid {S3}'}; padding: 12px 4px; display: flex; align-items: center; gap: 12px; font-family: {B}; color: {INK}">
          {checkbox(on)}<span style="flex: 1; font-size: 15px; font-weight: 600">{name}</span><span style="font-size: 13px; color: {FAINT}">{pages}</span></button>''' for i, (name, pages, on) in enumerate(SECTIONS)) +
      f'''</div>{page_toggle(False)}''', 'قسمان · ص 8–77', back=False)


def from_topic():
    chips_ = white_chip('الرياضيات') + white_chip('الفصل الأول') + white_chip('جمع الكسور وطرحها')
    return plan_options(scope_card(chips_, '12 معلومة'), '3 أسابيع · حتى 28 نوفمبر')


ARTBOARDS = [
    ('PlanScope1Subject.dc.html', 'خطة جديدة – المادة', step_subject()),
    ('PlanScope2Books.dc.html', 'خطة جديدة – المصادر', step_books()),
    ('PlanScope2BooksMany.dc.html', 'خطة جديدة – عدة مصادر', step_books((0, 1))),
    ('PlanScope3Sections.dc.html', 'خطة جديدة – الأقسام', step_sections()),
    ('PlanScope3Pages.dc.html', 'خطة جديدة – الصفحات', step_pages()),
    ('PlanScope4Topics.dc.html', 'خطة جديدة – المواضيع', step_topics()),
    ('PlanScope5Plan.dc.html', 'خطة جديدة – الخطة', step_plan()),
    ('PlanScopeFromBook.dc.html', 'من صفحة الكتاب', from_book()),
    ('PlanScopeFromTopic.dc.html', 'من صفحة الموضوع', from_topic()),
]
for name, title, body in ARTBOARDS:
    with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
        f.write(page(title, W, H, backdrop() + body))
print('ok', len(ARTBOARDS))
