"""I4 · Sticker album: I's sticker language; learning fills an album with stickers. AI only on the deck."""
import json, sys, os
ROOT, CLIPF = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
src = open(f'{here}/gen_ivar.py').read().split('# ═════════════ I2')[0]
g = {'__file__': f'{here}/gen_ivar.py', '__name__': 'helpers'}
sys.argv = ['x', ROOT, CLIPF]
exec(src, g)
CARD, DROP, greet, head, week, PRACTICE, pill, DECK, ROOTCSS, page, PLUS, GEM, STAR = (g[k] for k in
    'CARD DROP greet head week PRACTICE pill DECK ROOTCSS page PLUS GEM STAR'.split())

# one path per sticker (viewBox 0 0 40 40), drawn with a white edge via paint-order
SH = {
  'star': 'M20 3l5.2 10.6 11.7 1.7-8.5 8.2 2 11.6L20 29.6 9.6 35.1l2-11.6-8.5-8.2 11.7-1.7z',
  'heart': 'M20 35C6 25 3 17 7 11.5 11 6 17.5 7.5 20 12c2.5-4.5 9-6 13-0.5 4 5.5 1 13.5-13 23.5z',
  'bolt': 'M24 2L8 23h11l-3 15 16-22H21z',
  'moon': 'M25 4A16 16 0 1 0 36 28 13 13 0 1 1 25 4z',
  'flower': 'M20 4a6 6 0 0 1 6 6 6 6 0 0 1 8 6 6 6 0 0 1-3 10 6 6 0 0 1-6 9 6 6 0 0 1-10 0 6 6 0 0 1-6-9 6 6 0 0 1-3-10 6 6 0 0 1 8-6 6 6 0 0 1 6-6z',
  'circle': 'M20 4a16 16 0 1 1 0 32 16 16 0 1 1 0-32z',
  'drop': 'M20 3C14 13 8 19 8 26a12 12 0 0 0 24 0c0-7-6-13-12-23z',
  'diamond': 'M20 3l15 17-15 17L5 20z',
}
COLS = ['#FFC93D', '#FF8FB1', '#8E78FF', '#60E1D2', '#FF8A6B', '#7FCF6A', '#5B8FE8']

def sticker(shape, color, size, extra=''):
    return (f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 40 40" style="overflow: visible; {DROP}; {extra}">'
            f'<path d="{SH[shape]}" fill="{color}" stroke="#FFFFFF" stroke-width="5" stroke-linejoin="round" paint-order="stroke"></path>'
            f'<ellipse cx="14" cy="13" rx="4" ry="2.5" fill="#FFFFFF" opacity="0.45" transform="rotate(-30 14 13)"></ellipse></svg>')

HOLE_STICKER = ('<svg aria-hidden="true" width="{s}" height="{s}" viewBox="0 0 40 40" style="overflow: visible; transform: rotate({{{{%(v)s.tilt}}}}deg); filter: {{{{%(v)s.shadow}}}}">'
                '<path d="{{{{%(v)s.path}}}}" fill="{{{{%(v)s.fill}}}}" stroke="{{{{%(v)s.edge}}}}" stroke-width="{{{{%(v)s.sw}}}}" stroke-dasharray="{{{{%(v)s.dash}}}}" stroke-linejoin="round" paint-order="stroke"></path></svg>')
def hole(v, s):
    return HOLE_STICKER.replace('%(v)s', v).replace('{s}', str(s)).replace('{{{{', '{{').replace('}}}}', '}}')

# hero: a sticker sheet on the sky, one sticker peeling
placed = [('star', 0, 30, 30, -8), ('heart', 1, 104, 26, 6), ('moon', 2, 178, 32, -4), ('flower', 5, 244, 24, 10),
          ('bolt', 0, 40, 100, 8), ('circle', 3, 112, 104, -6), ('drop', 6, 186, 98, 4)]
sheet_stickers = ''.join(
    f'<span style="position: absolute; left: {x}px; top: {y}px">{sticker(s, COLS[c], 52, f"transform: rotate({r}deg)")}</span>'
    for s, c, x, y, r in placed)
hero = f'''
  <div style="position: relative; overflow: hidden; padding: 20px 16px 26px; background: linear-gradient(180deg, #ECE7FF 0%, #E6F6F4 70%, #F4F5FB 100%)">
    <span aria-hidden="true" style="position: absolute; top: 80px; right: -60px; width: 300px; height: 260px; border-radius: 50%; background: radial-gradient(closest-side, rgba(96,225,210,0.42), rgba(96,225,210,0)); filter: blur(8px)"></span>
    <span aria-hidden="true" style="position: absolute; top: 30px; left: -70px; width: 300px; height: 260px; border-radius: 50%; background: radial-gradient(closest-side, rgba(168,150,255,0.45), rgba(168,150,255,0)); filter: blur(8px)"></span>
    {greet()}
    <a href="Knowledge.dc.html" aria-label="ألبومي" style="position: relative; display: block; margin: 22px auto 0; width: 318px; height: 214px; text-decoration: none; color: inherit; transform: rotate(-3deg)">
      <span aria-hidden="true" style="position: absolute; inset: 0; border-radius: 26px; background: #FFFFFF; box-shadow: 0 18px 30px -16px rgba(40,30,90,0.4)"></span>
      <span aria-hidden="true" style="position: absolute; inset: 12px; border-radius: 18px; border: 2px dashed #E3DEF7"></span>
      {sheet_stickers}
      <!-- an empty slot and one sticker peeling into it -->
      <span aria-hidden="true" style="position: absolute; left: 250px; top: 100px; width: 52px; height: 52px; border-radius: 50%; border: 3px dashed #C9CCDA; box-sizing: border-box"></span>
      <span style="position: absolute; left: 262px; top: 82px">{sticker('star', '#FF8A6B', 46, 'transform: rotate(24deg) translate(6px, -10px)')}</span>
      <span style="position: absolute; bottom: 16px; right: 22px; display: flex; align-items: baseline; gap: 8px">
        <span style="font-size: 20px; font-weight: 600">ألبومي</span>
        <span style="font-size: 14px; color: #555A6E">136</span>
      </span>
      <span style="position: absolute; bottom: 16px; left: 22px; font-size: 13px; font-weight: 600; color: #5B2BD0">افتحيه</span>
    </a>
  </div>'''

days_cell = hole('d', 38)

plans = f'''
    <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 4px 0">
      <h2 style="margin: 0; font-size: 21px; font-weight: 600">خططي</h2>
      <a href="FinalTarget.dc.html" style="height: 44px; padding: 0 16px; border-radius: 22px; background: #FFFFFF; box-shadow: 0 0 0 1px #E8E9F1; font-size: 14px; font-weight: 600; text-decoration: none; display: inline-flex; align-items: center; gap: 6px">{PLUS} خطة جديدة</a>
    </div>
    <sc-for list="{{{{plans}}}}" as="p" hint-placeholder-count="2">
      <a href="PlanTrailSimple.dc.html" style="text-decoration: none; color: inherit; {CARD}; padding: 16px; display: flex; flex-direction: column; gap: 14px">
        <span style="display: flex; align-items: center; justify-content: space-between; gap: 8px">
          <span style="display: flex; flex-direction: column; gap: 4px">
            <span style="font-size: 18px; font-weight: 600">{{{{p.name}}}}</span>
            <span style="display: flex; align-items: center; gap: 6px; font-size: 13px; color: #555A6E">{GEM} {{{{p.count}}}} · {{{{p.left}}}}</span>
          </span>
          <span style="font-size: 12px; font-weight: 600; color: {{{{p.chipInk}}}}; background: {{{{p.chipBg}}}}; padding: 4px 10px; border-radius: 999px">{{{{p.status}}}}</span>
        </span>
        <span aria-hidden="true" style="display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; justify-items: center; padding: 12px; border-radius: 20px; background: #F7F6FD">
          <sc-for list="{{{{p.slots}}}}" as="s" hint-placeholder-count="10">{hole('s', 40)}</sc-for>
        </span>
      </a>
    </sc-for>'''

library = f'''
    {head('مكتبتي', ('عرض الكل', 'BookCardB.dc.html'))}
    <div style="display: flex; gap: 14px; margin: 0 -14px; padding: 6px 18px 10px; overflow-x: auto">
      <sc-for list="{{{{books}}}}" as="b" hint-placeholder-count="4">
        <a href="HPanelBar.dc.html" style="position: relative; flex: 0 0 120px; text-decoration: none; color: inherit; display: flex; flex-direction: column; gap: 10px">
          <span style="position: relative; aspect-ratio: 3 / 4; border-radius: 18px; border: 4px solid #FFFFFF; background: {{{{b.cover}}}}; color: #FFFFFF; padding: 12px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: flex-end; transform: rotate({{{{b.tilt}}}}deg); box-shadow: 0 12px 22px -12px rgba(30,20,80,0.45)">
            <span style="font-size: 17px; font-weight: 600; line-height: 1.2">{{{{b.title}}}}</span>
          </span>
          <span style="position: absolute; top: -8px; left: -6px">{{{{b.badge}}}}</span>
          <span style="font-size: 13px; color: #555A6E; padding: 0 4px">{{{{b.meta}}}}</span>
        </a>
      </sc-for>
    </div>'''
library = library.replace('<span style="position: absolute; top: -8px; left: -6px">{{b.badge}}</span>\n', '')

albums = f'''
    {head('خريطة معرفتي', ('عرض الكل', 'Knowledge.dc.html'))}
    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; padding: 4px 2px">
      <sc-for list="{{{{pages}}}}" as="a" hint-placeholder-count="4">
        <a href="Knowledge.dc.html" style="position: relative; text-decoration: none; color: inherit; background: {{{{a.bg}}}}; border: {{{{a.border}}}}; border-radius: 22px; padding: 30px 14px 14px; min-height: 150px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between; transform: rotate({{{{a.tilt}}}}deg); box-shadow: {{{{a.shadow}}}}">
          <span aria-hidden="true" style="position: absolute; top: -8px; right: 18px; width: 54px; height: 20px; border-radius: 8px 8px 4px 4px; background: {{{{a.tab}}}}"></span>
          <span aria-hidden="true" style="display: flex; gap: 0; height: 40px">
            <sc-for list="{{{{a.fan}}}}" as="f" hint-placeholder-count="3"><span style="margin-inline-end: -10px">{hole('f', 38)}</span></sc-for>
          </span>
          <span style="display: flex; flex-direction: column">
            <span style="font-size: 30px; font-weight: 600; line-height: 1.1">{{{{a.n}}}}</span>
            <span style="font-size: 14px; font-weight: 500; color: #4F5468">{{{{a.name}}}}</span>
          </span>
        </a>
      </sc-for>
    </div>'''

body = hero + f'''
  <div style="display: flex; flex-direction: column; gap: 14px; padding: 0 14px">
    {week('ملصقات الأسبوع', 'تعلّمتِ 4 أيام، وهدفك 3', days_cell)}
    {plans}
    {library}
    {PRACTICE}
    {albums}
  </div>
''' + DECK

js_sh = json.dumps(SH, ensure_ascii=False)
js_cols = json.dumps(COLS)
script = f'''    var SH = {js_sh};
    var C = {js_cols};
    var order = ['star', 'heart', 'moon', 'flower', 'bolt', 'circle', 'drop', 'diamond'];
    var LIFT = 'drop-shadow(0 4px 5px rgba(40,30,90,0.22))';
    function stuck(i, tilt) {{ return {{ path: SH[order[i % order.length]], fill: C[i % C.length], edge: '#FFFFFF', sw: 5, dash: 'none', tilt: tilt, shadow: LIFT }}; }}
    function slot() {{ return {{ path: SH.circle, fill: 'none', edge: '#C9CCDA', sw: 2.5, dash: '4 4', tilt: 0, shadow: 'none' }}; }}
    var learned = [true, true, false, true, true, false, false];
    var tilts = [-8, 6, 0, 8, -6, 0, 0];
    var days = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'].map(function (l, i) {{
      var on = learned[i];
      var d = on ? stuck(i, tilts[i]) : slot();
      d.label = l; d.ink = on ? '#12141C' : '#7A7F93';
      return d;
    }});
    function slots(done, seed) {{
      var out = [];
      for (var i = 0; i < 10; i++) out.push(i < done ? stuck(i + seed, (i % 2 ? 7 : -7)) : slot());
      return out;
    }}
    var plans = [
      {{ name: 'العلوم', status: 'نلحق بها؟', chipBg: '#FFEBD1', chipInk: '#8A4100', count: '14 من 46', left: 'بقي 5 أيام', slots: slots(3, 2) }},
      {{ name: 'الرياضيات', status: 'على المسار', chipBg: '#DDF5F1', chipInk: '#0B5C54', count: '32 من 50', left: 'بقي 12 يوماً', slots: slots(6, 0) }}
    ];
    var books = [
      {{ title: 'الرياضيات', cover: '#5B3DD6', meta: 'صفحة 34', tilt: -3 }},
      {{ title: 'العلوم', cover: '#0E8C7F', meta: 'صفحة 18', tilt: 2 }},
      {{ title: 'الجغرافيا', cover: '#3567C4', meta: 'انتهى', tilt: -2 }},
      {{ title: 'لغتي', cover: '#B0457F', meta: 'لم تبدأ بعد', tilt: 3 }}
    ];
    var SHADOW = '0 0 0 1px #E8E9F1, 0 12px 22px -14px rgba(40,30,90,0.35)';
    var pages = [
      {{ name: 'الرياضيات', n: 76, tab: '#8E78FF', bg: '#FFFFFF', border: '0', tilt: -2, shadow: SHADOW, fan: [stuck(0, -10), stuck(2, 4), stuck(4, 12)] }},
      {{ name: 'العلوم', n: 47, tab: '#60E1D2', bg: '#FFFFFF', border: '0', tilt: 2, shadow: SHADOW, fan: [stuck(3, -6), stuck(6, 8)] }},
      {{ name: 'الجغرافيا', n: 13, tab: '#5B8FE8', bg: '#FFFFFF', border: '0', tilt: 1, shadow: SHADOW, fan: [stuck(5, -4)] }},
      {{ name: 'لغتي', n: 'قريباً', tab: '#E3E5EC', bg: 'transparent', border: '2px dashed #C9CCDA', tilt: -1, shadow: 'none', fan: [slot()] }}
    ];
    return {{ days: days, plans: plans, books: books, pages: pages }};'''

H = 2240
out = page('I4 · ألبوم الملصقات – الرئيسية', ROOTCSS, body, script, H).replace('__H__', f'min-height: {H}px').replace('__PH__', str(H))
P = f'{ROOT}/project'
open(f'{P}/KidsStickers.dc.html', 'w').write(out)
c = json.load(open(f'{P}/canvas.json'))
for k, x in {'KidsShapesHome.dc.html': 2590, 'KidsShapesScreen.dc.html': 3060, 'KidsShapesSoft.dc.html': 3650,
             'KidsShapesSky.dc.html': 4120, 'KidsShapesMosaic.dc.html': 4590}.items():
    c['boards'][k]['x'] = x
c['notes']['kidsM']['x'] = 2590
c['notes']['kidsMvar']['x'] = 3650
c['notes']['kidsI']['maxW'] = 2270
c['boards']['KidsStickers.dc.html'] = {"x": 1880, "y": 260, "w": 390, "h": H, "title": "I4 · Sticker album – learning fills the album", "radius": 28, "page": "kids"}
if 'KidsStickers.dc.html' not in c['order']: c['order'].append('KidsStickers.dc.html')
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok')
