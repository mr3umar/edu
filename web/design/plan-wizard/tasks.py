"""Plan wizard: the new Tasks step (before the plan step). Mock only.
Usage: python3 tasks.py <out-dir>   (reuses wizard.py + gen.py helpers)"""
import os, sys
OUT = sys.argv[1]
_here = os.path.dirname(os.path.abspath(__file__))
_w = open(os.path.join(_here, 'wizard.py'), encoding='utf-8').read()
_w = _w[:_w.index('ARTBOARDS = [')].replace('OUT = sys.argv[1]', '').replace("os.path.dirname(os.path.abspath(__file__))", repr(_here))
exec(_w)

H6 = 900
N = 6  # scope 4 + tasks + plan


def progress6(step):
    segs = ''
    for i in range(N):
        bg = '#7C5CFA' if i < step else INK if i == step else S3
        gap = 'margin-inline-start: 10px;' if i == 4 else ''
        segs += f'<span style="flex: 1; height: 5px; border-radius: 3px; background: {bg}; {gap}"></span>'
    return f'''<div style="display: flex; flex-direction: column; gap: 6px">
        <div style="display: flex; gap: 4px">{segs}</div>
        <div style="display: flex; font-size: 11.5px; color: {FAINT}"><span style="flex: 4">النطاق</span><span style="flex: 2; margin-inline-start: 10px">الخطة</span></div>
      </div>'''


def sheet6(step, title_line, body, footer_line, cta='التالي'):
    return f'''<div role="dialog" aria-label="خطة جديدة" style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 600px; max-height: 840px; background: {S1}; border-radius: 28px; box-shadow: 0 24px 60px -20px rgba(18,20,28,0.45); display: flex; flex-direction: column; overflow: hidden">
    <div style="padding: 20px 22px 14px; display: flex; flex-direction: column; gap: 14px">
      <div style="display: flex; align-items: center; gap: 12px">
        <button aria-label="رجوع" style="width: 40px; height: 40px; border: 0; border-radius: 20px; background: {S2}; color: {INK}; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(BACK_I, 18, 2.2)}</button>
        <span style="flex: 1; display: flex; flex-direction: column; gap: 1px">
          <span style="font-size: 12.5px; color: {FAINT}">خطة جديدة · الخطوة {step + 1} من {N}</span>
          <h2 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 22px">{title_line}</h2>
        </span>
        <button aria-label="إغلاق" style="width: 40px; height: 40px; border: 0; border-radius: 20px; background: {S2}; color: {INK}; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(X, 18, 2.2)}</button>
      </div>
      {progress6(step)}
    </div>
    <div style="padding: 4px 22px 18px; display: flex; flex-direction: column; gap: 12px; overflow: hidden">{body}</div>
    <div style="margin-top: auto; padding: 14px 22px 20px; border-top: 1px solid {S3}; display: flex; align-items: center; gap: 14px">
      <span style="flex: 1; font-size: 13.5px; color: {MUTED}; display: flex; align-items: center; gap: 6px">{footer_line}</span>
      <button style="height: 52px; min-width: 180px; border: 0; border-radius: 18px; background: {INK}; color: #FFFFFF; font-family: {B}; font-size: 15px; font-weight: 600; padding: 0 22px">{cta}</button>
    </div>
  </div>'''


# --- icons ---------------------------------------------------------------------
READ_I = BOOK_OPEN
SPARK_I = '<path d="M12 3l1.8 4.9L19 9.7l-5.2 1.8L12 16.4l-1.8-4.9L5 9.7l5.2-1.8z"></path><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"></path>'
CARDS_I = '<rect x="3" y="6" width="13" height="15" rx="2.5"></rect><path d="M8 3h10.5A2.5 2.5 0 0 1 21 5.5V17"></path>'
QUIZ_I = '<circle cx="12" cy="12" r="9"></circle><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6"></path><path d="M12 17h.01"></path>'


def radio(on):
    if on:
        return f'<span aria-hidden="true" style="width: 22px; height: 22px; border-radius: 11px; background: {INK}; display: flex; align-items: center; justify-content: center; flex-shrink: 0"><span style="width: 8px; height: 8px; border-radius: 4px; background: #FFFFFF"></span></span>'
    return '<span aria-hidden="true" style="width: 22px; height: 22px; border-radius: 11px; box-shadow: inset 0 0 0 1.5px #C9CCD6; flex-shrink: 0"></span>'


def tile(d, accent=False):
    bg, ink = (ACC_T, ACC) if accent else (S2, MUTED)
    return f'<span aria-hidden="true" style="width: 44px; height: 44px; border-radius: 14px; background: {bg}; color: {ink}; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(d, 22, 2)}</span>'


def row(d, name, line, control, role, on, accent=False, first=False, sub=''):
    top = '0' if first else f'1px solid {S3}'
    return f'''<div style="border-top: {top}; display: flex; flex-direction: column">
          <button role="{role}" aria-checked="{str(on).lower()}" style="border: 0; text-align: start; background: transparent; padding: 14px 4px; display: flex; align-items: center; gap: 14px; font-family: {B}; color: {INK}">
            {tile(d, accent)}
            <span style="flex: 1; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 15.5px; font-weight: 600">{name}</span><span style="font-size: 13px; color: {MUTED}">{line}</span></span>
            {control}
          </button>{sub}
        </div>'''


def sub_wrap(inner):
    # Opens under a picked task, lined up with its name (past the icon tile).
    return f'<div style="padding-block: 0 16px; padding-inline: 62px 4px; display: flex; flex-direction: column; gap: 8px">{inner}</div>'


def sub_depth(on):
    lines = ['يتأكد أنك فهمت أهم المواضيع، ثم يتابع معك بعض تمارين الكتاب', 'يتأكد أنك فهمت كل المواضيع، ثم يحلّ معك كل تمارين الكتاب']
    return sub_wrap(f'''{seg(['سريع', 'مفصّل'], on)}<span style="font-size: 12.5px; color: {FAINT}">{lines[on]}</span>''')


def sub_count(label, value):
    return sub_wrap(f'''<div style="display: flex; align-items: center; gap: 12px"><span style="flex: 1; font-size: 13.5px; font-weight: 500; color: {MUTED}">{label}</span>
          <span style="width: 190px; display: flex; align-items: center; gap: 6px; background: {S2}; border-radius: 16px; padding: 6px">
            <button aria-label="أقل" style="width: 40px; height: 40px; border: 0; border-radius: 12px; background: {S1}; color: {INK}">−</button>
            <span style="flex: 1; text-align: center; font-family: {T}; font-size: 20px; font-weight: 600">{value}</span>
            <button aria-label="أكثر" style="width: 40px; height: 40px; border: 0; border-radius: 12px; background: {S1}; color: {INK}">+</button>
          </span></div>''')


CARD = f'display: flex; flex-direction: column; background: {S1}; border-radius: 18px; box-shadow: 0 0 0 1px #E6E8EF; padding: 2px 14px'


def tasks_body(picked):
    """picked: None = free reading; else dict task -> sub value."""
    free = picked is None
    p = picked or {}
    free_card = f'<div style="{CARD}">' + row(READ_I, 'قراءة ذاتية', 'تقرأ بطريقتك بلا مهام، ورفيقك معك متى احتجته', radio(free), 'radio', free, first=True) + '</div>'
    t = [
        ('companion', SPARK_I, 'ادرس مع رفيقك', 'يُعدّ لك درساً ويمرّ عليه معك', True, lambda v: sub_depth(v)),
        ('cards', CARDS_I, 'تدرّب بالبطاقات', 'تذكّر، ثم قيّم نفسك', False, lambda v: sub_count('عدد البطاقات', v)),
        ('quiz', QUIZ_I, 'تدرّب بالأسئلة', 'تُصحَّح لك، مع السبب', False, lambda v: sub_count('عدد الأسئلة', v)),
    ]
    rows = ''.join(row(d, name, line, checkbox(k in p), 'checkbox', k in p, accent=acc, first=i == 0, sub=sub(p[k]) if k in p else '')
                   for i, (k, d, name, line, acc, sub) in enumerate(t))
    return f'''<p style="margin: 0; font-size: 14.5px; color: {MUTED}">ماذا تفعل في كل محطة من خطتك؟</p>
      {free_card}
      <span style="font-size: 13px; font-weight: 600; color: {FAINT}; padding-inline-start: 4px">أو أضف مهام، واحدة أو أكثر</span>
      <div style="{CARD}">{rows}</div>'''


def step_tasks_free():
    return sheet6(4, 'المهام', tasks_body(None), 'قراءة ذاتية · بلا مهام')


def step_tasks_picked():
    return sheet6(4, 'المهام', tasks_body({'companion': 0, 'cards': 10, 'quiz': 10}), '3 مهام في كل محطة')


def tasks_card(chips_html):
    return f'''<div style="background: {S2}; border-radius: 18px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px">
        <span style="display: flex; align-items: center; justify-content: space-between"><span style="font-size: 12.5px; font-weight: 600; color: {FAINT}">المهام</span><button style="border: 0; background: transparent; color: {ACC}; font-family: {B}; font-size: 13.5px; font-weight: 500">عدّل</button></span>
        <div style="display: flex; flex-wrap: wrap; gap: 6px">{chips_html}</div>
      </div>'''


def name_field(value):
    return f'''<label style="display: flex; flex-direction: column; gap: 6px"><span style="font-size: 14px; font-weight: 600; color: {MUTED}">اسم الخطة</span>
        <span style="height: 50px; border-radius: 16px; background: {S2}; box-shadow: inset 0 0 0 1px #E1E4EB; padding: 0 14px; display: flex; align-items: center; font-size: 15px">{value}</span></label>'''


def step_plan6(tasks_chips):
    chips_ = white_chip('الرياضيات') + white_chip('الفصل الأول') + white_chip('الكسور، الكسور العشرية') + white_chip('6 مواضيع')
    body = f'''{scope_card(chips_, '50 معلومة · ص 8–77')}
      {tasks_card(tasks_chips)}
      {name_field('الرياضيات – الصف الخامس، الفصل الأول')}
      <div style="display: flex; flex-direction: column; gap: 8px">
        <span style="font-size: 14px; font-weight: 600; color: {MUTED}">في كم من الوقت؟</span>
        <div style="display: flex; gap: 10px; align-items: stretch">
          <div style="width: 180px">{stepper_field('', '3')}</div>
          <div style="flex: 1; display: flex; flex-direction: column; justify-content: flex-end">{seg(['أيام', 'أسابيع', 'أشهر'], 1)}</div>
        </div>
      </div>
      <div style="display: flex; flex-direction: column; gap: 8px; font-size: 14px; color: {MUTED}">
        <span style="display: flex; align-items: center; gap: 8px">{icon(CAL_I, 16, 2)} تنتهي في 19 ديسمبر</span>
        <span style="display: flex; align-items: center; gap: 8px">{icon(PACE_I, 16, 2)} نحو 3 معلومات في اليوم</span>
      </div>'''
    return sheet6(5, 'خطتك', body, '3 أسابيع · حتى 19 ديسمبر', cta='أنشئ الخطة')


def ic_chip(d, label, accent=False):
    col = ACC if accent else MUTED
    return f'<span style="height: 30px; border-radius: 15px; padding: 0 11px; background: {S1}; font-size: 13px; display: inline-flex; align-items: center; gap: 6px"><span style="color: {col}; display: inline-flex">{icon(d, 15, 2)}</span>{label}</span>'


PICKED_CHIPS = ic_chip(SPARK_I, 'ادرس مع رفيقك · سريع', True) + ic_chip(CARDS_I, '10 بطاقات') + ic_chip(QUIZ_I, '10 أسئلة')
FREE_CHIPS = ic_chip(READ_I, 'قراءة ذاتية')


def notes():
    items = [
        ('خطوة جديدة «المهام»', 'بين المواضيع وخطتك. الخطة الآن 6 خطوات: النطاق (4) ثم الخطة (المهام + خطتك).'),
        ('الافتراضي: قراءة ذاتية', 'لا مهام. تُختار وحدها، واختيار أي مهمة يلغيها؛ إلغاء كل المهام يعيدها.'),
        ('المهام تُجمع', 'رفيقك، البطاقات والأسئلة: واحدة أو أكثر. كل مهمة تفتح خياراتها تحتها حين تُختار.'),
        ('الخيارات', 'رفيقك: سريع / مفصّل (الافتراضي سريع). البطاقات والأسئلة: العدد، 10 افتراضياً.'),
        ('ادرس مع رفيقك', 'يُعدّ لك درساً ويمرّ عليه معك. سريع: يتأكد أنك فهمت أهم المواضيع، ثم يتابع معك بعض تمارين الكتاب. مفصّل: يتأكد أنك فهمت كل المواضيع، ثم يحلّ معك كل تمارين الكتاب.'),
        ('في خطتك', 'بطاقة «المهام» تحت «النطاق» مع «عدّل» (يعود إلى خطوة المهام).'),
        ('مفتوح', 'هل المهام لكل محطة (جزيرة) أم للخطة كلها؟ رسمتها لكل محطة. ويحتاج الحفظ حقلاً جديداً في الخطة من الخادم.'),
    ]
    li = ''.join(f'<li style="display: flex; flex-direction: column; gap: 2px"><b style="font-size: 15px">{h}</b><span style="font-size: 13.5px; color: {MUTED}; line-height: 1.6">{t}</span></li>' for h, t in items)
    return f'''<div style="position: absolute; inset: 40px; background: #FFF6CC; border-radius: 20px; padding: 28px 30px; display: flex; flex-direction: column; gap: 16px">
      <h2 style="margin: 0; font-family: {T}; font-size: 22px">المهام · ملاحظات</h2>
      <ul style="margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 14px">{li}</ul></div>'''


BOARDS = [
    ('PlanTasks1Free.dc.html', 'المهام – قراءة ذاتية', W, H6, backdrop() + step_tasks_free()),
    ('PlanTasks2Picked.dc.html', 'المهام – مهام مختارة', W, H6, backdrop() + step_tasks_picked()),
    ('PlanTasks3Plan.dc.html', 'خطتك – مع المهام', W, H6, backdrop() + step_plan6(PICKED_CHIPS)),
    ('PlanTasks4PlanFree.dc.html', 'خطتك – قراءة ذاتية', W, H6, backdrop() + step_plan6(FREE_CHIPS)),
    ('PlanTasksNotes.dc.html', 'المهام – ملاحظات', 560, 720, notes()),
]
os.makedirs(OUT, exist_ok=True)
for name, title, w, h, body in BOARDS:
    with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
        f.write(page(title, w, h, body))
print('ok', len(BOARDS))
