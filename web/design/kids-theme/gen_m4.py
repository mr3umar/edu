"""M4 · Mosaic: M's bold shapes, but the page is a grid of square tiles; progress is tiles filling with shapes.
AI character only on the deck."""
import json, sys
ROOT, CLIPF = sys.argv[1], sys.argv[2]
helpers = open(__file__.replace('gen_m4.py', 'gen_lm.py')).read().split('# ───────────────────────── L')[0]
sys.argv = ['x', ROOT, CLIPF]
exec(helpers)

Y, CO, BL, VI, TE, INK = '#FFC93D', '#FF7A59', '#4C7BEA', '#7C5CF0', '#14B8A6', '#12141C'
TILE = 'position: relative; overflow: hidden; border-radius: 18px; aspect-ratio: 1 / 1; box-sizing: border-box'
SHAPE = '<svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 40 40" preserveAspectRatio="none" style="position: absolute; inset: 0"><path d="{{@.path}}" fill="{{@.fill}}"></path></svg>'

def h2(t, link=None):
    r = f'<a href="{link[1]}" style="font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 0; color: {INK}">{link[0]}</a>' if link else ''
    return f'<div style="display: flex; align-items: center; justify-content: space-between; padding: 14px 4px 0"><h2 style="margin: 0; font-size: 24px; font-weight: 700">{t}</h2>{r}</div>'

body = f'''
  <div style="display: flex; flex-direction: column; gap: 12px; padding: 20px 14px 0">
    <div style="display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; padding: 0 4px">
      <span style="display: flex; flex-direction: column">
        <span style="font-size: 15px; font-weight: 500; color: #4F5468">مساء الخير</span>
        <span style="font-size: 40px; font-weight: 700; line-height: 1.1; letter-spacing: -0.02em">سارة</span>
      </span>
      <button aria-label="الحساب" style="width: 48px; height: 48px; border-radius: 24px; border: 0; background: {INK}; color: #FFFFFF; font: 600 18px 'Readex Pro', sans-serif">س</button>
    </div>

    <!-- the week as a mosaic: a learned day is a filled tile -->
    <div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px">
      <div style="grid-column: span 2; border-radius: 18px; background: {INK}; color: #FFFFFF; padding: 14px; display: flex; flex-direction: column; justify-content: space-between">
        <span style="font-size: 13px; font-weight: 500; color: #C9CCDA">هذا الأسبوع</span>
        <span style="display: flex; align-items: baseline; gap: 6px"><span style="font-size: 56px; font-weight: 700; line-height: 0.9; letter-spacing: -0.04em">4</span><span style="font-size: 15px; font-weight: 600">أيام</span></span>
      </div>
      <sc-for list="{{{{week}}}}" as="w" hint-placeholder-count="10">
        <div style="{TILE}; background: {{{{w.bg}}}}; grid-column: span {{{{w.span}}}}; aspect-ratio: {{{{w.ratio}}}}">
          {SHAPE.replace('@', 'w')}
          <span style="position: absolute; bottom: 8px; right: 10px; font-size: {{{{w.size}}}}; font-weight: 700; color: {{{{w.ink}}}}">{{{{w.label}}}}</span>
        </div>
      </sc-for>
    </div>

    <!-- plans: ten tiles each, filled as it goes -->
    <div style="display: flex; align-items: center; justify-content: space-between; padding: 14px 4px 0">
      <h2 style="margin: 0; font-size: 24px; font-weight: 700">خططي</h2>
      <a href="FinalTarget.dc.html" aria-label="خطة جديدة" style="width: 48px; height: 48px; border-radius: 24px; background: {INK}; color: #FFFFFF; display: flex; align-items: center; justify-content: center; text-decoration: none"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M12 5v14"></path><path d="M5 12h14"></path></svg></a>
    </div>
    <sc-for list="{{{{plans}}}}" as="p" hint-placeholder-count="2">
      <a href="PlanTrailSimple.dc.html" style="text-decoration: none; color: {INK}; background: #FFFFFF; border-radius: 28px; padding: 16px; display: flex; flex-direction: column; gap: 14px">
        <span style="display: flex; align-items: flex-end; justify-content: space-between; gap: 10px">
          <span style="display: flex; flex-direction: column; gap: 6px">
            <span style="font-size: 20px; font-weight: 700">{{{{p.name}}}}</span>
            <span style="align-self: flex-start; font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: {{{{p.chipBg}}}}; color: {{{{p.chipInk}}}}">{{{{p.status}}}} · {{{{p.left}}}}</span>
          </span>
          <span style="display: flex; align-items: baseline; gap: 4px"><span style="font-size: 44px; font-weight: 700; line-height: 0.9; letter-spacing: -0.03em">{{{{p.done}}}}</span><span style="font-size: 15px; font-weight: 600">/ {{{{p.total}}}}</span></span>
        </span>
        <span aria-hidden="true" style="display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 5px">
          <sc-for list="{{{{p.tiles}}}}" as="t" hint-placeholder-count="10">
            <span style="{TILE}; border-radius: 8px; background: {{{{t.bg}}}}">{SHAPE.replace('@', 't')}</span>
          </sc-for>
        </span>
      </a>
    </sc-for>

    {h2('مكتبتي', ('عرض الكل', 'BookCardB.dc.html'))}
    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px">
      <sc-for list="{{{{books}}}}" as="b" hint-placeholder-count="4">
        <a href="HPanelBar.dc.html" style="{TILE}; border-radius: 24px; text-decoration: none; background: {{{{b.bg}}}}; color: {{{{b.ink}}}}; padding: 14px; display: flex; flex-direction: column; justify-content: flex-end">
          {SHAPE.replace('@', 'b')}
          <span style="position: relative; font-size: 18px; font-weight: 700">{{{{b.title}}}}</span>
          <span style="position: relative; font-size: 13px; font-weight: 500">{{{{b.meta}}}}</span>
        </a>
      </sc-for>
    </div>

    {h2('تماريني')}
    <div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px">
      <button style="grid-column: span 2; position: relative; overflow: hidden; border: 0; border-radius: 24px; background: {BL}; color: #FFFFFF; padding: 14px; min-height: 120px; display: flex; flex-direction: column; justify-content: flex-end; align-items: flex-start; font: inherit; text-align: start">
        <svg aria-hidden="true" width="64" height="64" viewBox="0 0 40 40" style="position: absolute; top: 0; left: 0"><path d="M0 0 H40 A40 40 0 0 1 0 40z" fill="{Y}"></path></svg>
        <span style="position: relative; font-size: 20px; font-weight: 700">بطاقات</span>
      </button>
      <button style="grid-column: span 2; position: relative; overflow: hidden; border: 0; border-radius: 24px; background: {CO}; color: {INK}; padding: 14px; min-height: 120px; display: flex; flex-direction: column; justify-content: flex-end; align-items: flex-start; font: inherit; text-align: start">
        <svg aria-hidden="true" width="64" height="64" viewBox="0 0 40 40" style="position: absolute; top: 12px; left: 12px"><path d="M20 2 L38 36 H2z" fill="{INK}"></path></svg>
        <span style="position: relative; font-size: 20px; font-weight: 700">اختبار</span>
      </button>
    </div>

    <!-- knowledge map: a mosaic, each subject's share of the tiles -->
    {h2('خريطة معرفتي', ('عرض الكل', 'Knowledge.dc.html'))}
    <a href="Knowledge.dc.html" style="text-decoration: none; color: {INK}; background: #FFFFFF; border-radius: 28px; padding: 14px; display: flex; flex-direction: column; gap: 14px">
      <span aria-hidden="true" style="display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 6px">
        <sc-for list="{{{{map}}}}" as="m" hint-placeholder-count="18">
          <span style="{TILE}; border-radius: 12px; background: {{{{m.bg}}}}; border: {{{{m.edge}}}}">{SHAPE.replace('@', 'm')}</span>
        </sc-for>
      </span>
      <span style="display: flex; flex-wrap: wrap; gap: 8px 14px; padding: 0 2px">
        <sc-for list="{{{{legend}}}}" as="l" hint-placeholder-count="4">
          <span style="display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600"><span style="width: 14px; height: 14px; border-radius: 4px; background: {{{{l.c}}}}; border: {{{{l.edge}}}}; box-sizing: border-box"></span>{{{{l.name}}}} · {{{{l.n}}}}</span>
        </sc-for>
      </span>
    </a>
  </div>
''' + deck('m4d', '#F4F5FB', f'border-radius: 16px; background: {Y}; color: {INK}', f'border-radius: 25px; background: {BL}; color: #FFFFFF',
           f'border-radius: 35px; background: #FFFFFF; box-shadow: 0 0 0 2px {INK}, 0 14px 30px -12px rgba(18,20,28,0.35)')

script = f'''    var S = {{
      circle: 'M20 4a16 16 0 1 1 0 32a16 16 0 1 1 0-32z',
      quarter: 'M0 0H40A40 40 0 0 1 0 40z',
      half: 'M0 40A20 20 0 0 1 40 40z',
      tri: 'M20 4L38 38H2z',
      diamond: 'M20 2L38 20L20 38L2 20z',
      leaf: 'M0 40A40 40 0 0 1 40 0V40z',
      dot: 'M20 13a7 7 0 1 1 0 14a7 7 0 1 1 0-14z',
      none: ''
    }};
    function t(bg, shape, fill, label, ink) {{ return {{ bg: bg, path: S[shape], fill: fill, label: label || '', ink: ink || '{INK}', span: 1, ratio: '1 / 1', size: '13px' }}; }}
    var learned = [true, true, false, true, true, false, false];
    var looks = [['{Y}', 'quarter', '{VI}'], ['{CO}', 'circle', '#FFFFFF'], null, ['{BL}', 'half', '{Y}'], ['{TE}', 'tri', '{INK}'], null, null];
    var names = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'];
    var days = names.map(function (n, i) {{
      var on = learned[i], k = looks[i];
      return on ? t(k[0], k[1], k[2], n, k[0] === '{BL}' ? '#FFFFFF' : '{INK}') : t('#FFFFFF', 'dot', '#E3E5EC', n, '#7A7F93');
    }});
    var goal = t('#FFFFFF', 'none', 'none', '✓ هدف الأسبوع', '#0B5C54'); goal.span = 2; goal.ratio = '2 / 1'; goal.size = '14px';
    var deco = t('{VI}', 'leaf', '{CO}');
    var week = [days[0], days[1], days[2], days[3], days[4], days[5], days[6], deco, goal];
    function tiles(done, c1, c2) {{
      var out = [], shapes = ['circle', 'quarter', 'half', 'diamond', 'tri'];
      for (var i = 0; i < 10; i++) out.push(i < done ? {{ bg: i % 2 ? c1 : c2, path: S[shapes[i % 5]], fill: i % 2 ? c2 : c1 }} : {{ bg: '#F1F2F7', path: '', fill: 'none' }});
      return out;
    }}
    var plans = [
      {{ name: 'العلوم', status: 'نلحق بها؟', left: 'بقي 5 أيام', done: 14, total: 46, chipBg: '#FFEBD1', chipInk: '#8A4100', tiles: tiles(3, '{CO}', '{Y}') }},
      {{ name: 'الرياضيات', status: 'على المسار', left: 'بقي 12 يوماً', done: 32, total: 50, chipBg: '#DDF5F1', chipInk: '#0B5C54', tiles: tiles(6, '{TE}', '{BL}') }}
    ];
    var books = [
      {{ title: 'الرياضيات', meta: 'صفحة 34', bg: '{VI}', ink: '#FFFFFF', path: S.quarter, fill: '{Y}' }},
      {{ title: 'العلوم', meta: 'صفحة 18', bg: '{TE}', ink: '{INK}', path: S.half, fill: '#FFFFFF' }},
      {{ title: 'الجغرافيا', meta: 'انتهى', bg: '#FFFFFF', ink: '{INK}', path: S.circle, fill: '{BL}' }},
      {{ title: 'لغتي', meta: 'لم تبدأ بعد', bg: '{Y}', ink: '{INK}', path: S.leaf, fill: '{CO}' }}
    ];
    var subj = [['الرياضيات', 76, 10, '{VI}', '{Y}'], ['العلوم', 47, 6, '{TE}', '#FFFFFF'], ['الجغرافيا', 13, 2, '{BL}', '{Y}']];
    var map = [], shapes = ['circle', 'quarter', 'half', 'diamond', 'leaf', 'tri'];
    subj.forEach(function (s) {{ for (var i = 0; i < s[2]; i++) map.push({{ bg: s[3], path: S[shapes[(map.length) % 6]], fill: i % 3 === 0 ? s[4] : 'none', edge: '0' }}); }});
    while (map.length < 17) map.push({{ bg: '#F4F5FB', path: '', fill: 'none', edge: '0' }});
    map.push({{ bg: '#FFFFFF', path: '', fill: 'none', edge: '2px dashed #B9BDCC' }});
    var legend = subj.map(function (s) {{ return {{ name: s[0], n: s[1], c: s[3], edge: '0' }}; }});
    legend.push({{ name: 'لغتي', n: 'قريباً', c: '#FFFFFF', edge: '2px dashed #B9BDCC' }});
    return {{ week: week, plans: plans, books: books, map: map, legend: legend }};'''

H = 2140
src = page('M4 · فسيفساء – الرئيسية', 'background: #F4F5FB; padding: 0 0 132px; display: flex; flex-direction: column', body, script, H)
src = src.replace('__H__', f'min-height: {H}px').replace('__PH__', str(H))
P = f'{ROOT}/project'
open(f'{P}/KidsShapesMosaic.dc.html', 'w').write(src)
c = json.load(open(f'{P}/canvas.json'))
c['boards']['KidsShapesMosaic.dc.html'] = {"x": 4120, "y": 260, "w": 390, "h": H, "title": "M4 · Mosaic – a tile grid; progress fills tiles with shapes", "radius": 28, "page": "kids"}
if 'KidsShapesMosaic.dc.html' not in c['order']: c['order'].append('KidsShapesMosaic.dc.html')
c['notes']['kidsMvar']['maxW'] = 1330
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok')
