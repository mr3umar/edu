"""Sailor v2 · home's plan cards, lighter and smaller (the user, 2026-11-29: "new suggestion for plans card in home page
for sailor v2, lighter smaller"). One phone board (390 wide) for the canvas page "Plan tasks": today's card for
reference (the nature picture filling a 132-tall card, 78% wide), then four ideas, lighter step by step:
  1 · Pale bands, slim: today's picture cut to three bands, no objects, 92 tall.
  2 · Island chip: the sea's tint, the plan's painted island (v2 art) at the card's end, a thin route bar, 92 tall.
  3 · Island tiles: small square tiles, the island over its name; two and a bit across.
  4 · Rows: no picture card, a round island badge, the name and a thin bar, stacked (at most three on home).
Mock only (nothing built). Usage: python3 home_plan_cards.py <out-dir>"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sailor_tokens import T, S, NATURES, HAIRLINE as HAIRLINE_SHADOW, STICKER, star as sailor_star, write_board
OUT = sys.argv[1]

ISLE = {'tropical': '/_blob/2d006451a0a01fe07d852b1904918ff2', 'forest': '/_blob/248aa72dc30f17cd3c71914a66a35050',
        'desert': '/_blob/f02581acaceb21a84db77e28ceba949e'}
# Every value from Sailor's tokens (sailor_tokens.py), none written here (docs/kids-theme.md, "Rules").
INK = T['text']; MUTED = T['text-muted']; FAINT = T['text-faint']
SEA = S['world']['sea']; SEA_TINT = S['pairs']['light']['sea-tint']; SEA_TRACK = S['levels']['light']['low']; VIOLET = S['world']['violet']
DONE = T['live']; WHITE = T['surface']; ROPE = S['world']['rope']; GOAL_TINT = S['week']['light']['goal-tint']; GOAL_INK = S['week']['light']['goal-ink']
FOREST = NATURES['forest']; DESERT = NATURES['desert']
PAINT = {'forest': '/_blob/9e2c8d63d7a3c93959939733de485674', 'desert': '/_blob/98d2339f9e0420a106e0a10f60deece8'}  # 10-plan-card-bg, round 3: the island alone at sea (round 2's land: e4e9bb34…, cf47f3d5…)
FT = "'Readex Pro', system-ui, sans-serif"; FB = "'IBM Plex Sans Arabic', 'Readex Pro', sans-serif"

PLANS = [
    dict(name='الرياضيات – الفصل الأول', learned=28, total=50, when='19 ديسمبر', status='', isle='tropical', bands=FOREST, paint='forest', stars=7),
    dict(name='العلوم – الوحدة الثانية', learned=12, total=40, when='3 يناير', status='', isle='desert', bands=DESERT, paint='desert', stars=3),
    dict(name='لغتي – الوحدة الأولى', learned=30, total=30, when='', status='انتهت', isle='forest', bands=FOREST, paint='forest', stars=10),
]


def line(p):
    return f'{p["learned"]} من {p["total"]} مهمة' + (f' · {p["when"]}' if p['when'] else '')


def chip(p, small=False):
    if not p['status']:
        return ''   # in progress: no chip (the user, 2026-11-29: not «جارية»)
    done = p['status'] == 'انتهت'
    bg, fg = (GOAL_TINT, GOAL_INK) if done else (WHITE, INK)
    h = 22 if small else 24
    return f'<span style="height: {h}px; padding: 0 9px; border-radius: {h // 2}px; background: {bg}; color: {fg}; font-size: 13px; font-weight: 600; display: inline-flex; align-items: center; flex: none">{p["status"]}</span>'


def bar(p, track=SEA_TRACK, h=6):
    pct = round(100 * p['learned'] / p['total'])
    fill = DONE if pct == 100 else SEA
    return f'''<span style="position: relative; display: block; height: {h}px; border-radius: {h}px; background: {track}">
      <span style="position: absolute; inset-inline-start: 0; top: 0; bottom: 0; width: {pct}%; border-radius: {h}px; background: {fill}"></span></span>'''


def flag(size=14):
    return f'''<svg width="{size}" height="{size}" viewBox="0 0 14 14" aria-hidden="true" style="flex: none"><path d="M3 1v12" stroke="{ROPE}" stroke-width="1.6" stroke-linecap="round"/><path d="M3.8 1.6h7.4l-2 2.4 2 2.4H3.8z" fill="{VIOLET}"/></svg>'''


def isle(p, size, extra=''):
    return f'<img src="{ISLE[p["isle"]]}" alt="" style="width: {size}px; height: {size}px; display: block; object-fit: contain; {extra}">'


def row(inner, gap=12):
    return f'<div style="display: flex; gap: {gap}px; overflow: hidden; padding: 2px 16px 6px">{inner}</div>'


# Today's card, for reference (the picture as bands, the route at the foot, the flag at its end).
def card_now(p):
    stops = ', '.join(f'{c} {100 * i // 5}% {100 * (i + 1) // 5}%' for i, c in enumerate(p['bands']))
    return f'''<div style="flex: 0 0 78%; height: 132px; border-radius: 24px; position: relative; overflow: hidden; background: linear-gradient(270deg, {stops}); padding: 14px; box-sizing: border-box; display: flex; flex-direction: column; gap: 4px">
      <span style="display: flex; align-items: center; gap: 8px"><span style="font-size: 17px; font-weight: 600; color: {INK}">{p["name"]}</span>{chip(p)}</span>
      <span style="font-size: 13px; color: {MUTED}">{line(p)}</span>
      <svg viewBox="0 0 280 30" preserveAspectRatio="none" style="position: absolute; left: 14px; right: 14px; bottom: 12px; width: calc(100% - 28px); height: 30px" aria-hidden="true">
        <path d="M280 20 C 230 6, 190 28, 140 16 S 50 8, 6 18" fill="none" stroke="{WHITE}" stroke-width="4" stroke-dasharray="1 9" stroke-linecap="round"/>
        <path d="M280 20 C 230 6, 190 28, 160 19" fill="none" stroke="{WHITE}" stroke-width="4" stroke-linecap="round"/>
        <circle cx="160" cy="19" r="6" fill="{WHITE}"/><circle cx="160" cy="19" r="2.6" fill="{VIOLET}"/>
      </svg>
      <span style="position: absolute; left: 10px; bottom: 22px">{flag(22)}</span>
    </div>'''


# 1 · Pale bands, slim.
def card_slim(p):
    b = p['bands']
    return f'''<div style="flex: 0 0 72%; height: 92px; border-radius: 20px; background: linear-gradient(270deg, {b[0]} 0%, {b[0]} 38%, {b[1]} 38%, {b[1]} 72%, {b[2]} 72%); padding: 12px 14px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between">
      <span style="display: flex; flex-direction: column; gap: 2px; min-width: 0">
        <span style="display: flex; align-items: center; gap: 6px"><span style="font-size: 15px; font-weight: 600; color: {INK}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{p["name"]}</span>{chip(p, True)}</span>
        <span style="font-size: 13px; color: {MUTED}">{line(p)}</span></span>
      <span style="display: flex; align-items: center; gap: 6px"><span style="flex: 1">{bar(p, 'rgba(255,255,255,0.75)', 5)}</span>{flag()}</span>
    </div>'''


def gold_star(size=16):
    return sailor_star(size)




def badge(inner):
    # Sailor's chip on a picture: white with the sticker shadow, no hairline (as the total pill, the cover's button); 13 bold
    return f'''<span style="flex: none; height: 26px; padding: 0 9px; border-radius: 13px; background: {WHITE}; box-shadow: {STICKER}; display: inline-flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 700; color: {INK}; font-variant-numeric: tabular-nums">{inner}</span>'''


def stars_pill(p):
    # the stars collected on the plan, no words: a star and the count (the user, 2026-11-29)
    return badge(f'{gold_star()}<span>{p["stars"]}</span>')


def percent_pill(p):
    # how far, as the stars' badge, the percent alone (the user, 2026-11-29: no ring, no bar)
    return badge(f'<span>{round(100 * p["learned"] / p["total"])}%</span>')


# 1b · Painted: idea 1's layout over the painted strip (external/art-requests/10-plan-card-bg), with no tasks line,
# only the plan's date under the name (the user, 2026-11-29); a soft light wash from the top so the name reads over the sky.
def card_painted(p):
    # the name and its date at the top (on the sky); at the foot's leading side the stars then how far, two badges alike
    return f'''<div style="flex: 0 0 72%; height: 92px; border-radius: 24px; position: relative; overflow: hidden; box-shadow: {STICKER}; padding: 10px 14px 9px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between">
      <img src="{PAINT[p["paint"]]}" alt="" style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 50%">
      <span aria-hidden="true" style="position: absolute; inset: 0; background: linear-gradient(180deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.15) 55%, rgba(255,255,255,0) 100%)"></span>
      <span style="position: relative; display: flex; flex-direction: column; gap: 1px; min-width: 0">
        <span style="display: flex; align-items: center; gap: 6px"><span style="font-size: 15px; font-weight: 600; color: {INK}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{p["name"]}</span>{chip(p, True)}</span>{f'<span style="font-size: 13px; color: {MUTED}">{p["when"]}</span>' if p['when'] else ''}</span>
      <span style="position: relative; display: flex; align-items: center; gap: 6px">{stars_pill(p)}{percent_pill(p)}</span>
    </div>'''


# 1c · 1b in N (the user, 2026-11-29: Sailor 2's base is N): 1b's layout, the painted strip replaced by N in code: a
# strip of sky over home's sea bands (home_n_layers BANDS, drifting), the plan's island from the N set
# (11-plan-n, design/sailor-v2/islands) at the card's trailing end on its own shallows. Only the island is art.
N_ISLE = {'forest': ('/_blob/68d2b8fa6d7b39a3dcabca6232af24c6', 670, 542), 'desert': ('/_blob/f7a3615a14a5828ae31bd41b8da626e2', 732, 306)}
N_SKY = ('#D4F0FB', '#FDF2E6')                      # the brief's sky (pale aqua to warm cream)
N_BANDS = [('#3D9DD3', '#3B9BD2', 0), ('#5EB7E8', '#5DB8E8', 8), ('#96C8F5', '#86AAF8', 17), ('#B4E2FD', '#B6CDFD', 26),
           ('#8F89FB', '#8C8DF9', 33), ('#89B1FB', '#66BBEE', 38), ('#95D9EB', '#60B2E5', 47)]   # home's, top offsets on a card
N_ART = list(N_SKY) + [c for b in N_BANDS for c in b[:2]] + ['#B5E8FA']
_n_card = [0]


def card_n(p, w=281, h=92):
    _n_card[0] += 1; k = _n_card[0]
    hz = 54                                          # under the date line: the words stay on the sky
    import math
    defs, paths = '', ''
    for i, (c1, c2, off) in enumerate(N_BANDS):
        y0 = hz + round(off * 0.7); amp = 0 if i == 0 else 1.2 + 0.35 * i; period = 46 + 8 * i
        xs = list(range(-period, w + period * 2, 3))
        edge = ' '.join(f'L{x} {y0 + amp * math.sin(2 * math.pi * x / period + i):.2f}' for x in xs)
        defs += f'<linearGradient id="cb{k}{i}" x1="0" y1="{y0}" x2="0" y2="{min(h, y0 + 14)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient>'
        paths += f'<g class="n-drift" style="animation-duration: {[30, 22, 18, 15, 13, 11, 9][i]}s; --p: {-period}px"><path d="M{xs[0]} {h + 2} {edge} L{xs[-1]} {h + 2} Z" fill="url(#cb{k}{i})"/></g>'
    src, iw, ih = N_ISLE[p['paint']]
    isw = min(92, 54 * iw / ih); ish = isw * ih / iw   # no taller than 54: the sky stays clear for the name
    il, it = 10, h - ish - 9                          # the trailing end (left, in Arabic)
    shal = f'<ellipse cx="{il + isw / 2}" cy="{it + ish - 0.15 * isw:.1f}" rx="{0.62 * isw:.1f}" ry="{0.2 * isw:.1f}" fill="url(#cs{k})"/>'
    defs += f'<radialGradient id="cs{k}"><stop offset="0" stop-color="#B5E8FA" stop-opacity="0.95"/><stop offset="0.62" stop-color="#95D9EB" stop-opacity="0.75"/><stop offset="1" stop-color="#95D9EB" stop-opacity="0"/></radialGradient>'
    defs += f'<linearGradient id="csky{k}" x1="0" y1="0" x2="0" y2="{hz}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="{N_SKY[0]}"/><stop offset="1" stop-color="{N_SKY[1]}"/></linearGradient>'
    flip = '' if True else ''
    return f'''<div style="flex: 0 0 72%; height: {h}px; border-radius: 24px; position: relative; overflow: hidden; box-shadow: {STICKER}; padding: 10px 14px 9px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between">
      <svg aria-hidden="true" width="100%" height="{h}" viewBox="0 0 {w} {h}" preserveAspectRatio="xMinYMid slice" style="position: absolute; inset: 0">
        <defs>{defs}</defs><rect width="{w}" height="{hz + 1}" fill="url(#csky{k})"/>{paths}{shal}</svg>
      <img src="{src}" alt="" style="position: absolute; left: {il}px; top: {it:.0f}px; width: {isw}px; height: {ish:.0f}px">
      <span style="position: relative; display: flex; flex-direction: column; gap: 1px; min-width: 0">
        <span style="display: flex; align-items: center; gap: 6px"><span style="font-size: 15px; font-weight: 600; color: {INK}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{p["name"]}</span>{chip(p, True)}</span>{f'<span style="font-size: 13px; color: {MUTED}">{p["when"]}</span>' if p['when'] else ''}</span>
      <span style="position: relative; display: flex; align-items: center; gap: 6px">{stars_pill(p)}{percent_pill(p)}</span>
    </div>'''


# 2 · Island chip.
def card_chip(p):
    return f'''<div style="flex: 0 0 74%; height: 92px; border-radius: 20px; background: {SEA_TINT}; padding: 12px 10px 12px 14px; box-sizing: border-box; display: flex; align-items: center; gap: 10px">
      <span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px">
        <span style="display: flex; flex-direction: column; gap: 2px">
          <span style="font-size: 15px; font-weight: 600; color: {INK}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{p["name"]}</span>
          <span style="font-size: 13px; color: {MUTED}">{line(p)}</span></span>
        <span style="display: flex; align-items: center; gap: 6px"><span style="flex: 1">{bar(p, SEA_TRACK, 5)}</span>{flag()}</span>
      </span>
      {isle(p, 72, 'flex: none')}
    </div>'''


# 3 · Island tiles.
def tile(p):
    pct = round(100 * p['learned'] / p['total'])
    return f'''<div style="flex: 0 0 140px; display: flex; flex-direction: column; gap: 8px">
      <div style="height: 104px; border-radius: 20px; background: {SEA_TINT}; position: relative; display: flex; align-items: center; justify-content: center">
        {isle(p, 92)}
        <span style="position: absolute; inset-inline-start: 8px; top: 8px; height: 22px; padding: 0 8px; border-radius: 11px; background: {WHITE}; font-size: 13px; font-weight: 600; color: {GOAL_INK if pct == 100 else INK}; display: inline-flex; align-items: center">{'✓' if pct == 100 else f'{pct}%'}</span>
      </div>
      <span style="font-size: 14px; font-weight: 600; color: {INK}; line-height: 1.35; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden">{p["name"]}</span>
      <span style="font-size: 13px; color: {MUTED}; margin-top: -4px">{p["learned"]} من {p["total"]} مهمة</span>
    </div>'''


# 4 · Rows.
def rowcard(p):
    return f'''<div style="height: 68px; border-radius: 18px; background: {WHITE}; box-shadow: {HAIRLINE_SHADOW}; padding: 0 12px; display: flex; align-items: center; gap: 12px">
      <span style="flex: none; width: 48px; height: 48px; border-radius: 24px; background: {SEA_TINT}; display: flex; align-items: center; justify-content: center; overflow: hidden">{isle(p, 46)}</span>
      <span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 5px">
        <span style="display: flex; justify-content: space-between; gap: 8px; align-items: baseline"><span style="font-size: 15px; font-weight: 600; color: {INK}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{p["name"]}</span><span style="font-size: 13px; color: {MUTED}; flex: none">{p["learned"]}/{p["total"]}</span></span>
        {bar(p, T['surface-2'], 5)}
      </span>
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style="flex: none"><path d="M10 3 5 8l5 5" fill="none" stroke="{FAINT}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </div>'''


def option(tag, title, note, inner, h_title='خططي'):
    return f'''<section style="display: flex; flex-direction: column; gap: 10px; padding-top: 28px">
      <div style="padding: 0 16px; display: flex; flex-direction: column; gap: 4px" dir="ltr">
        <span style="font-family: {FT}; font-size: 13px; font-weight: 600; color: {SEA}; letter-spacing: 0.02em">{tag}</span>
        <span style="font-family: {FT}; font-size: 15px; font-weight: 600; color: {INK}">{title}</span>
        <span style="font-size: 13px; color: {MUTED}; line-height: 1.45">{note}</span>
      </div>
      <h2 style="margin: 4px 16px 0; font-family: {FT}; font-size: 20px; font-weight: 600; color: {INK}">{h_title}</h2>
      {inner}
    </section>'''


def board():
    a, b, c = PLANS
    body = ''.join([
        option('NOW', 'Today\'s card (for reference)', 'The nature picture filling the card, 132 tall, 78% wide; the route along its foot.', row(card_now(a) + card_now(b))),
        option('1', 'Pale bands, slim', 'The same picture cut to three bands, no objects; 92 tall. The route becomes a thin bar ending at the flag.', row(card_slim(a) + card_slim(b))),
        option('1b', 'Pale bands, painted', 'Idea 1 over a painted strip in home\'s painting style (Gemini): the plan\'s island alone at sea, forest and desert in turn. The name and its date at the top (no tasks line, no flag, no bar, no ring); at the foot\'s leading side two badges alike: the stars collected (a star and the count) and how far (the percent). Sailor\'s rules: text 13 and up; the card a picture card (the sticker shadow, no hairline), the badges white chips on a picture (the sticker shadow, no hairline); a soft light wash from the top keeps the name readable.', row(card_painted(a) + card_painted(b))),
        option('1c', '1b in N', '1b\'s layout over style N in code (Sailor 2\'s base): a strip of sky over home\'s sea bands, drifting, and the plan\'s island from the N set (11-plan-n) at the card\'s trailing end on its own shallows. Only the island is art; the sea, sky and shallows are code, so they match home\'s scene and the plan page. Same rules as 1b: the sticker shadow, white chips with no hairline, text 13 and up.', row(card_n(a) + card_n(b))),
        option('2', 'Island chip', 'The sea\'s tint, the plan\'s painted island at the card\'s end (its subject\'s island once the backend sends it); 92 tall.', row(card_chip(a) + card_chip(b))),
        option('3', 'Island tiles', 'Small tiles, the island over the name, 140 wide: two and a bit across. How far as a sticker on the tile.', row(tile(a) + tile(b) + tile(c))),
        option('4', 'Rows (lightest)', 'No picture card: a round island badge, the name and a thin bar, stacked; at most three on home, then See all.', f'<div style="display: flex; flex-direction: column; gap: 10px; padding: 2px 16px 0">{rowcard(a)}{rowcard(b)}{rowcard(c)}</div>'),
    ])
    return f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>Sailor v2 · home's plan cards, lighter and smaller</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600;700&amp;family=IBM+Plex+Sans+Arabic:wght@400;500;600&amp;display=swap">
<style>body{{margin:0}}.n-drift{{animation: n-drift linear infinite}}@keyframes n-drift{{from{{transform: translateX(0)}}to{{transform: translateX(var(--p))}}}}@media (prefers-reduced-motion: reduce){{.n-drift{{animation: none}}}}</style>
</helmet>
<div dir="rtl" style="width: 390px; height: {{H}}px; box-sizing: border-box; position: relative; overflow: hidden; background: {T['bg']}; font-family: {FB}; color: {INK}; padding-bottom: 28px">
{body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":390,"height":{{H}}}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''


H = 2200
os.makedirs(OUT, exist_ok=True)
write_board(os.path.join(OUT, 'SailorV2HomePlanCards.dc.html'), board().replace('{H}', str(H)), art=N_ART)
