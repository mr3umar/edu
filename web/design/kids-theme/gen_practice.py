"""Sailor · practice section, options on a new canvas:
  1 · Sailor tiles: the two tiles redrawn with kit pieces (a message bottle on the beach for flashcards, a lighthouse islet for the quiz).
  3 · One "practise now" card: what to review now (the dulled items), flashcards + quiz as two buttons; a kit scene beside the text.
  3b · The same card on nature layers (sand → shallows → sea), like the plan cards.
All from the kit palette and pieces; the AI character only on the deck (not drawn here)."""
import json, math, sys, os
ROOT = sys.argv[1]
PREVIEW = len(sys.argv) > 2 and sys.argv[2] == 'preview'
here = os.path.dirname(os.path.abspath(__file__))
_G = {'__file__': f'{here}/gen_world4.py', '__name__': 'practice'}
_argv = sys.argv; sys.argv = ['x', os.path.dirname(ROOT), os.path.join(os.path.dirname(ROOT), 'clip.txt')]
exec(open(f'{here}/gen_world4.py').read().split('# ════════════ the world, shared by both zoom levels ════════════')[0], _G)
sys.argv = _argv
K = _G['world'](360, 200, []); C = K['C']

def bottle(x, y, s=1.0, rot=-22):
    """A message in a bottle, kit style: glass in three tones, a cork, the rolled note inside."""
    return (f'<g transform="translate({x} {y}) rotate({rot}) scale({s})"><ellipse cx="2" cy="12" rx="26" ry="4" fill="#000" opacity="0.12"></ellipse>'
            f'<rect x="-22" y="-9" width="34" height="18" rx="9" fill="#8FD3C8"></rect><rect x="-22" y="1" width="34" height="8" rx="4" fill="#6BBDB0"></rect>'
            f'<rect x="10" y="-5" width="12" height="10" rx="3" fill="#8FD3C8"></rect><rect x="10" y="1" width="12" height="4" rx="2" fill="#6BBDB0"></rect>'
            f'<rect x="21" y="-4" width="6" height="8" rx="1.5" fill="{C["wood"]}"></rect><rect x="21" y="0" width="6" height="4" rx="1" fill="{C["woodSh"]}"></rect>'
            f'<rect x="-15" y="-5" width="20" height="9" rx="2" fill="#FFF6DC"></rect><path d="M-12 -2 h14 M-12 1 h10" stroke="#C9A974" stroke-width="1"></path>'
            f'<rect x="-18" y="-7" width="22" height="3" rx="1.5" fill="#FFFFFF" opacity="0.55"></rect></g>')
def shell(x, y, s=1.0):
    return f'<g transform="translate({x} {y}) scale({s})"><path d="M-5 2 a5 5 0 0 1 10 0z" fill="#F7B9A1"></path><path d="M-3 2 L0 -2 M0 2 V-3 M3 2 L0 -2" stroke="#E38F72" stroke-width="0.9"></path></g>'
def crest(x, y, w=5, op=0.6):
    return f'<path d="M{x - w} {y} q{w} -{w * 0.9:.1f} {2 * w} 0 q-{w} -{w * 0.5:.1f} -{2 * w} 0z" fill="#FFFFFF" opacity="{op}"></path>'
def islet(x, y, r=26):
    b = K['blob']
    return (f'<path d="{b(x, y + 3, r, r * 0.6, 1.4, 1.25)}" fill="#8ADCF0" opacity="0.8"></path><path d="{b(x, y + 2, r, r * 0.6, 1.4, 1.03)}" fill="{C["sand"]}"></path>'
            f'<path d="{b(x, y + 4, r, r * 0.6, 1.4, 0.88)}" fill="{C["cliff"]}"></path><path d="{b(x, y, r, r * 0.6, 1.4, 0.88)}" fill="#8FD06A"></path>')

def scene_cards(W=172, H=96):
    """Flashcards: the bottle on the beach, a second note rolled beside it, water at the top corner."""
    return (f'<svg aria-hidden="true" width="100%" viewBox="0 0 {W} {H}" style="display: block">'
            f'<rect width="{W}" height="{H}" fill="#F7E3B2"></rect>'
            f'<path d="M0 0 H{W} V26 Q{W * 0.7:.0f} 40 {W * 0.45:.0f} 28 T0 34z" fill="#5CC3EE"></path>'
            f'<path d="M0 34 Q{W * 0.2:.0f} 28 {W * 0.45:.0f} 28 T{W} 26" stroke="#FFFFFF" stroke-width="3" fill="none" opacity="0.9"></path>'
            f'<path d="M0 38 Q{W * 0.2:.0f} 32 {W * 0.45:.0f} 32 T{W} 30" stroke="{C["wet"]}" stroke-width="5" fill="none" opacity="0.8"></path>'
            + crest(30, 14) + crest(120, 10, 4) + bottle(W * 0.55, 66, 1.05) +
            f'<g transform="translate({W * 0.2:.0f} 70) rotate(12)"><rect x="-10" y="-5" width="20" height="10" rx="5" fill="#FFF6DC"></rect><rect x="-10" y="1" width="20" height="4" rx="2" fill="#EAD9B0"></rect><path d="M-3 -5 V5" stroke="#C98F55" stroke-width="1.6"></path></g>'
            + shell(W * 0.86, 84) + shell(W * 0.1, 88, 0.8) + '</svg>')
def scene_quiz(W=172, H=96):
    """Quiz: a lighthouse on a rocky islet in the sea."""
    return (f'<svg aria-hidden="true" width="100%" viewBox="0 0 {W} {H}" style="display: block">'
            f'<rect width="{W}" height="{H}" fill="#5CC3EE"></rect>' + crest(24, 22) + crest(140, 30, 4) + crest(40, 80, 5, 0.5) + crest(150, 78) +
            islet(W * 0.52, 74, 34) + f'<g transform="translate({W * 0.52 - 6:.0f} 72) scale(1.05)">{K["lm_lighthouse"]()}</g>'
            f'<g transform="translate({W * 0.52 + 22:.0f} 76) scale(0.7)">{K["rocks"](1)}</g>'
            f'<path d="M{W * 0.52 + 6:.0f} 36 L{W * 0.8:.0f} 30 L{W * 0.8:.0f} 42z" fill="#FFF3B0" opacity="0.3"></path></svg>')
def scene_now(W=150, H=150):
    """Practise now: the bottle on the beach, the lighthouse beyond on the water."""
    return (f'<svg aria-hidden="true" width="{W}" height="{H}" viewBox="0 0 {W} {H}" style="display: block">'
            f'<rect width="{W}" height="{H}" fill="#5CC3EE"></rect>' + crest(22, 20) + crest(110, 14, 4) +
            islet(W * 0.68, 50, 22) + f'<g transform="translate({W * 0.68 - 5:.0f} 48) scale(0.8)">{K["lm_lighthouse"]()}</g>'
            f'<path d="M0 {H} V96 Q{W * 0.3:.0f} 82 {W * 0.6:.0f} 94 T{W} 92 V{H}z" fill="#F7E3B2"></path>'
            f'<path d="M0 96 Q{W * 0.3:.0f} 82 {W * 0.6:.0f} 94 T{W} 92" stroke="#FFFFFF" stroke-width="3" fill="none" opacity="0.9"></path>'
            + bottle(W * 0.42, 122, 1.1) + shell(W * 0.82, 136) + '</svg>')

GEM_DULL = '<svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" style="vertical-align: -3px"><path d="M6 3h12l4 6-10 12L2 9z" fill="#C7C2DC"></path><path d="M2 9h20M9 3l3 18 3-18" stroke="#FFFFFF" stroke-width="1.2" fill="none" opacity="0.35"></path></svg>'
GEM = '<svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" style="vertical-align: -3px"><path d="M6 3h12l4 6-10 12L2 9z" fill="#7C5CF0"></path><path d="M2 9h20M9 3l3 18 3-18" stroke="#FFFFFF" stroke-width="1.2" fill="none" opacity="0.55"></path></svg>'
ICON_CARDS = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="13" height="14" rx="2.5"></rect><path d="M8 7V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"></path></svg>'
ICON_QUIZ = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6"></path><path d="M12 17h.01"></path></svg>'

def header(t, sub):
    return (f'<span style="display: flex; flex-direction: column; gap: 4px; padding: 0 4px"><span style="font-size: 20px; font-weight: 600">{t}</span><span style="font-size: 13px; color: #4F5468; line-height: 1.5">{sub}</span></span>'
            '<div style="display: flex; align-items: center; min-height: 36px; margin-top: 4px; padding: 0 4px"><h2 style="margin: 0; font-size: 21px; font-weight: 600">تماريني</h2></div>')

def opt1():
    tile = lambda scene, name, meta, bg: (f'<a href="#" style="display: flex; flex-direction: column; border-radius: 24px; overflow: hidden; background: {bg}; text-decoration: none; color: #12141C; box-shadow: 0 0 0 1px rgba(0,0,0,0.04), 0 10px 20px -14px rgba(20,60,90,0.45)">'
                                          f'{scene}<span style="display: flex; flex-direction: column; gap: 4px; padding: 12px 14px 14px"><span style="font-size: 18px; font-weight: 600">{name}</span>'
                                          f'<span style="display: inline-flex; align-items: center; gap: 4px; font-size: 13px; color: #4F5468">{meta}</span></span></a>')
    return (header('١ · مربّعات البحّار', 'المربّعان نفسيهما بأشياء الطقم: زجاجة رسائل على الشاطئ للبطاقات، ومنارة على صخرة للاختبار')
            + '<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">'
            + tile(scene_cards(), 'بطاقات', f'{GEM_DULL}5 للمراجعة', '#FFFFFF')
            + tile(scene_quiz(), 'اختبار', f'آخر مرة +3 {GEM}', '#FFFFFF') + '</div>')
def opt3(layers=False):
    NOW_SCENE = scene_now(120, 132)
    gems = ''.join(GEM_DULL for _ in range(5))
    text = (f'<span style="display: flex; flex-direction: column; gap: 6px">'
            f'<span style="font-size: 18px; font-weight: 700">تدرّبي الآن</span>'
            f'<span style="font-size: 14px; line-height: 1.5; color: #3B4256">5 معلومات تحتاج مراجعة، من الكسور والجبر</span>'
            f'<span style="display: inline-flex; gap: 2px">{gems}</span>'
            f'<span style="font-size: 12px; color: #4F5468">آخر مرة +3 {GEM}</span></span>')
    buttons = (f'<span style="display: flex; gap: 8px">'
               f'<a href="#" style="flex: 1; height: 46px; border-radius: 16px; background: #12141C; color: #FFFFFF; display: inline-flex; align-items: center; justify-content: center; gap: 8px; font-size: 15px; font-weight: 600; text-decoration: none">{ICON_CARDS}بطاقات</a>'
               f'<a href="#" style="flex: 1; height: 46px; border-radius: 16px; background: #FFFFFF; color: #12141C; display: inline-flex; align-items: center; justify-content: center; gap: 8px; font-size: 15px; font-weight: 600; text-decoration: none; box-shadow: 0 0 0 1px #E3E5EC">{ICON_QUIZ}اختبار</a></span>')
    if not layers:
        body = (f'<div style="display: flex; flex-direction: column; gap: 14px; border-radius: 24px; background: #FFFFFF; padding: 14px; box-shadow: 0 0 0 1px #E8E9F1">'
                f'<div style="display: flex; gap: 14px; align-items: stretch"><span style="flex: 1; min-width: 0">{text}</span>'
                f'<span style="flex: 0 0 120px; border-radius: 18px; overflow: hidden">{NOW_SCENE}</span></div>'
                f'{buttons}</div>')
        return header('٣ · بطاقة «تدرّبي الآن»', 'بطاقة واحدة تقترح ما يُراجَع الآن (المعلومات التي خفتت)، والبطاقات والاختبار زرّان فيها؛ مشهد من الطقم بجانب النص') + body
    # 3b: on nature layers (sand → wet sand → shallows → sea), text on white
    W, H = 330, 236
    bands = [('#F7E3B2', 1.0), ('#EDD49B', 0.5), ('#8ADCF0', 0.8), ('#5CC3EE', 1.4)]
    tot = sum(w for _, w in bands); xs = [W]
    for _, w in bands: xs.append(xs[-1] - w / tot * W)
    ys = [k * H / 24 for k in range(25)]
    paths = ''
    for i, (col, _) in enumerate(bands):
        r_ = (lambda y: W + 40) if i == 0 else (lambda y, x0=xs[i], i=i: x0 + 8 * math.sin(y / 24 + i * 1.7))
        l_ = (lambda y: -40) if i == len(bands) - 1 else (lambda y, x0=xs[i + 1], i=i: x0 + 8 * math.sin(y / 24 + (i + 1) * 1.7))
        paths += f'<path d="M' + ' L'.join(f'{r_(y):.1f} {y:.1f}' for y in ys) + ' L' + ' L'.join(f'{l_(y):.1f} {y:.1f}' for y in reversed(ys)) + f'Z" fill="{col}"></path>'
    art = (f'<svg aria-hidden="true" width="100%" viewBox="0 0 {W} {H}" style="display: block; position: absolute; inset: 0; height: 100%" preserveAspectRatio="xMidYMid slice">{paths}'
           + crest(60, 40) + crest(30, 120, 4) + crest(80, 190) + islet(64, 92, 26) + f'<g transform="translate(58 90) scale(0.95)">{K["lm_lighthouse"]()}</g>'
           + bottle(128, 150, 1.0, -14) + shell(250, 150) + shell(300, 40, 0.8) + '</svg>')
    body = (f'<div style="position: relative; height: {H}px; border-radius: 24px; overflow: hidden; box-shadow: 0 0 0 1px rgba(0,0,0,0.04), 0 10px 20px -14px rgba(20,60,90,0.45)">{art}'
            f'<span style="position: absolute; top: 12px; inset-inline-start: 12px; max-width: 64%; padding: 12px 14px; border-radius: 18px; background: rgba(255,255,255,0.94)">{text}</span>'
            f'<span style="position: absolute; bottom: 12px; inset-inline: 12px">{buttons}</span></div>')
    return header('٣ب · «تدرّبي الآن» على طبقات الطبيعة', 'البطاقة نفسها على طبقات (رمل ← ضحل ← بحر) مثل بطاقات الخطط، والنص على أبيض') + body

# ── option 4: two cards, not sailing: fanned flashcards (the idea the user liked) + a new quiz idea (answer chips) ──
SUN = dict(bg='#FFF3D6', ink='#4A3500', card='#FFFFFF', card2='#FFE29A', card3='#FFC93D', edge='#F1D9A0')
SKY = dict(bg='#E3F4FC', ink='#0D3346', bubble='#FFFFFF', chip='#FFFFFF', ok='#DDF5E4', okInk='#2F7F48', accent='#5CC3EE')
def art_cards(W=150, H=104):
    """Fanned flashcards: back card, middle card with a check, front card with a question mark."""
    def card(x, y, rot, fill, inner=''):
        return (f'<g transform="translate({x} {y}) rotate({rot})"><rect x="-30" y="-38" width="60" height="76" rx="10" fill="#000" opacity="0.08" transform="translate(2 4)"></rect>'
                f'<rect x="-30" y="-38" width="60" height="76" rx="10" fill="{fill}"></rect>{inner}</g>')
    q = '<path d="M-7 -10 a7 7 0 1 1 9.6 6.5c-1.6.7-2.6 2.1-2.6 3.8v1.6" stroke="#4A3500" stroke-width="4" fill="none" stroke-linecap="round"></path><circle cx="0" cy="12" r="2.6" fill="#4A3500"></circle>'
    ck = '<path d="M-10 0 L-3 7 L11 -8" stroke="#2F7F48" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"></path>'
    lines = '<path d="M-16 -18 h32 M-16 -10 h22" stroke="#E8D3A0" stroke-width="3" stroke-linecap="round"></path>'
    return (f'<svg aria-hidden="true" width="100%" viewBox="0 0 {W} {H}" style="display: block">'
            + card(W / 2 + 36, H / 2 + 4, 14, SUN['card3']) + card(W / 2 + 18, H / 2, 6, SUN['card2'], f'<g transform="translate(8 -4)">{ck}</g>') + card(W / 2 - 18, H / 2 + 2, -8, SUN['card'], lines.replace('-18', '-24').replace('-10', '-16') + f'<g transform="translate(0 10)">{q}</g>')
            + '</svg>')
def art_quiz(W=150, H=118):
    """A question bubble and three answer chips; one is chosen and right."""
    bub = (f'<g transform="translate({W / 2 + 18} 26)"><rect x="-34" y="-17" width="68" height="34" rx="12" fill="{SKY["bubble"]}"></rect><path d="M-14 15 L-22 26 L-4 15z" fill="{SKY["bubble"]}"></path>'
           f'<path d="M-6 -6 a6 6 0 1 1 8.2 5.5c-1.4.6-2.2 1.8-2.2 3.2v1" stroke="{SKY["accent"]}" stroke-width="3.2" fill="none" stroke-linecap="round"></path><circle cx="0" cy="9" r="2" fill="{SKY["accent"]}"></circle></g>')
    def chip(y, fill, mark=''):
        return (f'<g transform="translate({W / 2 - 4} {y})"><rect x="-46" y="-11" width="92" height="22" rx="11" fill="{fill}"></rect>'
                f'<circle cx="34" cy="0" r="6.5" fill="none" stroke="#B9D7E6" stroke-width="2"></circle>{mark}'
                f'<path d="M-36 0 h{44 if fill == SKY["chip"] else 52}" stroke="#CFE3EE" stroke-width="3.2" stroke-linecap="round"></path></g>')
    tick = f'<circle cx="34" cy="0" r="7.5" fill="{SKY["okInk"]}"></circle><path d="M30.5 0 L33 2.6 L37.5 -2.4" stroke="#FFFFFF" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"></path>'
    return (f'<svg aria-hidden="true" width="100%" viewBox="0 0 {W} {H}" style="display: block">{bub}'
            + chip(60, SKY['chip']) + chip(83, SKY['ok'], tick).replace('stroke="#CFE3EE"', 'stroke="#A9D9B8"') + chip(106, SKY['chip']) + '</svg>')
def opt4(stacked=False):
    gems = ''.join(GEM_DULL for _ in range(5))
    fc_meta = f'<span style="display: inline-flex; gap: 2px">{gems}</span><span style="font-size: 12.5px; color: {SUN["ink"]}">5 للمراجعة</span>'
    qz_meta = f'<span style="font-size: 12.5px; color: {SKY["ink"]}">آخر مرة +3 {GEM}</span>'
    if not stacked:
        tile = lambda bg, art, name, meta, ink: (f'<a href="#" style="display: flex; flex-direction: column; gap: 8px; border-radius: 24px; padding: 12px 12px 14px; background: {bg}; text-decoration: none; color: {ink}">'
                                                 f'<span style="display: block; height: 108px">{art}</span><span style="font-size: 18px; font-weight: 600; padding: 0 4px">{name}</span>'
                                                 f'<span style="display: flex; flex-direction: column; gap: 4px; padding: 0 4px">{meta}</span></a>')
        return (header('٤ · بطاقتان: البطاقات + فكرة جديدة للاختبار', 'بلا أشياء بحرية: بطاقات مروحية (السؤال في الأمام، والتصحيح خلفها) وفقاعة سؤال بثلاث إجابات، إحداها صحيحة')
                + '<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">'
                + tile(SUN['bg'], art_cards(), 'بطاقات', fc_meta, SUN['ink']) + tile(SKY['bg'], art_quiz(), 'اختبار', qz_meta, SKY['ink']) + '</div>')
    row = lambda bg, art, name, desc, meta, ink: (f'<a href="#" style="display: flex; align-items: center; gap: 12px; border-radius: 24px; padding: 12px; background: {bg}; text-decoration: none; color: {ink}">'
                                                  f'<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; padding-inline-start: 4px"><span style="font-size: 18px; font-weight: 600">{name}</span>'
                                                  f'<span style="font-size: 13px; opacity: 0.85">{desc}</span><span style="display: flex; align-items: center; gap: 6px; margin-top: 2px">{meta}</span></span>'
                                                  f'<span style="flex: 0 0 132px; height: 92px">{art}</span></a>')
    return (header('٤ب · البطاقتان نفسهما عريضتين', 'كل بطاقة بعرض الصفحة: الوصف والعدّاد بجانب الرسم')
            + row(SUN['bg'], art_cards(), 'بطاقات', 'اقلبي البطاقة وتذكّري', fc_meta, SUN['ink'])
            + row(SKY['bg'], art_quiz(), 'اختبار', 'أسئلة قصيرة بإجابات تختارينها', qz_meta, SKY['ink']))
# ── option 5: the whole section: header link, carry on (when a session is unfinished), the two start cards, the last finished ──
def section(active=True):
    head = ('<div style="display: flex; align-items: center; justify-content: space-between; min-height: 36px; margin-top: 4px; padding: 0 4px">'
            '<h2 style="margin: 0; font-size: 21px; font-weight: 600">تماريني</h2>'
            '<a href="#" style="font-size: 14px; font-weight: 600; color: #5B2BD0; text-decoration: none; padding: 12px 0">عرض الكل ›</a></div>')
    carry = (f'<a href="#" style="display: flex; align-items: center; gap: 12px; border-radius: 24px; padding: 12px; background: #FFFFFF; text-decoration: none; color: #12141C; box-shadow: 0 0 0 1px #E8E9F1">'
             f'<span style="flex: 0 0 52px; height: 52px; border-radius: 16px; background: {SKY["bg"]}; color: {SKY["ink"]}; display: flex; align-items: center; justify-content: center">{ICON_QUIZ}</span>'
             f'<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px"><span style="display: flex; justify-content: space-between; gap: 8px"><span style="font-size: 15px; font-weight: 600">اختبار · الجبر</span><span style="font-size: 13px; color: #4F5468">6 من 10</span></span>'
             f'<span aria-hidden="true" style="height: 8px; border-radius: 4px; background: #ECEDF3; overflow: hidden"><span style="display: block; width: 60%; height: 8px; border-radius: 4px; background: {SKY["accent"]}"></span></span></span>'
             f'<span style="flex: 0 0 auto; height: 40px; padding: 0 14px; border-radius: 14px; background: #12141C; color: #FFFFFF; display: inline-flex; align-items: center; font-size: 14px; font-weight: 600">تابعي</span></a>')
    gems = ''.join(GEM_DULL for _ in range(5))
    tile = lambda bg, art, name, meta, ink: (f'<a href="#" style="display: flex; flex-direction: column; gap: 8px; border-radius: 24px; padding: 12px 12px 14px; background: {bg}; text-decoration: none; color: {ink}">'
                                             f'<span style="display: block; height: 100px">{art}</span><span style="font-size: 17px; font-weight: 600; padding: 0 4px">{name}</span>'
                                             f'<span style="display: flex; flex-direction: column; gap: 4px; padding: 0 4px">{meta}</span></a>')
    starts = ('<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">'
              + tile(SUN['bg'], art_cards(), 'بطاقات جديدة', f'<span style="display: inline-flex; gap: 2px">{gems}</span><span style="font-size: 12.5px; color: {SUN["ink"]}">5 للمراجعة</span>', SUN['ink'])
              + tile(SKY['bg'], art_quiz(), 'اختبار جديد', f'<span style="font-size: 12.5px; color: {SKY["ink"]}">10 أسئلة من ما تعلّمتِه</span>', SKY['ink']) + '</div>')
    recent = (f'<a href="#" style="display: flex; align-items: center; gap: 10px; border-radius: 18px; padding: 10px 12px; background: #FFFFFF; text-decoration: none; color: #12141C; box-shadow: 0 0 0 1px #E8E9F1">'
              f'<span style="flex: 0 0 36px; height: 36px; border-radius: 12px; background: {SUN["bg"]}; color: {SUN["ink"]}; display: flex; align-items: center; justify-content: center">{ICON_CARDS}</span>'
              f'<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 14px; font-weight: 600">آخر تمرين · بطاقات الكسور</span><span style="font-size: 12px; color: #4F5468">أمس · 18 بطاقة</span></span>'
              f'<span style="display: inline-flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 600; color: #2E1A78">+3 {GEM}</span>'
              f'<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9AA0B4" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"></path></svg></a>')
    note = ('٥ · القسم كاملاً · مع تمرين لم يكتمل' if active else '٥ب · القسم كاملاً · لا تمرين جارياً')
    sub = ('«تابعي» أولاً للتمرين الذي لم يكتمل (الأحدث، والبقية في «عرض الكل»)، ثم بطاقتا البدء، ثم آخر تمرين منتهٍ يفتح ملخّصه' if active
           else 'بلا تمرين جارٍ: بطاقتا البدء أولاً، ثم آخر تمرين منتهٍ؛ «عرض الكل» في العنوان دائماً')
    top = (f'<span style="display: flex; flex-direction: column; gap: 4px; padding: 0 4px"><span style="font-size: 20px; font-weight: 600">{note}</span><span style="font-size: 13px; color: #4F5468; line-height: 1.5">{sub}</span></span>')
    return top + head + (carry if active else '') + starts + recent
def board(title, inner, Hb):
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
body{{margin:0}}
</style>
</helmet>
<div dir="rtl" style="width: 390px; height: {Hb}px; box-sizing: border-box; background: #F4F5FB; font-family: 'Readex Pro', system-ui, sans-serif; color: #12141C; padding: 20px 16px; display: flex; flex-direction: column; gap: 12px">
  {inner}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":390,"height":{Hb}}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
if PREVIEW:
    out = os.path.join(ROOT, 'previews'); os.makedirs(out, exist_ok=True)
    fix = lambda s_, w, h: s_.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ', 1).replace('width="100%"', f'width="{w}" height="{h}"')
    open(f'{out}/cards.svg', 'w').write(fix(scene_cards(), 172, 96))
    open(f'{out}/quiz.svg', 'w').write(fix(scene_quiz(), 172, 96))
    open(f'{out}/now.svg', 'w').write(scene_now(120, 132).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ', 1))
    o3b = opt3(True); art = o3b[o3b.index('<svg aria-hidden="true" width="100%" viewBox="0 0 330 236"'):]; art = art[:art.index('</svg>') + 6]
    open(f'{out}/layers.svg', 'w').write(art.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ', 1).replace('width="100%"', 'width="330" height="236"').replace('; position: absolute; inset: 0; height: 100%', ''))
    open(f'{out}/fc.svg', 'w').write(fix(art_cards(), 150, 104)); open(f'{out}/qz.svg', 'w').write(fix(art_quiz(), 150, 118))
    print('previews'); sys.exit(0)
P = f'{ROOT}/project'; os.makedirs(P, exist_ok=True)
B = [('Main.dc.html', 'البحّار · تماريني ١', opt1(), 380, '1 · Sailor tiles'),
     ('PracticeNow.dc.html', 'البحّار · تماريني ٣', opt3(False), 400, '3 · One “practise now” card'),
     ('PracticeNowLayers.dc.html', 'البحّار · تماريني ٣ب', opt3(True), 400, '3b · “Practise now” on nature layers'),
     ('TwoCards.dc.html', 'البحّار · تماريني ٤', opt4(False), 380, '4 · Two cards: fanned flashcards + answer-chips quiz'),
     ('TwoCardsWide.dc.html', 'البحّار · تماريني ٤ب', opt4(True), 400, '4b · The two cards, full width'),
     ('SectionActive.dc.html', 'البحّار · تماريني ٥', section(True), 560, '5 · Whole section: carry on + start cards + last finished + see all'),
     ('SectionIdle.dc.html', 'البحّار · تماريني ٥ب', section(False), 480, '5b · Whole section, nothing in progress')]
idx = {"v": 3, "createdOnFiles": {"v": 1, "at": "2026-11-15T17:00:00Z"}, "title": "Sailor practice section", "launch": {"view": "canvas"}, "pages": [],
       "boards": {}, "order": [], "notes": {}, "designSystems": []}
for i, (f, t, inner, h, title) in enumerate(B):
    open(f'{P}/{f}', 'w').write(board(t, inner, h))
    idx['boards'][f] = {"x": i * 470, "y": 0, "w": 390, "h": h, "title": title, "radius": 28}; idx['order'].append(f)
json.dump(idx, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok')
