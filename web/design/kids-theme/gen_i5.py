"""I5 · mix chosen by the user: top + plans from I3 (sea), weekly target from I (stars), library from I4 (stickers).
Practice and knowledge map stay I3's. Built by slicing the generated boards."""
import json, sys
P = sys.argv[1] + '/project/'
sea, i1, i4 = (open(P + f).read() for f in ('KidsSea.dc.html', 'KidsHome.dc.html', 'KidsStickers.dc.html'))
PLANS_HEAD = '    <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 4px 0">\n      <h2 style="margin: 0; font-size: 21px; font-weight: 600">خططي</h2>'
LIB_HEAD = '    <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 4px 0"><h2 style="margin: 0; font-size: 21px; font-weight: 600">مكتبتي</h2>'
PRAC_HEAD = '    <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 4px 0"><h2 style="margin: 0; font-size: 21px; font-weight: 600">تماريني</h2>'
CONT = '<div style="display: flex; flex-direction: column; gap: 14px; padding: 0 14px">\n'

def between(s, a, b):
    i = s.index(a); return s[i:s.index(b, i)]

# markup
stars = between(i1, '    <!-- Learning days: stars -->', '    <!-- Plans -->')
lib = between(i4, LIB_HEAD, PRAC_HEAD)
c0 = sea.index(CONT) + len(CONT)
out = sea[:c0] + stars + '\n' + sea[sea.index(PLANS_HEAD):sea.index(LIB_HEAD)] + lib + sea[sea.index(PRAC_HEAD):]

# data: days from I, plans from I3, books from I4
days_i1 = between(i1, '    var learned', '    function dots')
books_i4 = between(i4, '    var books', '    var SHADOW')
out = out.replace(between(out, '    var learned', '    var plans'), days_i1)
out = out.replace(between(out, '    var books', '    return {'), books_i4)
out = out.replace('<title>I3 · البحر – الرئيسية</title>', '<title>I5 · مزيج – الرئيسية</title>')
H = 2200
out = out.replace('min-height: 2180px', f'min-height: {H}px').replace('"height":2180', f'"height":{H}')
open(P + 'KidsMix.dc.html', 'w').write(out)

c = json.load(open(P + 'canvas.json'))
for k, x in {'KidsShapesHome.dc.html': 3060, 'KidsShapesScreen.dc.html': 3530, 'KidsShapesSoft.dc.html': 4120,
             'KidsShapesSky.dc.html': 4590, 'KidsShapesMosaic.dc.html': 5060}.items():
    c['boards'][k]['x'] = x
c['notes']['kidsM']['x'] = 3060
c['notes']['kidsMvar']['x'] = 4120
c['notes']['kidsI']['maxW'] = 2740
c['boards']['KidsMix.dc.html'] = {"x": 2350, "y": 260, "w": 390, "h": H, "title": "I5 · Mix – top + plans from I3, week from I, library from I4", "radius": 28, "page": "kids"}
if 'KidsMix.dc.html' not in c['order']: c['order'].append('KidsMix.dc.html')
json.dump(c, open(P + 'canvas.json', 'w'), ensure_ascii=False)
print('ok')
