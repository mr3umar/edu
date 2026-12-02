"""I variations: same sticker language as I (flat fills, white sticker edges, soft drops,
the aurora sky, the companion as the hero), different ideas: I2 balloon sky, I3 sea."""
import json, sys
ROOT, CLIPF = sys.argv[1], sys.argv[2]
helpers = open(__file__.replace('gen_ivar.py', 'gen_lm.py')).read().split('# ───────────────────────── L')[0]
sys.argv = ['x', ROOT, CLIPF]
exec(helpers)  # comp, deck, page, icons, CLIP

STAR = '<svg aria-hidden="true" width="{s}" height="{s}" viewBox="0 0 24 24" style="position: absolute; top: {t}px; {side}: {x}px"><path d="M12 1c.8 5.6 5.4 10.2 11 11-5.6.8-10.2 5.4-11 11-.8-5.6-5.4-10.2-11-11C6.6 11.2 11.2 6.6 12 1z" fill="{c}"></path></svg>'
CARD = 'background: #FFFFFF; border-radius: 28px; box-shadow: 0 0 0 1px #E8E9F1'
DROP = 'filter: drop-shadow(0 8px 10px rgba(40,30,90,0.22))'

def nested(i, x, y, s):
    return f'''<svg x="{x}" y="{y}" width="{s}" height="{s}" viewBox="-32 -32 64 64">
      <defs>
        <clipPath id="{i}c"><path d="{CLIP}"></path></clipPath>
        <radialGradient id="{i}t" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="32"><stop offset="0" stop-color="rgb(38,40,52)"></stop><stop offset="1" stop-color="rgb(18,19,26)"></stop></radialGradient>
        <linearGradient id="{i}f" gradientUnits="userSpaceOnUse" x1="-28.8" y1="28.8" x2="28.8" y2="-28.8"><stop offset="0" stop-color="rgb(96,225,210)"></stop><stop offset="1" stop-color="rgb(168,150,255)"></stop></linearGradient>
      </defs>
      <g clip-path="url(#{i}c)">
        <rect x="-32" y="-32" width="64" height="64" fill="url(#{i}t)"></rect>
        <rect x="-15.12" y="-8.4" width="5.28" height="10.56" rx="2.64" fill="url(#{i}f)"></rect>
        <rect x="9.84" y="-8.4" width="5.28" height="10.56" rx="2.64" fill="url(#{i}f)"></rect>
        <path d="M-6 9 Q0 13.5 6 9" fill="none" stroke="url(#{i}f)" stroke-width="2.2" stroke-linecap="round"></path>
        <g opacity="0.6" fill="none" stroke="url(#{i}f)" stroke-linecap="round"><circle cx="12.48" cy="-3.12" r="9.12" stroke-width="1.68"></circle><path d="M18.72 3.6 Q23.04 18.48 32.64 20.88" stroke-width="1.06"></path></g>
      </g>
    </svg>'''

def greet():
    return '''<div style="position: relative; display: flex; align-items: center; justify-content: space-between; gap: 12px">
      <div style="display: flex; flex-direction: column">
        <span style="font-size: 14px; color: #4F5468">مساء الخير</span>
        <span style="font-size: 28px; font-weight: 600">سارة</span>
      </div>
      <button aria-label="الحساب" style="width: 48px; height: 48px; border-radius: 24px; border: 3px solid #FFFFFF; background: #FFD66B; color: #4A3500; font: 600 18px 'Readex Pro', sans-serif; box-shadow: 0 6px 16px -8px rgba(40,30,90,0.35)">س</button>
    </div>'''

def head(t, link=None):
    r = f'<a href="{link[1]}" style="font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 0">{link[0]}</a>' if link else ''
    return f'<div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 4px 0"><h2 style="margin: 0; font-size: 21px; font-weight: 600">{t}</h2>{r}</div>'

def week(title, sub, cell):
    return f'''<div style="{CARD}; padding: 18px; display: flex; flex-direction: column; gap: 14px">
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px">
        <span style="display: flex; flex-direction: column; gap: 2px">
          <span style="font-size: 17px; font-weight: 600">{title}</span>
          <span style="font-size: 13px; color: #555A6E">{sub}</span>
        </span>
        <span style="padding: 6px 12px; border-radius: 999px; background: #DDF5F1; color: #0B5C54; font-size: 13px; font-weight: 600">✓ هدف الأسبوع</span>
      </div>
      <div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; align-items: end">
        <sc-for list="{{{{days}}}}" as="d" hint-placeholder-count="7">
          <span style="display: flex; flex-direction: column; align-items: center; gap: 6px">
            {cell}
            <span style="font-size: 12px; font-weight: 500; color: {{{{d.ink}}}}">{{{{d.label}}}}</span>
          </span>
        </sc-for>
      </div>
    </div>'''

PRACTICE = f'''{head('تماريني')}
    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">
      <button style="border: 0; background: #FFF3D6; border-radius: 28px; padding: 18px 14px; display: flex; flex-direction: column; align-items: flex-start; gap: 16px; font: inherit; color: #4A3500; text-align: start; min-height: 140px">
        <svg aria-hidden="true" width="64" height="54" viewBox="0 0 64 54"><rect x="18" y="4" width="34" height="44" rx="8" fill="#FFFFFF" stroke="#4A3500" stroke-width="2.5" transform="rotate(10 35 26)"></rect><rect x="10" y="6" width="34" height="44" rx="8" fill="#FFD66B" stroke="#4A3500" stroke-width="2.5" transform="rotate(-6 27 28)"></rect><path d="M20 22h14M20 30h9" stroke="#4A3500" stroke-width="2.5" stroke-linecap="round" transform="rotate(-6 27 28)"></path></svg>
        <span style="font-size: 18px; font-weight: 600">بطاقات</span>
      </button>
      <button style="border: 0; background: #E9E4FF; border-radius: 28px; padding: 18px 14px; display: flex; flex-direction: column; align-items: flex-start; gap: 16px; font: inherit; color: #2E1A78; text-align: start; min-height: 140px">
        <svg aria-hidden="true" width="64" height="54" viewBox="0 0 64 54"><path d="M8 10a8 8 0 0 1 8-8h30a8 8 0 0 1 8 8v20a8 8 0 0 1-8 8H26l-10 9v-9a8 8 0 0 1-8-8z" fill="#FFFFFF" stroke="#2E1A78" stroke-width="2.5" stroke-linejoin="round"></path><path d="M26 15a5 5 0 1 1 7 4.6c-1.2.5-2 1.6-2 2.9v.8" stroke="#7C5CF0" stroke-width="3" fill="none" stroke-linecap="round"></path><circle cx="31" cy="29" r="1.9" fill="#7C5CF0"></circle></svg>
        <span style="font-size: 18px; font-weight: 600">اختبار</span>
      </button>
    </div>'''

def pill(text, css):
    return f'<span style="position: absolute; {css}; white-space: nowrap; background: #FFFFFF; padding: 4px 12px; border-radius: 999px; font-size: 13px; font-weight: 600; box-shadow: 0 0 0 1px #E8E9F1">{text}</span>'

DECK = deck('dk', '#F4F5FB', 'border-radius: 26px; border: 3px solid #FFFFFF; background: #FFF3D6; color: #4A3500; box-shadow: 0 6px 12px -8px rgba(120,80,0,0.5)',
            'border-radius: 26px; border: 3px solid #FFFFFF; background: #E9E4FF; color: #2E1A78; box-shadow: 0 6px 12px -8px rgba(60,30,160,0.5)',
            'border-radius: 35px; background: #FFFFFF; box-shadow: 0 0 0 1px #E8E9F1, 0 1px 2px rgba(18,20,28,0.06), 0 16px 34px -12px rgba(40,30,90,0.38)')
ROOTCSS = 'background: #F4F5FB; padding: 0 0 132px; display: flex; flex-direction: column; gap: 14px'

# ═════════════ I2 · Balloon sky ═════════════
cloud = lambda x, y, s: f'<g transform="translate({x} {y}) scale({s})" style="{DROP}"><path d="M0 30 a16 16 0 0 1 14 -22 a20 20 0 0 1 36 2 a14 14 0 0 1 18 20z" fill="#FFFFFF"></path></g>'
balloon = f'''<svg aria-hidden="true" width="362" height="300" viewBox="0 0 362 300" style="display: block">
      {cloud(20, 60, 1.1)}{cloud(270, 30, 0.9)}{cloud(250, 230, 1.3)}{cloud(-10, 220, 0.8)}
      <g style="{DROP}">
        <path d="M181 18 C120 18 102 76 118 118 C130 150 160 170 168 186 L194 186 C202 170 232 150 244 118 C260 76 242 18 181 18z" fill="#FFFFFF"></path>
        <path d="M181 24 C126 24 110 78 124 116 C135 146 162 164 170 180 L192 180 C200 164 227 146 238 116 C252 78 236 24 181 24z" fill="#8E78FF"></path>
        <path d="M181 24 C160 24 150 78 156 116 C160 146 168 164 172 180 L190 180 C194 164 202 146 206 116 C212 78 202 24 181 24z" fill="#FFFFFF"></path>
        <path d="M181 24 C172 24 168 78 170 116 C172 146 176 164 177 180 L185 180 C186 164 190 146 192 116 C194 78 190 24 181 24z" fill="#60E1D2"></path>
        <ellipse cx="150" cy="60" rx="10" ry="18" fill="#FFFFFF" opacity="0.35" transform="rotate(20 150 60)"></ellipse>
      </g>
      <path d="M171 184 L160 226 M191 184 L202 226" stroke="#8A5A2B" stroke-width="2.4" stroke-linecap="round"></path>
      <path d="M181 186 v40" stroke="#8A5A2B" stroke-width="2"></path>
      <g style="{DROP}"><path d="M150 228 h62 l-6 34 a6 6 0 0 1 -6 5 h-38 a6 6 0 0 1 -6 -5z" fill="#FFFFFF"></path><path d="M155 232 h52 l-5 28 a4 4 0 0 1 -4 3 h-34 a4 4 0 0 1 -4 -3z" fill="#E0A464"></path><path d="M156 242 h50 M158 252 h46" stroke="#C4874A" stroke-width="2"></path></g>
    </svg>'''

I2_days_cell = '<svg aria-hidden="true" width="34" height="{{d.h}}" viewBox="0 0 34 {{d.h}}" style="overflow: visible"><path d="{{d.path}}" fill="{{d.fill}}" stroke="#FFFFFF" stroke-width="3" stroke-linejoin="round" style="filter: drop-shadow(0 3px 4px rgba(40,30,90,0.2))"></path><path d="{{d.str}}" stroke="#B5B9C8" stroke-width="1.5" fill="none"></path></svg>'

I2_body = f'''
  <div style="position: relative; overflow: hidden; padding: 20px 16px 10px; background: linear-gradient(180deg, #ECE7FF 0%, #E6F6F4 70%, #F4F5FB 100%)">
    <span aria-hidden="true" style="position: absolute; top: 80px; right: -60px; width: 300px; height: 260px; border-radius: 50%; background: radial-gradient(closest-side, rgba(96,225,210,0.42), rgba(96,225,210,0)); filter: blur(8px)"></span>
    <span aria-hidden="true" style="position: absolute; top: 30px; left: -70px; width: 300px; height: 260px; border-radius: 50%; background: radial-gradient(closest-side, rgba(168,150,255,0.45), rgba(168,150,255,0)); filter: blur(8px)"></span>
    {greet()}
    {STAR.format(s=16, t=120, side='right', x=40, c='#FFFFFF')}{STAR.format(s=12, t=200, side='left', x=60, c='#A896FF')}
    <div style="position: relative; margin: 4px -16px 0">{balloon}</div>
  </div>
  <div style="display: flex; flex-direction: column; gap: 14px; padding: 0 14px">
    {week('بالوناتي هذا الأسبوع', 'تعلّمتِ 4 أيام، وهدفك 3', I2_days_cell)}

    <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 4px 0">
      <h2 style="margin: 0; font-size: 21px; font-weight: 600">خططي</h2>
      <a href="FinalTarget.dc.html" style="height: 44px; padding: 0 16px; border-radius: 22px; background: #FFFFFF; box-shadow: 0 0 0 1px #E8E9F1; font-size: 14px; font-weight: 600; text-decoration: none; display: inline-flex; align-items: center; gap: 6px">{PLUS} خطة جديدة</a>
    </div>
    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">
      <sc-for list="{{{{plans}}}}" as="p" hint-placeholder-count="2">
        <a href="PlanTrailSimple.dc.html" style="text-decoration: none; color: inherit; {CARD}; padding: 16px; display: flex; flex-direction: column; gap: 10px; overflow: hidden">
          <span style="position: relative; height: 150px; border-radius: 20px; background: linear-gradient(180deg, #EEEAFF, #E8F7F4)">
            <svg aria-hidden="true" width="70" height="34" viewBox="0 0 70 34" style="position: absolute; top: 8px; left: calc(50% - 35px); {DROP}"><path d="M2 30 a12 12 0 0 1 10 -16 a15 15 0 0 1 27 1 a11 11 0 0 1 14 15z" fill="#FFFFFF"></path><path d="M44 14 V0" stroke="#12141C" stroke-width="2"></path><path d="M44 1 h12 l-3 4 3 4 h-12z" fill="#7C5CF0"></path></svg>
            <span aria-hidden="true" style="position: absolute; top: 40px; bottom: 12px; left: calc(50% - 1px); border-left: 2px dashed #C9CCDA"></span>
            <svg aria-hidden="true" width="34" height="44" viewBox="0 0 34 44" style="position: absolute; bottom: {{{{p.y}}}}; left: calc(50% - 17px); {DROP}"><path d="M17 2 C5 2 2 12 4 20 C6 27 13 31 15 35 L19 35 C21 31 28 27 30 20 C32 12 29 2 17 2z" fill="{{{{p.fill}}}}" stroke="#FFFFFF" stroke-width="3"></path><rect x="12" y="37" width="10" height="6" rx="2" fill="#E0A464"></rect></svg>
          </span>
          <span style="display: flex; flex-direction: column; gap: 4px">
            <span style="font-size: 17px; font-weight: 600">{{{{p.name}}}}</span>
            <span style="align-self: flex-start; font-size: 12px; font-weight: 600; color: {{{{p.chipInk}}}}; background: {{{{p.chipBg}}}}; padding: 3px 10px; border-radius: 999px">{{{{p.status}}}}</span>
            <span style="display: flex; align-items: center; gap: 6px; font-size: 13px; color: #555A6E">{GEM} {{{{p.count}}}}</span>
          </span>
        </a>
      </sc-for>
    </div>

    {head('مكتبتي', ('عرض الكل', 'BookCardB.dc.html'))}
    <div style="position: relative; margin: 0 -14px; padding: 18px 18px 8px; overflow-x: auto">
      <svg aria-hidden="true" width="390" height="30" viewBox="0 0 390 30" preserveAspectRatio="none" style="position: absolute; top: 4px; left: 0; width: 100%"><path d="M0 6 Q195 30 390 6" stroke="#8A8FA3" stroke-width="2" fill="none"></path></svg>
      <div style="display: flex; gap: 14px">
        <sc-for list="{{{{books}}}}" as="b" hint-placeholder-count="4">
          <a href="HPanelBar.dc.html" style="position: relative; flex: 0 0 120px; text-decoration: none; color: inherit; display: flex; flex-direction: column; gap: 10px; padding-top: {{{{b.drop}}}}">
            <span aria-hidden="true" style="position: absolute; top: calc({{{{b.drop}}}} - 10px); left: calc(50% - 5px); width: 10px; height: 20px; border-radius: 3px; background: #FFC93D; z-index: 1; box-shadow: 0 0 0 2px #FFFFFF"></span>
            <span style="aspect-ratio: 3 / 4; border-radius: 18px; border: 4px solid #FFFFFF; background: {{{{b.cover}}}}; color: #FFFFFF; padding: 12px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: flex-end; transform: rotate({{{{b.tilt}}}}deg); transform-origin: top center; box-shadow: 0 12px 22px -12px rgba(30,20,80,0.45)">
              <span style="font-size: 17px; font-weight: 600; line-height: 1.2">{{{{b.title}}}}</span>
            </span>
            <span style="font-size: 13px; color: #555A6E; padding: 0 4px">{{{{b.meta}}}}</span>
          </a>
        </sc-for>
      </div>
    </div>

    {PRACTICE}

    {head('خريطة معرفتي', ('عرض الكل', 'Knowledge.dc.html'))}
    <a href="Knowledge.dc.html" style="position: relative; display: block; height: 280px; border-radius: 28px; overflow: hidden; text-decoration: none; color: inherit; background: linear-gradient(180deg, #EEEAFF 0%, #E8F7F4 100%); box-shadow: 0 0 0 1px #E8E9F1">
      <svg aria-hidden="true" width="362" height="280" viewBox="0 0 362 280" style="position: absolute; inset: 0">
        {cloud(170, 30, 2.4)}{cloud(20, 60, 1.7)}{cloud(110, 180, 1.2)}
        <g transform="translate(290 210)"><path d="M0 30 a16 16 0 0 1 14 -22 a20 20 0 0 1 36 2 a14 14 0 0 1 18 20z" fill="none" stroke="#B5B9C8" stroke-width="2.5" stroke-dasharray="4 5" transform="scale(0.9)"></path></g>
      </svg>
      {pill('الرياضيات · 76', 'top: 100px; right: 54px')}
      {pill('العلوم · 47', 'top: 104px; left: 34px')}
      {pill('الجغرافيا · 13', 'top: 216px; left: 110px')}
      <span style="position: absolute; top: 250px; right: 14px; font-size: 12px; color: #555A6E">لغتي · قريباً</span>
    </a>
  </div>
''' + DECK

I2_script = '''    var learned = [true, true, false, true, true, false, false];
    var cols = ['#8E78FF', '#60E1D2', '#FFC93D', '#FF8FB1', '#8E78FF', '#60E1D2', '#FFC93D'];
    var days = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'].map(function (l, i) {
      var on = learned[i];
      return on
        ? { label: l, h: 52, fill: cols[i], ink: '#12141C', path: 'M17 2 C6 2 2 11 4 18 C6 25 13 29 15 33 L19 33 C21 29 28 25 30 18 C32 11 28 2 17 2z', str: 'M17 34 Q14 42 18 50' }
        : { label: l, h: 52, fill: '#ECEDF3', ink: '#7A7F93', path: 'M17 30 C11 30 9 35 10 39 C11 42 15 44 16 46 L18 46 C19 44 23 42 24 39 C25 35 23 30 17 30z', str: 'M17 46 Q15 49 17 52' };
    });
    var plans = [
      { name: 'العلوم', status: 'نلحق بها؟', chipBg: '#FFEBD1', chipInk: '#8A4100', count: '14 من 46', y: '14px', fill: '#FFC93D' },
      { name: 'الرياضيات', status: 'على المسار', chipBg: '#DDF5F1', chipInk: '#0B5C54', count: '32 من 50', y: '62px', fill: '#8E78FF' }
    ];
    var books = [
      { title: 'الرياضيات', cover: '#5B3DD6', meta: 'صفحة 34', tilt: -4, drop: '8px' },
      { title: 'العلوم', cover: '#0E8C7F', meta: 'صفحة 18', tilt: 3, drop: '16px' },
      { title: 'الجغرافيا', cover: '#3567C4', meta: 'انتهى', tilt: -2, drop: '18px' },
      { title: 'لغتي', cover: '#B0457F', meta: 'لم تبدأ بعد', tilt: 4, drop: '10px' }
    ];
    return { days: days, plans: plans, books: books };'''

# ═════════════ I3 · Sea ═════════════
wave = lambda y, c, a: f'<path d="M0 {y} Q30 {y-10} 60 {y} T120 {y} T180 {y} T240 {y} T300 {y} T360 {y} T420 {y} V400 H0z" fill="{c}" opacity="{a}"></path>'
sea_hero = f'''<svg aria-hidden="true" width="390" height="280" viewBox="0 0 390 280" style="display: block">
      <g style="{DROP}"><circle cx="70" cy="56" r="30" fill="#FFD66B" stroke="#FFFFFF" stroke-width="4"></circle></g>
      <g style="{DROP}"><path d="M300 70 a12 12 0 0 1 10 -16 a15 15 0 0 1 27 1 a11 11 0 0 1 14 15z" fill="#FFFFFF"></path></g>
      {wave(196, '#9FD8F4', 1)}
      <g transform="rotate(-4 195 190)" style="{DROP}">
        <path d="M197 70 L197 170" stroke="#8A5A2B" stroke-width="4" stroke-linecap="round"></path>
        <path d="M201 78 L201 160 L262 160 Q250 120 201 78z" fill="#FFFFFF"></path>
        <path d="M205 88 L205 155 L254 155 Q244 122 205 88z" fill="#8E78FF"></path>
        <path d="M193 84 L193 160 L146 160 Q160 122 193 84z" fill="#FFFFFF"></path>
        <path d="M189 96 L189 155 L152 155 Q164 124 189 96z" fill="#60E1D2"></path>
        <path d="M120 178 H272 L254 214 Q195 226 138 214z" fill="#FFFFFF"></path>
        <path d="M128 182 H264 L249 210 Q195 220 143 210z" fill="#FF8A6B"></path>
        <path d="M134 192 H258" stroke="#FFFFFF" stroke-width="3" opacity="0.7"></path>
      </g>
      {wave(214, '#6FC0EC', 1)}
      <path d="M20 228 q14 -8 28 0 M300 236 q14 -8 28 0 M160 246 q12 -6 24 0" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round"></path>
      {wave(250, '#F4F5FB', 1)}
    </svg>'''

I3_days_cell = '<svg aria-hidden="true" width="38" height="36" viewBox="0 0 38 36"><path d="M19 4 C30 4 36 13 35 22 L28 30 H10 L3 22 C2 13 8 4 19 4z" fill="{{d.fill}}" stroke="{{d.edge}}" stroke-width="3" stroke-linejoin="round"></path><path d="M19 8 V29 M12 10 L15 29 M26 10 L23 29" stroke="{{d.rib}}" stroke-width="1.6" fill="none"></path><circle cx="19" cy="31" r="{{d.pearl}}" fill="#FFFFFF" stroke="#E6E0F5" stroke-width="1"></circle></svg>'

I3_body = f'''
  <div style="position: relative; overflow: hidden; padding: 20px 16px 0; background: linear-gradient(180deg, #ECE7FF 0%, #E3F3FB 60%, #CFEAF8 100%)">
    <span aria-hidden="true" style="position: absolute; top: 30px; left: -70px; width: 300px; height: 240px; border-radius: 50%; background: radial-gradient(closest-side, rgba(168,150,255,0.45), rgba(168,150,255,0)); filter: blur(8px)"></span>
    {greet()}
    <div style="position: relative; margin: 0 -16px">{sea_hero}</div>
  </div>
  <div style="display: flex; flex-direction: column; gap: 14px; padding: 0 14px">
    {week('لآلئي هذا الأسبوع', 'تعلّمتِ 4 أيام، وهدفك 3', I3_days_cell)}

    <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 4px 0">
      <h2 style="margin: 0; font-size: 21px; font-weight: 600">خططي</h2>
      <a href="FinalTarget.dc.html" style="height: 44px; padding: 0 16px; border-radius: 22px; background: #FFFFFF; box-shadow: 0 0 0 1px #E8E9F1; font-size: 14px; font-weight: 600; text-decoration: none; display: inline-flex; align-items: center; gap: 6px">{PLUS} خطة جديدة</a>
    </div>
    <sc-for list="{{{{plans}}}}" as="p" hint-placeholder-count="2">
      <a href="PlanTrailSimple.dc.html" style="text-decoration: none; color: inherit; {CARD}; padding: 14px; display: flex; flex-direction: column; gap: 12px">
        <span style="position: relative; height: 78px; border-radius: 20px; background: #CFEAF8; overflow: hidden">
          <svg aria-hidden="true" width="334" height="78" viewBox="0 0 334 78" preserveAspectRatio="none" style="position: absolute; inset: 0; width: 100%"><path d="M300 44 Q240 18 180 42 T40 40" stroke="#FFFFFF" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round" fill="none"></path><path d="M0 64 Q20 58 40 64 T80 64 T120 64 T160 64 T200 64 T240 64 T280 64 T320 64 T360 64 V78 H0z" fill="#9FD8F4"></path></svg>
          <svg aria-hidden="true" width="40" height="30" viewBox="0 0 40 30" style="position: absolute; top: 10px; right: 6px; {DROP}"><path d="M2 26 h36 v-6 a4 4 0 0 0 -4 -4 h-28 a4 4 0 0 0 -4 4z" fill="#FFFFFF"></path><rect x="8" y="6" width="10" height="10" rx="2" fill="#FF8A6B"></rect><rect x="22" y="2" width="10" height="14" rx="2" fill="#8E78FF"></rect></svg>
          <svg aria-hidden="true" width="70" height="44" viewBox="0 0 70 44" style="position: absolute; top: 8px; left: 4px; {DROP}"><ellipse cx="35" cy="32" rx="33" ry="11" fill="#FFFFFF"></ellipse><ellipse cx="35" cy="30" rx="28" ry="9" fill="#F3DFAE"></ellipse><ellipse cx="33" cy="27" rx="19" ry="7" fill="{{{{p.land}}}}"></ellipse><path d="M42 24 C42 16 43 10 45 6" stroke="#8A5A2B" stroke-width="2.2" fill="none"></path><path d="M45 6 c-6 -3 -11 -1 -12 3 c4 -2 8 -2 12 -3z M45 6 c5 -4 10 -3 11 1 c-4 -1 -8 -1 -11 -1z" fill="#2F9E5B"></path></svg>
          <svg aria-hidden="true" width="34" height="30" viewBox="0 0 34 30" style="position: absolute; top: {{{{p.by}}}}; right: {{{{p.bx}}}}; {DROP}"><path d="M15 2 V20" stroke="#8A5A2B" stroke-width="2"></path><path d="M17 4 V19 H30 Q26 10 17 4z" fill="#8E78FF" stroke="#FFFFFF" stroke-width="2"></path><path d="M2 20 H32 L27 28 H7z" fill="#FF8A6B" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"></path></svg>
        </span>
        <span style="display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 4px">
          <span style="display: flex; flex-direction: column; gap: 4px">
            <span style="font-size: 17px; font-weight: 600">{{{{p.name}}}}</span>
            <span style="display: flex; align-items: center; gap: 6px; font-size: 13px; color: #555A6E">{GEM} {{{{p.count}}}} · {{{{p.left}}}}</span>
          </span>
          <span style="font-size: 12px; font-weight: 600; color: {{{{p.chipInk}}}}; background: {{{{p.chipBg}}}}; padding: 4px 10px; border-radius: 999px">{{{{p.status}}}}</span>
        </span>
      </a>
    </sc-for>

    {head('مكتبتي', ('عرض الكل', 'BookCardB.dc.html'))}
    <div style="position: relative; margin: 0 -14px; padding: 6px 18px 0; overflow: hidden">
      <div style="display: flex; gap: 14px; overflow-x: auto; padding-bottom: 26px">
        <sc-for list="{{{{books}}}}" as="b" hint-placeholder-count="4">
          <a href="HPanelBar.dc.html" style="flex: 0 0 118px; text-decoration: none; color: inherit; display: flex; flex-direction: column; gap: 8px">
            <span style="aspect-ratio: 3 / 4; border-radius: 18px; border: 4px solid #FFFFFF; background: {{{{b.cover}}}}; color: #FFFFFF; padding: 12px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: flex-start; transform: translateY({{{{b.bob}}}}) rotate({{{{b.tilt}}}}deg); box-shadow: 0 12px 22px -12px rgba(30,20,80,0.45)">
              <span style="font-size: 17px; font-weight: 600; line-height: 1.2">{{{{b.title}}}}</span>
            </span>
          </a>
        </sc-for>
      </div>
      <svg aria-hidden="true" width="390" height="70" viewBox="0 0 390 70" preserveAspectRatio="none" style="position: absolute; left: 0; bottom: 0; width: 100%; pointer-events: none"><path d="M0 22 Q24 12 48 22 T96 22 T144 22 T192 22 T240 22 T288 22 T336 22 T384 22 T432 22 V70 H0z" fill="#9FD8F4" opacity="0.85"></path><path d="M30 40 q10 -6 20 0 M200 46 q10 -6 20 0" stroke="#FFFFFF" stroke-width="2.5" fill="none" stroke-linecap="round"></path></svg>
    </div>

    {PRACTICE}

    {head('خريطة معرفتي', ('عرض الكل', 'Knowledge.dc.html'))}
    <a href="Knowledge.dc.html" style="position: relative; display: block; height: 290px; border-radius: 28px; overflow: hidden; text-decoration: none; color: inherit; background: linear-gradient(180deg, #CFEAF8 0%, #A8D8F2 100%); box-shadow: 0 0 0 1px #E8E9F1">
      <svg aria-hidden="true" width="362" height="290" viewBox="0 0 362 290" style="position: absolute; inset: 0">
        <path d="M0 250 Q90 236 181 246 T362 242 V290 H0z" fill="#F3DFAE"></path>
        <g style="{DROP}">
          <path d="M280 248 C278 200 268 160 276 100 M276 170 C296 150 306 126 302 104 M276 196 C252 178 246 152 250 132 M276 132 C262 116 260 98 266 84" stroke="#FFFFFF" stroke-width="20" stroke-linecap="round" fill="none"></path>
          <path d="M280 248 C278 200 268 160 276 100 M276 170 C296 150 306 126 302 104 M276 196 C252 178 246 152 250 132 M276 132 C262 116 260 98 266 84" stroke="#A996FF" stroke-width="13" stroke-linecap="round" fill="none"></path>
          <path d="M70 248 C68 216 74 190 70 164 M70 214 C88 200 94 184 92 170 M70 196 C54 186 50 172 52 160" stroke="#FFFFFF" stroke-width="18" stroke-linecap="round" fill="none"></path>
          <path d="M70 248 C68 216 74 190 70 164 M70 214 C88 200 94 184 92 170 M70 196 C54 186 50 172 52 160" stroke="#3CC9B6" stroke-width="11" stroke-linecap="round" fill="none"></path>
          <path d="M176 248 C176 230 172 220 176 206 M176 230 C188 222 192 214 190 206" stroke="#FFFFFF" stroke-width="16" stroke-linecap="round" fill="none"></path>
          <path d="M176 248 C176 230 172 220 176 206 M176 230 C188 222 192 214 190 206" stroke="#5B8FE8" stroke-width="9" stroke-linecap="round" fill="none"></path>
        </g>
        <ellipse cx="124" cy="250" rx="12" ry="5" fill="none" stroke="#C9A974" stroke-width="2" stroke-dasharray="3 4"></ellipse>
        <g transform="translate(150 80)" style="{DROP}"><path d="M0 10 Q14 -2 28 10 Q14 22 0 10z M28 10 L38 2 V18z" fill="#FFC93D" stroke="#FFFFFF" stroke-width="2.5" stroke-linejoin="round"></path><circle cx="8" cy="8" r="1.8" fill="#12141C"></circle></g>
        <g transform="translate(40 110) scale(0.7)" style="{DROP}"><path d="M38 10 Q24 -2 10 10 Q24 22 38 10z M10 10 L0 2 V18z" fill="#FF8FB1" stroke="#FFFFFF" stroke-width="3" stroke-linejoin="round"></path><circle cx="30" cy="8" r="2.2" fill="#12141C"></circle></g>
        <circle cx="300" cy="60" r="5" fill="none" stroke="#FFFFFF" stroke-width="2"></circle><circle cx="310" cy="40" r="3" fill="none" stroke="#FFFFFF" stroke-width="2"></circle><circle cx="80" cy="60" r="4" fill="none" stroke="#FFFFFF" stroke-width="2"></circle>
      </svg>
      {pill('الرياضيات · 76', 'top: 54px; right: 40px')}
      {pill('العلوم · 47', 'top: 128px; left: 22px')}
      {pill('الجغرافيا · 13', 'top: 166px; left: 136px')}
      <span style="position: absolute; bottom: 12px; left: 94px; font-size: 12px; color: #5A4A2A; font-weight: 500">لغتي · قريباً</span>
    </a>
  </div>
''' + DECK

I3_script = '''    var learned = [true, true, false, true, true, false, false];
    var cols = ['#FFB4A2', '#FFD66B', '#FFB4A2', '#C9BDFF', '#9FE3D8', '#FFD66B', '#C9BDFF'];
    var days = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'].map(function (l, i) {
      var on = learned[i];
      return { label: l, fill: on ? cols[i] : '#F1F2F7', edge: on ? '#FFFFFF' : '#DDE0EA', rib: on ? 'rgba(255,255,255,0.8)' : '#DDE0EA', pearl: on ? 4 : 0, ink: on ? '#12141C' : '#7A7F93' };
    });
    var plans = [
      { name: 'العلوم', status: 'نلحق بها؟', chipBg: '#FFEBD1', chipInk: '#8A4100', count: '14 من 46', left: 'بقي 5 أيام', land: '#7FCF6A', bx: '96px', by: '18px' },
      { name: 'الرياضيات', status: 'على المسار', chipBg: '#DDF5F1', chipInk: '#0B5C54', count: '32 من 50', left: 'بقي 12 يوماً', land: '#4FB477', bx: '182px', by: '20px' }
    ];
    var books = [
      { title: 'الرياضيات', cover: '#5B3DD6', tilt: -4, bob: '0px' },
      { title: 'العلوم', cover: '#0E8C7F', tilt: 3, bob: '8px' },
      { title: 'الجغرافيا', cover: '#3567C4', tilt: -2, bob: '3px' },
      { title: 'لغتي', cover: '#B0457F', tilt: 5, bob: '10px' }
    ];
    return { days: days, plans: plans, books: books };'''

out = [('KidsBalloon', 'I2 · سماء البالون – الرئيسية', I2_body, I2_script, 2200, 'I2 · Balloon sky – the companion rides a balloon; plans rise to a cloud'),
       ('KidsSea', 'I3 · البحر – الرئيسية', I3_body, I3_script, 2180, 'I3 · Sea – the companion sails; plans are a route to an island')]
P = f'{ROOT}/project'
c = json.load(open(f'{P}/canvas.json'))
# I variations go right after I; M moves along
shift = {'KidsShapesHome.dc.html': 2120, 'KidsShapesScreen.dc.html': 2590, 'KidsShapesSoft.dc.html': 3180, 'KidsShapesSky.dc.html': 3650}
for k, x in shift.items(): c['boards'][k]['x'] = x
c['notes']['kidsM']['x'] = 2120
c['notes']['kidsMvar']['x'] = 3180
c['notes']['kidsI'].update(text='I · Companion world + variations', maxW=2000)
for n, (name, title, body, script, h, label) in enumerate(out):
    src = page(title, ROOTCSS, body, script, h).replace('__H__', f'min-height: {h}px').replace('__PH__', str(h))
    open(f'{P}/{name}.dc.html', 'w').write(src)
    c['boards'][f'{name}.dc.html'] = {"x": 940 + n * 470 + 0, "y": 260, "w": 390, "h": h, "title": label, "radius": 28, "page": "kids"}
    if f'{name}.dc.html' not in c['order']: c['order'].append(f'{name}.dc.html')
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
print('ok')
