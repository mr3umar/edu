"""Sailor v2 · plan page, islands (the user, 2026-11-28: "i did not like this paper style. try use the islands from out
folder. with path trail, popover for details, or beside the island"). Wireframes: the round-1 painted islands
(out/isle-*) on a plain sea, a dashed trail between them, the UI kept plain and neutral (it's the idea on trial, not the
look). Two ways to show a stop's details:
- A · popover: the islands down the sea, each with only its number, name and stars; the tapped one (here the current
  stop) opens a popover beside it with its tasks;
- B · beside: each island with its details card next to it, alternating sides, the trail weaving between the islands.
Done / current / ahead in code over the same island (ahead: faded and greyed; current: a ring at its foot).
Usage: python3 plan_islands.py <out-dir>"""
import os, sys
OUT = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
_s = open(os.path.join(HERE, 'plan_concepts.py'), encoding='utf-8').read()
_s = _s[:_s.index('# 1 · The treasure map')]
_argv = sys.argv; sys.argv = [sys.argv[0], OUT]
_me = __file__; __file__ = os.path.join(HERE, 'plan_concepts.py')
exec(_s)
__file__ = _me; sys.argv = _argv

# The islands with their water rims faded (kit/feather_water.cjs; the user, 2026-11-28: the pale ring by the coast
# read as white), on a deeper sea so the light water by each coast reads as shallows.
ART = {'tropical': '/_blob/2d006451a0a01fe07d852b1904918ff2', 'forest': '/_blob/248aa72dc30f17cd3c71914a66a35050',
       'desert': '/_blob/f02581acaceb21a84db77e28ceba949e', 'snow': '/_blob/e7d652e81b96cef495f48657aca1d0ae',
       'volcano': '/_blob/0f87f931393c24709f83c0400d3bb44e', 'finish': '/_blob/a5da543cf020dfa58634926c03a443cd'}
INKW = '#1F2433'; MUT = c['faint']; LINE = '#E3E5EC'; SEA_BG = 'linear-gradient(180deg, #8FD3F0 0%, #6EC4E8 100%)'
CUR = 2
# Stars: Sailor's own (core lib/sailorIcons 'star'; empty: v1's off star), not the painted one (the user, 2026-11-28).
pstar = lambda on=True, size=18: html_star(size, on)
# The badges at the end of the trail (the user, 2026-11-28: keep the finish island, show the earned badges): Sailor's own
# badges (badges() below), not the painted round-1 ones (they broke the flat-icon rule).
RIPPLE_CSS = '.ripple{animation: ripple 3.2s ease-out infinite; opacity: 0}@keyframes ripple{0%{transform: scale(0.82); opacity: 0.9}100%{transform: scale(1.22); opacity: 0}}@media (prefers-reduced-motion: reduce){.ripple{animation: none; opacity: 0.8}}'
ISLES = STOP_ART + ['finish']


def kind(i):
    return 'done' if STOPS[i][3] else ('cur' if i == CUR else 'todo')


# Each island's land (left, top, right, bottom as parts of its picture; measured from kit/isles), for the ring.
LAND = {'tropical': (0.079, 0.669, 0.807), 'forest': (0.06, 0.731, 0.914), 'desert': (0.055, 0.726, 0.905),
        'snow': (0.152, 0.614, 0.84), 'volcano': (0.086, 0.705, 0.843), 'finish': (0.043, 0.771, 0.812)}


def ring(name, size):
    """The current island: a soft light on the water under it and two thin ripples spreading round its shore, all behind
    the island (nothing crosses the land); the ripples grow and fade in turn (still with reduced motion)."""
    l, b, r = LAND[name]
    cx = (l + r) / 2 * size; rx = ((r - l) / 2 + 0.08) * size; ry = rx * 0.42; cy = (b - 0.13) * size
    rip = lambda d: f'<ellipse class="ripple" style="animation-delay: {d}s; transform-origin: {cx:.0f}px {cy:.0f}px" cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="none" stroke="#FFFFFF" stroke-width="2"></ellipse>'
    return f'''<svg aria-hidden="true" width="{size}" height="{size}" style="position: absolute; inset: 0; overflow: visible">
      <defs><radialGradient id="glow{name}"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.75"></stop><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"></stop></radialGradient></defs>
      <ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx * 1.25:.1f}" ry="{ry * 1.35:.1f}" fill="url(#glow{name})"></ellipse>{rip(0)}{rip(1.6)}</svg>'''


def isle(i, x, y, size):
    k = 'finish' if i == len(STOPS) else kind(i)
    look = 'opacity: 0.55; filter: saturate(0.25)' if k == 'todo' else ''
    back = ring(ISLES[i], size) if k == 'cur' else ''
    return f'<div style="position: absolute; left: {x}px; top: {y}px; width: {size}px; height: {size}px">{back}<img src="{ART[ISLES[i]]}" alt="" style="position: relative; width: {size}px; height: {size}px; display: block; {look}"></div>'


def pin(x, y):
    """Sailor's place on a route (kids-theme.md, Plan route): a white pin with a violet middle, on the trail."""
    return f'<span aria-hidden="true" style="position: absolute; left: {x - 13:.0f}px; top: {y - 13:.0f}px; width: 26px; height: 26px; border-radius: 13px; background: #FFFFFF; box-shadow: {c["sticker"]}; display: flex; align-items: center; justify-content: center; z-index: 2"><span style="width: 12px; height: 12px; border-radius: 6px; background: #8E78FF"></span></span>'


def trail(pts, h, holes=()):
    """The route; `holes` (x, y, size, name) islands it passes under, so it never shows through their clear water."""
    s = ''
    for k in range(len(pts) - 1):
        (x0, y0), (x1, y1) = pts[k], pts[k + 1]
        my = (y0 + y1) / 2
        sailed = k < CUR
        s += f'<path d="M{x0} {y0} C{x0} {my} {x1} {my} {x1} {y1}" fill="none" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="{2.5 if sailed else 3.5}" stroke-linecap="round" stroke-dasharray="{"none" if sailed else "0.1 8"}"></path>'
    cut = ''
    for (x, y, size, name) in holes:
        l, b, r = LAND[name]
        cut += f'<ellipse cx="{x + (l + r) / 2 * size:.1f}" cy="{y + (b - 0.16) * size:.1f}" rx="{((r - l) / 2 + 0.08) * size:.1f}" ry="{((r - l) / 2 + 0.08) * size * 0.62:.1f}" fill="#000000"></ellipse>'
    mask = f'<defs><mask id="trailCut" maskUnits="userSpaceOnUse" x="0" y="0" width="390" height="{h}"><rect width="390" height="{h}" fill="#FFFFFF"></rect>{cut}</mask></defs>' if holes else ''
    use = ' mask="url(#trailCut)"' if holes else ''
    return f'<svg aria-hidden="true" width="390" height="{h}" style="position: absolute; inset: 0">{mask}<g{use}>{s}</g></svg>'


def stars_row(i, size=16):
    """One star per task of the stop (the user, 2026-11-28), gold for each one done, empty for the rest."""
    if i >= len(STOPS):
        return ''
    total = len(STOPS[i][4])
    return '<span style="display: flex; gap: 1px">' + ''.join(html_star(size, k < STARS[i]) for k in range(total)) + '</span>'


def tag(i):
    """A's small label under an island: number, name, stars."""
    if i == len(STOPS):
        return f'<span style="display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 12px; border-radius: 15px; background: #FFFFFF; box-shadow: 0 0 0 1px #E6E8EF, {c["sticker"]}; font-size: 13px; font-weight: 600; color: {INKW}">{pstar(True, 16)}كنز الرحلة · {GOT}/{CHEST_AT}</span>'
    name = STOPS[i][0]; k = kind(i)
    if k == 'done':   # its date under it (H's board A: «أنجزتها 18 نوفمبر»)
        return f'''<span style="display: inline-flex; flex-direction: column; align-items: flex-start; gap: 2px; padding: 6px 12px 7px; border-radius: 16px; background: #FFFFFF; box-shadow: 0 0 0 1px #E6E8EF, {c["sticker"]}; white-space: nowrap">
          <span style="display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; color: {INKW}">{name}{stars_row(i, 14)}</span>
          <span style="font-size: 13px; color: {MUT}">أنجزتها {STOPS[i][3]}</span></span>'''
    return f'<span style="display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 12px; border-radius: 15px; background: #FFFFFF; box-shadow: 0 0 0 1px #E6E8EF, {c["sticker"]}; font-size: 13px; font-weight: 600; color: {INKW if k != "todo" else MUT}; white-space: nowrap">{name}{stars_row(i, 14)}</span>'


def task_rows(i, compact=False):
    rows = ''
    for (d, tname, opt), t in zip(TASKS, STOPS[i][4]):
        ok = isinstance(t, tuple) and t[0] == 'done'
        part = isinstance(t, tuple) and t[0] == 'part'
        mark = f'<span style="width: 20px; height: 20px; border-radius: 10px; background: {"#2E9BDA" if ok else "#FFFFFF"}; box-shadow: inset 0 0 0 {"0" if ok else "2px"} {LINE}; color: #FFFFFF; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(CHECK, 12, 3) if ok else ""}</span>'
        if not compact:
            mark = pstar(ok, 22)                 # A: each task's star, gold once it's done (the stars are the progress)
        end = '' if compact else ('' if ok else f'<span style="height: 32px; padding: 0 12px; border-radius: 12px; background: {"#263048" if part else "#EEF0F5"}; color: {"#FFFFFF" if part else INKW}; font-size: 13px; font-weight: 600; display: flex; align-items: center">{"تابع" if part else "ابدأ"}</span>')
        line = '' if compact or not (ok or part) else f'<span style="font-size: 13px; color: {MUT}">{"أنجزتها" if ok else f"{t[1]} من 10"}</span>'
        rows += f'<div style="display: flex; align-items: center; gap: 8px; padding: {"3px" if compact else "6px"} 0">{mark}<span style="flex: 1; min-width: 0; display: flex; flex-direction: column"><span style="font-size: {"13px" if compact else "15px"}; font-weight: 500; color: {INKW}; white-space: nowrap; {"opacity: 0.55" if ok and compact else ""}">{tname}</span>{line}</span>{end}</div>'
    return rows


# =====================================================================================================================
# A · popover
# =====================================================================================================================
A_H = 1490
A_POS = [(206, 20), (34, 230), (206, 440), (34, 650), (206, 860), (24, 1070)]   # island top-left; the popover after 3
A_SIZE = 150


SURF2 = '#F1F2F6'; FAINT = '#646A7E'; FLOAT = '0 16px 32px -14px rgba(20,60,90,0.45)'   # tokens: surface-2, text-faint, sailor.float
CHEV = '<path d="M15 6l-6 6 6 6"></path>'


def details(i, sheet):
    """A stop's details as the app's own island sheet has them (h/plan/IslandSheet): the name (with the sheet's round ×),
    its stars (one per task, gold when done) and what's learned with a bar, then each task as an action tile (surface-2,
    20 corners, a white icon tile, its name, how far, a chevron), opening it."""
    name, n, l, _, tasks = STOPS[i]
    arts = [lambda: companion_icon(32), lambda: sicon('cards', 30), lambda: sicon('quiz', 30)]
    big = 48 if sheet else 40
    tiles = ''
    for k, ((d, tname, opt), t) in enumerate(zip(TASKS, tasks)):
        ok = isinstance(t, tuple) and t[0] == 'done'
        part = isinstance(t, tuple) and t[0] == 'part'
        line = 'أنجزتها' if ok else (f'{t[1]} من 10' if part else opt)
        star = html_star(22, ok)
        tiles += f'''<div style="display: flex; align-items: center; gap: {14 if sheet else 12}px; min-height: {76 if sheet else 60}px; box-sizing: border-box; padding: {"14px 16px" if sheet else "10px 12px"}; border-radius: 20px; background: {SURF2}">
          <span style="position: relative; width: {big}px; height: {big}px; border-radius: 15px; background: #FFFFFF; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{arts[k]()}</span>
          <span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px"><span style="font-size: {16 if sheet else 15}px; font-weight: 600; color: {INKW}; white-space: nowrap">{tname}</span><span style="font-size: 13px; color: {MUT}">{line}</span></span>
          {star}<span style="color: {FAINT}; display: flex">{icon(CHEV, 18, 2)}</span></div>'''
    close = f'<span aria-label="إغلاق" style="width: 40px; height: 40px; border-radius: 20px; background: {SURF2}; color: {INKW}; display: flex; align-items: center; justify-content: center; flex-shrink: 0">{icon(XI, 18, 2.25)}</span>' if sheet else ''
    return f'''<div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 12px">
        <span style="display: flex; flex-direction: column; gap: 6px; min-width: 0"><span style="font-family: {T}; font-size: {24 if sheet else 20}px; font-weight: 600; color: {INKW}">{name}</span>
          <span style="display: inline-flex; align-items: center; gap: 8px; font-size: 14px; color: {MUT}">{stars_row(i, 18)}<span><b style="font-family: {T}; font-weight: 600; color: {INKW}">{l}</b> من {n} معلومة</span></span></span>
        {close}
      </div>
      <span style="display: block; height: 8px; border-radius: 4px; background: {SURF2}; overflow: hidden"><span style="display: block; width: {100 * l / n:.0f}%; height: 100%; border-radius: 4px; background: {c['prog']}"></span></span>
      <div style="display: flex; flex-direction: column; gap: 10px">{tiles}</div>'''


XI = '<path d="M18 6L6 18M6 6l12 12"></path>'


# The companion's icon (Sailor: the sun, as on the deck; design/kids-theme companion_deck.html recoloured as gen_sun_moon
# does) for «ادرس مع رفيقك» (the user, 2026-11-28: "use the ai icon for Study with companion").
import re as _re
_COMP = open(os.path.join(HERE, '..', 'kids-theme', 'companion_deck.html'), encoding='utf-8').read()
_CIDS = sorted(set(_re.findall(r'id="([^"]+)"', _COMP)))
_n_comp = [0]


def companion_icon(size=28):
    _n_comp[0] += 1
    s = _COMP
    for k in _CIDS:
        s = s.replace(f'id="{k}"', f'id="{k}c{_n_comp[0]}"').replace(f'url(#{k})', f'url(#{k}c{_n_comp[0]})')
    s = (s.replace('rgb(38,40,52)', '#FFE08A').replace('rgb(18,19,26)', '#F2BE45').replace('rgb(96,225,210)', '#7A4A12')
          .replace('rgb(168,150,255)', '#8C5A14').replace('rgb(255,196,128)', '#FFFFFF').replace('stop-opacity="0.26"', 'stop-opacity="0.45"'))
    # drawn at its own 64 and scaled down (its clip breaks when the svg itself is drawn small)
    s = s.replace('<button aria-label="تحدّث مع رفيقك"', '<span aria-hidden="true"', 1).replace('</button>', '</span>')   # an icon here, not a button
    s = s.replace('display: inline-flex">', f'display: inline-flex; position: absolute; left: 0; top: 0; transform: scale({size / 64:.4f}); transform-origin: 0 0">', 1)
    return f'<span dir="ltr" style="position: relative; width: {size}px; height: {size}px; display: inline-block; flex-shrink: 0; filter: drop-shadow(0 0 5px rgba(255,214,110,0.55))">{s}</span>'


def gem(size=18):
    """The app's learned-items icon (h/GemIcon, its general colours, full)."""
    return (f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" style="flex-shrink: 0">'
            '<path d="M6 3h12l4 6-10 13L2 9z" fill="#8B6CFF"></path><path d="M2 9h20L12 22z" fill="#6D45F0"></path>'
            '<path d="M6 3l3 6h6l3-6z" fill="#B9A6FF"></path><path d="M9 9l3 13 3-13z" fill="#5B2BD0" opacity="0.5"></path></svg>')


REDO_I = '<path d="M3 12a9 9 0 1 0 3-6.7"></path><path d="M3 4v5h5"></path>'   # a done task can be done again


def task_ring(pct, inner, size=46, sw=4):
    """A task's icon in a ring of how far it got (as Sailor's practice rings on home): the progress fill on the track,
    the % under it for screen readers."""
    r = (size - sw) / 2; cc = 2 * math.pi * r
    arc = f'<circle cx="{size / 2}" cy="{size / 2}" r="{r}" fill="none" stroke="{c["prog"]}" stroke-width="{sw}" stroke-linecap="round" stroke-dasharray="{cc * pct / 100:.1f} {cc:.1f}"></circle>' if pct else ''
    return f'''<span aria-label="{pct}%" style="position: relative; width: {size}px; height: {size}px; flex-shrink: 0; display: flex; align-items: center; justify-content: center">
      <svg aria-hidden="true" width="{size}" height="{size}" style="position: absolute; inset: 0; transform: rotate(-90deg)"><circle cx="{size / 2}" cy="{size / 2}" r="{r}" fill="none" stroke="{c["track"]}" stroke-width="{sw}"></circle>{arc}</svg>
      <span style="transform: scale(0.85); display: flex">{inner}</span></span>'''


def small_sheet(i, card=False):
    """A stop's details as a `small-sheet` (docs/overlays.md; the phone's ui/bottom-sheet): the grabber (40 × 4,
    surface-3), the title (17), then its rows (SheetRow: icon + label 15, 48 tall). Here: the stars (one per task) and
    what's learned under the title, then a row per task with how far and its star. `card`: the wide screens' centred card
    (no grabber, all corners round)."""
    name, n, l, _, tasks = STOPS[i]
    arts = [lambda: companion_icon(30), lambda: sicon('cards', 28), lambda: sicon('quiz', 28)]
    rows = ''
    for k, ((d, tname, opt), t) in enumerate(zip(TASKS, tasks)):
        ok = isinstance(t, tuple) and t[0] == 'done'
        part = isinstance(t, tuple) and t[0] == 'part'
        line = f'أنجزتها · {t[1]}' if ok else (f'{t[1]} من 10' if part else opt)      # done: its result (H's board A)
        star = html_star(22, ok)
        redo = f'<span aria-label="أعد المهمة" style="height: 36px; padding: 0 12px; border-radius: 14px; background: {SURF2}; color: {INKW}; font-size: 13px; font-weight: 600; display: flex; align-items: center; gap: 4px; flex-shrink: 0">{icon(REDO_I, 15, 2.2)}أعد</span>'
        act = redo if ok else (f'<span style="height: 36px; padding: 0 14px; border-radius: 14px; background: {c["prim"]}; color: #FFFFFF; font-size: 13px; font-weight: 600; display: flex; align-items: center; flex-shrink: 0">تابع</span>' if part
                             else f'<span style="height: 36px; padding: 0 14px; border-radius: 14px; background: {SURF2}; color: {INKW}; font-size: 13px; font-weight: 600; display: flex; align-items: center; flex-shrink: 0">ابدأ</span>')
        pct = 100 if ok else (t[1] * 10 if part else 0)
        rows += f'''<div style="min-height: 60px; display: flex; align-items: center; gap: 12px; padding: 4px 8px; border-radius: 16px">
          {task_ring(pct, arts[k]())}
          <span style="flex: 1; min-width: 0; display: flex; flex-direction: column"><span style="font-size: 15px; font-weight: 500; color: {INKW}">{tname}</span><span style="font-size: 13px; color: {MUT}">{line}</span></span>{act}{star}</div>'''
    grab = '' if card else '<span aria-hidden="true" style="display: block; width: 40px; height: 4px; border-radius: 2px; background: #ECEEF3; margin: 0 auto 8px"></span>'
    # how a stop completes (H's board A), until it has
    rule = '' if STOPS[i][3] else f'<span style="padding: 8px 4px 0; font-size: 13px; color: {c["faint"]}">تكتمل المحطة حين تصل معلوماتها إلى مستوى متوسط</span>'
    radius = '28px' if card else '28px 28px 0 0'
    return f'''<div style="background: #FFFFFF; border-radius: {radius}; padding: {"20px 16px 16px" if card else "8px 16px 28px"}; display: flex; flex-direction: column; gap: 4px">
      {grab}
      <span style="padding: 0 4px 2px; font-family: {T}; font-size: 17px; font-weight: 600; color: {INKW}">{name}</span>
      <span style="padding: 0 4px; display: flex">{stars_row(i, 18)}</span>
      <span style="padding: 2px 4px 8px; display: flex; align-items: center; gap: 6px; font-size: 13px; color: {MUT}">{gem(16)}<span><b style="font-family: {T}; font-weight: 600; color: {INKW}">{l}</b> من {n} معلومة</span></span>
      {rows}
      {rule}
    </div>'''


def popover():
    """The app's popover (the web's DropdownMenu surface): white, 18 corners, the floating shadow (Sailor's float), no
    arrow, 8 below the island tapped; the stop's details in it."""
    i = CUR
    x, y = 16, A_POS[i][1] + A_SIZE + 8
    return f'''<div style="position: absolute; left: {x}px; top: {y}px; width: 358px; box-sizing: border-box; padding: 16px; border-radius: 18px; background: #FFFFFF; box-shadow: {FLOAT}; display: flex; flex-direction: column; gap: 12px; z-index: 3">
      {details(i, False)}</div>'''


def side_tags(skip_current):
    """A's labels beside their islands: an island on the left has its label on its right, and the other way round."""
    out = ''
    for i, (x, y) in enumerate(A_POS[:len(STOPS)]):
        if skip_current and i == CUR:
            continue
        mid = y + A_SIZE * 0.52
        if x + A_SIZE / 2 < 195:
            out += f'<div style="position: absolute; left: {x + A_SIZE - 6}px; top: {mid:.0f}px; transform: translateY(-50%)">{tag(i)}</div>'
        else:
            out += f'<div style="position: absolute; right: {390 - x - 6}px; top: {mid:.0f}px; transform: translateY(-50%)">{tag(i)}</div>'
    return out


def a_holes():
    return [(x, y, A_SIZE if i < len(STOPS) else 170, ISLES[i]) for i, (x, y) in enumerate(A_POS)]


TREND_I = '<path d="M3 17l6-6 4 4 8-8"></path><path d="M15 7h6v6"></path>'


def pace_head():
    """The plan's header with its pace under the date line (H's board A: «متقدّم بيومين عن خطتك»), in the sea's ink."""
    line = f"تنتهي في 19 ديسمبر · بعد 21 يوماً · {DONE_STOPS} من {len(STOPS)} محطات"
    h = head(line)
    return h.replace(f'{line}</span>', f'{line}</span>\n        <span style="display: flex; align-items: center; gap: 6px; font-size: 15px; font-weight: 500; color: {c["sea_i"]}; margin-top: -4px">{icon(TREND_I, 16, 2.2)}متقدّم بيومين عن خطتك</span>', 1)


def board_a():
    pts = [(x + A_SIZE / 2, y + A_SIZE * 0.6) for x, y in A_POS]
    isles = ''.join(isle(i, x, y, A_SIZE if i < len(STOPS) else 170) for i, (x, y) in enumerate(A_POS))
    tags = side_tags(False)
    fx, fy = A_POS[-1]
    tags += f'''<div style="position: absolute; left: {fx + 170 - 4}px; top: {fy + 92}px; transform: translateY(-50%)"><span style="display: inline-flex; flex-direction: column; align-items: flex-start; gap: 2px; padding: 6px 12px 7px; border-radius: 16px; background: #FFFFFF; box-shadow: 0 0 0 1px #E6E8EF, {c["sticker"]}; white-space: nowrap">
      <span style="font-size: 13px; font-weight: 600; color: {INKW}">خط النهاية</span><span style="font-size: 13px; color: {MUT}">19 ديسمبر · بعد 21 يوماً</span></span></div>'''
    tags += badges(16, fy + 150, 358, center=True)              # full width, as v1's badges box: room between the badges
    sea = f'''<div style="position: relative; width: 390px; height: {A_H}px; margin: 8px -16px 0; background: {SEA_BG}; overflow: hidden">
      {trail(pts, A_H, a_holes())}{isles}{tags}
    </div>'''
    body = f'''{pace_head()}
      <div style="display: flex; align-items: flex-start; justify-content: space-between; padding: 14px 2px 0"><span style="display: flex; flex-direction: column; gap: 4px"><h2 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 20px">رحلتك</h2><span style="font-size: 13px; color: {c['faint']}">بأي ترتيب تشاء</span></span><span style="display: flex; flex-direction: column; align-items: flex-start; gap: 4px; font-size: 13px; color: {c['faint']}"><span style="display: inline-flex; align-items: center; gap: 4px">{pstar(True, 16)}{GOT} من {ALL} مهمة</span><span style="display: inline-flex; align-items: center; gap: 4px">{gem(16)}{LEARNED} من {TOTAL} معلومة</span></span></div>
      {sea}'''
    return page('Sailor v2 · plan, islands A1 · the map', A_H + 330, body, RIPPLE_CSS)


# =====================================================================================================================
# B · beside
# =====================================================================================================================
ROW = 214
B_SIZE = 150


def badges(x, y, w=190, center=False):
    """The trail's badges beside or under the finish island, as Sailor's own (v1's badges, design/plan-page/sailor_game
    `badge`): a white box (24 corners, the hairline, 16 padding), its title (17) with how many; each badge Sailor's flat
    icon on a tinted disc, white-ringed with the sticker shadow and a slight tilt, its name and when (13); one still to
    win on surface-2 with a faint icon and faint words (no see-through)."""
    got = 2
    row = (badge('أول محطة', '18 نوفمبر', True, 'plans', c['goal_t'], -6)
           + badge('علامة كاملة', '10 من 10', True, 'star', c['sand_t'], 5)
           + badge('نصف الرحلة', '3 محطات', False, 'plans', '', 0))
    return f'''<div style="position: absolute; left: {x}px; top: {y}px; width: {w}px; box-sizing: border-box; padding: 16px; border-radius: 24px; background: #FFFFFF; box-shadow: 0 0 0 1px #E6E8EF, {c["sticker"]}; display: flex; flex-direction: column; gap: 14px">
      <span style="display: flex; align-items: baseline; justify-content: space-between; gap: 6px"><span style="font-family: {T}; font-size: 17px; font-weight: 600; color: {INKW}">أوسمة الرحلة</span><span style="font-size: 13px; color: {c['faint']}">{got} من 3</span></span>
      <span style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px">{row}</span></div>'''


def side_card(i, x, y, w):
    if i == len(STOPS):
        return badges(x + w - 250, y, 250)          # wider than a stop's card, so the three badges fit
    if False:
        return f'''<div style="position: absolute; left: {x}px; top: {y}px; width: {w}px; box-sizing: border-box; padding: 12px; border-radius: 24px; background: #FFFFFF; box-shadow: 0 0 0 1px #E6E8EF, {c['sticker']}; display: flex; flex-direction: column; gap: 4px">
          <span style="font-family: {T}; font-size: 16px; font-weight: 600; color: {INKW}">كنز الرحلة</span><span style="font-size: 13px; color: {MUT}">يُفتح بـ{CHEST_AT} نجمة · 19 ديسمبر</span>
          <span style="display: flex; align-items: center; gap: 6px; margin-top: 4px"><span style="flex: 1; height: 8px; border-radius: 4px; background: #EEF0F5; overflow: hidden"><span style="display: block; width: {100 * GOT / CHEST_AT:.0f}%; height: 100%; background: #FFC93D"></span></span><span style="font-size: 13px; font-weight: 600">{GOT}/{CHEST_AT}</span></span></div>'''
    name, n, l, done, _ = STOPS[i]; k = kind(i)
    sub = f'رسوت {done}' if done else (f'{l} من {n} معلومة' if k == 'cur' else '3 مهام تنتظرك')
    glow = f'box-shadow: 0 0 0 1px #E6E8EF, {c["sticker"]};'
    body = task_rows(i, compact=True) if k != 'todo' else ''
    btn = f'<span style="margin-top: 6px; height: 36px; border-radius: 16px; background: {c["prim"]}; color: #FFFFFF; font-size: 13px; font-weight: 600; display: flex; align-items: center; justify-content: center">تابع</span>' if k == 'cur' else ''
    return f'''<div style="position: absolute; left: {x}px; top: {y}px; width: {w}px; box-sizing: border-box; padding: 14px 16px; border-radius: 24px; background: #FFFFFF; {glow} display: flex; flex-direction: column; gap: 2px">
      <span style="display: flex; align-items: center; justify-content: space-between; gap: 6px"><span style="font-size: 13px; font-weight: 600; color: {c['sea_i'] if k == "cur" else MUT}">المحطة {i + 1}{" · الآن" if k == "cur" else ""}</span>{stars_row(i, 14)}</span>
      <span style="font-family: {T}; font-size: 16px; font-weight: 600; color: {INKW if k != "todo" else MUT}; white-space: nowrap">{name}</span>
      <span style="font-size: 13px; color: {MUT}; margin-bottom: 4px">{sub}</span>
      {body}{btn}</div>'''


def board_b():
    n = len(STOPS) + 1
    h = 24 + n * ROW + 40
    pos = []
    cards = ''
    for i in range(n):
        y = 20 + i * ROW
        right_isle = i % 2 == 0           # alternate: island on the right (start, Arabic), card on the left; then swap
        ix = 390 - B_SIZE - 12 if right_isle else 12
        cx = 16 if right_isle else 390 - 16 - 190
        pos.append((ix, y))
        cards += side_card(i, cx, y + (8 if kind(i) != 'cur' or i == len(STOPS) else -4) if i < len(STOPS) else y + 30, 190)
    pts = [(x + B_SIZE / 2, y + B_SIZE * 0.62) for x, y in pos]
    isles = ''.join(isle(i, x, y, B_SIZE) for i, (x, y) in enumerate(pos))
    holes = [(x, y, B_SIZE, ISLES[i]) for i, (x, y) in enumerate(pos)]
    sea = f'''<div style="position: relative; width: 390px; height: {h}px; margin: 8px -16px 0; background: {SEA_BG}; overflow: hidden">{trail(pts, h, holes)}{isles}{cards}</div>'''
    body = f'''{head(f"تنتهي في 19 ديسمبر · {DONE_STOPS} من {len(STOPS)} محطات · {LEARNED} من {TOTAL} معلومة")}
      <div style="display: flex; align-items: baseline; justify-content: space-between; padding: 14px 2px 0"><h2 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 20px">رحلتك</h2><span style="display: inline-flex; align-items: center; gap: 4px; font-size: 13px; color: {c['faint']}">{pstar(True, 16)}{GOT} من {ALL} نجمة</span></div>
      {sea}'''
    return page('Sailor v2 · plan, islands B · beside', h + 330, body, RIPPLE_CSS)


# =====================================================================================================================
# A2 · sheet (the user, 2026-11-28: the details as a popover or a sheet): the same map; tapping an island opens a
# sheet from the bottom over the dimmed page (here the current stop's), dragged down or tapped outside to close.
# =====================================================================================================================
def overlay_board(title, w, h, top, sheet_html, centred):
    pts = [(x + A_SIZE / 2, y + A_SIZE * 0.6) for x, y in A_POS]
    isles = ''.join(isle(i, x, y, A_SIZE if i < len(STOPS) else 170) for i, (x, y) in enumerate(A_POS))
    left = (w - 390) // 2
    page_ = f'<div style="position: absolute; left: {left}px; top: {-top}px; width: 390px; height: {A_H}px; background: {SEA_BG}">{trail(pts, A_H, a_holes())}{isles}{side_tags(False)}</div>'
    if w > 390:   # the wide page: the sea across, the map in its column on it
        page_ = f'<div style="position: absolute; inset: 0; background: {SEA_BG}"></div>' + page_.replace(f'height: {A_H}px; background: {SEA_BG}"', f'height: {A_H}px"', 1)
    place = (f'position: absolute; left: 50%; top: 50%; width: min(560px, calc(100% - 64px)); transform: translate(-50%, -50%); box-shadow: 0 16px 32px -14px rgba(20,60,90,0.45); border-radius: 28px' if centred
             else 'position: absolute; left: 0; right: 0; bottom: 0')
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
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600;700&amp;family=IBM+Plex+Sans+Arabic:wght@400;500;600&amp;display=swap">
<style>body{{margin:0}}{RIPPLE_CSS}</style>
</helmet>
<div dir="rtl" style="width: {w}px; height: {h}px; position: relative; overflow: hidden; background: #F3F4F8; font-family: {B}; color: #12141C">
  {page_}
  <div aria-hidden="true" style="position: absolute; inset: 0; background: rgba(18,20,28,0.4)"></div>
  <div style="{place}">{sheet_html}</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{ renderVals() {{ return {{}}; }} }}
</script>
</body>
</html>
'''


def board_a2():
    """A2: a phone, an island tapped: its details as a `small-sheet` from the bottom, over everything (out of the
    companion's reach: the deck goes)."""
    return overlay_board('Sailor v2 · plan, islands A2 · small-sheet, phone', 390, 844, A_POS[1][1] - 30, small_sheet(CUR), False)


def board_a4():
    """A4: the small-sheet for each kind of stop side by side (done: results; now: Continue; ahead: what's already
    learned there, Start: any order)."""
    cols = ''.join(f'<div style="width: 390px; display: flex; flex-direction: column; justify-content: flex-end; gap: 10px"><span style="font-size: 13px; font-weight: 600; color: #FFFFFF; padding: 0 16px">{label}</span>{small_sheet(i)}</div>'
                   for i, label in [(0, 'محطة أنجزتها'), (CUR, 'المحطة الحالية'), (3, 'محطة قادمة')])
    return f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>Sailor v2 · plan, islands A4 · the sheet per stop</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600;700&amp;family=IBM+Plex+Sans+Arabic:wght@400;500;600&amp;display=swap">
<style>body{{margin:0}}</style>
</helmet>
<div dir="rtl" style="width: 1230px; height: 540px; box-sizing: border-box; padding: 0 20px; display: flex; align-items: flex-end; gap: 20px; background: linear-gradient(180deg, #4E7E95, #3F6C83); font-family: {B}; color: #12141C">{cols}</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1230,"height":540}}}}'>
class Component extends DCLogic {{ renderVals() {{ return {{}}; }} }}
</script>
</body>
</html>
'''


def board_a3():
    """A3: a tablet (landscape): the same small-sheet as a centred card."""
    return overlay_board('Sailor v2 · plan, islands A3 · small-sheet, tablet', 1024, 768, A_POS[1][1] - 60, small_sheet(CUR, card=True), True)


# =====================================================================================================================
# C · straight (the user, 2026-11-28: "same as b, but straight path and cards on the side"): the islands in one
# column at the start side, the trail a straight line down through them, each stop's card beside its island.
# =====================================================================================================================
def board_c():
    n = len(STOPS) + 1
    ix = 390 - B_SIZE - 6                      # the islands' column at the start (right, in Arabic)
    cw = 212; cx = 16                          # the cards beside them
    card_h = {'done': 180, 'cur': 226, 'todo': 96}
    pos, y = [], 20
    for i in range(n):                         # each row as tall as its card (at least an island), then a gap
        pos.append((ix, y))
        y += max(card_h[kind(i)] if i < len(STOPS) else 150, 150) + 24
    h = y + 30
    cards = ''.join(side_card(i, cx, y + 8, cw) if i < len(STOPS) else badges(cx, y + 24, 250) for i, (x, y) in enumerate(pos))
    pts = [(x + B_SIZE / 2, y + B_SIZE * 0.62) for x, y in pos]
    isles = ''.join(isle(i, x, y, B_SIZE) for i, (x, y) in enumerate(pos))
    holes = [(x, y, B_SIZE, ISLES[i]) for i, (x, y) in enumerate(pos)]
    sea = f'''<div style="position: relative; width: 390px; height: {h}px; margin: 8px -16px 0; background: {SEA_BG}; overflow: hidden">{trail(pts, h, holes)}{isles}{cards}</div>'''
    body = f'''{head(f"تنتهي في 19 ديسمبر · {DONE_STOPS} من {len(STOPS)} محطات · {LEARNED} من {TOTAL} معلومة")}
      <div style="display: flex; align-items: baseline; justify-content: space-between; padding: 14px 2px 0"><h2 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 20px">رحلتك</h2><span style="display: inline-flex; align-items: center; gap: 4px; font-size: 13px; color: {c['faint']}">{pstar(True, 16)}{GOT} من {ALL} نجمة</span></div>
      {sea}'''
    return page('Sailor v2 · plan, islands C · straight', h + 330, body, RIPPLE_CSS)


os.makedirs(OUT, exist_ok=True)
open(os.path.join(OUT, 'SailorV2PlanIslandsC.dc.html'), 'w', encoding='utf-8').write(board_c())
open(os.path.join(OUT, 'SailorV2PlanIslandsA2.dc.html'), 'w', encoding='utf-8').write(board_a2())
open(os.path.join(OUT, 'SailorV2PlanIslandsA3.dc.html'), 'w', encoding='utf-8').write(board_a3())
open(os.path.join(OUT, 'SailorV2PlanIslandsA4.dc.html'), 'w', encoding='utf-8').write(board_a4())
open(os.path.join(OUT, 'SailorV2PlanIslandsA.dc.html'), 'w', encoding='utf-8').write(board_a())
open(os.path.join(OUT, 'SailorV2PlanIslandsB.dc.html'), 'w', encoding='utf-8').write(board_b())
print('wrote SailorV2PlanIslandsA, SailorV2PlanIslandsB')
