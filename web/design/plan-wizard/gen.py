import os, sys
OUT = sys.argv[1]

T = "'Readex Pro', system-ui, sans-serif"          # titles, display numbers
B = "'IBM Plex Sans Arabic', 'Readex Pro', sans-serif"  # body text (one size up)
INK = '#12141C'; MUTED = '#5B6072'; FAINT = '#646A7E'
BG = '#F3F4F8'; S1 = '#FFFFFF'; S2 = '#F1F2F6'; S3 = '#ECEEF3'
RING = 'box-shadow: 0 0 0 1px #E6E8EF'
ACC = '#5B2BD0'; ACC_FILL = '#6D28D9'; ACC_T = '#EEEAFF'
LIVE = '#14B8A6'; LIVE_INK = '#0F766E'; LIVE_T = '#E2F6F3'

LEVEL = {0: 'لم تبدأ', 1: 'مبتدئ', 2: 'متوسط', 3: 'متقن'}
TYPES = {  # name, tint, ink
    'term': ('مصطلح', '#EAF0FC', '#1E3F7A'),
    'concept': ('مفهوم', '#FCF2E2', '#7A4B00'),
    'formula': ('قانون', '#E2F5F3', '#0B4F48'),
    'rule': ('قاعدة', '#F3EAFC', '#5A1F7A'),
    'skill': ('مهارة', '#E6F6EA', '#1D5A2C'),
}

def page(title, w, h, body):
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
<div dir="rtl" style="width: {w}px; height: {h}px; position: relative; overflow: hidden; background: {BG}; font-family: {B}; color: {INK}; font-variant-numeric: tabular-nums">
{body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
  renderVals() {{
    return {{}};
  }}
}}
</script>
</body>
</html>
'''

def icon(d, size=20, sw=2.2, fill='none'):
    return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" fill="{fill}" stroke="currentColor" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{d}</svg>'

BOOK_OPEN = '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"></path><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"></path>'
INFO = '<circle cx="12" cy="12" r="9"></circle><path d="M12 16v-4"></path><path d="M12 8h.01"></path>'
BACK = '<path d="m9 6 6 6-6 6"></path>'          # RTL back points right
CHEV = '<path d="m15 6-6 6 6 6"></path>'         # RTL "go in" points left
DOTS = '<circle cx="5" cy="12" r="1.6"></circle><circle cx="12" cy="12" r="1.6"></circle><circle cx="19" cy="12" r="1.6"></circle>'
PLUS = '<path d="M12 5v14"></path><path d="M5 12h14"></path>'
X = '<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>'
SPARK = '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"></path>'
FILE = '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path><path d="M14 3v6h6"></path>'
CAL = '<rect x="3" y="5" width="18" height="16" rx="2"></rect><path d="M16 3v4M8 3v4M3 11h18"></path>'
TRASH = '<path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="M19 6l-1 14H6L5 6"></path>'
LAYERS = '<path d="m12 3 9 5-9 5-9-5z"></path><path d="m3 13 9 5 9-5"></path>'

def meter(level, big=False):
    w, h, g = (16, 6, 4) if big else (10, 4, 3)
    bars = ''.join(f'<span style="width: {w}px; height: {h}px; border-radius: {h/2}px; background: {ACC_FILL if i < level else "#DADDE6"}"></span>' for i in range(3))
    return f'<span role="img" aria-label="{LEVEL[level]}" style="display: inline-flex; gap: {g}px; align-items: center">{bars}</span>'

def round_btn(label, d, bg=S1):
    return f'<button aria-label="{label}" style="width: 44px; height: 44px; flex-shrink: 0; border: 0; border-radius: 22px; background: {bg}; {RING}; color: {INK}; display: flex; align-items: center; justify-content: center">{icon(d)}</button>'

def topbar(right_extra=True):
    return f'''<div style="display: flex; align-items: center; justify-content: space-between; height: 48px">
      {round_btn('رجوع', BACK)}
      {round_btn('خيارات', DOTS) if right_extra else ''}
    </div>'''

def appbar():
    return f'''<div style="height: 72px; display: flex; align-items: center; justify-content: space-between; padding: 0 255px">
    <span style="font-family: {T}; font-weight: 600; font-size: 20px">تعلّم</span>
    <span style="display: flex; gap: 8px; align-items: center"><span style="height: 36px; padding: 0 12px; border-radius: 18px; background: {S1}; {RING}; display: inline-flex; align-items: center; font-size: 13px; font-family: {T}">EN</span><span style="width: 36px; height: 36px; border-radius: 18px; background: {ACC_T}; color: {ACC}; display: inline-flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 600">س</span></span>
  </div>'''

def cover(w, h, r=0, hue=ACC_T, ink='#2E1A78', title='الرياضيات'):
    lines = ''.join(f'<span style="height: 4px; width: {p}%; border-radius: 2px; background: rgba(46,26,120,0.14)"></span>' for p in (80, 64, 72))
    return f'''<span aria-hidden="true" style="width: {w}; height: {h}px; flex-shrink: 0; background: {hue}; border-radius: {r}px; position: relative; overflow: hidden; display: flex; flex-direction: column; gap: 7px; padding: 18px 16px; box-sizing: border-box">
        <span style="font-family: {T}; font-weight: 600; font-size: 15px; color: {ink}">{title}</span>
        <span style="font-size: 11px; color: {ink}; opacity: 0.75">الصف الخامس</span>
        {lines}
        <span style="position: absolute; inset-inline-start: -20px; bottom: -26px; width: 90px; height: 90px; border-radius: 45px; background: rgba(109,40,217,0.12)"></span>
      </span>'''

BOOKS = [
    ('الرياضيات – الصف الخامس، الفصل الأول', 148, 42, ACC_T, '#2E1A78', 'الرياضيات'),
    ('العلوم – الصف الخامس', 132, 18, LIVE_T, '#0B4F48', 'العلوم'),
    ('لغتي الجميلة', 176, 0, '#E8EFFB', '#1E3F7A', 'لغتي'),
    ('الدراسات الاجتماعية', 120, 6, '#FEF3E2', '#7A4B00', 'الاجتماعيات'),
]

def section_head():
    return f'''<div style="display: flex; align-items: center; justify-content: space-between">
      <h2 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 22px">مكتبتي</h2>
      <button style="height: 40px; border: 0; border-radius: 20px; background: {S1}; padding: 0 14px; display: inline-flex; align-items: center; gap: 6px; font-family: {B}; font-size: 14px; font-weight: 500; color: {INK}">{icon(PLUS, 16, 2.25)}أضف كتاباً</button>
    </div>'''

def meta(pages, learned):
    chip = f'<span style="border-radius: 999px; background: {ACC_T}; color: {ACC}; padding: 2px 8px; font-size: 12px; font-weight: 500">{learned} معلومة</span>' if learned else ''
    return f'<span style="display: flex; flex-wrap: wrap; gap: 6px 8px; align-items: center"><span style="font-size: 12px; color: {FAINT}">{pages} صفحة</span>{chip}</span>'

def book_card_a(b):
    title, pages, learned, hue, ink, short = b
    return f'''<div style="background: {S1}; border-radius: 20px; overflow: hidden; display: flex; flex-direction: column; position: relative">
      {cover('100%', 150, 0, hue, ink, short)}
      <span style="padding: 12px 14px 14px; display: flex; flex-direction: column; gap: 8px; flex: 1">
        <span style="font-size: 15px; font-weight: 600; line-height: 22px; min-height: 44px">{title}</span>
        {meta(pages, learned)}
        <span style="display: flex; gap: 6px; margin-top: 4px">
          <a href="BookDetails.dc.html" style="flex: 1; height: 40px; border-radius: 20px; background: {INK}; color: #FFFFFF; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; font-size: 14px; font-weight: 500">{icon(BOOK_OPEN, 16, 2)}افتح</a>
          <a href="BookDetails.dc.html" style="flex: 1; height: 40px; border-radius: 20px; background: {S2}; color: {INK}; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 500">التفاصيل</a>
        </span>
      </span>
    </div>'''

def book_card_b(b):
    title, pages, learned, hue, ink, short = b
    return f'''<div style="background: {S1}; border-radius: 20px; overflow: hidden; display: flex; flex-direction: column; position: relative">
      <a href="BookDetails.dc.html" style="color: inherit; text-decoration: none; display: flex; flex-direction: column">
        {cover('100%', 150, 0, hue, ink, short)}
        <span style="padding: 12px 14px 14px; display: flex; flex-direction: column; gap: 8px">
          <span style="font-size: 15px; font-weight: 600; line-height: 22px; min-height: 44px">{title}</span>
          {meta(pages, learned)}
        </span>
      </a>
      <a href="BookDetails.dc.html" aria-label="افتح الكتاب" style="position: absolute; top: 122px; inset-inline-end: 12px; width: 48px; height: 48px; border-radius: 24px; background: {INK}; color: #FFFFFF; display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 18px -8px rgba(18,20,28,0.5)">{icon(BOOK_OPEN, 20, 2)}</a>
    </div>'''

def library(card):
    cards = '\n'.join(card(b) for b in BOOKS)
    return f'''{appbar()}
  <div style="width: 770px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; padding-top: 12px">
    {section_head()}
    <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px">
      {cards}
    </div>
  </div>'''

# ---------- The book's plans and practice (home's sections, for this book) ----------
WARN = '#F59E0B'; WARN_INK = '#9A5800'; WARN_T = '#FEF3E2'
PENCIL = '<path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"></path>'
HELP = '<circle cx="12" cy="12" r="9"></circle><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"></path><path d="M12 17h.01"></path>'

def small_head(title, line, action):
    btn = '' if action is None else f'<button style="height: 40px; border: 0; border-radius: 20px; background: {S1}; padding: 0 14px; display: inline-flex; align-items: center; gap: 6px; font-family: {B}; font-size: 14px; font-weight: 500; color: {INK}; flex-shrink: 0">{icon(PLUS, 16, 2.25)}{action}</button>'
    return f'''<div style="display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; margin: 10px 4px 0">
      <span style="display: flex; flex-direction: column; gap: 2px"><h2 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 22px">{title}</h2><span style="font-size: 14px; color: {MUTED}">{line}</span></span>
      {btn}
    </div>'''

def plan_card(pages, status, tint, ink, fill, pct, label, due):
    flag = f'''<span aria-hidden="true" style="position: absolute; inset-inline-end: 3px; bottom: 3px; width: 2px; height: 28px; background: {S3 if pct < 100 else fill}; border-radius: 1px"></span><span aria-hidden="true" style="position: absolute; inset-inline-end: 5px; bottom: 17px; width: 0; height: 0; border-top: 7px solid transparent; border-bottom: 7px solid transparent; border-inline-start: 12px solid {S3 if pct < 100 else fill}"></span>'''
    return f'''<a href="#" style="background: {S1}; border-radius: 24px; padding: 16px; display: flex; flex-direction: column; gap: 10px; color: inherit; text-decoration: none">
        <span style="font-size: 16px; font-weight: 600">{pages}</span>
        <span style="align-self: flex-start; border-radius: 999px; background: {tint}; color: {ink}; padding: 3px 10px; font-size: 12px; font-weight: 500">{status}</span>
        <span style="position: relative; padding-top: 22px; display: flex; flex-direction: column; gap: 6px">
          <span style="position: relative; height: 6px; border-radius: 3px; background: {S3}"><span style="position: absolute; inset: 0 0 0 auto; width: {pct}%; border-radius: 3px; background: {fill}"></span>{flag}</span>
          <span style="font-size: 13px; font-weight: 500; color: {ink}">{label}</span>
        </span>
        <span style="font-size: 13px; color: {MUTED}">{due}</span>
      </a>'''

def plans_section():
    cards = plan_card('الصفحات 8–41', 'على المسار', LIVE_T, LIVE_INK, LIVE, 64, '64% · 32 من 50 معلومة', 'تنتهي بعد 5 أيام · 10 نوفمبر') + \
            plan_card('الصفحات 42–77', 'متأخرة', WARN_T, WARN_INK, WARN, 22, '22% · 9 من 41 معلومة', 'تنتهي بعد 12 يوماً · 17 نوفمبر')
    return f'''{small_head('خططي', 'خطط هذا الكتاب', 'خطة جديدة')}
    <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px">
      {cards}
    </div>'''

def kind_mark(d, large=False):
    s, r = (48, 15) if large else (36, 11)
    return f'<span aria-hidden="true" style="width: {s}px; height: {s}px; border-radius: {r}px; background: {ACC_T}; color: {ACC}; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(d, 22 if large else 18, 2)}</span>'

def recent_row(d, what, meta_, result, first):
    sep = '' if first else f'border-top: 1px solid {S3};'
    return f'''<a href="#" style="{sep} min-height: 60px; display: flex; align-items: center; gap: 12px; padding: 8px 0; color: inherit; text-decoration: none">
          {kind_mark(d)}
          <span style="flex: 1; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 15px; font-weight: 500">{what}</span><span style="font-size: 12px; color: {MUTED}">{meta_}</span></span>
          <span dir="ltr" style="font-family: {T}; font-size: 15px; font-weight: 500">{result}</span>
        </a>'''

def practice_section():
    carry = f'''<div style="background: {S1}; border-radius: 20px; padding: 18px; display: flex; align-items: center; gap: 14px">
        {kind_mark(HELP, True)}
        <span style="flex: 1; display: flex; flex-direction: column; gap: 6px">
          <span style="display: flex; flex-direction: column; gap: 2px"><span style="font-size: 12px; color: {MUTED}">اختبار</span><span style="font-size: 16px; font-weight: 600">جمع الكسور وطرحها</span></span>
          <span style="display: flex; align-items: center; gap: 8px"><span style="flex: 1; height: 6px; border-radius: 3px; background: {S3}; position: relative; overflow: hidden"><span style="position: absolute; inset: 0 0 0 auto; width: 40%; border-radius: 3px; background: {LIVE}"></span></span><span style="font-size: 12px; color: {MUTED}">4 من 10</span></span>
        </span>
        <button style="height: 40px; border: 0; border-radius: 13px; padding: 0 16px; background: {INK}; color: #FFFFFF; font-family: {B}; font-size: 14px; font-weight: 500">أكمل</button>
      </div>'''
    recent = f'''<div style="background: {S1}; border-radius: 20px; padding: 4px 18px; display: flex; flex-direction: column">
        {recent_row(LAYERS, 'الكسور المتكافئة', 'بطاقات · أمس', '12/12', True)}
        {recent_row(HELP, 'الكسور', 'اختبار · 1 نوفمبر', '7/10', False)}
        <a href="#" style="border-top: 1px solid {S3}; min-height: 48px; display: flex; align-items: center; justify-content: space-between; font-size: 14px; font-weight: 600; color: {INK}; text-decoration: none">عرض كل تمارين الكتاب<span style="color: {MUTED}; display: flex">{icon(CHEV, 18, 2)}</span></a>
      </div>'''
    return f'''{small_head('تماريني', 'اختبر نفسك أو راجع ببطاقات من هذا الكتاب', None)}
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; align-items: start">
      {carry}
      {recent}
    </div>'''

def rename_dialog():
    return f'''<div style="position: absolute; inset: 0; background: rgba(15,16,18,0.42)"></div>
  <div role="dialog" aria-label="أعد تسمية الكتاب" style="position: absolute; top: 140px; left: 50%; transform: translateX(-50%); width: 460px; background: {S1}; border-radius: 28px; padding: 22px; box-sizing: border-box; display: flex; flex-direction: column; gap: 16px; box-shadow: 0 24px 60px -20px rgba(18,20,28,0.45)">
    <div style="display: flex; align-items: center; justify-content: space-between">
      <h2 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 22px">أعد تسمية الكتاب</h2>
      <button aria-label="إغلاق" style="width: 40px; height: 40px; border: 0; border-radius: 20px; background: {S2}; color: {INK}; display: flex; align-items: center; justify-content: center">{icon(X, 18, 2.2)}</button>
    </div>
    <label style="display: flex; flex-direction: column; gap: 6px"><span style="font-size: 13px; font-weight: 500; color: {MUTED}">اسم الكتاب</span>
      <input value="{BOOK}" style="height: 48px; border-radius: 16px; border: 1px solid #D5D8E1; background: #F7F8FA; padding: 0 14px; font-family: {B}; font-size: 16px; color: {INK}; outline: none; box-sizing: border-box; width: 100%">
    </label>
    <div style="display: flex; gap: 8px">
      <button style="flex: 1; height: 48px; border: 0; border-radius: 16px; background: {S2}; color: {INK}; font-family: {B}; font-size: 15px; font-weight: 500">إلغاء</button>
      <button style="flex: 1; height: 48px; border: 0; border-radius: 16px; background: {INK}; color: #FFFFFF; font-family: {B}; font-size: 15px; font-weight: 500">احفظ</button>
    </div>
  </div>'''

# ---------- Related resources: other books, photos / scans, files ----------
IMAGE = '<rect x="3" y="4" width="18" height="16" rx="2"></rect><circle cx="9" cy="10" r="1.6"></circle><path d="m21 16-5-5-9 9"></path>'
CAMERA = '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"></path><circle cx="12" cy="13.5" r="3.5"></circle>'
CLIP = '<path d="m21 11-8.5 8.5a5 5 0 0 1-7-7L14 4a3.3 3.3 0 0 1 4.7 4.7L10.2 17.2a1.7 1.7 0 0 1-2.4-2.4L15.5 7"></path>'
BOOKS_I = '<path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"></path><path d="M8 7h7"></path>'

def res_tile(thumb, name, meta_):
    return f'''<a href="#" style="background: {S1}; border-radius: 20px; overflow: hidden; display: flex; flex-direction: column; color: inherit; text-decoration: none">
        {thumb}
        <span style="padding: 10px 12px 12px; display: flex; flex-direction: column; gap: 3px">
          <span style="font-size: 14px; font-weight: 600; line-height: 20px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 40px">{name}</span>
          <span style="font-size: 12px; color: {FAINT}">{meta_}</span>
        </span>
      </a>'''

def photo_thumb(tilt):
    lines = ''.join(f'<span style="height: 3px; width: {p}%; border-radius: 2px; background: rgba(18,20,28,0.16)"></span>' for p in (86, 70, 80, 58, 76))
    return f'''<span aria-hidden="true" style="height: 110px; background: #E9E4DA; position: relative; overflow: hidden; display: flex; align-items: center; justify-content: center">
          <span style="width: 70%; height: 130%; background: #FBFAF7; transform: rotate({tilt}deg); box-shadow: 0 2px 8px rgba(0,0,0,0.12); display: flex; flex-direction: column; gap: 8px; padding: 22px 12px; box-sizing: border-box">{lines}</span>
          <span style="position: absolute; bottom: 8px; inset-inline-start: 8px; width: 28px; height: 28px; border-radius: 9px; background: rgba(255,255,255,0.9); color: {INK}; display: flex; align-items: center; justify-content: center">{icon(IMAGE, 16, 2)}</span>
        </span>'''

def file_thumb(ext, tint, ink):
    return f'''<span aria-hidden="true" style="height: 110px; background: {S2}; display: flex; align-items: center; justify-content: center">
          <span style="width: 54px; height: 66px; border-radius: 10px; background: {S1}; box-shadow: 0 0 0 1px #E6E8EF; position: relative; display: flex; align-items: flex-end; justify-content: center; padding-bottom: 8px; box-sizing: border-box">
            <span style="border-radius: 6px; background: {tint}; color: {ink}; padding: 1px 6px; font-family: {T}; font-size: 11px; font-weight: 600" dir="ltr">{ext}</span>
          </span>
        </span>'''

def book_thumb():
    return f'''<span aria-hidden="true" style="height: 110px; background: {LIVE_T}; display: flex; align-items: center; justify-content: center">
          <span style="width: 62px; height: 84px; border-radius: 8px; background: #FFFFFF; box-shadow: 0 4px 12px -4px rgba(11,79,72,0.35); display: flex; flex-direction: column; gap: 5px; padding: 10px 8px; box-sizing: border-box"><span style="font-family: {T}; font-size: 10px; font-weight: 600; color: #0B4F48">تمارين</span><span style="height: 3px; width: 80%; border-radius: 2px; background: rgba(11,79,72,0.2)"></span><span style="height: 3px; width: 60%; border-radius: 2px; background: rgba(11,79,72,0.2)"></span></span>
        </span>'''

def add_menu():
    def item(d, label, line):
        return f'''<button role="menuitem" style="width: 100%; min-height: 56px; border: 0; border-radius: 12px; background: transparent; display: flex; align-items: center; gap: 12px; padding: 6px 12px; font-family: {B}; text-align: start; color: {INK}">
          <span aria-hidden="true" style="width: 36px; height: 36px; border-radius: 11px; background: {S2}; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(d, 18, 2)}</span>
          <span style="display: flex; flex-direction: column; gap: 1px"><span style="font-size: 15px; font-weight: 500">{label}</span><span style="font-size: 12px; color: {MUTED}">{line}</span></span>
        </button>'''
    return f'''<div role="menu" style="position: absolute; top: 58px; inset-inline-end: 0; width: 290px; background: {S1}; border-radius: 18px; padding: 6px; box-shadow: 0 16px 40px -12px rgba(18,20,28,0.28), 0 0 0 1px #E6E8EF; z-index: 2">
        {item(BOOKS_I, 'كتاب من مكتبتي', 'اربط كتاباً آخر بهذا الكتاب')}
        {item(CAMERA, 'صورة أو مسح ضوئي', 'التقط صفحة أو اختر صورة')}
        {item(CLIP, 'ملف', 'PDF أو مستند أو عرض')}
      </div>'''

def resources_section(menu=False):
    tiles = ''.join([
        res_tile(book_thumb(), 'كتاب التمارين – الرياضيات، الصف الخامس', 'كتاب · 96 صفحة'),
        res_tile(photo_thumb(-3), 'ملاحظاتي على الكسور', 'صورة · 3 نوفمبر'),
        res_tile(photo_thumb(2), 'ورقة عمل المعلمة', 'مسح ضوئي · 3 صفحات'),
        res_tile(file_thumb('PDF', '#FDE8E8', '#9B1C1C'), 'ملخص الوحدة الأولى', 'PDF · 2.4 م.ب'),
    ])
    return f'''<div style="position: relative; display: flex; flex-direction: column; gap: 14px">
    {small_head('مصادر ذات صلة', 'كتب وصور وملفات مع هذا الكتاب', 'أضف')}
    {add_menu() if menu else ''}
    <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px">
      {tiles}
    </div>
    </div>'''

def resources_only():
    return f'''<div style="width: 770px; margin: 0 auto; padding-top: 30px">
    {resources_section(menu=True)}
  </div>'''

# ---------- Book details ----------
SECTIONS = [
    ('الكسور', 'ص 8–41', [('الكسور المتكافئة', 9, 3), ('جمع الكسور وطرحها', 12, 2), ('ضرب الكسور', 8, 1), ('قسمة الكسور', 7, 0)]),
    ('الكسور العشرية', 'ص 42–77', [('القيمة المكانية', 6, 2), ('مقارنة الكسور العشرية', 5, 1), ('العمليات على الكسور العشرية', 10, 0)]),
    ('الهندسة', 'ص 78–112', [('المضلّعات', 8, 0), ('المحيط والمساحة', 11, 0)]),
]
BOOK = 'الرياضيات – الصف الخامس، الفصل الأول'

def count_word(n):
    return f'{n} معلومات' if 3 <= n <= 10 else f'{n} معلومة'

def topic_row(name, n, lvl, first):
    sep = '' if first else f'border-top: 1px solid {S3};'
    return f'''<a href="TopicView.dc.html" style="{sep} min-height: 64px; padding: 10px 4px; display: flex; align-items: center; gap: 14px; color: inherit; text-decoration: none">
          <span style="flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0">
            <span style="font-size: 16px; font-weight: 600">{name}</span>
            <span style="font-size: 13px; color: {MUTED}">{count_word(n)}</span>
          </span>
          <span style="display: flex; align-items: center; gap: 8px; min-width: 92px; justify-content: flex-end">{meter(lvl)}<span style="font-size: 13px; color: {FAINT if lvl == 0 else MUTED}; min-width: 44px">{LEVEL[lvl]}</span></span>
          <span style="color: {FAINT}; display: flex">{icon(CHEV, 18, 2)}</span>
        </a>'''

def rows_of(topics):
    return '\n'.join(topic_row(n, c, l, i == 0) for i, (n, c, l) in enumerate(topics))

# A: the section's title outside its card, as a small section heading
def section_out(title, pages, topics):
    return f'''<div style="display: flex; flex-direction: column; gap: 8px; margin-top: 6px">
        <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding: 0 6px">
          <h3 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 18px">{title}</h3>
          <span style="font-size: 13px; color: {FAINT}">{pages}</span>
        </div>
        <div style="background: {S1}; border-radius: 24px; padding: 6px 18px; display: flex; flex-direction: column">
          {rows_of(topics)}
        </div>
      </div>'''

# B: the title inside its card, in the title font, a hairline under it
def section_in(title, pages, topics):
    return f'''<div style="background: {S1}; border-radius: 24px; padding: 18px 18px 6px; display: flex; flex-direction: column">
        <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding: 0 4px 12px; border-bottom: 1px solid {S3}">
          <h3 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 19px">{title}</h3>
          <span style="font-size: 13px; color: {FAINT}">{pages}</span>
        </div>
        {rows_of(topics)}
      </div>'''

def book_details(section, menu=False):
    secs = '\n'.join(section(*s) for s in SECTIONS)
    dropdown = f'''<div role="menu" style="position: absolute; top: 72px; inset-inline-end: 0; width: 220px; background: {S1}; border-radius: 18px; padding: 6px; box-shadow: 0 16px 40px -12px rgba(18,20,28,0.28), 0 0 0 1px #E6E8EF; z-index: 2">
        <button role="menuitem" style="width: 100%; height: 44px; border: 0; border-radius: 12px; background: transparent; display: flex; align-items: center; gap: 10px; padding: 0 12px; font-family: {B}; font-size: 15px; color: {INK}">{icon(PENCIL, 18, 2)}أعد التسمية</button>
        <button role="menuitem" style="width: 100%; height: 44px; border: 0; border-radius: 12px; background: transparent; display: flex; align-items: center; gap: 10px; padding: 0 12px; font-family: {B}; font-size: 15px; color: #B42318">{icon(TRASH, 18, 2)}أزل الكتاب</button>
      </div>''' if menu else ''
    return f'''<div style="width: 770px; margin: 0 auto; padding-top: 16px; display: flex; flex-direction: column; gap: 14px; position: relative">
    {topbar()}
    {dropdown}
    <div style="background: {S1}; border-radius: 28px; padding: 20px; display: flex; gap: 22px; align-items: stretch">
      {cover('132px', 184, 16, ACC_T, '#2E1A78', 'الرياضيات')}
      <div style="flex: 1; display: flex; flex-direction: column; gap: 10px; min-width: 0">
        <h1 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 26px; line-height: 1.35">{BOOK}</h1>
        <span style="font-size: 14px; color: {MUTED}">148 صفحة</span>
        <a href="BookItems.dc.html" style="margin-top: 2px; background: {S2}; border-radius: 18px; padding: 12px 14px; display: flex; align-items: center; gap: 14px; color: inherit; text-decoration: none">
          <span style="flex: 1; display: flex; flex-direction: column; gap: 8px">
            <span style="display: flex; align-items: baseline; gap: 6px"><span style="font-size: 13px; color: {MUTED}">تعلّمت</span><span style="font-family: {T}; font-size: 24px; font-weight: 500; line-height: 1">42</span><span style="font-size: 13px; color: {MUTED}">من 76 معلومة</span></span>
            <span style="height: 6px; border-radius: 3px; background: {S3}; position: relative; overflow: hidden"><span style="position: absolute; inset: 0 0 0 auto; width: 55%; border-radius: 3px; background: {LIVE}"></span></span>
          </span>
          <span style="display: flex; align-items: center; gap: 4px; font-size: 14px; font-weight: 500; color: {ACC}">كل المعلومات{icon(CHEV, 18, 2)}</span>
        </a>
        <div style="display: flex; gap: 8px; margin-top: auto">
          <a href="#" style="height: 48px; padding: 0 22px; border-radius: 24px; background: {INK}; color: #FFFFFF; text-decoration: none; display: inline-flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 500">{icon(BOOK_OPEN, 18, 2)}افتح الكتاب</a>
          <a href="PracticeBookScope.dc.html" style="height: 48px; padding: 0 20px; border-radius: 24px; background: {S2}; color: {INK}; text-decoration: none; display: inline-flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 500">{icon(HELP, 18, 2)}تدرّب</a>
        </div>
      </div>
    </div>
    {plans_section()}
    {practice_section()}
    <h2 style="margin: 10px 4px 0; font-family: {T}; font-weight: 600; font-size: 22px">الأقسام</h2>
    {secs}
    {resources_section()}
  </div>'''

# ---------- All the book's items, filtered (the topic's items view) ----------
def chip(label, on=False, count=None):
    c = f'<span style="opacity: 0.7">{count}</span>' if count is not None else ''
    style = f'background: {INK}; color: #FFFFFF' if on else f'background: {S1}; color: {INK}'
    return f'<button style="height: 40px; border: 0; border-radius: 20px; padding: 0 14px; {style}; font-family: {B}; font-size: 14px; font-weight: 500; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap">{label}{c}</button>'

def chip_row(label, chips):
    return f'''<div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap">
        <span style="font-size: 13px; color: {FAINT}; min-width: 52px">{label}</span>
        {''.join(chips)}
      </div>'''

def GROUPS_():
  return [
    ('الكسور', 'الكسور المتكافئة', [
        ('concept', 'الكسور المتكافئة', 'كسور مختلفة الشكل لها القيمة نفسها.', 3),
        ('skill', 'إيجاد كسر مكافئ', 'نضرب البسط والمقام في العدد نفسه أو نقسمهما عليه.', 3),
        ('term', 'البسط', 'العدد فوق خط الكسر، ويدل على عدد الأجزاء المأخوذة.', 3),
        ('term', 'المقام', 'العدد تحت خط الكسر، ويدل على عدد الأجزاء المتساوية للكل.', 3),
        ('rule', 'اختبار التكافؤ', 'يتكافأ كسران إذا تساوى حاصلا الضرب التبادلي.', 2),
        ('skill', 'كتابة الكسر في أبسط صورة', 'نقسم البسط والمقام على العامل المشترك الأكبر.', 2),
        ('concept', 'العامل المشترك الأكبر', 'أكبر عدد يقسم البسط والمقام معاً.', 2),
        ('term', 'الكسر الاعتيادي', 'عدد يُكتب على صورة بسط فوق مقام، والمقام لا يساوي صفراً.', 3),
        ('skill', 'المقارنة بالكسور المتكافئة', 'نوحّد المقامات ثم نقارن البسطين.', 1)]),
    ('الكسور', 'جمع الكسور وطرحها', ITEMS),
    ('الكسور', 'ضرب الكسور', [
        ('rule', 'ضرب كسرين', 'نضرب البسط في البسط والمقام في المقام، ثم نبسّط.', 1),
        ('skill', 'الاختصار قبل الضرب', 'نقسم بسطاً ومقاماً متقابلين على عامل مشترك قبل الضرب.', 0),
        ('term', 'الكسر الأحادي', 'كسر بسطه 1، مثل 1/4.', 2),
        ('rule', 'ضرب كسر في عدد صحيح', 'نضرب البسط في العدد ونُبقي المقام.', 1),
        ('concept', 'الضرب بكسر أصغر من 1', 'يكون الناتج أصغر من العدد المضروب.', 0),
        ('skill', 'ضرب الأعداد الكسرية', 'نحوّلها إلى كسور غير فعلية ثم نضرب.', 0),
        ('term', 'الكسر غير الفعلي', 'كسر بسطه أكبر من مقامه أو يساويه.', 1),
        ('formula', 'ضرب الكسور', 'أ/ب × ج/د = (أ×ج) ÷ (ب×د)', 0)]),
  ]

def topic_group(section, topic, items):
    total = len(items)
    tiles = '\n'.join(item_tile(*i, bg=S2) for i in items)
    more = ''
    return f'''<div style="background: {S1}; border-radius: 24px; padding: 18px; display: flex; flex-direction: column; gap: 12px">
        <a href="TopicView.dc.html" style="display: flex; align-items: center; gap: 12px; color: inherit; text-decoration: none">
          <span style="flex: 1; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 12px; color: {FAINT}">{section}</span><span style="font-size: 17px; font-weight: 600">{topic}</span></span>
          <span style="font-size: 13px; color: {MUTED}">{count_word(total)}</span>
          <span style="color: {FAINT}; display: flex">{icon(CHEV, 18, 2)}</span>
        </a>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px">
          {tiles}
        </div>
        {more}
      </div>'''

def practise_btn(href='PracticeBookScope.dc.html'):
    return f'<a href="{href}" style="height: 44px; flex-shrink: 0; border-radius: 22px; background: {S1}; {RING}; padding: 0 16px; display: inline-flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 500; color: {INK}; text-decoration: none">{icon(HELP, 18, 2)}تدرّب</a>'

# One layout for both items pages (the book's, a topic's): path, title,
# optional summary, a stat card, type + level filters, then the cards.
def items_page(path, title, summary, big, big_label, end, body, practise='PracticeBookScope.dc.html'):
    para = f'<p style="margin: 0; font-size: 16px; line-height: 1.75; color: {MUTED}; max-width: 640px">{summary}</p>' if summary else ''
    return f'''<div style="width: 770px; margin: 0 auto; padding-top: 16px; display: flex; flex-direction: column; gap: 14px">
    {topbar(False)}
    <div style="padding: 4px 4px 0; display: flex; flex-direction: column; gap: 8px">
      <span style="font-size: 14px; color: {FAINT}">{path}</span>
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px"><h1 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 30px">{title}</h1>{practise_btn(practise)}</div>
      {para}
    </div>
    <div style="background: {ACC_T}; color: #2E1A78; border-radius: 24px; padding: 16px 20px; display: flex; align-items: center; justify-content: space-between; gap: 16px">
      <span style="display: flex; align-items: baseline; gap: 8px"><span style="font-family: {T}; font-size: 36px; font-weight: 500; line-height: 1">{big}</span><span style="font-size: 15px">{big_label}</span></span>
      <span style="display: flex; align-items: center; gap: 10px">{end}</span>
    </div>
    <div style="display: flex; flex-direction: column; gap: 10px; padding: 4px 0">
      {chip_row('النوع', [chip('الكل', True), chip('مصطلح'), chip('مفهوم'), chip('قانون'), chip('قاعدة'), chip('مهارة')])}
      {chip_row('المستوى', [chip('الكل', True), chip('متقن'), chip('متوسط'), chip('مبتدئ'), chip('لم تبدأ')])}
    </div>
    {body}
  </div>'''

def book_items():
    groups = '\n'.join(topic_group(*g) for g in GROUPS_())
    learned = f'<span style="font-size: 13px">تعلّمت</span><span style="font-family: {T}; font-size: 22px; font-weight: 500">42</span>'
    return items_page(BOOK, 'معلومات الكتاب', '', 76, 'معلومة في هذا الكتاب', learned, groups)

# ---------- Topic view ----------
ITEMS = [
    ('rule', 'جمع كسرين لهما المقام نفسه', 'نجمع البسطين ونُبقي المقام كما هو، ثم نبسّط الناتج إن أمكن.', 3),
    ('concept', 'المقام المشترك', 'عدد يقبل القسمة على مقامات الكسور جميعها، نحتاجه لجمع كسور مقاماتها مختلفة.', 2),
    ('skill', 'توحيد المقامات', 'نضرب بسط الكسر ومقامه في العدد نفسه حتى تتساوى المقامات.', 2),
    ('term', 'الكسر الاعتيادي', 'عدد يُكتب على صورة بسط فوق مقام، والمقام لا يساوي صفراً.', 3),
    ('rule', 'طرح الكسور', 'نوحّد المقامات أولاً، ثم نطرح البسطين ونُبقي المقام.', 1),
    ('skill', 'تبسيط الناتج', 'نقسم البسط والمقام على أكبر عامل مشترك بينهما.', 0),
    ('term', 'العدد الكسري', 'عدد يتكوّن من عدد صحيح وكسر اعتيادي، مثل 2 و 1/3.', 2),
    ('formula', 'جمع كسرين مقاماهما مختلفان', 'أ/ب + ج/د = (أ×د + ب×ج) ÷ (ب×د)', 0),
    ('concept', 'الكسور المتكافئة في الجمع', 'كسور مختلفة الشكل لها القيمة نفسها، نستعملها لتوحيد المقامات.', 1),
    ('rule', 'طرح كسرين لهما المقام نفسه', 'نطرح البسطين ونُبقي المقام كما هو.', 2),
    ('skill', 'جمع الأعداد الكسرية', 'نجمع الأعداد الصحيحة، ثم الكسور، ثم نبسّط الناتج.', 1),
    ('concept', 'إعادة التجميع في الطرح', 'نحوّل واحداً صحيحاً إلى كسر عندما يكون الكسر المطروح أكبر.', 0),
]

def item_tile(t, name, desc, lvl, bg=S1):
    tname, tint, tink = TYPES[t]
    foot = f'<span style="display: flex; align-items: center; gap: 8px">{meter(lvl)}<span style="font-size: 12px; color: {MUTED}">{LEVEL[lvl]}</span></span>' if lvl else f'<span style="font-size: 12px; color: {FAINT}">لم تبدأ بعد</span>'
    return f'''<a href="TopicItemOpen.dc.html" style="background: {bg}; border-radius: 20px; padding: 14px; display: flex; flex-direction: column; gap: 8px; color: inherit; text-decoration: none; min-height: 150px; box-sizing: border-box">
        <span style="align-self: flex-start; border-radius: 999px; background: {tint}; color: {tink}; padding: 2px 9px; font-size: 12px; font-weight: 500">{tname}</span>
        <span style="font-size: 16px; font-weight: 600; line-height: 1.45">{name}</span>
        <span style="font-size: 14px; color: {MUTED}; line-height: 1.55; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden">{desc}</span>
        <span style="margin-top: auto">{foot}</span>
      </a>'''


# ---------- The same topic in other resources ----------
OTHER_RESOURCES = [
    ('كتاب التمارين – الرياضيات، الصف الخامس', 'كتاب', 'ص 14–19', BOOKS_I, LIVE_T, '#0B4F48', [
        ('skill', 'جمع كسرين مقاماهما مختلفان', 'تمارين على توحيد المقامات ثم الجمع، مع حلول مفصّلة.', 1),
        ('rule', 'طرح عدد كسري من عدد صحيح', 'نحوّل العدد الصحيح إلى كسر مقامه مقام الكسر ثم نطرح.', 0),
        ('concept', 'التقدير قبل الحساب', 'نقرّب الكسرين إلى أقرب نصف لنعرف إن كان الناتج معقولاً.', 2)]),
    ('ورقة عمل المعلمة', 'مسح ضوئي', '3 صفحات', CAMERA, '#FEF3E2', '#7A4B00', [
        ('skill', 'جمع الكسور على خط الأعداد', 'نمثّل كل كسر بقفزة على خط الأعداد ثم نقرأ الناتج.', 2),
        ('term', 'الكسور المتشابهة', 'كسور لها المقام نفسه.', 3)]),
    ('ملخص الوحدة الأولى', 'PDF', 'صفحتان', FILE, '#FDE8E8', '#9B1C1C', [
        ('rule', 'خطوات جمع الكسور', 'وحّد المقامات، اجمع البسطين، أبقِ المقام، ثم بسّط.', 1)]),
]


def other_resources():
    cards = ''
    for title, kind, where, ic, tint, ink, items in OTHER_RESOURCES:
        tiles = '\n'.join(item_tile(*i, bg=S2) for i in items)
        cards += f'''<div style="background: {S1}; border-radius: 24px; padding: 18px; display: flex; flex-direction: column; gap: 12px">
        <a href="#" style="display: flex; align-items: center; gap: 12px; color: inherit; text-decoration: none">
          <span aria-hidden="true" style="width: 44px; height: 44px; border-radius: 14px; background: {tint}; color: {ink}; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(ic, 20, 2)}</span>
          <span style="flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0"><span style="font-size: 16px; font-weight: 600">{title}</span><span style="font-size: 12.5px; color: {MUTED}">{kind} · {where} · {count_word(len(items))}</span></span>
          <span style="display: flex; align-items: center; gap: 4px; font-size: 14px; font-weight: 500; color: {ACC}">افتح{icon(CHEV, 16, 2)}</span>
        </a>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px">
          {tiles}
        </div>
      </div>'''
    return f'''<div style="display: flex; flex-direction: column; gap: 12px; margin-top: 10px">
      <div style="display: flex; flex-direction: column; gap: 2px; padding: 0 4px"><h2 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 22px">في مصادر أخرى</h2><span style="font-size: 14px; color: {MUTED}">معلومات من الموضوع نفسه في كتبك وصورك وملفاتك</span></div>
      {cards}
    </div>'''


def topic_view():
    tiles = '\n'.join(item_tile(*i, bg=S2) for i in ITEMS)
    card = f'''<div style="background: {S1}; border-radius: 24px; padding: 18px">
      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px">
        {tiles}
      </div>
    </div>'''
    card += other_resources()
    level = f'<span style="font-size: 13px">متوسط المستوى</span>{meter(2, True)}<span style="font-size: 15px; font-weight: 600">متوسط</span>'
    return items_page('الرياضيات – الصف الخامس › الكسور', 'جمع الكسور وطرحها',
        'كيف نجمع الكسور ونطرحها، سواء تساوت مقاماتها أو اختلفت: توحيد المقامات بالكسور المتكافئة، ثم جمع البسطين أو طرحهما، وتبسيط الناتج وكتابته عدداً كسرياً عند الحاجة.',
        12, 'معلومة في هذا الموضوع', level, card, 'PracticeTopicScope.dc.html')

# ---------- Practice start, scoped: sections and topics to pick ----------
CHECK = '<path d="m5 12 5 5 9-10"></path>'
DASH = '<path d="M6 12h12"></path>'

def checkbox(state):  # 'on' | 'part' | 'off'
    if state == 'off':
        return f'<span aria-hidden="true" style="width: 22px; height: 22px; border-radius: 7px; box-shadow: inset 0 0 0 1.5px #C9CCD6; flex-shrink: 0"></span>'
    return f'<span aria-hidden="true" style="width: 22px; height: 22px; border-radius: 7px; background: {INK}; color: #FFFFFF; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(CHECK if state == "on" else DASH, 15, 2.6)}</span>'

def tchip(label, on):
    style = f'background: {INK}; color: #FFFFFF' if on else f'background: {S2}; color: {INK}'
    return f'<button aria-pressed="{str(on).lower()}" style="height: 36px; border: 0; border-radius: 18px; padding: 0 12px; {style}; font-family: {B}; font-size: 13.5px; font-weight: 500; white-space: nowrap">{label}</button>'

def scope_section(title, topics, picked):
    n = sum(1 for t in topics if t[0] in picked)
    state = 'on' if n == len(topics) else 'part' if n else 'off'
    chips = ''.join(tchip(t[0], t[0] in picked) for t in topics)
    return f'''<div style="display: flex; flex-direction: column; gap: 10px; padding: 12px 0; border-top: 1px solid {S3}">
        <button role="checkbox" aria-checked="{'mixed' if state == 'part' else str(state == 'on').lower()}" style="border: 0; background: transparent; padding: 0; display: flex; align-items: center; gap: 10px; font-family: {B}; color: {INK}; text-align: start; min-height: 32px">{checkbox(state)}<span style="flex: 1; font-size: 15px; font-weight: 600">{title}</span><span style="font-size: 12px; color: {FAINT}">{n} من {len(topics)}</span></button>
        <div style="display: flex; flex-wrap: wrap; gap: 6px; padding-inline-start: 32px">{chips}</div>
      </div>'''

def practice_sheet(title, line, picked, top=60):
    secs = ''.join(scope_section(s[0], s[2], picked) for s in SECTIONS)
    kind = lambda on, d, name, l: f'''<button aria-pressed="{str(on).lower()}" style="border: 0; border-radius: 20px; background: {ACC_T if on else S2}; color: {'#2E1A78' if on else INK}; padding: 14px; text-align: start; display: flex; align-items: center; gap: 12px; font-family: {B}"><span style="width: 40px; height: 40px; border-radius: 14px; background: #FFFFFF; color: {ACC if on else INK}; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(d, 22, 2.2)}</span><span style="display: flex; flex-direction: column; gap: 2px"><span style="font-size: 16px; font-weight: 600">{name}</span><span style="font-size: 13px; color: {'#4A3A8C' if on else MUTED}">{l}</span></span></button>'''
    seg = lambda label, on: f'<button aria-pressed="{str(on).lower()}" style="flex: 1; height: 40px; border: 0; border-radius: 12px; background: {S1 if on else "transparent"}; {"box-shadow: 0 1px 2px rgba(18,20,28,0.12);" if on else ""} color: {INK if on else MUTED}; font-family: {B}; font-size: 15px; font-weight: {600 if on else 500}">{label}</button>'
    step = lambda label, d: f'<button aria-label="{label}" style="width: 44px; height: 44px; border: 0; border-radius: 22px; background: {S2}; color: {INK}; display: flex; align-items: center; justify-content: center">{icon(d, 20, 2.2)}</button>'
    return f'''<div style="position: absolute; inset: 0; background: rgba(15,16,18,0.42)"></div>
  <div role="dialog" aria-label="{title}" style="position: absolute; top: {top}px; left: 50%; transform: translateX(-50%); width: 560px; background: {S1}; border-radius: 28px; padding: 22px; box-sizing: border-box; display: flex; flex-direction: column; gap: 16px; box-shadow: 0 24px 60px -20px rgba(18,20,28,0.45)">
    <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 12px">
      <span style="display: flex; flex-direction: column; gap: 2px"><h2 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 22px">{title}</h2><span style="font-size: 14px; color: {MUTED}">{line}</span></span>
      <button aria-label="إغلاق" style="width: 40px; height: 40px; border: 0; border-radius: 20px; background: {S2}; color: {INK}; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(X, 18, 2.2)}</button>
    </div>
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px">
      {kind(True, HELP, 'اختبار', 'أسئلة تُصحَّح لك، مع السبب')}
      {kind(False, LAYERS, 'بطاقات', 'تذكّر، ثم قيّم نفسك')}
    </div>
    <div style="display: flex; flex-direction: column">
      <div style="display: flex; align-items: center; justify-content: space-between; padding-bottom: 8px"><span style="font-size: 14px; font-weight: 600; color: {MUTED}">ماذا تتدرّب؟</span><button style="border: 0; background: transparent; font-family: {B}; font-size: 14px; font-weight: 500; color: {ACC}; height: 36px">اختر الكل</button></div>
      {secs}
    </div>
    <div style="display: flex; flex-direction: column; gap: 8px">
      <span style="font-size: 14px; font-weight: 600; color: {MUTED}">ركّز على</span>
      <div style="display: flex; gap: 4px; padding: 4px; border-radius: 16px; background: {S2}">{seg('الأضعف', True)}{seg('ما تعلّمته', False)}{seg('الكل', False)}</div>
    </div>
    <div style="display: flex; align-items: center; justify-content: space-between">
      <span style="font-size: 14px; font-weight: 600; color: {MUTED}">عدد الأسئلة</span>
      <div style="display: flex; align-items: center; gap: 6px">{step('أقل', '<path d="M5 12h14"></path>')}<span style="min-width: 40px; text-align: center; font-family: {T}; font-size: 22px; font-weight: 500">10</span>{step('أكثر', PLUS)}</div>
    </div>
    <button style="height: 56px; border: 0; border-radius: 18px; background: {INK}; color: #FFFFFF; font-family: {B}; font-size: 16px; font-weight: 600">ابدأ</button>
  </div>'''

def item_sheet():
    tname, tint, tink = TYPES['rule']
    return f'''<div style="position: absolute; inset: 0; background: rgba(15,16,18,0.42)"></div>
  <div role="dialog" aria-label="جمع كسرين لهما المقام نفسه" style="position: absolute; top: 120px; left: 50%; transform: translateX(-50%); width: 500px; background: {S1}; border-radius: 28px; padding: 22px; box-sizing: border-box; display: flex; flex-direction: column; gap: 14px; box-shadow: 0 24px 60px -20px rgba(18,20,28,0.45)">
    <div style="display: flex; align-items: center; justify-content: space-between">
      <span style="font-size: 13px; color: {FAINT}">الرياضيات › جمع الكسور وطرحها</span>
      <button aria-label="إغلاق" style="width: 40px; height: 40px; border: 0; border-radius: 20px; background: {S2}; color: {INK}; display: flex; align-items: center; justify-content: center">{icon(X, 18, 2.2)}</button>
    </div>
    <span style="display: flex; align-items: center; gap: 10px"><span style="border-radius: 999px; background: {tint}; color: {tink}; padding: 2px 9px; font-size: 12px; font-weight: 500">{tname}</span>{meter(3)}<span style="font-size: 13px; color: {MUTED}">متقن</span></span>
    <h2 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 22px">جمع كسرين لهما المقام نفسه</h2>
    <p style="margin: 0; font-size: 16px; line-height: 1.75; color: {MUTED}">نجمع البسطين ونُبقي المقام كما هو، ثم نبسّط الناتج إن أمكن.</p>
    <div style="background: {S2}; border-radius: 16px; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px">
      <span style="font-size: 12px; color: {FAINT}">مثال</span>
      <span style="font-size: 16px">2/7 + 3/7 = 5/7</span>
    </div>
    <div style="display: flex; flex-direction: column; gap: 8px; font-size: 14px; color: {MUTED}">
      <span style="display: flex; align-items: center; gap: 8px">{icon(FILE, 16, 2)}الرياضيات – الصف الخامس، الفصل الأول · ص 12</span>
      <span style="display: flex; align-items: center; gap: 8px">{icon(CAL, 16, 2)}تعلّمتها في 28 أكتوبر</span>
    </div>
    <div style="display: flex; gap: 8px; margin-top: 4px">
      <button style="flex: 1; height: 48px; border: 0; border-radius: 24px; background: {ACC_T}; color: {ACC}; font-family: {B}; font-size: 15px; font-weight: 500; display: inline-flex; align-items: center; justify-content: center; gap: 8px">{icon(SPARK, 18, 2)}اشرح لي</button>
      <button style="flex: 1; height: 48px; border: 0; border-radius: 24px; background: {INK}; color: #FFFFFF; font-family: {B}; font-size: 15px; font-weight: 500; display: inline-flex; align-items: center; justify-content: center; gap: 8px">{icon(BOOK_OPEN, 18, 2)}افتح الصفحة</button>
    </div>
  </div>'''

files = {
    'BookCardB.dc.html': ('مكتبتي – البطاقة للتفاصيل وزرّ الفتح على الغلاف', 1280, 600, library(book_card_b)),
    'BookDetails.dc.html': ('تفاصيل الكتاب', 1280, 2560, book_details(section_out)),
    'BookDetailsMenu.dc.html': ('تفاصيل الكتاب – قائمة الخيارات', 1280, 560, book_details(section_out, menu=True)),
    'BookResourcesAdd.dc.html': ('مصادر ذات صلة – قائمة الإضافة', 1280, 520, resources_only()),
    'BookRename.dc.html': ('تفاصيل الكتاب – إعادة التسمية', 1280, 640, book_details(section_out) + rename_dialog()),
    'BookItems.dc.html': ('معلومات الكتاب – حسب الموضوع، تصفية بالنوع والمستوى', 1280, 2420, book_items()),
    'PracticeBookScope.dc.html': ('تدرّب – من الكتاب، يختار الأقسام والمواضيع', 1280, 1100, book_details(section_out) + practice_sheet('تدرّب على الكتاب', BOOK, {'الكسور المتكافئة', 'جمع الكسور وطرحها', 'القيمة المكانية'}, 40)),
    'PracticeTopicScope.dc.html': ('تدرّب – من الموضوع، الموضوع مختار', 1280, 1100, topic_view() + practice_sheet('تدرّب على جمع الكسور وطرحها', BOOK + ' · 12 معلومة', {'جمع الكسور وطرحها'}, 40)),
    'TopicView.dc.html': ('الموضوع', 1280, 2420, topic_view()),
    'TopicItemOpen.dc.html': ('الموضوع – نافذة المعلومة', 1280, 1000, topic_view() + item_sheet()),
}
for name, (title, w, h, body) in files.items():
    with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
        f.write(page(title, w, h, body))
print('ok')
