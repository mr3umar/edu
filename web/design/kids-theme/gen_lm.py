import json, sys
ROOT = sys.argv[1]
CLIP = open(sys.argv[2]).read().strip()

def comp(i, size, extra_style=''):
    return f'''<svg aria-hidden="true" width="{size}" height="{size}" viewBox="-32 -32 64 64" style="{extra_style}">
  <defs>
    <clipPath id="{i}c"><path d="{CLIP}"></path></clipPath>
    <radialGradient id="{i}t" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="32"><stop offset="0" stop-color="rgb(38,40,52)"></stop><stop offset="1" stop-color="rgb(18,19,26)"></stop></radialGradient>
    <radialGradient id="{i}l" gradientUnits="userSpaceOnUse" cx="-4.8" cy="-30.4" r="33.6"><stop offset="0" stop-color="rgb(255,196,128)" stop-opacity="0.26"></stop><stop offset="1" stop-color="rgb(255,196,128)" stop-opacity="0"></stop></radialGradient>
    <linearGradient id="{i}f" gradientUnits="userSpaceOnUse" x1="-28.8" y1="28.8" x2="28.8" y2="-28.8"><stop offset="0" stop-color="rgb(96,225,210)"></stop><stop offset="1" stop-color="rgb(168,150,255)"></stop></linearGradient>
  </defs>
  <g clip-path="url(#{i}c)">
    <rect x="-32" y="-32" width="64" height="64" fill="url(#{i}t)"></rect>
    <rect x="-32" y="-32" width="64" height="64" fill="url(#{i}l)"></rect>
    <rect x="-15.12" y="-8.4" width="5.28" height="10.56" rx="2.64" fill="url(#{i}f)"></rect>
    <rect x="9.84" y="-8.4" width="5.28" height="10.56" rx="2.64" fill="url(#{i}f)"></rect>
    <path d="M-6 9 Q0 13.5 6 9" fill="none" stroke="url(#{i}f)" stroke-width="2.2" stroke-linecap="round"></path>
    <g opacity="0.6" fill="none" stroke="url(#{i}f)" stroke-linecap="round">
      <circle cx="12.48" cy="-3.12" r="9.12" stroke-width="1.68"></circle>
      <path d="M18.72 3.6 Q23.04 18.48 32.64 20.88" stroke-width="1.06"></path>
    </g>
  </g>
</svg>'''

NOTES_ICON = '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"></path><path d="M14 3v5h5"></path><path d="M8.5 13h7M8.5 17h4.5"></path></svg>'
SEARCH_ICON = '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="6.5"></circle><path d="m20 20-4.6-4.6"></path></svg>'
PLUS = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14"></path><path d="M5 12h14"></path></svg>'
GEM = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="#7C5CF0"></path><path d="M2 9h20M9 3l3 18 3-18" stroke="#FFFFFF" stroke-width="1.2" fill="none" opacity="0.55"></path></svg>'

def deck(i, pagebg, notes_style, search_style, pill_style):
    return f'''
  <span aria-hidden="true" style="position: absolute; left: 0; right: 0; bottom: 0; height: 132px; background: linear-gradient(180deg, {pagebg}00 0%, {pagebg}EB 55%, {pagebg} 100%); pointer-events: none"></span>
  <nav aria-label="رفيقك" style="position: absolute; bottom: 16px; left: calc(50% - 115px); width: 230px; height: 70px; box-sizing: border-box; padding: 0 9px; display: flex; align-items: center; justify-content: space-between; {pill_style}">
    <button aria-label="ملاحظاتي" style="width: 50px; height: 50px; border: 0; padding: 0; display: flex; align-items: center; justify-content: center; {notes_style}">{NOTES_ICON}</button>
    <button aria-label="تحدّث مع رفيقك" style="width: 64px; height: 64px; border: 0; padding: 0; background: transparent; display: inline-flex">{comp(i, 64)}</button>
    <button aria-label="ابحث في كتبي" style="width: 50px; height: 50px; border: 0; padding: 0; display: flex; align-items: center; justify-content: center; {search_style}">{SEARCH_ICON}</button>
  </nav>'''

def page(title, root_style, body, script, h):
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
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;600;700&amp;display=swap">
<style>
body{{margin:0}}
a{{color:#5B2BD0}}a:hover{{color:#4A1FB0}}
</style>
</helmet>
<div dir="rtl" style="position: relative; width: 390px; __H__; box-sizing: border-box; font-family: 'Readex Pro', system-ui, sans-serif; color: #12141C; font-variant-numeric: tabular-nums; overflow: hidden; {root_style}">
{body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":390,"height":__PH__}}}}'>
class Component extends DCLogic {{
  renderVals() {{
{script}
  }}
}}
</script>
</body>
</html>
'''

# ───────────────────────── L · Pocket world ─────────────────────────
CARD = 'background: #FFFFFF; border-radius: 28px; box-shadow: 0 0 0 1px #E8E9F1'
def lhead(t, link=None):
    right = f'<a href="{link[1]}" style="font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 0">{link[0]}</a>' if link else ''
    return f'<div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 4px 0"><h2 style="margin: 0; font-size: 21px; font-weight: 600">{t}</h2>{right}</div>'

world = f'''
  <svg aria-hidden="true" width="362" height="250" viewBox="0 0 362 250" style="display: block">
    <ellipse cx="181" cy="226" rx="150" ry="14" fill="rgba(40,30,90,0.10)"></ellipse>
    <!-- island block -->
    <path d="M31 120 L181 195 L181 225 L31 150z" fill="#C99B6A"></path>
    <path d="M181 195 L331 120 L331 150 L181 225z" fill="#A87C50"></path>
    <path d="M31 120 L181 195 L181 203 L31 128z" fill="#7FC56E"></path>
    <path d="M181 195 L331 120 L331 128 L181 203z" fill="#6AB05B"></path>
    <path d="M181 45 L331 120 L181 195 L31 120z" fill="#9BDC8A"></path>
    <path d="M181 62 L297 120 L181 178 L65 120z" fill="#A9E398"></path>
    <!-- path stones to the centre -->
    <ellipse cx="200" cy="170" rx="9" ry="4.5" fill="#E9F6E2"></ellipse>
    <ellipse cx="218" cy="160" rx="8" ry="4" fill="#E9F6E2"></ellipse>
    <!-- maths: a tree, grown -->
    <ellipse cx="112" cy="112" rx="22" ry="9" fill="rgba(30,80,30,0.18)"></ellipse>
    <rect x="107" y="80" width="10" height="32" rx="4" fill="#8A5A2B"></rect>
    <circle cx="112" cy="66" r="26" fill="#3FA463"></circle>
    <circle cx="98" cy="74" r="17" fill="#4DB873"></circle>
    <circle cx="126" cy="74" r="17" fill="#4DB873"></circle>
    <circle cx="104" cy="58" r="8" fill="#6ED08F"></circle>
    <circle cx="120" cy="80" r="4" fill="#FFC93D"></circle><circle cx="98" cy="68" r="4" fill="#FFC93D"></circle><circle cx="126" cy="60" r="4" fill="#FFC93D"></circle>
    <!-- science: a telescope -->
    <ellipse cx="248" cy="100" rx="16" ry="6" fill="rgba(30,80,30,0.18)"></ellipse>
    <path d="M248 84 L238 102 M248 84 L258 102 M248 84 L248 104" stroke="#4F5468" stroke-width="3" stroke-linecap="round"></path>
    <g transform="rotate(-28 248 80)"><rect x="228" y="72" width="40" height="14" rx="7" fill="#14A394"></rect><rect x="262" y="70" width="10" height="18" rx="4" fill="#0E7C71"></rect><rect x="236" y="72" width="5" height="14" fill="#8CEBDD"></rect></g>
    <!-- geography: a globe -->
    <ellipse cx="284" cy="140" rx="14" ry="5" fill="rgba(30,80,30,0.18)"></ellipse>
    <path d="M276 140 h16 M284 140 v-8" stroke="#4F5468" stroke-width="3" stroke-linecap="round"></path>
    <circle cx="284" cy="120" r="13" fill="#5B8FE8"></circle>
    <path d="M276 114 q5 -3 9 1 q3 4 -2 7 q-4 2 -6 -2z M287 124 q4 -2 6 1 q-1 4 -5 3z" fill="#7FC56E"></path>
    <path d="M271 120 a13 13 0 0 0 26 0" fill="none" stroke="#FFFFFF" stroke-width="1" opacity="0.6"></path>
    <!-- language: an empty plot, waiting -->
    <path d="M70 140 L92 129 L114 140 L92 151z" fill="#D9B88E"></path>
    <path d="M70 140 L92 129 L114 140 L92 151z" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-dasharray="3 4"></path>
    <path d="M92 140 v-18" stroke="#8A5A2B" stroke-width="2.4" stroke-linecap="round"></path>
    <rect x="84" y="114" width="16" height="10" rx="2" fill="#FFF3D6" stroke="#8A5A2B" stroke-width="1.4"></rect>
    <!-- the companion, at home -->
    <ellipse cx="181" cy="150" rx="22" ry="7" fill="rgba(30,80,30,0.22)"></ellipse>
    <svg x="155" y="100" width="52" height="52" viewBox="-32 -32 64 64">
      <defs>
        <clipPath id="lwc"><path d="{CLIP}"></path></clipPath>
        <radialGradient id="lwt" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="32"><stop offset="0" stop-color="rgb(38,40,52)"></stop><stop offset="1" stop-color="rgb(18,19,26)"></stop></radialGradient>
        <linearGradient id="lwf" gradientUnits="userSpaceOnUse" x1="-28.8" y1="28.8" x2="28.8" y2="-28.8"><stop offset="0" stop-color="rgb(96,225,210)"></stop><stop offset="1" stop-color="rgb(168,150,255)"></stop></linearGradient>
      </defs>
      <g clip-path="url(#lwc)">
        <rect x="-32" y="-32" width="64" height="64" fill="url(#lwt)"></rect>
        <rect x="-15.12" y="-8.4" width="5.28" height="10.56" rx="2.64" fill="url(#lwf)"></rect>
        <rect x="9.84" y="-8.4" width="5.28" height="10.56" rx="2.64" fill="url(#lwf)"></rect>
        <path d="M-6 9 Q0 13.5 6 9" fill="none" stroke="url(#lwf)" stroke-width="2.2" stroke-linecap="round"></path>
        <g opacity="0.6" fill="none" stroke="url(#lwf)" stroke-linecap="round"><circle cx="12.48" cy="-3.12" r="9.12" stroke-width="1.68"></circle></g>
      </g>
    </svg>
    <!-- clouds -->
    <path d="M40 34 a10 10 0 0 1 18 -4 a8 8 0 0 1 14 6 h-32z" fill="#FFFFFF"></path>
    <path d="M300 30 a9 9 0 0 1 16 -3 a7 7 0 0 1 12 5 h-28z" fill="#FFFFFF"></path>
  </svg>'''

def lpill(x, y, text, faint=False):
    st = 'color: #555A6E; background: rgba(255,255,255,0.7)' if faint else 'color: #12141C; background: #FFFFFF; box-shadow: 0 4px 10px -6px rgba(40,30,90,0.4)'
    return f'<span style="position: absolute; top: {y}px; left: {x}px; transform: translateX(-50%); white-space: nowrap; font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; {st}">{text}</span>'

L_body = f'''
  <div style="position: relative; padding: 20px 14px 4px; background: linear-gradient(180deg, #DDEBFF 0%, #EAF3FF 55%, #F4F5FB 100%)">
    <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 4px">
      <div style="display: flex; flex-direction: column">
        <span style="font-size: 14px; color: #4F5468">مساء الخير</span>
        <span style="font-size: 28px; font-weight: 600">سارة</span>
      </div>
      <button aria-label="الحساب" style="width: 48px; height: 48px; border-radius: 24px; border: 0; background: #FFFFFF; color: #12141C; font: 600 18px 'Readex Pro', sans-serif; box-shadow: 0 0 0 1px #E1E6F2">س</button>
    </div>
    <a href="Knowledge.dc.html" aria-label="عالمي: خريطة معرفتي" style="position: relative; display: block; margin-top: 6px; text-decoration: none; color: inherit">
      {world}
      {lpill(112, 18, 'الرياضيات · 76')}
      {lpill(262, 40, 'العلوم · 47')}
      {lpill(300, 158, 'الجغرافيا · 13')}
      {lpill(88, 160, 'لغتي · قريباً', True)}
    </a>
    <div style="display: flex; justify-content: center; margin-top: -2px">
      <span style="display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: #4F5468; padding: 6px 14px; border-radius: 999px; background: rgba(255,255,255,0.8)">{GEM} عالمي ينمو مع كل معلومة · 136</span>
    </div>
  </div>

  <div style="display: flex; flex-direction: column; gap: 14px; padding: 14px 14px 0">
    <div style="{CARD}; padding: 18px; display: flex; flex-direction: column; gap: 14px">
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px">
        <span style="display: flex; flex-direction: column; gap: 2px">
          <span style="font-size: 17px; font-weight: 600">أيامي هذا الأسبوع</span>
          <span style="font-size: 13px; color: #555A6E">4 أيام، وهدفك 3</span>
        </span>
        <span style="padding: 6px 12px; border-radius: 999px; background: #DDF5F1; color: #0B5C54; font-size: 13px; font-weight: 600">✓ هدف الأسبوع</span>
      </div>
      <div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px">
        <sc-for list="{{{{days}}}}" as="d" hint-placeholder-count="7">
          <span style="display: flex; flex-direction: column; align-items: center; gap: 6px">
            <svg aria-hidden="true" width="40" height="36" viewBox="0 0 40 36"><path d="M20 4 L37 13 L20 22 L3 13z" fill="{{{{d.top}}}}"></path><path d="M3 13 L20 22 L20 31 L3 22z" fill="{{{{d.left}}}}"></path><path d="M20 22 L37 13 L37 22 L20 31z" fill="{{{{d.right}}}}"></path></svg>
            <span style="font-size: 12px; font-weight: 500; color: {{{{d.ink}}}}">{{{{d.label}}}}</span>
          </span>
        </sc-for>
      </div>
    </div>

    {lhead('خططي')}
    <sc-for list="{{{{plans}}}}" as="p" hint-placeholder-count="2">
      <a href="PlanTrailSimple.dc.html" style="text-decoration: none; color: inherit; {CARD}; padding: 16px; display: flex; align-items: center; gap: 14px">
        <span style="width: 64px; height: 64px; border-radius: 20px; background: {{{{p.tint}}}}; display: flex; align-items: center; justify-content: center; flex-shrink: 0">
          <svg aria-hidden="true" width="48" height="44" viewBox="0 0 48 44"><path d="M24 14 L44 24 L24 34 L4 24z" fill="#9BDC8A"></path><path d="M4 24 L24 34 L24 40 L4 30z" fill="#C99B6A"></path><path d="M24 34 L44 24 L44 30 L24 40z" fill="#A87C50"></path><circle cx="24" cy="14" r="10" fill="{{{{p.obj}}}}"></circle><rect x="22" y="18" width="4" height="10" rx="2" fill="#8A5A2B"></rect></svg>
        </span>
        <span style="flex: 1; display: flex; flex-direction: column; gap: 8px; min-width: 0">
          <span style="display: flex; align-items: center; justify-content: space-between; gap: 8px">
            <span style="font-size: 17px; font-weight: 600">{{{{p.name}}}}</span>
            <span style="font-size: 12px; font-weight: 600; color: {{{{p.chipInk}}}}; background: {{{{p.chipBg}}}}; padding: 4px 10px; border-radius: 999px">{{{{p.status}}}}</span>
          </span>
          <span aria-hidden="true" style="height: 10px; border-radius: 5px; background: #ECEDF3; overflow: hidden"><span style="display: block; height: 10px; width: {{{{p.pct}}}}; border-radius: 5px; background: {{{{p.bar}}}}"></span></span>
          <span style="display: flex; align-items: center; gap: 6px; font-size: 13px; color: #555A6E">{GEM} {{{{p.count}}}} · {{{{p.left}}}}</span>
        </span>
      </a>
    </sc-for>
    <a href="FinalTarget.dc.html" style="height: 52px; border-radius: 18px; background: #FFFFFF; box-shadow: 0 0 0 1px #E8E9F1; font-size: 15px; font-weight: 600; text-decoration: none; display: flex; align-items: center; justify-content: center; gap: 8px">{PLUS} خطة جديدة</a>

    {lhead('مكتبتي', ('عرض الكل', 'BookCardB.dc.html'))}
    <div style="display: flex; gap: 12px; margin: 0 -14px; padding: 2px 14px 6px; overflow-x: auto">
      <sc-for list="{{{{books}}}}" as="b" hint-placeholder-count="4">
        <a href="HPanelBar.dc.html" style="flex: 0 0 120px; text-decoration: none; color: inherit; display: flex; flex-direction: column; gap: 8px">
          <span style="aspect-ratio: 3 / 4; border-radius: 18px; background: {{{{b.cover}}}}; color: #FFFFFF; padding: 12px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between">
            <span style="font-size: 17px; font-weight: 600">{{{{b.mark}}}}</span>
            <span style="font-size: 17px; font-weight: 600; line-height: 1.2">{{{{b.title}}}}</span>
          </span>
          <span style="font-size: 13px; color: #555A6E; padding: 0 4px">{{{{b.meta}}}}</span>
        </a>
      </sc-for>
    </div>

    {lhead('تماريني')}
    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">
      <button style="border: 0; {CARD}; padding: 16px; min-height: 110px; display: flex; flex-direction: column; justify-content: space-between; align-items: flex-start; font: inherit; color: inherit; text-align: start">
        <span style="width: 44px; height: 44px; border-radius: 14px; background: #FFF3D6; color: #4A3500; display: flex; align-items: center; justify-content: center"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="13" height="14" rx="2.5"></rect><path d="M8 7V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"></path></svg></span>
        <span style="font-size: 17px; font-weight: 600">بطاقات</span>
      </button>
      <button style="border: 0; {CARD}; padding: 16px; min-height: 110px; display: flex; flex-direction: column; justify-content: space-between; align-items: flex-start; font: inherit; color: inherit; text-align: start">
        <span style="width: 44px; height: 44px; border-radius: 14px; background: #E9E4FF; color: #2E1A78; display: flex; align-items: center; justify-content: center"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6"></path><path d="M12 17h.01"></path></svg></span>
        <span style="font-size: 17px; font-weight: 600">اختبار</span>
      </button>
    </div>
  </div>
''' + deck('ld', '#F4F5FB',
           'border-radius: 25px; background: #FFF3D6; color: #4A3500',
           'border-radius: 25px; background: #E9E4FF; color: #2E1A78',
           'border-radius: 35px; background: #FFFFFF; box-shadow: 0 0 0 1px #E8E9F1, 0 1px 2px rgba(18,20,28,0.06), 0 14px 32px -10px rgba(18,20,28,0.3)')

L_script = '''    var learned = [true, true, false, true, true, false, false];
    var days = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'].map(function (l, i) {
      var on = learned[i];
      return { label: l, top: on ? '#9BDC8A' : '#ECEDF3', left: on ? '#C99B6A' : '#DFE1EA', right: on ? '#A87C50' : '#D3D6E1', ink: on ? '#12141C' : '#7A7F93' };
    });
    var plans = [
      { name: 'العلوم', status: 'نلحق بها؟', chipBg: '#FFEBD1', chipInk: '#8A4100', count: '14 من 46', left: 'بقي 5 أيام', pct: '30%', bar: '#F59E0B', tint: '#E2F6F3', obj: '#14A394' },
      { name: 'الرياضيات', status: 'على المسار', chipBg: '#DDF5F1', chipInk: '#0B5C54', count: '32 من 50', left: 'بقي 12 يوماً', pct: '64%', bar: '#14B8A6', tint: '#EEEAFF', obj: '#3FA463' }
    ];
    var books = [
      { title: 'الرياضيات', mark: '∑', cover: '#5B3DD6', meta: 'صفحة 34' },
      { title: 'العلوم', mark: 'ع', cover: '#0E8C7F', meta: 'صفحة 18' },
      { title: 'الجغرافيا', mark: 'ج', cover: '#3567C4', meta: 'انتهى' },
      { title: 'لغتي', mark: 'ل', cover: '#B0457F', meta: 'لم تبدأ بعد' }
    ];
    return { days: days, plans: plans, books: books };'''

# ───────────────────────── M · Bold shapes ─────────────────────────
Y, CO, BL, VI, INK = '#FFC93D', '#FF7A59', '#4C7BEA', '#7C5CF0', '#12141C'
M_body = f'''
  <div style="display: flex; flex-direction: column; gap: 12px; padding: 20px 14px 0">
    <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 4px">
      <span style="font-size: 15px; font-weight: 500; color: #4F5468">مساء الخير</span>
      <button aria-label="الحساب" style="width: 48px; height: 48px; border-radius: 24px; border: 0; background: {INK}; color: #FFFFFF; font: 600 18px 'Readex Pro', sans-serif">س</button>
    </div>

    <!-- hero: name, big shapes, the companion on its circle -->
    <div style="position: relative; height: 300px; border-radius: 32px; overflow: hidden; background: {Y}">
      <span aria-hidden="true" style="position: absolute; bottom: -120px; left: -60px; width: 300px; height: 300px; border-radius: 50%; background: {VI}"></span>
      <span aria-hidden="true" style="position: absolute; top: 28px; left: 28px; width: 70px; height: 35px; border-radius: 70px 70px 0 0; background: {CO}"></span>
      <svg aria-hidden="true" width="120" height="30" viewBox="0 0 120 30" style="position: absolute; bottom: 30px; right: 20px"><path d="M4 22 L18 8 L32 22 L46 8 L60 22 L74 8 L88 22 L102 8 L116 22" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"></path></svg>
      <span aria-hidden="true" style="position: absolute; top: 120px; right: 26px; width: 22px; height: 22px; border-radius: 50%; background: #FFFFFF"></span>
      <span style="position: absolute; top: 22px; right: 22px; font-size: 44px; font-weight: 700; line-height: 1; letter-spacing: -0.02em">سارة</span>
      <span style="position: absolute; bottom: 52px; left: 50px; width: 132px; height: 132px; border-radius: 50%; background: #FFFFFF; display: flex; align-items: center; justify-content: center">
        {comp('mh', 96, 'transform: rotate(-8deg)')}
      </span>
    </div>

    <!-- week: big number, a shape per day -->
    <div style="background: #FFFFFF; border-radius: 32px; padding: 18px; display: flex; flex-direction: column; gap: 16px">
      <div style="display: flex; align-items: flex-end; justify-content: space-between; gap: 8px">
        <span style="display: flex; align-items: baseline; gap: 8px">
          <span style="font-size: 64px; font-weight: 700; line-height: 0.9; letter-spacing: -0.04em">4</span>
          <span style="font-size: 15px; font-weight: 600">أيام هذا الأسبوع</span>
        </span>
        <span style="padding: 6px 12px; border-radius: 999px; background: {INK}; color: #FFFFFF; font-size: 13px; font-weight: 600">✓ الهدف 3</span>
      </div>
      <div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px">
        <sc-for list="{{{{days}}}}" as="d" hint-placeholder-count="7">
          <span style="display: flex; flex-direction: column; align-items: center; gap: 6px">
            <svg aria-hidden="true" width="38" height="38" viewBox="0 0 38 38"><path d="{{{{d.shape}}}}" fill="{{{{d.fill}}}}" stroke="{{{{d.edge}}}}" stroke-width="2.5" stroke-linejoin="round"></path></svg>
            <span style="font-size: 12px; font-weight: 600; color: {{{{d.ink}}}}">{{{{d.label}}}}</span>
          </span>
        </sc-for>
      </div>
    </div>

    <!-- plans -->
    <div style="display: flex; align-items: center; justify-content: space-between; padding: 14px 4px 0">
      <h2 style="margin: 0; font-size: 24px; font-weight: 700">خططي</h2>
      <a href="FinalTarget.dc.html" aria-label="خطة جديدة" style="width: 48px; height: 48px; border-radius: 24px; background: {INK}; color: #FFFFFF; display: flex; align-items: center; justify-content: center; text-decoration: none"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M12 5v14"></path><path d="M5 12h14"></path></svg></a>
    </div>
    <a href="PlanTrailSimple.dc.html" style="position: relative; overflow: hidden; text-decoration: none; color: {INK}; background: {CO}; border-radius: 32px; padding: 20px; min-height: 168px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between">
      <span aria-hidden="true" style="position: absolute; top: -40px; left: -40px; width: 150px; height: 150px; border-radius: 50%; background: rgba(255,255,255,0.28)"></span>
      <span aria-hidden="true" style="position: absolute; bottom: 18px; left: 22px; width: 54px; height: 54px; background: {Y}; transform: rotate(14deg); border-radius: 10px"></span>
      <span style="position: relative; display: flex; align-items: center; gap: 10px">
        <span style="font-size: 22px; font-weight: 700">العلوم</span>
        <span style="font-size: 12px; font-weight: 600; background: #FFFFFF; padding: 4px 10px; border-radius: 999px">نلحق بها؟</span>
      </span>
      <span style="position: relative; display: flex; align-items: baseline; gap: 6px">
        <span style="font-size: 56px; font-weight: 700; line-height: 0.9; letter-spacing: -0.03em">14</span>
        <span style="font-size: 18px; font-weight: 600">/ 46</span>
        <span style="font-size: 13px; font-weight: 500; margin-inline-start: 6px">بقي 5 أيام</span>
      </span>
    </a>
    <a href="PlanTrailSimple.dc.html" style="position: relative; overflow: hidden; text-decoration: none; color: {INK}; background: #FFFFFF; border-radius: 32px; padding: 20px; display: flex; align-items: center; justify-content: space-between; gap: 12px">
      <span style="display: flex; flex-direction: column; gap: 4px">
        <span style="font-size: 20px; font-weight: 700">الرياضيات</span>
        <span style="font-size: 13px; color: #555A6E">على المسار · بقي 12 يوماً</span>
      </span>
      <span style="position: relative; width: 76px; height: 76px; flex-shrink: 0">
        <svg aria-hidden="true" width="76" height="76" viewBox="0 0 76 76"><circle cx="38" cy="38" r="38" fill="#E6F7F4"></circle><path d="M38 38 L38 0 A38 38 0 1 1 15.6 68.7 Z" fill="#14B8A6"></path></svg>
        <span style="position: absolute; inset: 14px; border-radius: 50%; background: #FFFFFF; display: flex; align-items: center; justify-content: center; font-size: 15px; font-weight: 700">32</span>
      </span>
    </a>

    <!-- library -->
    <div style="display: flex; align-items: center; justify-content: space-between; padding: 14px 4px 0">
      <h2 style="margin: 0; font-size: 24px; font-weight: 700">مكتبتي</h2>
      <a href="BookCardB.dc.html" style="font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 0; color: {INK}">عرض الكل</a>
    </div>
    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">
      <sc-for list="{{{{books}}}}" as="b" hint-placeholder-count="4">
        <a href="HPanelBar.dc.html" style="position: relative; overflow: hidden; text-decoration: none; color: {{{{b.ink}}}}; background: {{{{b.bg}}}}; border-radius: 28px; aspect-ratio: 1 / 1; padding: 16px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: flex-end">
          <span aria-hidden="true" style="position: absolute; top: {{{{b.st}}}}; left: {{{{b.sl}}}}; width: {{{{b.sw}}}}; height: {{{{b.sh}}}}; border-radius: {{{{b.sr}}}}; background: {{{{b.sc}}}}"></span>
          <span style="position: relative; font-size: 18px; font-weight: 700">{{{{b.title}}}}</span>
          <span style="position: relative; font-size: 13px; font-weight: 500">{{{{b.meta}}}}</span>
        </a>
      </sc-for>
    </div>

    <!-- practice -->
    <h2 style="margin: 0; padding: 14px 4px 0; font-size: 24px; font-weight: 700">تماريني</h2>
    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">
      <button style="position: relative; overflow: hidden; border: 0; background: {BL}; color: #FFFFFF; border-radius: 28px; padding: 16px; min-height: 120px; display: flex; flex-direction: column; justify-content: flex-end; align-items: flex-start; font: inherit; text-align: start">
        <svg aria-hidden="true" width="90" height="40" viewBox="0 0 90 40" style="position: absolute; top: 18px; left: 12px"><path d="M4 20 C14 4 24 4 34 20 S54 36 64 20 S80 4 86 14" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"></path></svg>
        <span style="position: relative; font-size: 20px; font-weight: 700">بطاقات</span>
      </button>
      <button style="position: relative; overflow: hidden; border: 0; background: {INK}; color: #FFFFFF; border-radius: 28px; padding: 16px; min-height: 120px; display: flex; flex-direction: column; justify-content: flex-end; align-items: flex-start; font: inherit; text-align: start">
        <span aria-hidden="true" style="position: absolute; top: 16px; left: 16px; display: grid; grid-template-columns: repeat(4, 8px); gap: 8px"><sc-for list="{{{{dots}}}}" as="x" hint-placeholder-count="8"><span style="width: 8px; height: 8px; border-radius: 4px; background: {Y}"></span></sc-for></span>
        <span style="position: relative; font-size: 20px; font-weight: 700">اختبار</span>
      </button>
    </div>

    <!-- knowledge map: shapes sized by what's learned -->
    <div style="display: flex; align-items: center; justify-content: space-between; padding: 14px 4px 0">
      <h2 style="margin: 0; font-size: 24px; font-weight: 700">خريطة معرفتي</h2>
      <a href="Knowledge.dc.html" style="font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 0; color: {INK}">عرض الكل</a>
    </div>
    <a href="Knowledge.dc.html" style="position: relative; display: block; height: 290px; border-radius: 32px; overflow: hidden; background: #FFFFFF; text-decoration: none; color: {INK}">
      <span style="position: absolute; top: 20px; right: 20px; width: 160px; height: 160px; border-radius: 50%; background: {VI}; color: #FFFFFF; display: flex; flex-direction: column; align-items: center; justify-content: center"><span style="font-size: 44px; font-weight: 700; line-height: 1">76</span><span style="font-size: 14px; font-weight: 600">الرياضيات</span></span>
      <span style="position: absolute; top: 36px; left: 24px; width: 124px; height: 124px; border-radius: 24px; background: #14B8A6; color: {INK}; display: flex; flex-direction: column; align-items: center; justify-content: center; transform: rotate(-6deg)"><span style="font-size: 34px; font-weight: 700; line-height: 1">47</span><span style="font-size: 14px; font-weight: 600">العلوم</span></span>
      <span style="position: absolute; bottom: 22px; left: 120px; width: 96px; height: 96px; border-radius: 96px 96px 0 0; background: {Y}; color: {INK}; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; padding-bottom: 8px; box-sizing: border-box"><span style="font-size: 26px; font-weight: 700; line-height: 1">13</span><span style="font-size: 12px; font-weight: 600">الجغرافيا</span></span>
      <span style="position: absolute; bottom: 30px; right: 36px; width: 64px; height: 64px; border-radius: 50%; border: 3px dashed #B9BDCC; box-sizing: border-box; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 600; color: #555A6E">لغتي</span>
    </a>
  </div>
''' + deck('md', '#F4F5FB',
           f'border-radius: 16px; background: {Y}; color: {INK}',
           f'border-radius: 25px; background: {BL}; color: #FFFFFF',
           f'border-radius: 35px; background: #FFFFFF; box-shadow: 0 0 0 2px {INK}, 0 14px 30px -12px rgba(18,20,28,0.35)')

M_script = '''    var learned = [true, true, false, true, true, false, false];
    var shapes = [
      'M19 3 a16 16 0 1 1 0 32 a16 16 0 1 1 0 -32z',
      'M6 6 h26 v26 h-26z',
      'M19 4 L35 33 H3z',
      'M3 30 a16 16 0 0 1 32 0z',
      'M19 3 L35 19 L19 35 L3 19z',
      'M19 3 a16 16 0 1 1 0 32 a16 16 0 1 1 0 -32z',
      'M6 6 h26 v26 h-26z'
    ];
    var fills = ['#7C5CF0', '#FF7A59', '#FFC93D', '#4C7BEA', '#14B8A6', '#7C5CF0', '#FF7A59'];
    var days = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'].map(function (l, i) {
      var on = learned[i];
      return { label: l, shape: shapes[i], fill: on ? fills[i] : 'none', edge: on ? fills[i] : '#C9CCDA', ink: on ? '#12141C' : '#7A7F93' };
    });
    var books = [
      { title: 'الرياضيات', meta: 'صفحة 34', bg: '#7C5CF0', ink: '#FFFFFF', st: '-30px', sl: '-30px', sw: '110px', sh: '110px', sr: '50%', sc: '#FFC93D' },
      { title: 'العلوم', meta: 'صفحة 18', bg: '#14B8A6', ink: '#12141C', st: '16px', sl: '16px', sw: '56px', sh: '56px', sr: '12px', sc: '#FFFFFF' },
      { title: 'الجغرافيا', meta: 'انتهى', bg: '#FFFFFF', ink: '#12141C', st: '18px', sl: '14px', sw: '80px', sh: '40px', sr: '80px 80px 0 0', sc: '#4C7BEA' },
      { title: 'لغتي', meta: 'لم تبدأ بعد', bg: '#FFC93D', ink: '#12141C', st: '-20px', sl: '30px', sw: '60px', sh: '120px', sr: '30px', sc: '#FF7A59' }
    ];
    var dots = [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return { i: i }; });
    return { days: days, books: books, dots: dots };'''

boards = [
  ('KidsWorldHome', 'L · عالم الجيب – الرئيسية', 'background: #F4F5FB; padding: 0 0 132px; display: flex; flex-direction: column', L_body, L_script, 1720),
  ('KidsShapesHome', 'M · أشكال جريئة – الرئيسية', 'background: #F4F5FB; padding: 0 0 132px; display: flex; flex-direction: column', M_body, M_script, 2300),
]
for name, title, rs, body, script, h in boards:
    src = page(title, rs, body, script, h)
    open(f'{ROOT}/project/{name}.dc.html', 'w').write(src.replace('__H__', f'min-height: {h}px').replace('__PH__', str(h)))
    scr = src.replace('__H__', 'height: 844px').replace('__PH__', '844').replace('– الرئيسية</title>', '– الشاشة الأولى</title>')
    open(f'{ROOT}/project/{name.replace("Home", "Screen")}.dc.html', 'w').write(scr)

p = f'{ROOT}/project/canvas.json'
c = json.load(open(p))
pos = {'KidsWorldHome': (2120, 1720, 'L · Pocket world'), 'KidsShapesHome': (3180, 2300, 'M · Bold shapes')}
for name, (x, h, label) in pos.items():
    c['boards'][f'{name}.dc.html'] = {"x": x, "y": 260, "w": 390, "h": h, "title": f"{label} – home, whole page (kids, light)", "radius": 28, "page": "kids"}
    c['boards'][f'{name.replace("Home", "Screen")}.dc.html'] = {"x": x + 470, "y": 260, "w": 390, "h": 844, "title": f"{label} – first screen with the deck", "radius": 28, "page": "kids"}
    for f in (f'{name}.dc.html', f'{name.replace("Home", "Screen")}.dc.html'):
        if f not in c['order']: c['order'].append(f)
c['notes']['kidsL'] = {"x": 2120, "y": 10, "text": "L · Pocket world", "kind": "title1", "maxW": 860, "page": "kids"}
c['notes']['kidsM'] = {"x": 3180, "y": 10, "text": "M · Bold shapes", "kind": "title1", "maxW": 860, "page": "kids"}
json.dump(c, open(p, 'w'), ensure_ascii=False)
print('ok')
