"""Sailor v2 · home's top, live (the user, 2026-11-28: make the generated home picture alive). A phone board (390 ×
844, interactive): the painted scene in depth while scrolling (Sailor's rule: the sky lags at half the scroll, nearer
layers less), plus idle life: the sky drifts, the sun's glow breathes, the water sparkles, the boat bobs. The greeting
stays pinned while the week card slides over it, then fades (as Sailor's home). Until real layers are generated (paid,
on the user's yes), the layers are cut from the one painting with soft masks: the back is the whole picture, the front
is the same picture from just above the islands down, the boat its own soft-edged cut-out.
Usage: python3 home_live.py <out-dir>   (the scenes' asset urls below; switch scenes in the board's Tweaks)"""
import os, sys, random
OUT = sys.argv[1]

STAR = '/_blob/28d798dbf0b0a22a624f3587bbc3c1fe'
# per scene (the painting's own px, 1536 × 1024): the horizon, the sun, the boat's box, where the front layer starts,
# the x the phone centres on
SCENES = {
    'A1': dict(url='/_blob/7b63c5bd0ca07d6758478ad27d36d4a9', h=580, sun=(397, 430), boat=(585, 490, 755, 665), front=410, cx=700, sunFront=True, path='sun'),
    'A2': dict(url='/_blob/23bd7aed6d67f33492a164e368dfabe2', h=617, sun=(367, 440), boat=(660, 478, 862, 698), front=430, cx=720, sunFront=True, path='sun'),
    'B1': dict(url='/_blob/783f4ee1e3e36dea87e5c4a1d7ab724b', h=598, sun=(395, 245), boat=(552, 492, 772, 698), front=370, cx=700, sunFront=False, path='boat'),
    'B2': dict(url='/_blob/0f3a18ee3c98c7802d622f16998f171b', h=630, sun=(495, 235), boat=(582, 486, 808, 712), front=350, cx=720, sunFront=False, path='boat'),
}
W, SH, HZ = 390, 340, 205          # the board, the scene's height, where the horizon sits on it
S = 0.36                           # the painting's scale on a phone (1536 → 553 px)
IW, IH = round(1536 * S), round(1024 * S)
INK = '#263048'; MUTED = '#5B6072'; FAINT = '#646A7E'
T = "'Readex Pro', system-ui, sans-serif"; B = "'IBM Plex Sans Arabic', 'Readex Pro', sans-serif"


def scene_block(key, sc):
    left = round(W / 2 - sc['cx'] * S); top = round(HZ - sc['h'] * S)
    sx, sy = sc['sun'][0] * S + left, sc['sun'][1] * S + top
    x0, y0, x1, y1 = sc['boat']; bx, by, bw, bh = x0 * S + left, y0 * S + top, (x1 - x0) * S, (y1 - y0) * S
    fy = sc['front'] * S          # where the front layer starts, in the picture's own px
    img = lambda extra='': f'<img src="{sc["url"]}" alt="" style="position: absolute; left: {left}px; top: {top}px; width: {IW}px; height: {IH}px; max-width: none; {extra}">'
    rnd = random.Random(key)
    hz = HZ
    if sc['path'] == 'sun':
        xs = lambda: sx + rnd.uniform(-34, 34)
    else:
        xs = lambda: bx + bw / 2 + rnd.uniform(-60, 40)
    sparks = ''.join(f'<span class="spark" style="left: {xs():.0f}px; top: {rnd.uniform(hz + 14, SH - 70):.0f}px; width: {s}px; height: {s}px; animation-delay: {rnd.uniform(0, 3.2):.2f}s; animation-duration: {rnd.uniform(2.2, 3.6):.2f}s"></span>' for s in [rnd.choice([3, 4, 5]) for _ in range(16)])
    glow_y = '{{ frontY }}' if sc['sunFront'] else '{{ skyY }}'
    return f'''<sc-if value="{{{{ is{key} }}}}" hint-placeholder-val="{{{{ {'true' if key == 'B2' else 'false'} }}}}">
      <div class="drift" style="position: absolute; inset: -20px -24px 0 -24px">
        <div style="position: absolute; inset: 0; transform: translate3d(0, {{{{ skyY }}}}px, 0)"><div style="position: absolute; left: 24px; top: 20px">{img()}</div></div>
      </div>
      <div style="position: absolute; inset: 0; transform: translate3d(0, {{{{ frontY }}}}px, 0)">
        {img(f'-webkit-mask-image: linear-gradient(to bottom, transparent {fy - 6:.0f}px, #000 {fy + 34:.0f}px); mask-image: linear-gradient(to bottom, transparent {fy - 6:.0f}px, #000 {fy + 34:.0f}px)')}
        <div class="bob" style="position: absolute; left: {bx:.0f}px; top: {by:.0f}px; width: {bw:.0f}px; height: {bh:.0f}px; overflow: hidden; -webkit-mask-image: radial-gradient(ellipse 50% 50% at 50% 52%, #000 62%, transparent 100%); mask-image: radial-gradient(ellipse 50% 50% at 50% 52%, #000 62%, transparent 100%)">
          <img src="{sc['url']}" alt="" style="position: absolute; left: {-x0 * S:.0f}px; top: {-y0 * S:.0f}px; width: {IW}px; height: {IH}px; max-width: none">
        </div>
        {sparks}
      </div>
      <div style="position: absolute; inset: 0; transform: translate3d(0, {glow_y}px, 0); pointer-events: none">
        <span class="glow" style="left: {sx - 70:.0f}px; top: {sy - 70:.0f}px"></span>
      </div>
    </sc-if>'''


def star(on, size=34):
    if on:
        return f'<img src="{STAR}" alt="" style="width: {size}px; height: {size}px; display: block">'
    return f'<img src="{STAR}" alt="" style="width: {size}px; height: {size}px; display: block; opacity: 0.28; filter: grayscale(1)">'


def week():
    days = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س']
    state = [1, 0, 1, 2, 3, 3, 3]   # learned, missed, learned, today (learned), to come
    cells = ''
    for d, s in zip(days, state):
        u = 'text-decoration: underline; text-underline-offset: 4px; font-weight: 700;' if s == 2 else ''
        cells += f'<span style="display: flex; flex-direction: column; align-items: center; gap: 4px">{star(s in (1, 2))}<span style="font-size: 13px; color: #7A5A3A; {u}">{d}</span></span>'
    return f'''<div style="position: relative; z-index: 2; margin: -86px 16px 0; border-radius: 24px; background: linear-gradient(160deg, #FFF1DA, #FFE2CC); box-shadow: 0 0 0 1px #F6DCC2, 0 16px 32px -14px rgba(20,60,90,0.45); padding: 16px; display: flex; flex-direction: column; gap: 12px; color: #5A3A12">
      <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 8px">
        <span style="display: flex; flex-direction: column; gap: 2px"><span style="font-family: {T}; font-size: 20px; font-weight: 600">أسبوعك</span><span style="font-size: 13px; color: #7A5A3A">3 أيام من 3 · أحسنت!</span></span>
        <span style="height: 28px; padding: 0 12px; border-radius: 14px; background: #DDF2C9; color: #2F6B1F; font-size: 13px; font-weight: 600; display: inline-flex; align-items: center">✓ هدف الأسبوع</span>
      </div>
      <div style="display: flex; justify-content: space-between">{cells}</div>
      <span style="align-self: stretch; text-align: center; background: rgba(255,255,255,0.55); border-radius: 14px; padding: 8px; font-size: 13px; font-weight: 600">+23 معلومة هذا الأسبوع</span>
    </div>'''


def section(title, inner):
    return f'''<div style="display: flex; flex-direction: column; gap: 10px; padding: 32px 16px 0">
      <h2 style="margin: 0; font-family: {T}; font-size: 20px; font-weight: 600; color: {INK}">{title}</h2>{inner}</div>'''


def plans():
    card = lambda name, line, c1, c2: f'''<div style="flex: 0 0 78%; height: 132px; border-radius: 24px; background: linear-gradient(90deg, {c1}, {c2}); padding: 14px; box-sizing: border-box; display: flex; flex-direction: column; gap: 4px">
      <span style="font-size: 17px; font-weight: 600; color: {INK}">{name}</span><span style="font-size: 13px; color: {MUTED}">{line}</span></div>'''
    return f'<div style="display: flex; gap: 12px; overflow: hidden">{card("الرياضيات – الفصل الأول", "28 من 50 معلومة · 19 ديسمبر", "#F6F1DE", "#C1E4AE")}{card("العلوم – الوحدة الثانية", "12 من 40 معلومة", "#FFF8EA", "#F5DDB0")}</div>'


def library():
    cov = lambda c, t: f'<div style="flex: 0 0 120px; height: 168px; border-radius: 16px; background: {c}; box-shadow: 0 0 0 5px #FFFFFF, 0 6px 14px -8px rgba(20,60,90,0.45); transform: rotate(-2deg); padding: 12px; box-sizing: border-box; color: #FFFFFF; font-size: 15px; font-weight: 600">{t}</div>'
    return f'<div style="display: flex; gap: 18px; padding: 6px 4px; overflow: hidden">{cov("#5CC3EE", "الرياضيات")}{cov("#7ACB5A", "العلوم")}{cov("#F07A5A", "لغتي")}</div>'


def board():
    scenes = ''.join(scene_block(k, v) for k, v in SCENES.items())
    greet = f'''<div style="position: absolute; z-index: 1; top: 0; left: 0; right: 0; padding: 14px 16px; display: flex; justify-content: space-between; align-items: flex-start; transform: translate3d(0, {{{{ pinY }}}}px, 0); opacity: {{{{ greetOp }}}}">
      <span style="display: flex; flex-direction: column; align-items: flex-start; gap: 6px">
        <span style="font-size: 15px; font-weight: 500; color: {INK}">أهلاً بك</span>
        <span style="font-family: {T}; font-size: 28px; font-weight: 600; color: {INK}; line-height: 1.1">ليان</span>
        <span style="height: 32px; padding: 0 12px; border-radius: 16px; background: #FFFFFF; box-shadow: 0 6px 14px -8px rgba(20,60,90,0.45); display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; color: {INK}">{star(True, 18)}136 معلومة</span>
      </span>
      <button aria-label="الحساب" style="width: 48px; height: 48px; border: 0; border-radius: 24px; background: #1D77B2; color: #FFFFFF; font-family: {T}; font-size: 20px; font-weight: 700; box-shadow: 0 0 0 3px #FFFFFF, 0 6px 14px -8px rgba(20,60,90,0.45)">ل</button>
    </div>'''
    return f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>Sailor v2 · home, live</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600;700&amp;family=IBM+Plex+Sans+Arabic:wght@400;500;600&amp;display=swap">
<style>
body{{margin:0}}
a{{color:#5B2BD0}}a:hover{{color:#4A1FB0}}
.drift{{animation: drift 26s ease-in-out infinite alternate}}
@keyframes drift{{from{{transform: translateX(-10px)}}to{{transform: translateX(10px)}}}}
.bob{{animation: bob 3.6s ease-in-out infinite; transform-origin: 50% 80%}}
@keyframes bob{{0%,100%{{transform: translateY(0) rotate(-1.2deg)}}50%{{transform: translateY(2.5px) rotate(1.2deg)}}}}
.spark{{position: absolute; border-radius: 50%; background: radial-gradient(circle, #FFFFFF 0%, rgba(255,255,255,0.85) 35%, rgba(255,255,255,0) 70%); mix-blend-mode: screen; opacity: 0; animation: twinkle 2.8s ease-in-out infinite}}
@keyframes twinkle{{0%,100%{{opacity: 0; transform: scale(0.6)}}50%{{opacity: 1; transform: scale(1.3)}}}}
.glow{{position: absolute; width: 140px; height: 140px; border-radius: 50%; background: radial-gradient(circle, rgba(255,244,214,0.75) 0%, rgba(255,232,170,0.35) 38%, rgba(255,232,170,0) 70%); mix-blend-mode: screen; animation: breathe 6s ease-in-out infinite}}
@keyframes breathe{{0%,100%{{opacity: 0.55; transform: scale(0.94)}}50%{{opacity: 0.95; transform: scale(1.08)}}}}
@media (prefers-reduced-motion: reduce){{.drift,.bob,.spark,.glow{{animation: none}}}}
</style>
</helmet>
<div dir="rtl" style="width: {W}px; height: 844px; position: relative; overflow: hidden; background: #F3F4F8; font-family: {B}; color: {INK}">
  <div ref="{{{{ scroller }}}}" onScroll="{{{{ onScroll }}}}" onWheel="{{{{ touched }}}}" onPointerDown="{{{{ touched }}}}" onTouchStart="{{{{ touched }}}}" style="position: absolute; inset: 0; overflow-y: auto; overflow-x: hidden; scrollbar-width: none">
    <div style="position: relative; height: {SH}px; overflow: hidden; background: #BDE7F7">
      {scenes}
      {greet}
    </div>
    {week()}
    {section('خططي', plans())}
    {section('مكتبتي', library())}
    {section('تماريني', '<div style="height: 140px; border-radius: 24px; background: #FFFFFF; box-shadow: 0 0 0 1px #E6E8EF"></div>')}
    <div style="height: 120px"></div>
  </div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"scene":{{"editor":"enum","options":["B2","B1","A1","A2"],"default":"B2"}},"autoScroll":{{"editor":"boolean","default":true}},"$preview":{{"width":{W},"height":844}}}}'>
class Component extends DCLogic {{
  componentDidMount() {{
    this.t0 = Date.now(); this.lastUser = 0;
    this.timer = setInterval(() => {{
      if (!this.el || this.props.autoScroll === false || Date.now() - this.lastUser < 4000) return;
      const t = (Date.now() - this.t0) / 1000;
      this.el.scrollTop = Math.round(150 * (1 - Math.cos(t * 0.5)) / 2);
    }}, 33);
  }}
  componentWillUnmount() {{ clearInterval(this.timer); }}
  renderVals() {{
    const y = (this.state && this.state.y) || 0;
    const scene = this.props.scene || 'B2';
    return {{
      isA1: scene === 'A1', isA2: scene === 'A2', isB1: scene === 'B1', isB2: scene === 'B2',
      skyY: (y * 0.5).toFixed(1), frontY: (y * 0.15).toFixed(1),
      pinY: y.toFixed(1), greetOp: Math.max(0, Math.min(1, 1 - (y - 40) / 90)).toFixed(2),
      scroller: (el) => {{ this.el = el; }},
      onScroll: (e) => {{ this.setState({{ y: e.currentTarget.scrollTop }}); }},
      touched: () => {{ this.lastUser = Date.now(); }},
    }};
  }}
}}
</script>
</body>
</html>
'''


os.makedirs(OUT, exist_ok=True)
open(os.path.join(OUT, 'SailorV2HomeLive.dc.html'), 'w', encoding='utf-8').write(board())
print('wrote SailorV2HomeLive')
