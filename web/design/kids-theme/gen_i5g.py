"""I5 + gems: I5 with the gem icon in every section (docs/gems.md: one icon per learned item, no word, never money)."""
import json, sys
P = sys.argv[1] + '/project/'
s = open(P + 'KidsMix.dc.html').read()
n = {}
def rep(a, b, key):
    global s
    assert s.count(a) >= 1, key
    s = s.replace(a, b, 1); n[key] = 1

CUT = '<path d="M6 3h12l4 6-10 12L2 9z" fill="{c}"></path><path d="M2 9h20M9 3l3 18 3-18" stroke="#FFFFFF" stroke-width="1.2" fill="none" opacity="{o}"></path>'
def gem(kind='cut', size=16, style=''):
    inner = {
        'cut': CUT.format(c='#7C5CF0', o=0.55),
        'spark': CUT.format(c='#7C5CF0', o=0.55) + '<path d="M20 0c.3 1.7 1.3 2.7 3 3-1.7.3-2.7 1.3-3 3-.3-1.7-1.3-2.7-3-3 1.7-.3 2.7-1.3 3-3z" fill="#FFC93D"></path>',
        'dull': CUT.format(c='#C7C2DC', o=0.35),
        'rough': '<path d="M5 10 L9 4 L16 5 L21 11 L15 20 L7 18z" fill="#B9B3D6"></path><path d="M9 4 L11 12 L21 11 M11 12 L7 18" stroke="#FFFFFF" stroke-width="1" fill="none" opacity="0.5"></path>',
    }[kind]
    return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" style="vertical-align: -3px; overflow: visible; {style}">{inner}</svg>'
def ggem(kind, x, y, sc=1):  # inside an svg
    return f'<g transform="translate({x} {y}) scale({sc})">' + gem(kind).split('>', 1)[1].rsplit('</svg>', 1)[0] + '</g>'

# 1 · top: the total in the sky; a chest on the boat
rep('<div style="position: relative; margin: 0 -16px">',
    f'<a href="Knowledge.dc.html" aria-label="ما تعلّمتِه: 136" style="position: absolute; top: 92px; left: 50%; transform: translateX(-50%); z-index: 2; display: inline-flex; align-items: center; gap: 8px; height: 44px; padding: 0 18px; border-radius: 22px; border: 3px solid #FFFFFF; background: #FFFFFF; box-shadow: 0 10px 20px -12px rgba(40,30,90,0.45); text-decoration: none; color: #12141C; font-size: 20px; font-weight: 600">{gem("spark", 22)}136</a>\n    <div style="position: relative; margin: 0 -16px">', 'sky pill')
chest = ('<g transform="translate(214 150)"><path d="M0 14 h32 v14 a3 3 0 0 1 -3 3 h-26 a3 3 0 0 1 -3 -3z" fill="#B9773A" stroke="#FFFFFF" stroke-width="2.5"></path>'
         '<path d="M2 14 L4 4 h24 l2 10z" fill="#D9954F" stroke="#FFFFFF" stroke-width="2.5" stroke-linejoin="round" transform="rotate(-18 2 14)"></path>'
         + ggem('cut', 5, 6, 0.6) + ggem('spark', 14, 3, 0.65) + ggem('cut', 21, 7, 0.55) +
         '<rect x="13" y="17" width="6" height="6" rx="1.5" fill="#FFC93D"></rect></g>\n        ')
rep('<path d="M120 178 H272', chest + '<path d="M120 178 H272', 'boat chest')

# 2 · week: stars for days, the icon for this week's items
rep('''          </span>
        </sc-for>
      </div>
    </div>
''', f'''          </span>
        </sc-for>
      </div>
      <span style="display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-radius: 16px; background: #F4F1FF; font-size: 14px; color: #2E1A78"><b style="font-size: 17px; font-weight: 600">+23</b>{gem("cut", 18)}<span>معلومة هذا الأسبوع</span></span>
    </div>
''', 'week count')

# 3 · plans: a chest on each island that fills with the plan
rep('''          <svg aria-hidden="true" width="34" height="30" viewBox="0 0 34 30" style="position: absolute; top: {{p.by}}''',
    '''          <svg aria-hidden="true" width="30" height="26" viewBox="0 0 34 30" style="position: absolute; top: 26px; left: 46px; overflow: visible; filter: drop-shadow(0 4px 5px rgba(40,30,90,0.25))"><path d="M1 13 h32 v13 a3 3 0 0 1 -3 3 h-26 a3 3 0 0 1 -3 -3z" fill="#B9773A" stroke="#FFFFFF" stroke-width="2.5"></path><path d="M3 13 L5 4 h24 l2 9z" fill="#D9954F" stroke="#FFFFFF" stroke-width="2.5" stroke-linejoin="round" transform="rotate(-20 3 13)"></path><g opacity="{{p.g1}}">''' + ggem('cut', 5, 4, 0.6) + '''</g><g opacity="{{p.g2}}">''' + ggem('cut', 13, 1, 0.65) + '''</g><g opacity="{{p.g3}}">''' + ggem('spark', 21, 5, 0.55) + '''</g></svg>
          <svg aria-hidden="true" width="34" height="30" viewBox="0 0 34 30" style="position: absolute; top: {{p.by}}''', 'island chest')

# 4 · library: the book's count on its corner, sparkling once finished
rep('''<span style="font-size: 13px; color: #555A6E; padding: 0 4px">{{b.meta}}</span>''',
    '''<span style="position: absolute; top: -10px; left: -8px; display: {{b.show}}; align-items: center; gap: 4px; height: 30px; padding: 0 10px; border-radius: 15px; border: 3px solid #FFFFFF; background: #F4F1FF; color: #2E1A78; font-size: 13px; font-weight: 600; box-shadow: 0 6px 10px -6px rgba(40,30,90,0.45)"><span style="display: {{b.cut}}">''' + gem('cut', 15) + '''</span><span style="display: {{b.spark}}">''' + gem('spark', 15) + '''</span>{{b.gems}}</span>
          <span style="font-size: 13px; color: #555A6E; padding: 0 4px">{{b.meta}}</span>''', 'book badge')

# 5 · practice: dulled icons are what to review
rep('<span style="font-size: 18px; font-weight: 600">بطاقات</span>',
    f'<span style="display: flex; flex-direction: column; gap: 4px"><span style="font-size: 18px; font-weight: 600">بطاقات</span><span style="display: inline-flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 500">{gem("dull", 15)}5 للمراجعة</span></span>', 'practice dull')
rep('<span style="font-size: 18px; font-weight: 600">اختبار</span>',
    f'<span style="display: flex; flex-direction: column; gap: 4px"><span style="font-size: 18px; font-weight: 600">اختبار</span><span style="display: inline-flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 500">آخر مرة +3 {gem("cut", 15)}</span></span>', 'practice last')

# 6 · reef: gems on the sand at each coral, mixed by level; counts with the icon
sand = (ggem('spark', 262, 244, 0.8) + ggem('cut', 278, 248, 0.75) + ggem('cut', 292, 242, 0.7) + ggem('rough', 304, 248, 0.7) +
        ggem('cut', 52, 246, 0.75) + ggem('spark', 66, 241, 0.7) + ggem('rough', 80, 247, 0.7) +
        ggem('rough', 168, 246, 0.7) + ggem('cut', 182, 243, 0.7))
rep('<ellipse cx="124" cy="250"', sand + '\n        <ellipse cx="124" cy="250"', 'reef gems')
for name, num in (('الرياضيات', 76), ('العلوم', 47), ('الجغرافيا', 13)):
    rep(f'>{name} · {num}</span>', f'>{name} · {gem("cut", 14)} {num}</span>', f'pill {name}')

# data
rep("    var plans = [", "    var plans = [", 'plans')
s = s.replace("count: '14 من 46'", "count: '14 من 46', g1: 1, g2: 0.15, g3: 0.15", 1)
s = s.replace("count: '32 من 50'", "count: '32 من 50', g1: 1, g2: 1, g3: 0.15", 1)
books = {"'الرياضيات', cover": "gems: 48, show: 'inline-flex', cut: 'inline', spark: 'none', ",
         "'العلوم', cover": "gems: 31, show: 'inline-flex', cut: 'inline', spark: 'none', ",
         "'الجغرافيا', cover": "gems: 24, show: 'inline-flex', cut: 'none', spark: 'inline', ",
         "'لغتي', cover": "gems: 0, show: 'none', cut: 'none', spark: 'none', "}
for k, v in books.items():
    a = '{ title: ' + k
    assert a in s, k
    s = s.replace(a, '{ ' + v + 'title: ' + k, 1)
s = s.replace('<title>I5 · مزيج – الرئيسية</title>', '<title>I5 · مزيج مع الأيقونة – الرئيسية</title>')
H = 2280
s = s.replace('min-height: 2200px', f'min-height: {H}px').replace('"height":2200', f'"height":{H}')
open(P + 'KidsMixGems.dc.html', 'w').write(s)

c = json.load(open(P + 'canvas.json'))
for k in ('KidsShapesHome', 'KidsShapesScreen', 'KidsShapesSoft', 'KidsShapesSky', 'KidsShapesMosaic'):
    c['boards'][k + '.dc.html']['x'] += 470
c['notes']['kidsM']['x'] += 470
c['notes']['kidsMvar']['x'] += 470
c['notes']['kidsI']['maxW'] = 3210
c['boards']['KidsMixGems.dc.html'] = {"x": 2820, "y": 260, "w": 390, "h": H, "title": "I5 + gems – the icon in every section (no word for it)", "radius": 28, "page": "kids"}
if 'KidsMixGems.dc.html' not in c['order']: c['order'].append('KidsMixGems.dc.html')
json.dump(c, open(P + 'canvas.json', 'w'), ensure_ascii=False)
print(sorted(n))
