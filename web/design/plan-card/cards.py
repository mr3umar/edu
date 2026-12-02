"""Plan card options for home's «خططي» (and the book page's): A island strip, B ring, C stops. Each board:
the section in light, then in dark. Usage: python3 cards.py <out-dir>"""
import os, sys, math
OUT = sys.argv[1]
T = "'Readex Pro', system-ui, sans-serif"
B = "'IBM Plex Sans Arabic', 'Readex Pro', sans-serif"
LIGHT = dict(bg='#F3F4F8', s1='#FFFFFF', s2='#F1F2F6', s3='#ECEEF3', ink='#12141C', muted='#5B6072', faint='#646A7E',
             live_t='#E2F6F3', live_i='#0F766E', live='#14B8A6', warn_t='#FEF3E2', warn_i='#9A5800', warn='#F59E0B',
             done_t='#EEEAFF', done_i='#5B2BD0', done='#7C5CFA', sea0='#D9EEF8', sea1='#CBE7F5', sea2='#BCDFF2', paper='#FFFFFF',
             shore='#F6E3B6', land='#93CF7C', ring='0 0 0 1px #E6E8EF', pole='#4A5160')
DARK = dict(bg='#0F1012', s1='#1A1B1F', s2='#26282D', s3='#2A2C31', ink='#ECEDF0', muted='#A0A3AD', faint='#8E919B',
            live_t='#1B2D2B', live_i='#6FD6C9', live='#3FBFB0', warn_t='#3A2C17', warn_i='#F0B866', warn='#E0A44A',
            done_t='#25213A', done_i='#B7A8FF', done='#9C88F2', sea0='#1B2C42', sea1='#172738', sea2='#132233', paper='#2B2E35',
            shore='#AA9E82', land='#688E59', ring='0 0 0 1px #2A2C31', pole='#D8DAE0')

PLANS = [
    dict(title='الرياضيات – الفصل الأول', place='الكسور، الكسور العشرية · ص 8–77', status='onTrack', learned=27, total=53, when='بقي 12 يوماً · 30 نوفمبر', stops=(2, 6)),
    dict(title='مراجعة العلوم', place='كتابان', status='behind', learned=9, total=40, when='بقي 5 أيام · 12 نوفمبر', stops=(1, 5)),
    dict(title='لغتي – القواعد', place='4 مواضيع', status='done', learned=31, total=31, when='اكتملت 3 نوفمبر', stops=(4, 4)),
]
STATUS = {'onTrack': ('على المسار', 'live'), 'behind': ('متأخر', 'warn'), 'done': ('مكتملة', 'done')}


def gem(size=16, fill='full', c=None):
    if fill == 'empty':
        return (f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="{c["faint"]}" stroke-width="1.8" stroke-linejoin="round">'
                '<path d="M6 3h12l4 6-10 13L2 9z"></path><path d="M2 9h20M9 9l3 13 3-13M6 3l3 6h6l3-6"></path></svg>')
    return (f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 13L2 9z" fill="#8B6CFF"></path>'
            '<path d="M2 9h20L12 22z" fill="#6D45F0"></path><path d="M6 3l3 6h6l3-6z" fill="#B9A6FF"></path><path d="M9 9l3 13 3-13z" fill="#5B2BD0" opacity="0.5"></path></svg>')


def chip(p, c):
    label, k = STATUS[p['status']]
    return f'<span style="border-radius: 999px; background: {c[k + "_t"]}; color: {c[k + "_i"]}; padding: 2px 10px; font-size: 12px; font-weight: 500; white-space: nowrap">{label}</span>'


def frac(a, b, c, size=13):
    return f'<span style="display: inline-flex; align-items: center; gap: 4px; font-size: {size}px">{gem(size + 2, c=c)}<span style="font-weight: 600; color: {c["ink"]}">{a}</span><span style="color: {c["faint"]}">/{b}</span></span>'


def bar(p, c):
    k = STATUS[p['status']][1]
    pct = round(p['learned'] / p['total'] * 100)
    return f'<span style="display: block; height: 6px; border-radius: 3px; background: {c["s3"]}; overflow: hidden"><span style="display: block; height: 100%; width: {pct}%; margin-inline-start: 0; border-radius: 3px; background: {c[k]}"></span></span>'


def card_wrap(inner, c, pad='18px'):
    return f'<a href="#" style="display: flex; flex-direction: column; gap: 12px; border-radius: 24px; background: {c["s1"]}; padding: {pad}; color: {c["ink"]}; text-decoration: none; min-height: 210px; box-sizing: border-box; overflow: hidden">{inner}</a>'


# --- A: a strip of the trail's sea on top ---------------------------------------
def blob(cx, cy, r, seed, k=0.14, sq=0.62):
    pts = []
    for i in range(36):
        a = i / 36 * 2 * math.pi
        rr = r * (1 + k * math.sin(3 * a + seed) + k * 0.6 * math.sin(5 * a + seed * 1.7))
        pts.append(f'{cx + rr * math.cos(a):.1f} {cy + rr * sq * math.sin(a):.1f}')
    return 'M' + ' L'.join(pts) + 'Z'


def card_a(p, c, i):
    pct = round(p['learned'] / p['total'] * 100)
    done = p['status'] == 'done'
    sea = (f'<svg aria-hidden="true" viewBox="0 0 360 84" preserveAspectRatio="xMidYMid slice" style="display: block; width: 100%; height: 84px">'
           f'<rect width="360" height="84" fill="{c["sea0"]}"></rect>'
           f'<path d="M0 40 C70 28 130 52 200 40 S320 28 360 44 L360 84 L0 84Z" fill="{c["sea1"]}"></path>'
           f'<path d="M0 64 C80 54 140 74 220 62 S320 56 360 66 L360 84 L0 84Z" fill="{c["sea2"]}"></path>'
           f'<path d="M40 70 C90 30 150 66 200 46" fill="none" stroke="{c["paper"]}" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="1.5 8" opacity="0.9"></path>'
           f'<path d="{blob(232, 48, 30, 0.7 + i)}" fill="{c["shore"]}"></path><path d="{blob(232, 46, 22, 1.7 + i)}" fill="{c["land"]}"></path>'
           + (f'<circle cx="232" cy="47" r="11" fill="#7C5CFA"></circle><path d="M227 47 l3.5 3.5 6.5 -7" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></path>' if done else
              f'<rect x="231" y="18" width="2.5" height="30" rx="1" fill="{c["pole"]}"></rect><path d="M233.5 18 L252 24 L233.5 30Z" fill="#7C5CFA"></path>')
           + '</svg>')
    inner = f'''<span style="margin: -18px -18px 0; display: block">{sea}</span>
      <span style="display: flex; align-items: flex-start; justify-content: space-between; gap: 8px">
        <span style="display: flex; flex-direction: column; gap: 2px; min-width: 0">
          <span style="font-size: 16px; font-weight: 600; line-height: 1.35">{p["title"]}</span>
          <span style="font-size: 12px; color: {c["faint"]}">{p["place"]}</span>
        </span>{chip(p, c)}
      </span>
      <span style="display: flex; align-items: baseline; justify-content: space-between; margin-top: auto">
        <span style="font-family: {T}; font-size: 26px; font-weight: 600">{pct}%</span>{frac(p["learned"], p["total"], c)}
      </span>
      {bar(p, c)}
      <span style="font-size: 12px; color: {c["muted"]}">{p["when"]}</span>'''
    return card_wrap(inner, c)


# --- B: a ring with the percentage ------------------------------------------------
def ring(p, c, size=84):
    k = STATUS[p['status']][1]
    pct = p['learned'] / p['total']
    r = size / 2 - 6
    circ = 2 * math.pi * r
    return (f'<span style="position: relative; width: {size}px; height: {size}px; flex-shrink: 0">'
            f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 {size} {size}" style="transform: rotate(-90deg)">'
            f'<circle cx="{size/2}" cy="{size/2}" r="{r}" fill="none" stroke="{c["s3"]}" stroke-width="8"></circle>'
            f'<circle cx="{size/2}" cy="{size/2}" r="{r}" fill="none" stroke="{c[k]}" stroke-width="8" stroke-linecap="round" stroke-dasharray="{circ * pct:.1f} {circ:.1f}"></circle></svg>'
            f'<span style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-family: {T}; font-size: 20px; font-weight: 600">{round(pct * 100)}%</span></span>')


def card_b(p, c, i):
    inner = f'''<span style="display: flex; flex-direction: column; gap: 2px">
        <span style="font-size: 16px; font-weight: 600; line-height: 1.35">{p["title"]}</span>
        <span style="font-size: 12px; color: {c["faint"]}">{p["place"]}</span>
      </span>
      <span style="display: flex; align-items: center; gap: 14px; margin-top: auto">
        {ring(p, c)}
        <span style="display: flex; flex-direction: column; gap: 8px; align-items: flex-start">
          {chip(p, c)}
          {frac(p["learned"], p["total"], c, 14)}
          <span style="font-size: 12px; color: {c["muted"]}">{p["when"]}</span>
        </span>
      </span>'''
    return card_wrap(inner, c)


# --- C: the plan's stops as small islands -------------------------------------------
def card_c(p, c, i):
    done_n, total_n = p['stops']
    dots = ''
    for k in range(total_n):
        d = k < done_n
        x = 22 + k * 44
        dots += (f'<path d="{blob(x, 22, 15, 0.7 + k * 1.3, 0.12, 0.66)}" fill="{c["shore"]}" opacity="{1 if d else 0.55}"></path>'
                 f'<path d="{blob(x, 21, 11, 1.7 + k * 1.3, 0.14, 0.62)}" fill="{c["land"]}" opacity="{1 if d else 0.55}"></path>')
        if d:
            dots += f'<circle cx="{x}" cy="22" r="7" fill="#7C5CFA"></circle><path d="{f"M{x - 3.2} 22 l2.2 2.2 4.2 -4.6"}" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path>'
        if k + 1 < total_n:
            dots += f'<path d="M{x + 16} 22 H{x + 28}" stroke="{c["faint"]}" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 5" opacity="0.6"></path>'
    w = 22 + (total_n - 1) * 44 + 22
    strip = f'<svg aria-hidden="true" width="{w}" height="44" viewBox="0 0 {w} 44" style="max-width: 100%">{dots}</svg>'
    inner = f'''<span style="display: flex; align-items: flex-start; justify-content: space-between; gap: 8px">
        <span style="display: flex; flex-direction: column; gap: 2px; min-width: 0">
          <span style="font-size: 16px; font-weight: 600; line-height: 1.35">{p["title"]}</span>
          <span style="font-size: 12px; color: {c["faint"]}">{p["place"]}</span>
        </span>{chip(p, c)}
      </span>
      <span style="display: flex; flex-direction: column; gap: 6px; margin-top: auto">
        {strip}
        <span style="font-size: 12.5px; color: {c["muted"]}"><span style="font-family: {T}; font-weight: 600; color: {c["ink"]}">{done_n}</span> من {total_n} محطات</span>
      </span>
      <span style="display: flex; align-items: center; justify-content: space-between; gap: 8px">
        {frac(p["learned"], p["total"], c)}
        <span style="font-size: 12px; color: {c["muted"]}">{p["when"]}</span>
      </span>'''
    return card_wrap(inner, c)


# --- A2: the progress as the route itself, the island at the trailing end --------------
def card_a2(p, c, i):
    """The strip's route runs straight from a start dot on the leading side (right, in Arabic) toward
    the island, which comes in from the trailing edge (left), only part of it showing; the part
    walked is dots in the status colour, the rest the white dots; a marker where the learner has
    reached, the percentage on a pill above it. No separate bar, no percentage below. Drawn at the
    card's own width (W), so nothing is cropped."""
    W = 248
    k = STATUS[p['status']][1]
    frac_ = p['learned'] / p['total']
    pct = round(frac_ * 100)
    done = p['status'] == 'done'
    sx, ex, y = W - 22, 58, 58       # start (leading, right) and where the island's shore begins
    mx = sx - (sx - ex) * frac_      # where the learner has reached
    # The island always has its flag (a finished plan too: no check).
    island = (f'<path d="{blob(4, y - 4, 48, 0.7 + i)}" fill="{c["shore"]}"></path><path d="{blob(0, y - 6, 36, 1.7 + i)}" fill="{c["land"]}"></path>'
              f'<rect x="20" y="{y - 40}" width="2.5" height="32" rx="1" fill="{c["pole"]}"></rect><path d="M22.5 {y - 40} L41 {y - 34} L22.5 {y - 28}Z" fill="#7C5CFA"></path>')
    label_x = min(max(mx, 66), W - 26)
    pill = (f'<rect x="{label_x - 22:.0f}" y="{y - 36}" width="44" height="22" rx="11" fill="{c["paper"]}"></rect>'
            f'<text x="{label_x:.0f}" y="{y - 20}" text-anchor="middle" font-family="Readex Pro, sans-serif" font-size="13" font-weight="600" fill="{c["ink"]}">{pct}%</text>')
    sea = (f'<svg aria-hidden="true" viewBox="0 0 {W} 96" style="display: block; width: 100%; height: auto">'
           f'<rect width="{W}" height="96" fill="{c["sea0"]}"></rect>'
           f'<path d="M0 30 C50 20 90 40 140 30 S220 20 {W} 32 L{W} 96 L0 96Z" fill="{c["sea1"]}"></path>'
           f'<path d="M0 74 C55 66 100 84 150 72 S220 66 {W} 76 L{W} 96 L0 96Z" fill="{c["sea2"]}"></path>'
           + island +
           # the rest of the route (none once it's all walked: a zero-length line would still leave a white dot)
           (f'<path d="M{mx:.0f} {y} H{ex}" stroke="{c["paper"]}" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="1.5 8" opacity="0.95"></path>' if frac_ < 1 else '')
           + f'<path d="M{sx} {y} H{mx:.0f}" stroke="{c[k]}" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="1.5 8"></path>'
           f'<circle cx="{sx}" cy="{y}" r="6" fill="{c["paper"]}"></circle><circle cx="{sx}" cy="{y}" r="2.4" fill="#7C5CFA"></circle>'
           + ('' if done else f'<circle cx="{mx:.0f}" cy="{y}" r="7.5" fill="{c["paper"]}"></circle><circle cx="{mx:.0f}" cy="{y}" r="4.5" fill="{c[k]}"></circle>')
           + pill + '</svg>')
    inner = f'''<span style="margin: -18px -18px 0; display: block">{sea}</span>
      <span style="display: flex; align-items: flex-start; justify-content: space-between; gap: 8px">
        <span style="display: flex; flex-direction: column; gap: 2px; min-width: 0">
          <span style="font-size: 16px; font-weight: 600; line-height: 1.35">{p["title"]}</span>
          <span style="font-size: 12px; color: {c["faint"]}">{p["place"]}</span>
        </span>{chip(p, c)}
      </span>
      <span style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto">
        {frac(p["learned"], p["total"], c, 14)}
        <span style="font-size: 12px; color: {c["muted"]}">{p["when"]}</span>
      </span>'''
    return card_wrap(inner, c)

def section(card, c, label):
    cards = ''.join(card(p, c, i) for i, p in enumerate(PLANS))
    return f'''<div style="background: {c["bg"]}; padding: 32px 255px 36px; display: flex; flex-direction: column; gap: 14px">
      <span style="font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: {c["faint"]}; direction: ltr; text-align: left">{label}</span>
      <div style="display: flex; align-items: flex-end; justify-content: space-between">
        <span style="display: flex; flex-direction: column; gap: 2px"><span style="font-family: {T}; font-size: 22px; font-weight: 600; color: {c["ink"]}">خططي</span><span style="font-size: 13px; color: {c["muted"]}">صفحات تنهيها بحلول موعد تختاره</span></span>
        <span style="height: 40px; padding: 0 14px; border-radius: 20px; background: {c["s1"]}; color: {c["ink"]}; display: inline-flex; align-items: center; font-size: 14px; font-weight: 500">+ خطة جديدة</span>
      </div>
      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px">{cards}</div>
    </div>'''


def page(title, body, h):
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
<div dir="rtl" style="width: 1280px; height: {h}px; overflow: hidden; font-family: {B}; font-variant-numeric: tabular-nums">
{body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1280,"height":{h}}}}}'>
class Component extends DCLogic {{
renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''


H = 760
for name, fn, label in (('PlanCardA2.dc.html', card_a2, 'A2 · the route is the progress, island at the edge'), ('PlanCardA.dc.html', card_a, 'A · island strip'), ('PlanCardB.dc.html', card_b, 'B · ring'), ('PlanCardC.dc.html', card_c, 'C · stops (needs milestones in listTargets)')):
    body = section(fn, LIGHT, label + ' — light') + section(fn, DARK, label + ' — dark')
    with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
        f.write(page('بطاقة الخطة – ' + label, body, H))
print('ok')
