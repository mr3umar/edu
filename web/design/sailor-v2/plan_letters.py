"""Sailor v2 · plan page, style A "letters on a sea chart" (the user picked sketch A, 2026-11-28), built from the kit:
- each stop is a paper on the chart: done and current stops are open notes (pinned) with their three tasks, red ink
  ticks and stars; stops ahead are sealed envelopes (clipped) with only their name; the end is the chest;
- the route is an ink dash line in code (red where sailed, sepia ahead), the states (glow on the current note, ticks,
  stars, text) in code over the same pieces (docs/art-consistency.md);
- pieces: the papers cut from the Kling sheet (kit/papers, 04-papers-sheet); STAND-INS until their sheets come: the
  chart (coast strips cropped from ref-plan-a, a sea wash in code), the star, the chest and the ship (crops of
  ref-plan-a). The quest box under the map is the current stop's tasks, as on the other plan boards.
Usage: python3 plan_letters.py <out-dir> [local]   (local: images from kit/web for a render check)"""
import os, sys, math, json
OUT = sys.argv[1]
LOCAL = len(sys.argv) > 2 and sys.argv[2] == 'local'
HERE = os.path.dirname(os.path.abspath(__file__))
_s = open(os.path.join(HERE, 'plan_concepts.py'), encoding='utf-8').read()
_s = _s[:_s.index('# 1 · The treasure map')]
_argv = sys.argv; sys.argv = [sys.argv[0], OUT]
_me = __file__; __file__ = os.path.join(HERE, 'plan_concepts.py')
exec(_s)
__file__ = _me; sys.argv = _argv

BLOBS = json.load(open(os.path.join(HERE, 'kit', 'blobs.json'))) if os.path.exists(os.path.join(HERE, 'kit', 'blobs.json')) else {}


def A(name):
    if LOCAL:
        return 'file://' + os.path.join(HERE, 'kit', 'web', name)
    return '/_blob/' + BLOBS[name]


STAR_IMG = A('star.png')     # pstar() and quests() pick it up
INK = '#5A3A1E'; RED = '#A63A2B'
MAP_H = 1150
# stop papers: (x, y, width, tilt); open notes 176 wide, envelopes 150
SPOTS = [(186, 40, 176, 4), (26, 236, 176, -3), (176, 440, 188, 2), (40, 680, 150, -4), (196, 850, 150, 3)]
CHEST_XY = (120, 1010)


def chart():
    """Stand-in chart: the reference's coasts down both sides, a sea wash between them."""
    strip = lambda side, src: f'''<div style="position: absolute; top: 0; {side}: 0; width: 124px; height: {MAP_H}px; background: url('{src}') 0 0 / 124px auto repeat-y; -webkit-mask-image: linear-gradient(to {'right' if side == 'left' else 'left'}, #000 55%, transparent); mask-image: linear-gradient(to {'right' if side == 'left' else 'left'}, #000 55%, transparent)"></div>'''
    return f'''<div aria-hidden="true" style="position: absolute; inset: 0; background: radial-gradient(120% 60% at 50% 30%, #CFE0E2 0%, #D8DFD2 55%, #E8DDBE 100%)"></div>
      <svg aria-hidden="true" width="390" height="{MAP_H}" style="position: absolute; inset: 0"><filter id="lgGrain"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" seed="5"></feTurbulence><feColorMatrix type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.33  0 0 0 0 0.18  0 0 0 0.12 0"></feColorMatrix></filter><rect width="390" height="{MAP_H}" filter="url(#lgGrain)"></rect></svg>
      {strip('left', A('coast-left.jpg'))}{strip('right', A('coast-right.jpg'))}'''


def anchor(i, top=True):
    """Where the route meets a paper: its top-middle (in) or bottom-middle (out)."""
    x, y, w, _ = SPOTS[i]
    h = w * (0.98 if i < 3 else 0.72)
    return (x + w / 2, y + 6) if top else (x + w / 2, y + h - 8)


def route():
    pts = [(70, 70)] + [p for i in range(len(SPOTS)) for p in (anchor(i), anchor(i, False))] + [(CHEST_XY[0] + 70, CHEST_XY[1] + 20)]
    s = ''
    for k in range(0, len(pts) - 1, 2):
        (x0, y0), (x1, y1) = pts[k], pts[k + 1]
        my = (y0 + y1) / 2
        sailed = k // 2 <= 2           # to the current stop
        s += f'<path d="M{x0:.0f} {y0:.0f} C{x0:.0f} {my + 30:.0f} {x1:.0f} {my - 30:.0f} {x1:.0f} {y1:.0f}" fill="none" stroke="{RED if sailed else INK}" stroke-width="{3.2 if sailed else 2.6}" stroke-linecap="round" stroke-dasharray="{"8 7" if sailed else "6 8"}" opacity="{0.85 if sailed else 0.6}"></path>'
    return f'<svg aria-hidden="true" width="390" height="{MAP_H}" style="position: absolute; inset: 0">{s}</svg>'


def ink_box(done):
    tick = f'<path d="M3 9 L7.5 13.5 L17 2" fill="none" stroke="{RED}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"></path>' if done else ''
    return f'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" style="flex-shrink: 0; overflow: visible"><path d="M2.5 4.2 Q2.2 2.6 4 2.6 L13.6 2.4 Q15.4 2.5 15.3 4.2 L15.5 13.8 Q15.4 15.5 13.7 15.4 L4.1 15.6 Q2.4 15.6 2.5 13.9 Z" fill="none" stroke="{INK}" stroke-width="1.5" stroke-linejoin="round" opacity="0.85"></path>{tick}</svg>'


def note(i):
    x, y, w, tilt = SPOTS[i]
    name, n, l, done, tasks = STOPS[i]
    cur = done is None
    rows = ''
    for (d, tname, opt), t in zip(TASKS, tasks):
        ok = isinstance(t, tuple) and t[0] == 'done'
        rows += f'<span style="display: flex; align-items: center; gap: 6px; font-size: 13px; line-height: 1.2; color: {INK}; {"opacity: 0.6; " if ok else ""}white-space: nowrap">{ink_box(ok)}{tname}</span>'
    glow = ''
    sub = f'رسوت {done}' if done else f'{l} من {n} معلومة'
    return f'''<div style="position: absolute; left: {x}px; top: {y}px; width: {w}px; transform: rotate({tilt}deg); filter: {'drop-shadow(0 0 10px rgba(255,196,70,0.95)) drop-shadow(0 0 22px rgba(255,206,90,0.8))' if cur else 'drop-shadow(0 6px 8px rgba(70,45,20,0.28))'}"{' class="glowing"' if cur else ''}>{glow}
      <img src="{A('note-a.png' if i % 2 == 0 else 'note-b.png')}" alt="" style="position: relative; display: block; width: {w}px">
      <div style="position: absolute; inset: 22px 16px 12px; display: flex; flex-direction: column; gap: 6px">
        <span style="display: flex; align-items: baseline; justify-content: space-between; gap: 6px"><span style="font-family: {T}; font-size: 16px; font-weight: 600; color: {INK}; white-space: nowrap">{name}</span><span style="font-family: {T}; font-size: 12px; font-weight: 600; color: {INK}; opacity: 0.6">{i + 1}</span></span>
        <span style="font-size: 12px; color: {INK}; opacity: 0.7; margin-top: -4px">{sub}</span>
        {rows}
        <span style="display: flex; gap: 2px; margin-top: 2px">{''.join(f'<img src="{STAR_IMG}" alt="" style="width: 20px; height: 20px; {"" if k < STARS[i] else "opacity: 0.25; filter: grayscale(1)"}">' for k in range(3))}</span>
      </div></div>'''


def envelope(i):
    x, y, w, tilt = SPOTS[i]
    name = STOPS[i][0]
    return f'''<div style="position: absolute; left: {x}px; top: {y}px; width: {w}px; transform: rotate({tilt}deg); filter: drop-shadow(0 6px 8px rgba(70,45,20,0.25))">
      <img src="{A('envelope-a.png' if i % 2 == 1 else 'envelope-b.png')}" alt="" style="display: block; width: {w}px">
      <span style="position: absolute; left: 0; right: 0; top: calc(100% + 4px); text-align: center; font-family: {T}; font-size: 14px; font-weight: 600; color: {INK}">{i + 1} · {name}</span></div>'''


def chest():
    x, y = CHEST_XY
    return f'''<div style="position: absolute; left: {x}px; top: {y}px; width: 150px; display: flex; flex-direction: column; align-items: center; gap: 2px">
      <img src="{A('chest.png')}" alt="" style="width: 150px; display: block; -webkit-mask-image: radial-gradient(closest-side, #000 70%, transparent); mask-image: radial-gradient(closest-side, #000 70%, transparent)">
      <span style="font-family: {T}; font-size: 14px; font-weight: 600; color: {INK}">كنز الرحلة · {GOT}/{CHEST_AT}</span></div>'''


def ship():
    return f'<img src="{A("ship.png")}" alt="" style="position: absolute; left: 14px; top: 16px; width: 110px; -webkit-mask-image: radial-gradient(closest-side, #000 60%, transparent); mask-image: radial-gradient(closest-side, #000 60%, transparent)">'


def board():
    papers = ''.join(note(i) if (STOPS[i][3] or i == 2) else envelope(i) for i in range(len(STOPS)))
    the_map = f'''<div style="position: relative; width: 390px; height: {MAP_H}px; margin: 8px -16px 0; overflow: hidden">{chart()}{ship()}{route()}{papers}{chest()}
</div>
      <span style="font-size: 11px; color: #8A8F9C; margin-top: -6px">Stand-ins until their sheets come: the chart, star, chest and ship are crops of the reference.</span>'''
    body = f'''{head(f"تنتهي في 19 ديسمبر · {DONE_STOPS} من {len(STOPS)} محطات · {LEARNED} من {TOTAL} معلومة")}
      <div style="display: flex; align-items: baseline; justify-content: space-between; padding: 14px 2px 0"><h2 style="margin: 0; font-family: {T}; font-weight: 600; font-size: 20px">رسائل رحلتك</h2><span style="display: inline-flex; align-items: center; gap: 4px; font-size: 13px; color: {c['faint']}">{pstar(True, 16)}{GOT} من {ALL} نجمة</span></div>
      {the_map}
      {quests()}'''
    return page('Sailor v2 · plan, letters', 1880, body)


os.makedirs(OUT, exist_ok=True)
open(os.path.join(OUT, 'SailorV2PlanLetters.dc.html'), 'w', encoding='utf-8').write(board())
print('wrote SailorV2PlanLetters' + (' (local)' if LOCAL else ''))
