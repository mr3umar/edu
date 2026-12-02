"""Home hero for the default look (H), canvas "Home hero – default theme" .
The week card behaves as Sailor's (docs/kids-theme.md): greeting + name in the bar beside the profile picture, the
learned total as a pill under it, the week card overlapping the hero's foot (86), title + one line, the goal tag,
a mark per day, this week's learned count at its foot. Heroes: D–G simple (violet tint, tint fading, ink, teal tint), A–C decorated (rings, shapes, ink + dots).\nOn the main canvas (claude.ai/artifact/JFLPhnzasWqgXp7DBXshwj), page 'Home hero · H' (id h-hero).
Usage: python3 gen_hero.py <canvas root>  (reads + updates <root>/project/canvas.json, writes HHero*.dc.html)"""
import sys, json, os, datetime
ROOT = sys.argv[1]; P = f'{ROOT}/project'; os.makedirs(P, exist_ok=True)
L = dict(bg='#F3F4F8', surface='#FFFFFF', s2='#F1F2F6', ring='#E6E8EF', text='#12141C', muted='#5B6072', faint='#646A7E',
         live='#14B8A6', liveInk='#0F766E', liveTint='#E2F6F3', accent='#5B2BD0', accentTint='#EEEAFF', onLive='#FFFFFF', warn=('#FEF3E2', '#9A5800'))
D = dict(bg='#0F1012', surface='#1A1B1F', s2='#26282D', ring='transparent', text='#ECEDF0', muted='#A0A3AD', faint='#8E919B',
         live='#3FBFB0', liveInk='#6FD6C9', liveTint='#1B2D2B', accent='#B7A8FF', accentTint='#25213A', onLive='#0F1012', warn=('#3A2C17', '#F0B866'))
GEM = ('<svg aria-hidden="true" width="{s}" height="{s}" viewBox="0 0 24 24" style="flex: none"><path d="M6 3h12l4 6-10 13L2 9z" fill="#8B6CFF"></path>'
       '<path d="M2 9h20L12 22z" fill="#6D45F0"></path><path d="M6 3l3 6h6l3-6z" fill="#B9A6FF"></path><path d="M9 9l3 13 3-13z" fill="#5B2BD0" opacity="0.5"></path></svg>')
CHECK = '<path d="M11 17.5l4.2 4.2 8-8.4" fill="none" stroke="{c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"></path>'
# the week, Saturday first (RTL: first at the right); Tuesday is today; 3 days = the goal reached
DAYS = [('س', 'learned'), ('ح', 'missed'), ('ن', 'learned'), ('ث', 'today'), ('ر', 'later'), ('خ', 'later'), ('ج', 'later')]
HERO_H = 268   # the hero, bar included; the card overlaps its foot by 86

def day(letter, state, T):
    on = state in ('learned', 'today')
    if on: mark = f'<circle cx="17" cy="17" r="16" fill="{T["live"]}"></circle>' + CHECK.format(c=T['onLive']).replace('M11 17.5', 'M10.5 17.5')
    elif state == 'missed': mark = f'<circle cx="17" cy="17" r="15.25" fill="{T["s2"]}" stroke="{T["ring"] if T is L else "#34363C"}" stroke-width="1.5"></circle>'
    else: mark = f'<circle cx="17" cy="17" r="15.25" fill="none" stroke="{T["faint"]}" stroke-opacity="0.35" stroke-width="1.5" stroke-dasharray="3 4"></circle>'
    lab = (f'font-weight: 700; color: {T["text"]}; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 5px' if state == 'today'
           else f'color: {T["faint"]}' + ('; opacity: 0.6' if state == 'later' else ''))
    return (f'<span style="display: flex; flex-direction: column; align-items: center; gap: 6px"><svg aria-hidden="true" width="34" height="34" viewBox="0 0 34 34">{mark}</svg>'
            f'<span style="font-size: 13px; {lab}">{letter}</span></span>')

def week_card(T):
    shadow = '0 0 0 1px #E6E8EF, 0 10px 28px -14px rgba(18,20,28,0.22)' if T is L else '0 10px 28px -14px rgba(0,0,0,0.6)'
    return (f'<a href="#" aria-label="أيام التعلّم هذا الأسبوع: 3 أيام، بلغت هدف الأسبوع" style="display: flex; flex-direction: column; gap: 14px; padding: 16px; border-radius: 24px; background: {T["surface"]}; box-shadow: {shadow}; color: {T["text"]}; text-decoration: none">'
            f'<span style="display: flex; align-items: center; justify-content: space-between; gap: 8px">'
            f'<span style="display: flex; flex-direction: column; gap: 2px; min-width: 0"><span style="font-family: \'Readex Pro\'; font-size: 17px; font-weight: 600">أيام التعلّم هذا الأسبوع</span>'
            f'<span style="font-size: 13px; color: {T["muted"]}">3 أيام · أحسنت! بلغت هدف الأسبوع</span></span>'
            f'<span style="flex: none; display: inline-flex; align-items: center; gap: 4px; padding: 6px 12px; border-radius: 999px; background: {T["liveTint"]}; color: {T["liveInk"]}; font-size: 13px; font-weight: 600">'
            f'<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>هدف الأسبوع</span></span>'
            f'<span style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px">{"".join(day(l, s, T) for l, s in DAYS)}</span>'
            f'<span style="display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-radius: 16px; background: {T["s2"]}; font-size: 14px; color: {T["text"]}">'
            f'<b dir="ltr" style="font-family: \'Readex Pro\'; font-size: 17px; font-weight: 600">+23</b>{GEM.format(s=18)}<span style="color: {T["muted"]}">معلومة هذا الأسبوع</span></span></a>')

def bar(T, ink=False):
    fg, mu = ('#FFFFFF', 'rgba(255,255,255,0.72)') if ink else (T['text'], T['muted'])
    pill_bg = 'rgba(255,255,255,0.12)' if ink else (T['surface'] if T is L else 'rgba(255,255,255,0.08)')
    pill_ring = 'none' if ink or T is D else '0 0 0 1px #E6E8EF'
    av_ring = 'rgba(255,255,255,0.9)' if ink else T['surface']
    return (f'<div style="position: relative; display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 22px 18px 0">'
            f'<span style="display: flex; flex-direction: column; gap: 10px; min-width: 0">'
            f'<span style="display: flex; flex-direction: column"><span style="font-size: 15px; color: {mu}">أهلاً بك</span>'
            f'<span style="font-family: \'Readex Pro\'; font-size: 28px; font-weight: 600; line-height: 1.25; color: {fg}">سارة</span></span>'
            f'<span style="align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 12px; border-radius: 999px; background: {pill_bg}; box-shadow: {pill_ring}; color: {fg}; font-family: \'Readex Pro\'; font-size: 16px; font-weight: 600" aria-label="معلوماتك: 136">{GEM.format(s=18)}136</span></span>'
            f'<button aria-label="الحساب" style="flex: none; width: 44px; height: 44px; padding: 0; border: none; border-radius: 999px; background: #EEEAFF; box-shadow: 0 0 0 2px {av_ring}; color: #5B2BD0; font-family: \'Readex Pro\'; font-size: 18px; font-weight: 600">س</button></div>')

def art(kind, T):
    W, H = 390, HERO_H
    if kind == 'A':   # violet tint, quiet rings from the end corner
        band = T['accentTint']; c = '#DCD2FF' if T is L else '#342D52'
        rings = ''.join(f'<circle cx="-10" cy="40" r="{r}" fill="none" stroke="{c}" stroke-width="{1.5 if i % 2 else 1}"></circle>' for i, r in enumerate(range(70, 330, 46)))
        dot = '#C9BBFF' if T is L else '#4A3F78'
        return band, f'{rings}<circle cx="150" cy="58" r="5" fill="{dot}"></circle><circle cx="66" cy="196" r="3.5" fill="{dot}"></circle>'
    if kind == 'B':   # soft shapes in the subjects' pale tints, gathered at the end side
        band = T['bg'] if T is D else '#F6F3EE'
        if T is L: v, t, a, b = '#E6E0FF', '#D5F1EC', '#FBEFD2', '#DDE8FB'
        else: v, t, a, b = '#2A2540', '#1D3330', '#352C1A', '#1F2A3D'
        return band, (f'<circle cx="34" cy="70" r="58" fill="{v}"></circle>'
                      f'<rect x="96" y="112" width="74" height="74" rx="22" fill="{t}" transform="rotate(-12 133 149)"></rect>'
                      f'<path d="M0 268 V178 A90 90 0 0 1 90 268 Z" fill="{a}"></path>'
                      f'<path d="M186 30 a26 26 0 0 1 26 26 h-26 z" fill="{b}"></path>'
                      f'<circle cx="214" cy="140" r="9" fill="{v}"></circle><circle cx="38" cy="160" r="5" fill="{t}"></circle>')
    if kind == 'D': return T['accentTint'], ''                       # D · the violet tint, plain
    if kind == 'E':                                                    # E · the violet tint fading into the page, no edge
        return T['bg'], f'<defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{T["accentTint"]}"></stop><stop offset="1" stop-color="{T["bg"]}"></stop></linearGradient></defs><rect width="390" height="{H}" fill="url(#f)"></rect>'
    if kind == 'K':                                                    # K · the brand's violet, rich, the words white
        c1, c2 = ('#7B4DF0', '#5B2BD0') if T is L else ('#3E2A86', '#2A1D5E')
        return c2, f'<defs><linearGradient id="k" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c1}"></stop><stop offset="1" stop-color="{c2}"></stop></linearGradient></defs><rect width="390" height="{H}" fill="url(#k)"></rect>'
    if kind == 'L':                                                    # L · E, richer: violet and a touch of blue glowing from the top, into the page
        v, b2 = ('#D9CCFF', '#D3E4FF') if T is L else ('#2E2552', '#1C2A46')
        return T['bg'], (f'<defs><radialGradient id="lv" cx="0.85" cy="0" r="0.95"><stop offset="0" stop-color="{v}"></stop><stop offset="1" stop-color="{v}" stop-opacity="0"></stop></radialGradient>'
                         f'<radialGradient id="lb" cx="0.1" cy="0.1" r="0.8"><stop offset="0" stop-color="{b2}"></stop><stop offset="1" stop-color="{b2}" stop-opacity="0"></stop></radialGradient></defs>'
                         f'<rect width="390" height="{H}" fill="url(#lb)"></rect><rect width="390" height="{H}" fill="url(#lv)"></rect>')
    if kind == 'O':                                                    # O · L flipped: the page at the top, the violet + blue light rising to the band's foot, its rounded edge showing
        v, b2, base = ('#D9CCFF', '#D3E4FF', '#E9E3FF') if T is L else ('#2E2552', '#1C2A46', '#211D33')
        return T['bg'], (f'<defs><linearGradient id="ob" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{T["bg"]}"></stop><stop offset="1" stop-color="{base}"></stop></linearGradient>'
                         f'<radialGradient id="ov" cx="0.85" cy="1" r="0.95"><stop offset="0" stop-color="{v}"></stop><stop offset="1" stop-color="{v}" stop-opacity="0"></stop></radialGradient>'
                         f'<radialGradient id="ol" cx="0.1" cy="0.9" r="0.8"><stop offset="0" stop-color="{b2}"></stop><stop offset="1" stop-color="{b2}" stop-opacity="0"></stop></radialGradient></defs>'
                         f'<rect width="390" height="{H}" fill="url(#ob)"></rect><rect width="390" height="{H}" fill="url(#ol)"></rect><rect width="390" height="{H}" fill="url(#ov)"></rect>')
    if kind == 'M':                                                    # M · night violet: deep ink-violet, a soft violet light at the top corner
        c1, c2 = ('#2B1B6B', '#14112B') if T is L else ('#231850', '#121020')
        return c2, (f'<defs><linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c1}"></stop><stop offset="1" stop-color="{c2}"></stop></linearGradient>'
                    f'<radialGradient id="mg" cx="0.9" cy="0" r="0.7"><stop offset="0" stop-color="#8E6BFF" stop-opacity="0.45"></stop><stop offset="1" stop-color="#8E6BFF" stop-opacity="0"></stop></radialGradient></defs>'
                    f'<rect width="390" height="{H}" fill="url(#m)"></rect><rect width="390" height="{H}" fill="url(#mg)"></rect>')
    if kind == 'N':                                                    # N · a notebook page: the tint with faint ruled lines and a margin line (the textbook)
        line, margin = ('#D8CCFF', '#F2B8C6') if T is L else ('#332B55', '#4A2A38')
        rules = ''.join(f'<path d="M0 {y} H390" stroke="{line}" stroke-width="1"></path>' for y in range(34, H, 26))
        return T['accentTint'], (f'<defs><linearGradient id="nf" x1="0" y1="0" x2="0" y2="1"><stop offset="0.55" stop-color="{T["accentTint"]}" stop-opacity="0"></stop><stop offset="1" stop-color="{T["bg"]}"></stop></linearGradient></defs>'
                                 f'{rules}<path d="M352 0 V{H}" stroke="{margin}" stroke-width="1.5"></path><rect width="390" height="{H}" fill="url(#nf)"></rect>')
    if kind == 'F': return ('#12141C' if T is L else '#1E2026'), ''  # F · ink, plain
    if kind == 'G': return T['liveTint'], ''                          # G · the learned teal's tint, plain
    # C · ink, a fine dot grid fading toward the start
    band = '#12141C' if T is L else '#1E2026'
    dots = ''.join(f'<circle cx="{x}" cy="{y}" r="1.4" fill="#FFFFFF" opacity="{max(0.04, 0.22 - x / 1300):.2f}"></circle>' for x in range(14, 260, 22) for y in range(14, 260, 22))
    glow = f'<circle cx="40" cy="60" r="120" fill="url(#g)"></circle><defs><radialGradient id="g"><stop offset="0" stop-color="#7C5CFA" stop-opacity="0.35"></stop><stop offset="1" stop-color="#7C5CFA" stop-opacity="0"></stop></radialGradient></defs>'
    return band, glow + dots

def plans(T):
    return (f'<div style="display: flex; flex-direction: column; gap: 10px; padding: 32px 16px 0">'
            f'<span style="display: flex; align-items: center; justify-content: space-between"><span style="font-family: \'Readex Pro\'; font-size: 20px; font-weight: 600; color: {T["text"]}">خططي</span>'
            f'<span style="display: inline-flex; align-items: center; height: 44px; padding: 0 16px; border-radius: 999px; background: {T["surface"]}; box-shadow: {"0 0 0 1px #E3E5EC" if T is L else "none"}; color: {T["text"]}; font-size: 14px; font-weight: 600">خطة جديدة</span></span>'
            f'<span style="display: flex; flex-direction: column; gap: 10px; padding: 16px; border-radius: 24px; background: {T["surface"]}; box-shadow: {"0 0 0 1px #E6E8EF" if T is L else "none"}">'
            f'<span style="display: flex; align-items: center; justify-content: space-between; gap: 8px"><span style="font-size: 16px; font-weight: 600; color: {T["text"]}">اختبار العلوم</span>'
            f'<span style="padding: 3px 10px; border-radius: 999px; background: {T["liveTint"]}; color: {T["liveInk"]}; font-size: 13px; font-weight: 600">على المسار</span></span>'
            f'<span style="height: 8px; border-radius: 999px; background: {T["s2"]}; overflow: hidden"><span style="display: block; width: 32%; height: 100%; border-radius: 999px; background: {T["live"]}"></span></span></span></div>')

def board(kind, dark):
    T = D if dark else L
    band, deco = art(kind, T)
    name = {'A': 'أ · لون بنفسجي خفيف وحلقات', 'B': 'ب · أشكال هادئة بألوان المواد', 'C': 'ج · رأس داكن بالحبر', 'D': 'د · لون بنفسجي خفيف فقط', 'E': 'هـ · لون خفيف يذوب في الصفحة', 'F': 'و · حبر داكن فقط', 'G': 'ز · لون أخضر مائي خفيف', 'K': 'ك · بنفسجي غني والكلمات بيضاء', 'L': 'ل · ضوء بنفسجي وأزرق يذوب في الصفحة', 'M': 'م · بنفسجي ليلي عميق', 'N': 'ن · صفحة دفتر مسطّرة', 'O': 'س · مثل ل مقلوباً: الضوء في الأسفل وحافة مستقيمة'}[kind] + (' · ليلاً' if dark else '')
    H = 720
    return f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>{name}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600;700&amp;family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&amp;display=swap">
<style>
body{{margin:0}}
</style>
</helmet>
<div dir="rtl" style="position: relative; width: 390px; height: {H}px; overflow: hidden; background: {T['bg']}; font-family: 'IBM Plex Sans Arabic', 'Readex Pro', system-ui, sans-serif; color: {T['text']}">
  <div style="position: relative; height: {HERO_H}px; background: {band}; border-radius: {'0' if kind in 'ELNO' else '0 0 28px 28px'}; overflow: hidden">
    <svg aria-hidden="true" width="390" height="{HERO_H}" viewBox="0 0 390 {HERO_H}" style="position: absolute; inset: 0; display: block">{deco}</svg>
    {bar(T, ink=kind in 'CFKM')}
  </div>
  <div style="position: relative; margin: -86px 16px 0">{week_card(T)}</div>
  {plans(T)}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":390,"height":{H}}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''

TITLES = {'A': 'A · violet tint + rings', 'B': 'B · soft shapes in subject tints', 'C': 'C · ink + dot grid', 'D': 'D · violet tint, plain',
          'E': 'E · violet tint fading into the page', 'F': 'F · ink, plain', 'G': 'G · teal tint, plain', 'K': 'K · rich violet, white words', 'L': 'L · violet + blue light fading into the page', 'M': 'M · deep night violet', 'N': 'N · ruled notebook page', 'O': 'O · L flipped: light at the foot, a straight edge'}
PAGE, X0, Y0 = 'h-hero', 0, 260
idx = f'{P}/canvas.json'
c = json.load(open(idx))   # the main canvas's index (read it first)
if not any(pg['id'] == PAGE for pg in c['pages']): c['pages'].append({'id': PAGE, 'name': 'Home hero · H'})
for col, kind in enumerate('DEFGABCKLMNO'):   # the simple ones first; K–N (bolder), then O (L flipped) added later at the end (I, J rejected 2026-11-25)
    for row, dark in enumerate((False, True)):
        f = f'HHero{kind}{"Dark" if dark else ""}.dc.html'
        open(f'{P}/{f}', 'w').write(board(kind, dark))
        c['boards'][f] = {**c['boards'].get(f, {}), 'x': X0 + col * 470, 'y': Y0 + row * 840, 'w': 390, 'h': 720, 'title': f'{TITLES[kind]} · {"dark" if dark else "light"}', 'radius': 28, 'page': PAGE}
        if f not in c['order']: c['order'].append(f)
c['notes'].setdefault('hhero-title', {'x': X0, 'y': 0, 'text': 'Home hero · default theme (week card as Sailor’s)', 'kind': 'title1', 'maxW': 3200, 'page': PAGE})
json.dump(c, open(idx, 'w'), ensure_ascii=False)
print('ok')
