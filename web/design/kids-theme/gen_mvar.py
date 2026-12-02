import json, os, re, sys
ROOT = sys.argv[1]
P = f'{ROOT}/project'
CLIP = open(sys.argv[2]).read().strip()
src = open(f'{P}/KidsShapesHome.dc.html').read()

# ── M2 · soft: the same shapes in pastel, ink text everywhere ──
soft = {'#FFC93D': '#FFE29A', '#FF7A59': '#FFC4B2', '#4C7BEA': '#BCD0FF', '#7C5CF0': '#CDBEFF', '#14B8A6': '#A6E6DC'}
m2 = src
for a, b in soft.items():
    m2 = m2.replace(a, b)
for b in soft.values():
    m2 = m2.replace(f'background: {b}; color: #FFFFFF', f'background: {b}; color: #12141C')
m2 = m2.replace("ink: '#FFFFFF'", "ink: '#12141C'")
m2 = m2.replace('<path d="M4 20 C14 4 24 4 34 20 S54 36 64 20 S80 4 86 14" fill="none" stroke="#FFFFFF"', '<path d="M4 20 C14 4 24 4 34 20 S54 36 64 20 S80 4 86 14" fill="none" stroke="#12141C"')
m2 = m2.replace('M · أشكال جريئة', 'M2 · أشكال هادئة')
open(f'{P}/KidsShapesSoft.dc.html', 'w').write(m2)

# ── M3 · I × M: I's sky and planet hero, M's shapes and big type below ──
a = src.index('    <!-- hero:')
b = src.index('    <!-- week:')
comp = re.search(r'<svg aria-hidden="true" width="96" height="96".*?</svg>', src[a:b], re.S).group(0)
comp = comp.replace('width="96" height="96"', 'width="124" height="124"').replace('transform: rotate(-8deg)', 'transform: rotate(-6deg); position: relative')
star = '<path d="M12 1c.8 5.6 5.4 10.2 11 11-5.6.8-10.2 5.4-11 11-.8-5.6-5.4-10.2-11-11C6.6 11.2 11.2 6.6 12 1z" fill="{c}"></path>'
hero = f'''    <!-- hero: I's sky, M's shapes as its planets -->
    <div style="position: relative; height: 340px; border-radius: 32px; overflow: hidden; background: linear-gradient(180deg, #ECE7FF 0%, #E6F6F4 100%)">
      <span aria-hidden="true" style="position: absolute; top: 40px; left: -60px; width: 260px; height: 220px; border-radius: 50%; background: radial-gradient(closest-side, rgba(168,150,255,0.5), rgba(168,150,255,0)); filter: blur(8px)"></span>
      <span aria-hidden="true" style="position: absolute; top: 90px; right: -50px; width: 260px; height: 220px; border-radius: 50%; background: radial-gradient(closest-side, rgba(96,225,210,0.45), rgba(96,225,210,0)); filter: blur(8px)"></span>
      <span aria-hidden="true" style="position: absolute; top: 26px; left: 26px; width: 64px; height: 64px; border-radius: 50%; background: #FFC93D"></span>
      <span aria-hidden="true" style="position: absolute; top: 120px; left: 40px; width: 56px; height: 28px; border-radius: 56px 56px 0 0; background: #FF7A59; transform: rotate(-14deg)"></span>
      <span aria-hidden="true" style="position: absolute; top: 150px; right: 30px; width: 34px; height: 34px; border-radius: 8px; background: #4C7BEA; transform: rotate(18deg)"></span>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" style="position: absolute; top: 96px; right: 120px">{star.format(c='#FFFFFF')}</svg>
      <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" style="position: absolute; top: 210px; left: 110px">{star.format(c='#7C5CF0')}</svg>
      <span style="position: absolute; top: 22px; right: 22px; font-size: 44px; font-weight: 700; line-height: 1; letter-spacing: -0.02em">سارة</span>
      <span style="position: absolute; left: 0; right: 0; bottom: 26px; display: flex; flex-direction: column; align-items: center">
        <span style="position: relative; display: inline-flex; z-index: 1">
          <span aria-hidden="true" style="position: absolute; inset: -8px; border-radius: 40%; background: linear-gradient(135deg, rgb(168,150,255), rgb(96,225,210)); filter: blur(14px); opacity: 0.55"></span>
          {comp}
        </span>
        <span aria-hidden="true" style="margin-top: -22px; width: 200px; height: 56px; border-radius: 50%; background: #7C5CF0; box-shadow: inset 0 6px 0 rgba(255,255,255,0.25)"></span>
      </span>
      <svg aria-hidden="true" width="80" height="22" viewBox="0 0 120 30" style="position: absolute; bottom: 30px; right: 22px"><path d="M4 22 L18 8 L32 22 L46 8 L60 22 L74 8 L88 22 L102 8 L116 22" fill="none" stroke="#12141C" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"></path></svg>
    </div>

'''
m3 = src[:a] + hero + src[b:]
m3 = m3.replace('"height":2300', '"height":2340').replace('min-height: 2300px', 'min-height: 2340px').replace('M · أشكال جريئة', 'M3 · سماء وأشكال')
open(f'{P}/KidsShapesSky.dc.html', 'w').write(m3)

# ── canvas: remove J and L, M beside I, variations after it ──
gone = ['KidsClayHome.dc.html', 'KidsClayScreen.dc.html', 'KidsWorldHome.dc.html', 'KidsWorldScreen.dc.html']
c = json.load(open(f'{P}/canvas.json'))
for g in gone:
    c['boards'].pop(g, None)
    if g in c['order']: c['order'].remove(g)
    if os.path.exists(f'{P}/{g}'): os.remove(f'{P}/{g}')
for k in ('kidsJ', 'kidsL'): c['notes'].pop(k, None)
c['boards']['KidsShapesHome.dc.html'].update(x=1060)
c['boards']['KidsShapesScreen.dc.html'].update(x=1530)
c['notes']['kidsM'].update(x=1060)
c['boards']['KidsShapesSoft.dc.html'] = {"x": 2120, "y": 260, "w": 390, "h": 2300, "title": "M2 · Bold shapes, soft – pastel shapes, ink text", "radius": 28, "page": "kids"}
c['boards']['KidsShapesSky.dc.html'] = {"x": 2590, "y": 260, "w": 390, "h": 2340, "title": "M3 · I × M – I's sky and planet hero, M below", "radius": 28, "page": "kids"}
for f in ('KidsShapesSoft.dc.html', 'KidsShapesSky.dc.html'):
    if f not in c['order']: c['order'].append(f)
c['notes']['kidsMvar'] = {"x": 2120, "y": 10, "text": "M · variations", "kind": "title1", "maxW": 860, "page": "kids"}
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok')
