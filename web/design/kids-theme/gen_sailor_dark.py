"""Sailor home in dark mode: SailorHomeDark (from SailorHome) and SailorHomeLayersDark (from SailorHomeLayers).
Rules: UI takes the app's dark tokens (graphite) by role; the welcome scene turns to night (moon, stars, reflection);
painted pieces (plan pictures, map, covers, practice art) keep their day colours, a little dimmed (like book pages in dark);
the deck: moon companion, deep coral / sea buttons; sticker frames take the surface colour (a cut-out look).
Run after gen_sailor_tidy.py:  python3 gen_sailor_dark.py <canvas root>"""
import sys, re, json, os
here = __file__.rsplit('/', 1)[0]; sys.path.insert(0, here)
from sailor_tokens import UI, SUNRISE
ROOT = sys.argv[1]; P = f'{ROOT}/project'
h = {'__name__': 'sm', '__file__': f'{here}/gen_sun_moon.py'}; sys.argv = ['x', ROOT]
exec(open(f'{here}/gen_sun_moon.py').read().split('\nH = ')[0], h)
D = {k: v[1] for k, v in UI.items()}
# SAILOR_DARK=night: the review's fix (2026-11-15) — a night-blue base instead of the app's graphite, the painted art drawn at night
NIGHT = os.environ.get('SAILOR_DARK') == 'night'
if NIGHT:
    from night_art import nightify, night as night_c
    from sailor_tokens import NIGHT_UI
    D.update(NIGHT_UI)

BG = {'#FFFFFF': D['surface'], '#F3F4F8': D['bg'], '#12141C': D['primary'], '#ECEEF3': D['surface-3'], '#F1F2F6': D['surface-2'],
      '#E3F4FC': '#18303A', '#FFF3DC': '#332A17', SUNRISE['goal'][0][0]: SUNRISE['goal'][1][0], '#FEF3E2': '#3A2C17', '#E2F6F3': '#1B2D2B', '#EEEAFF': D['accent-tint'],
      'rgba(255,255,255,0.94)': 'rgba(26,27,31,0.92)', 'rgba(255,255,255,0.92)': 'rgba(26,27,31,0.88)', 'rgba(255,255,255,0.9)': 'rgba(26,27,31,0.9)',
      'rgba(255,255,255,0.75)': 'rgba(255,255,255,0.08)',
      f'linear-gradient(180deg, {SUNRISE["tint"][0]} 0%, {SUNRISE["tint-end"][0]} 100%)': f'linear-gradient(180deg, {SUNRISE["tint"][1]} 0%, {SUNRISE["tint-end"][1]} 100%)',
      'linear-gradient(180deg, #F3F4F800 0%, #F3F4F8EB 55%, #F3F4F8 100%)': 'linear-gradient(180deg, #0F101200 0%, #0F1012EB 55%, #0F1012 100%)'}
INK = {'#12141C': D['text'], '#5B6072': D['text-muted'], '#646A7E': D['text-faint'], '#5B2BD0': D['accent'],
       SUNRISE['ink'][0]: SUNRISE['ink'][1], SUNRISE['muted'][0]: SUNRISE['muted'][1], SUNRISE['faint'][0]: SUNRISE['faint'][1],
       '#0D3346': '#C9E8F5', SUNRISE['goal'][0][1]: SUNRISE['goal'][1][1], '#9A5800': '#F0B866', '#0F766E': '#6FD6C9', '#2E1A78': '#D9D1FF'}
STICKER_D = '0 6px 14px -8px rgba(0,0,0,0.6)'; FLOAT_D = '0 16px 32px -14px rgba(0,0,0,0.7)'
DIM = 'filter: brightness(0.86) saturate(0.95)'
if NIGHT:
    DIM = ''
    INK.update({'#A0A3AD': D['text-muted'], '#ECEDF0': D['text']})
    BG['#5B2BD0'] = D['accent']   # a book's preparing bar
    BG['#5CC3EE'] = '#2E9BDA'   # the progress fill: a deeper sea at night (user)
    BG.update({'#E3F4FC': '#173352', '#FFF3DC': '#2E2A44', '#FEF3E2': '#3A3020', '#E2F6F3': '#173A3A',
               'rgba(255,255,255,0.94)': 'rgba(22,32,58,0.92)', 'rgba(255,255,255,0.92)': 'rgba(22,32,58,0.88)', 'rgba(255,255,255,0.9)': 'rgba(22,32,58,0.9)',
               'linear-gradient(180deg, #F3F4F800 0%, #F3F4F8EB 55%, #F3F4F8 100%)': 'linear-gradient(180deg, #0D142600 0%, #0D1426EB 55%, #0D1426 100%)'})

def prop(st, name):
    m = re.search(r'(?<![-\w])' + name + r': ([^;]+)', st); return m.group(1).strip() if m else None
def setp(st, name, val):
    return re.sub(r'(?<![-\w])' + name + r': [^;]+', f'{name}: {val}', st, count=1)

def dark_style(tag, st):
    bg, ink = prop(st, 'background'), prop(st, 'color')
    painted = bg in ('{{b.cover}}', '#FFC93D')
    if bg in ('#12141C', '#263048') and ink == '#FFFFFF':            # main action: ink-black → light, dark label
        st = setp(setp(st, 'background', D['primary']), 'color', D['primary-foreground'])
    else:
        if bg in BG: st = setp(st, 'background', BG[bg])
        if ink in INK and not painted: st = setp(st, 'color', INK[ink])
    if NIGHT:
        if bg == '{{b.cover}}': st = setp(st, 'color', '#FFFFFF')
        if bg == '#2E9BDA' and 'color: inherit' in st: st = setp(st, 'background', night_c('#2E9BDA', 0.42))
    elif 'height: 150px' in st or bg in ('{{b.cover}}',) or (bg == '#2E9BDA' and 'color: inherit' in st):
        st += '; ' + DIM
    st = st.replace('border: 3px solid #FFFFFF', f'border: 3px solid {D["surface"]}').replace('border: 3px solid #1A1B1F', f'border: 3px solid {D["surface"]}')
    sh = prop(st, 'box-shadow')
    if sh:
        if sh.startswith('0 0 0 1px #E6E8EF'): new = 'none'
        elif '#F6DCC2' in sh or tag == 'nav': new = FLOAT_D
        else: new = STICKER_D
        st = setp(st, 'box-shadow', new)
    return st

def dark_ui(seg):
    return re.sub(r'<(\w+)([^>]*?)style="([^"]*)"', lambda m: f'<{m.group(1)}{m.group(2)}style="{dark_style(m.group(1), m.group(3))}"', seg)

# stars for the wide scenes (user: the phone's set bunched up there): spread over the sky the wide crop shows (y 88–136),
# a jittered grid, none in the moon's glow
def _wide_stars(U=362, moon=181):
    import random
    rnd = random.Random(7); out = []
    for i, x in enumerate(range(12, U - 10, 30)):
        y = (40 if i % 3 == 0 else 72 if i % 3 == 1 else 104) + rnd.randint(-10, 10)
        x += rnd.randint(-8, 8)
        if (x - moon) ** 2 + (y - 118) ** 2 < 50 ** 2: continue
        r = rnd.choice([1.0, 1.1, 1.3, 1.6]); f = '#FFE07A' if i % 5 == 2 else '#FFFFFF'
        out.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}"></circle>')
    return ''.join(out)
WIDE_STARS = _wide_stars()

def dark_svg(v, n):
    if n == 0 and 'data-wide=' in v[:300]:   # a wide scene, drawn at the phone's scale: its own night, the moon's path moved, its own stars
        dx = int(re.search(r'data-wide="(-?\d+)"', v).group(1)); U = int(re.search(r'data-u="(\d+)"', v).group(1))
        out = h['night'](v)
        out = re.sub(r'<path d="M(\d+) (158|168|182|198|216) h', lambda m: f'<path d="M{int(m.group(1)) + dx} {m.group(2)} h', out)
        return re.sub(r'(?:<circle cx="\d+" cy="\d+" r="1(?:\.\d)?" fill="#(?:FFFFFF|FFE07A)"></circle>){5,}', _wide_stars(U, 92 + dx), out, count=1)
    if n == 0:   # the welcome scene by night, its crop and the boat's place kept
        out = re.sub(r'^<svg[^>]*>', lambda m: re.match(r'<svg[^>]*>', v).group(0), h['night'](h['SCENE']), count=1)
        boat = re.search(r'translate\(\d+ \d+\) rotate\(-4\)', v)
        out = out.replace('translate(170 150) rotate(-4)', boat.group(0), 1) if boat else out
        if 'cx="181" cy="118"' in v:   # a wide scene: the moon, its craters, glow and path on the water in the middle too
            out = re.sub(r'cx="(92|101|84|99)" cy="(118|110|126|131)"', lambda m: f'cx="{int(m.group(1)) + 89}" cy="{m.group(2)}"', out)
            out = re.sub(r'<path d="M(\d+) (158|168|182|198|216) h', lambda m: f'<path d="M{int(m.group(1)) + 89} {m.group(2)} h', out)
            out = re.sub(r'(?:<circle cx="\d+" cy="\d+" r="1(?:\.\d)?" fill="#(?:FFFFFF|FFE07A)"></circle>){5,}', WIDE_STARS, out, count=1)
        return out
    # art first: plan pictures, nature-layer cards (user asked them dimmer, 2026-11-15) and the map carry gems with paint-order, so check size before the small-icon cases
    if NIGHT and len(v) > 5000: return nightify(v, 0.42)
    if 'M20 3.5l4.9 10' in v:                                                # the week's stars
        return (v.replace('stroke="#FFFFFF"', f'stroke="{SUNRISE["tint"][1]}"').replace('fill="rgba(255,255,255,0.65)"', 'fill="rgba(255,255,255,0.1)"')
                 .replace('stroke="#F1D3B6"', f'stroke="{SUNRISE["star-off-edge"][1]}"'))
    if 'paint-order="stroke"' in v: return v.replace('stroke="#FFFFFF" stroke-width="2.5" paint-order', f'stroke="{D["surface"]}" stroke-width="2.5" paint-order')
    if 'stroke="#9AA0B4"' in v: return v.replace('#9AA0B4', D['text-faint'])
    if NIGHT and ('viewBox="0 0 150 104"' in v or 'viewBox="0 0 150 118"' in v): return nightify(v, 0.3)
    if 'viewBox="0 0 150 104"' in v or 'viewBox="0 0 150 118"' in v: return v.replace('style="display: block"', f'style="display: block; {DIM}"', 1)
    return v

def build(src, dst, title):
    s = open(f'{P}/{src}.dc.html').read()
    i = s.find('<nav aria-label="'); j = s.find('</nav>', i) + 6
    if i < 0: raise SystemExit(f'{src}: no deck')
    nav = (f'<nav aria-label="رفيقك" style="position: absolute; bottom: 16px; left: calc(50% - 126px); box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; '
           f'width: 252px; height: 88px; padding: 0 14px; border-radius: 32px; background: {D["surface"]}; box-shadow: 0 0 0 1.5px {D["surface-2"]}, {FLOAT_D}">'
           f'{h["side"](1, True, "ملاحظاتي", "n")}{h["companion"]("HD", h["MOON"])}{h["side"](1, True, "ابحث في كتبي", "s")}</nav>')
    if 'lang="en"' in s[:200]:   # the English board's deck
        for a, b in [('تحدّث مع رفيقك', 'Talk to your companion'), ('aria-label="رفيقك"', 'aria-label="Your companion"'), ('ابحث في كتبي', 'Search my books'),
                     ('>ابحث<', '>Search<'), ('ملاحظاتي', 'Notes')]:
            nav = nav.replace(a, b)
    s = s[:i] + nav + s[j:]
    parts = re.split(r'(<svg\b.*?</svg>)', s, flags=re.S); out = []; n = 0
    for p in parts:
        if p.startswith('<svg'):
            if '<nav' in ''.join(out[-1:]) or 'rgb(' in p: out.append(p)       # deck pieces are already dark
            else: out.append(dark_svg(p, n))
            n += 1
        else: out.append(dark_ui(p))
    s = ''.join(out)
    s = s.replace('background: #2E9BDA">', '; background: #13355B">'.lstrip('; '), 1)   # behind the night scene
    s = s.replace("<html lang=\"ar\" dir=\"rtl\">", "<html lang=\"ar\" dir=\"rtl\" data-theme=\"dark\">", 1)
    # the day stars and plan chips set in the board's script
    for a, b in [("'#F1F2F6'", "'rgba(255,255,255,0.1)'"), ("'#D3D6E0'", f"'{SUNRISE['star-off-edge'][1]}'"), ("'#12141C'", f"'{D['text']}'"), ("'#646A7E'", f"'{D['text-faint']}'"),
                 ("'#FEF3E2'", "'#3A2C17'"), ("'#9A5800'", "'#F0B866'"), ("'#E2F6F3'", "'#1B2D2B'"), ("'#0F766E'", "'#6FD6C9'")]:
        k = s.find('data-dc-script'); s = s[:k] + s[k:].replace(a, b)
    s = s.replace('a{color:#5B2BD0}a:hover{color:#5B2BD0}', f'a{{color:{D["accent"]}}}a:hover{{color:{D["accent"]}}}')
    k = s.find('data-dc-script'); s = s[:k] + s[k:].replace("edge: on ? '#FFFFFF'", f"edge: on ? '{SUNRISE['tint'][1]}'")
    if NIGHT:
        k = s.find('data-dc-script')
        s = s[:k] + re.sub(r"cover: '(#[0-9A-Fa-f]{6})'", lambda m: f"cover: '{night_c(m.group(1), 0.45, 0.85, False)}'", s[k:])
        s = s[:k] + s[k:].replace("'#3A2C17'", "'#3A3020'").replace("'#1B2D2B'", "'#173A3A'")
    if NIGHT: s = s.replace('صباح الخير', 'مساء الخير', 1).replace('Good morning', 'Good evening', 1)   # a night scene: an evening greeting
    s = re.sub(r'<title>[^<]*</title>', f'<title>{title}</title>', s, count=1)
    open(f'{P}/{dst}.dc.html', 'w').write(s)

SUF = 'Night' if NIGHT else 'Dark'
build('SailorHome', f'SailorHome{SUF}', 'البحّار – الرئيسية (داكن' + (' · ليل' if NIGHT else '') + ')')
build('SailorHomeLayers', f'SailorHomeLayers{SUF}', 'البحّار – الرئيسية بطبقات (داكن' + (' · ليل' if NIGHT else '') + ')')
if NIGHT:
    for src, t in [('SailorHomeCurrent', 'الرئيسية بالوظائف الحالية'), ('SailorHomeFirstUse', 'أول استخدام'), ('SailorHomeLoading', 'التحميل'), ('SailorHomeCurrentEN', 'الرئيسية بالإنجليزية'), ('SailorHomeTablet', 'الرئيسية على الجهاز اللوحي'), ('SailorHomeWeb', 'الرئيسية على الويب')]:
        if os.path.exists(f'{P}/{src}.dc.html'): build(src, src + 'Night', f'البحّار – {t} (داكن · ليل)')
c = json.load(open(f'{P}/canvas.json'))
if NIGHT:
    new = [('SailorHomeNight', 'Sailor home · dark, reviewed: night-blue base, painted pieces at night, moon companion'),
           ('SailorHomeLayersNight', 'Sailor home with nature-layer plan cards · dark, reviewed (night)')]
    X0, SHIFT_FROM = 11880, 11850
else:
    new = [('SailorHomeDark', 'Sailor home · dark mode (night scene, moon companion, graphite UI, painted pieces dimmed)'),
           ('SailorHomeLayersDark', 'Sailor home with nature-layer plan cards · dark mode')]
    X0, SHIFT_FROM = 10470, 10400
if new[0][0] + '.dc.html' not in c['boards']:
    for k, b in c['boards'].items():
        if b.get('page') == 'kids' and b['x'] >= SHIFT_FROM: b['x'] += 940
    for k, nt in c['notes'].items():
        if nt.get('page') == 'kids' and nt['x'] >= SHIFT_FROM: nt['x'] += 940
    for name, _ in new: c['order'].append(name + '.dc.html')
for n, (name, t) in enumerate(new):
    c['boards'][name + '.dc.html'] = {"x": X0 + 470 * n, "y": 260, "w": 390, "h": c['boards'][('SailorHome' if n == 0 else 'SailorHomeLayers') + '.dc.html']['h'], "title": t, "radius": 28, "page": "kids"}
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok')
