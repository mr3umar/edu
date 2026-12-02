"""Sailor · chat lines (2026-12-01): the conversation in the panel, today's look beside two ways to drop its lines
(the companion's answer on a tint, no hairline, steps apart by space). Day and night. Values only from sailor_tokens."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sailor_tokens import T, T_NIGHT, S, write_board

DAY, NIGHT = S['pairs']['light'], S['pairs']['dark']

VARIANTS = [
    ('A', 'اليوم', 'إجابة بيضاء بخط رفيع، وخط بين الخطوات', 'today'),
    ('B', 'لون الرمل', 'إجابة على لون الرمل الفاتح، بلا خطوط، الخطوات بمسافة', 'sand'),
    ('B2', 'لون الرمل مع خط', 'إجابة على لون الرمل، وخط بين الخطوات بلون الرمل أغمق قليلاً', 'sand-line'),
    ('C', 'رمادي هادئ', 'إجابة على سطح رمادي فاتح، بلا خطوط، الخطوات بمسافة', 'grey'),
    ('C2', 'رمادي مع خط', 'إجابة على الرمادي، وخط بين الخطوات بالرمادي أغمق قليلاً', 'grey-line'),
]


def phone(kind, night):
    t = T_NIGHT if night else T
    p = NIGHT if night else DAY
    ring = t['card-ring']
    hair = f'box-shadow: 0 0 0 1px {ring};' if ring != 'transparent' else ''
    if kind == 'today':
        answer_bg, answer_edge, step_gap, step_line = t['surface'], hair, 0, True
    elif kind.startswith('sand'):
        answer_bg, answer_edge, step_gap, step_line = p['sand-tint'], '', 14, kind.endswith('line')
    else:
        answer_bg, answer_edge, step_gap, step_line = t['surface-2'], '', 14, kind.endswith('line')
    board_edge = hair if kind == 'today' else ''
    # the line between steps: today's the border grey; on a tint, the tint itself a step darker (10% of its ink)
    line_ink = p['sand-ink'] if kind.startswith('sand') else t['text']
    line = t['border'] if kind == 'today' else f'color-mix(in oklch, {answer_bg}, {line_ink} 10%)'
    # (edge to edge: the line runs across the whole bubble, past its 12 padding; 2026-12-01, the user)
    sep = f'border-top: 1px solid {line}; padding: 12px 12px 0; margin: 12px -12px 0;' if step_line else f'margin-top: {step_gap}px;'
    ink, muted = t['text'], t['text-muted']
    return f'''
<div class="phone" style="background:{t['surface']}">
  <div class="sea" style="background:linear-gradient(180deg,{p['sea-tint']} 0,{t['surface']} 64px)"></div>
  <div class="grab"><i style="background:{p['sea-ink']};opacity:.15"></i></div>
  <div class="head">
    <span class="round" style="background:{t['surface']};{hair}color:{ink}">›</span>
    <span class="tabs" style="background:{t['surface-3']}">
      <b style="background:{t['surface']};color:{ink}">المحادثة</b><b style="color:{muted}">السبورة</b><b style="color:{muted}">الملفات</b>
    </span>
    <span class="round ghost"></span>
  </div>
  <div class="chat">
    <div class="me" style="background:{p['sea-tint']};color:{p['sea-ink']}">كيف أجمع ١/٢ و ١/٣؟</div>
    <div class="ai" style="background:{answer_bg};{answer_edge}color:{ink}">
      <div class="board" style="background:{t['surface']};{board_edge}color:{ink}">
        <span>١/٢ + ١/٣</span><span class="eq">= ٣/٦ + ٢/٦</span><span class="eq">= ٥/٦</span>
      </div>
      <p>نوحّد المقامات أولاً: المقام المشترك للعددين ٢ و ٣ هو ٦.</p>
      <p style="{sep}">ثم نجمع البسطين: ٣ + ٢ = ٥، فيكون الناتج <span style="color:{t['accent']}">٥/٦</span>.</p>
      <p style="{sep}">هل تريد أن نجرّب مثالاً آخر معاً؟</p>
    </div>
    <div class="me" style="background:{p['sea-tint']};color:{p['sea-ink']}">نعم، مثال أصعب</div>
  </div>
  <div class="tools">
    <div class="field" style="background:{t['surface']};box-shadow:0 0 0 1px {t['border']};color:{t['text-faint']}">اكتب..</div>
  </div>
</div>'''


def column(code, name, note, kind):
    return f'''
<section class="col">
  <h2>{code} · {name}</h2>
  <p class="note">{note}</p>
  <div class="pair">
    <figure>{phone(kind, False)}<figcaption>نهار</figcaption></figure>
    <figure>{phone(kind, True)}<figcaption>ليل</figcaption></figure>
  </div>
</section>'''


html = f'''<title>Sailor chat lines</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600&display=swap" rel="stylesheet">
<style>
/* VOICE everyday design review: three versions of one chat, side by side
   IDEA the phone panel itself, drawn as built, so the lines can be counted
   PICTURE the six phone screens (three looks, day and night)
   COLOUR Sailor's tokens only: page bg, surface, sea and violet tints
   TYPE Readex Pro (the app's Arabic pairing)
   LAYOUT a row of three columns on a laptop, stacked on a phone */
* {{ box-sizing: border-box; min-width: 0; }}
body {{ margin: 0; background: {T['bg']}; color: {T['text']}; font: 15px/1.6 'Readex Pro', system-ui, sans-serif; }}
.wrap {{ padding-block: 32px 48px; padding-left: max(5vw, 16px, env(safe-area-inset-left, 0px)); padding-right: max(5vw, 16px, env(safe-area-inset-right, 0px)); max-width: 1320px; margin: 0 auto; }}
h1 {{ font-size: 28px; line-height: 1.2; margin: 0 0 6px; font-weight: 600; }}
.lead {{ margin: 0 0 28px; color: {T['text-muted']}; font-size: 15px; max-width: 70ch; }}
.cols {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 380px), 1fr)); gap: 28px; }}
h2 {{ font-size: 17px; margin: 0; font-weight: 600; }}
.note {{ margin: 2px 0 14px; color: {T['text-muted']}; font-size: 13px; }}
.pair {{ display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }}
figure {{ margin: 0; }}
figcaption {{ text-align: center; font-size: 13px; color: {T['text-muted']}; margin-top: 6px; }}
.phone {{ position: relative; border-radius: 20px; overflow: hidden; height: 600px; display: flex; flex-direction: column; font-size: 13px; }}
.sea {{ position: absolute; inset: 0 0 auto; height: 64px; }}
.grab {{ position: relative; height: 12px; display: flex; justify-content: center; padding-top: 5px; }}
.grab i {{ width: 36px; height: 4px; border-radius: 4px; }}
.head {{ position: relative; display: flex; align-items: center; gap: 6px; padding: 0 8px 4px; height: 42px; }}
.round {{ flex: none; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; font-size: 17px; }}
.round.ghost {{ visibility: hidden; }}
.tabs {{ margin: 0 auto; display: flex; gap: 2px; padding: 3px; border-radius: 999px; }}
.tabs b {{ font-weight: 500; padding: 4px 8px; border-radius: 999px; font-size: 13px; white-space: nowrap; }}
.chat {{ flex: 1; min-height: 0; padding: 8px 10px; display: flex; flex-direction: column; gap: 10px; overflow: hidden; }}
.me {{ align-self: flex-start; max-width: 80%; padding: 7px 12px; border-radius: 16px; }}
.ai {{ align-self: flex-end; width: 92%; padding: 10px 12px; border-radius: 16px; }}
.ai p {{ margin: 0; line-height: 1.7; }}
.board {{ border-radius: 12px; padding: 10px; margin-bottom: 10px; display: flex; flex-direction: column; align-items: center; direction: ltr; font-size: 15px; font-weight: 500; }}
.board .eq {{ font-size: 13px; }}
.tools {{ padding: 8px 10px 14px; }}
.field {{ height: 40px; border-radius: 999px; padding: 0 14px; display: flex; align-items: center; }}
@media (max-width: 440px) {{ .pair {{ grid-template-columns: minmax(0, 1fr); }} .phone {{ height: auto; }} }}
</style>
<div class="wrap" dir="rtl">
  <h1>خطوط المحادثة في البحّار</h1>
  <p class="lead">المحادثة نفسها بثلاث طرق. في A (اليوم) خط حول الإجابة وخطوط بين خطواتها. في B وC تُلوَّن الإجابة بلون هادئ فلا تحتاج خطاً، وتُفصل الخطوات بمسافة؛ وفي B2 وC2 بخط بلون الإجابة نفسه أغمق قليلاً. السبورة تبقى بيضاء كصورة داخل الإجابة. خطّا الرأس والحقل غير مرسومين: يظهران فقط عند التمرير.</p>
  <div class="cols">{''.join(column(*v) for v in VARIANTS)}</div>
</div>
'''

write_board(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out-board', 'SailorChatLines.html'), html)
