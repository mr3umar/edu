"""Sailor · the deck (A recoloured, B porthole + logbook + spyglass, C = B with captions) and a first themed icon sheet.
Themed icons follow the kit rules: flat, 2-3 tones, light from the top-left, no outlines. System icons stay plain line icons.
Usage: python3 gen_deck_icons.py <canvas root>  (reads the deck's companion from project/SailorHome.dc.html)"""
import json, sys, re
ROOT = sys.argv[1]; P = f'{ROOT}/project'
home = open(f'{P}/SailorHome.dc.html').read()
i = home.find('<button aria-label="تحدّث مع رفيقك"'); j = home.find('</button>', i) + 9
COMPANION = home[i:j]
ids = sorted(set(re.findall(r'id="([^"]+)"', COMPANION)))
def companion(tag):
    s = COMPANION
    for k in ids: s = s.replace(f'id="{k}"', f'id="{k}{tag}"').replace(f'url(#{k})', f'url(#{k}{tag})').replace(f'href="#{k}"', f'href="#{k}{tag}"')
    return s

# kit palette
C = dict(sand='#F4D58D', sandHi='#FBE7B5', sandSh='#E2B96B', wood='#C98F55', woodSh='#A06D3C', woodHi='#E0AC70', rope='#6B4A2B',
         grass='#7ACB5A', grassSh='#5DB048', grassHi='#9DDB78', water='#5CC3EE', waterHi='#B5E8FA', sea='#2E9BDA', sea2='#2589C7',
         coral='#F07A5A', coralSh='#C95C42', sun='#FFC93D', wall='#FFF3DC', violet='#8E78FF', gem='#7C5CF0', rock='#A7B0BC')

def svg(body, size=32):
    return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 32 32">{body}</svg>'

I = {}
I['logbook'] = (f'<rect x="9" y="6" width="18" height="23" rx="3" fill="{C["sandHi"]}"></rect>'
                f'<rect x="5" y="4" width="19" height="23" rx="3" fill="{C["wood"]}"></rect>'
                f'<path d="M8 4 H21 a3 3 0 0 1 3 3 V9 H5 V7 a3 3 0 0 1 3 -3z" fill="{C["woodHi"]}"></path>'
                f'<rect x="5" y="4" width="5" height="23" rx="2.5" fill="{C["woodSh"]}"></rect>'
                f'<path d="M17 11 l1.4 3.6 3.6 1.4 -3.6 1.4 -1.4 3.6 -1.4 -3.6 -3.6 -1.4 3.6 -1.4z" fill="{C["sandHi"]}"></path>'
                f'<path d="M18 25 v6 l2 -1.6 2 1.6 v-6z" fill="{C["coral"]}"></path>')
I['spyglass'] = (f'<g transform="rotate(-38 16 16)">'
                 f'<rect x="2" y="13.5" width="9" height="5" rx="2" fill="{C["woodSh"]}"></rect>'
                 f'<rect x="10" y="12" width="9" height="8" rx="1.5" fill="{C["sandSh"]}"></rect>'
                 f'<rect x="10" y="12" width="9" height="2.6" rx="1.2" fill="{C["sand"]}"></rect>'
                 f'<rect x="18" y="9.5" width="11" height="13" rx="2" fill="{C["sun"]}"></rect>'
                 f'<rect x="18" y="9.5" width="11" height="3.6" rx="1.8" fill="{C["sandHi"]}"></rect>'
                 f'<rect x="20" y="9.5" width="2.4" height="13" fill="{C["woodSh"]}"></rect>'
                 f'<ellipse cx="29" cy="16" rx="2.4" ry="6.5" fill="{C["water"]}"></ellipse>'
                 f'<ellipse cx="29" cy="13.6" rx="1.2" ry="2.6" fill="{C["waterHi"]}"></ellipse></g>')
I['plans'] = (f'<path d="M1 30 Q16 17 31 30z" fill="{C["grass"]}"></path><path d="M1 30 Q9 22 16 21 Q9 25 7 30z" fill="{C["grassHi"]}"></path>'
              f'<path d="M15 5 H27 L24 9.5 L27 14 H15z" fill="{C["violet"]}"></path><path d="M15 5 H27 L25.6 7 H15z" fill="#B3A4FF"></path>'
              f'<rect x="13" y="4" width="2.6" height="20" rx="1.3" fill="{C["rope"]}"></rect><circle cx="14.3" cy="4" r="2" fill="{C["sun"]}"></circle>')
I['library'] = (f'<rect x="4" y="8" width="7" height="21" rx="2" fill="{C["water"]}"></rect><rect x="4" y="8" width="7" height="4" rx="2" fill="{C["waterHi"]}"></rect>'
                f'<rect x="12" y="5" width="7" height="24" rx="2" fill="{C["coral"]}"></rect><rect x="12" y="5" width="7" height="4" rx="2" fill="#F59A80"></rect>'
                f'<rect x="12" y="20" width="7" height="2.4" fill="{C["coralSh"]}"></rect><rect x="4" y="22" width="7" height="2.4" fill="{C["sea"]}"></rect>'
                f'<g transform="rotate(14 23 29)"><rect x="20" y="9" width="7" height="20" rx="2" fill="{C["sun"]}"></rect><rect x="20" y="9" width="7" height="4" rx="2" fill="#FFE07A"></rect>'
                f'<rect x="20" y="22" width="7" height="2.4" fill="{C["sandSh"]}"></rect></g>')
I['practice'] = (f'<g transform="rotate(-14 12 18)"><rect x="4" y="7" width="15" height="21" rx="3" fill="{C["water"]}"></rect><rect x="4" y="7" width="15" height="5" rx="2.5" fill="{C["waterHi"]}"></rect></g>'
                 f'<g transform="rotate(10 20 18)"><rect x="12" y="5" width="15" height="21" rx="3" fill="{C["wall"]}"></rect><rect x="12" y="5" width="15" height="21" rx="3" fill="none"></rect>'
                 f'<path d="M19.5 10.5 l1.6 3.3 3.6 .5 -2.6 2.5 .6 3.6 -3.2 -1.7 -3.2 1.7 .6 -3.6 -2.6 -2.5 3.6 -.5z" fill="{C["sun"]}"></path></g>')
I['quiz'] = (f'<rect x="3" y="5" width="22" height="8" rx="4" fill="{C["waterHi"]}"></rect>'
             f'<rect x="7" y="15" width="22" height="9" rx="4.5" fill="{C["grass"]}"></rect><rect x="7" y="15" width="22" height="3" rx="1.5" fill="{C["grassHi"]}"></rect>'
             f'<path d="M12 19.6 l2.4 2.3 4.6 -4.6" stroke="#FFFFFF" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"></path>'
             f'<rect x="3" y="26" width="14" height="4" rx="2" fill="{C["waterHi"]}"></rect>')
I['map'] = (f'<path d="M3 7 L11 4 L11 26 L3 29z" fill="{C["sand"]}"></path><path d="M11 4 L21 7 L21 29 L11 26z" fill="{C["sandHi"]}"></path>'
            f'<path d="M21 7 L29 4 L29 26 L21 29z" fill="{C["sandSh"]}"></path>'
            f'<path d="M6 23 Q10 14 16 18 T25 10" stroke="{C["coral"]}" stroke-width="2" fill="none" stroke-linecap="round" stroke-dasharray="0.1 3.6"></path>'
            f'<path d="M23 8 l4 4 M27 8 l-4 4" stroke="{C["coralSh"]}" stroke-width="2.2" stroke-linecap="round"></path>')
I['gem'] = (f'<path d="M9 5h14l6 8-13 15L3 13z" fill="{C["gem"]}"></path><path d="M9 5h7l-4 8H3z" fill="#9A82F5"></path>'
            f'<path d="M3 13h26M12 13l4 15 4-15" stroke="#FFFFFF" stroke-width="1.3" fill="none" opacity="0.55"></path>')
I['star'] = (f'<path d="M16 3 l4 8.2 9 1.3 -6.5 6.4 1.5 9 -8 -4.3 -8 4.3 1.5 -9 -6.5 -6.4 9 -1.3z" fill="{C["sun"]}"></path>'
             f'<path d="M16 3 l0 21.6 -8 4.3 1.5 -9 -6.5 -6.4 9 -1.3z" fill="#FFE07A"></path>')
I['chest'] = (f'<rect x="4" y="14" width="24" height="14" rx="3" fill="{C["wood"]}"></rect><path d="M4 15 Q4 6 16 6 Q28 6 28 15z" fill="{C["woodHi"]}"></path>'
              f'<rect x="4" y="14" width="24" height="3" fill="{C["woodSh"]}"></rect><rect x="9" y="6.5" width="3" height="21.5" fill="{C["rope"]}"></rect><rect x="20" y="6.5" width="3" height="21.5" fill="{C["rope"]}"></rect>'
              f'<rect x="13.5" y="13" width="5" height="6" rx="1.5" fill="{C["sun"]}"></rect>')

TILE = {'logbook': C['wall'], 'spyglass': 'rgba(181,232,250,0.55)', 'plans': 'rgba(142,120,255,0.14)', 'library': 'rgba(240,122,90,0.12)',
        'practice': 'rgba(92,195,238,0.16)', 'quiz': 'rgba(122,203,90,0.16)', 'map': 'rgba(244,213,141,0.4)', 'gem': 'rgba(124,92,240,0.12)',
        'star': 'rgba(255,201,61,0.2)', 'chest': 'rgba(201,143,85,0.16)'}
NAMES = [('logbook', 'ملاحظاتي', 'دفتر السفينة'), ('spyglass', 'ابحث', 'منظار'), ('plans', 'خططي', 'علم على تلّة'),
         ('library', 'مكتبتي', 'كتب بألوان المواد'), ('practice', 'تماريني · بطاقات', 'بطاقتان'), ('quiz', 'اختبار', 'إجابات'),
         ('map', 'خريطة معرفتي', 'خريطة ودرب'), ('gem', 'معلومة', 'أيقونة فقط، بلا كلمة'), ('star', 'يوم تعلّم', 'نجمة الأسبوع'),
         ('chest', 'مكافأة', 'صندوق')]

# ── plain system icons (unchanged, ink line icons) ──
def line(d): return f'<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#12141C" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">{d}</svg>'
SYS = [('رجوع', line('<path d="M9 5l7 7-7 7"></path>')), ('إغلاق', line('<path d="M6 6l12 12M18 6L6 18"></path>')),
       ('المزيد ›', line('<path d="M15 6l-6 6 6 6"></path>')), ('الحساب', line('<circle cx="12" cy="8.5" r="3.8"></circle><path d="M4.5 20c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4"></path>')),
       ('الإعدادات', line('<circle cx="12" cy="12" r="3"></circle><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8"></path>')),
       ('خيارات', line('<circle cx="5" cy="12" r="1.2"></circle><circle cx="12" cy="12" r="1.2"></circle><circle cx="19" cy="12" r="1.2"></circle>'))]

# ── the deck ──
NOTEPAD = '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"></path><path d="M14 3v5h5"></path><path d="M8.5 13h7M8.5 17h4.5"></path></svg>'
LENS = '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6"></circle><path d="M15 15l5 5"></path></svg>'

def tile(label, bg, ink, icon, size=50):
    return (f'<button aria-label="{label}" style="width: {size}px; height: {size}px; border: 3px solid #FFFFFF; padding: 0; display: flex; align-items: center; justify-content: center; '
            f'border-radius: {size // 2 + 1}px; background: {bg}; color: {ink}; box-shadow: 0 6px 12px -8px rgba(30,60,90,0.45)">{icon}</button>')

def porthole(tag):
    rivets = ''.join(f'<circle cx="{40 + 34.5 * __import__("math").cos(a * 0.7854):.1f}" cy="{40 + 34.5 * __import__("math").sin(a * 0.7854):.1f}" r="1.8" fill="{C["sun"]}"></circle>' for a in range(8))
    ring = (f'<svg aria-hidden="true" width="80" height="80" viewBox="0 0 80 80" style="position: absolute; inset: 0">'
            f'<circle cx="40" cy="40" r="38" fill="{C["wood"]}"></circle><path d="M2 40 A38 38 0 0 1 40 2 V8 A32 32 0 0 0 8 40z" fill="{C["woodHi"]}"></path>'
            f'<circle cx="40" cy="40" r="32.5" fill="{C["woodSh"]}"></circle>{rivets}</svg>')
    return (f'<span style="position: relative; width: 80px; height: 80px; display: inline-flex; align-items: center; justify-content: center; margin-top: -14px; '
            f'filter: drop-shadow(0 8px 10px rgba(30,60,90,0.28))">{ring}<span style="position: relative; display: inline-flex">{companion(tag)}</span></span>')

def cap(icon_html, text):
    return f'<span style="display: flex; flex-direction: column; align-items: center; gap: 3px">{icon_html}<span style="font-size: 11px; font-weight: 600; color: #3B3F52">{text}</span></span>'

def deck(v):
    pill = 'position: absolute; left: 50%; transform: translateX(-50%); bottom: 16px; box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; background: #FFFFFF; '
    if v == 'A':
        notes = tile('ملاحظاتي', C['sandHi'], C['rope'], NOTEPAD); search = tile('ابحث في كتبي', C['waterHi'], '#0D3346', LENS)
        return (f'<nav aria-label="رفيقك" style="{pill} width: 230px; height: 70px; padding: 0 9px; border-radius: 35px; '
                f'box-shadow: 0 0 0 1.5px {C["waterHi"]}, 0 1px 2px rgba(18,20,28,0.06), 0 16px 34px -12px rgba(30,90,140,0.38)">{notes}{companion("A")}{search}</nav>')
    notes = tile('ملاحظاتي', C['wall'], C['rope'], svg(I['logbook'], 30)); search = tile('ابحث في كتبي', 'rgba(181,232,250,0.55)', '#0D3346', svg(I['spyglass'], 30))
    if v == 'B':
        return (f'<nav aria-label="رفيقك" style="{pill} width: 236px; height: 70px; padding: 0 9px; border-radius: 35px; '
                f'box-shadow: 0 0 0 1.5px {C["waterHi"]}, 0 1px 2px rgba(18,20,28,0.06), 0 16px 34px -12px rgba(30,90,140,0.38)">{notes}{porthole("B")}{search}</nav>')
    return (f'<nav aria-label="رفيقك" style="{pill} width: 252px; height: 86px; padding: 0 12px; border-radius: 34px; '
            f'box-shadow: 0 0 0 1.5px {C["waterHi"]}, 0 1px 2px rgba(18,20,28,0.06), 0 16px 34px -12px rgba(30,90,140,0.38)">'
            f'{cap(notes, "ملاحظاتي")}{porthole("C")}{cap(search, "ابحث")}</nav>')

OPTS = [('A', 'A · إعادة تلوين فقط', 'الشكل نفسه؛ الرمل للملاحظات والمياه الضحلة للبحث، وحافة بلون الماء بدل الرمادي'),
        ('B', 'B · كوّة ودفتر ومنظار', 'الرفيق في كوّة خشبية تعلو الشريط قليلاً؛ دفتر السفينة للملاحظات والمنظار للبحث'),
        ('C', 'C · مثل B مع كلمة تحت كل زر', 'أوضح للصغار: الأيقونة مع اسمها؛ الشريط أطول قليلاً')]

def stage(v):
    return (f'<div style="position: relative; height: 170px; border-radius: 24px; overflow: hidden; background: #F4F5FB; box-shadow: 0 0 0 1px #E8E9F1">'
            f'<div style="position: absolute; inset: 14px 16px auto; height: 120px; border-radius: 22px; background: linear-gradient(180deg, {C["water"]} 0%, {C["sea"]} 100%); opacity: 0.85"></div>'
            f'<span style="position: absolute; left: 0; right: 0; bottom: 0; height: 120px; background: linear-gradient(180deg, #F4F5FB00 0%, #F4F5FBEB 55%, #F4F5FB 100%)"></span>'
            f'{deck(v)}</div>')

def head(t, s): return f'<span style="display: flex; flex-direction: column; gap: 4px; padding: 0 4px"><span style="font-size: 20px; font-weight: 600">{t}</span><span style="font-size: 13px; color: #4F5468">{s}</span></span>'

decks = ''.join(f'<div style="display: flex; flex-direction: column; gap: 8px"><span style="display: flex; flex-direction: column; gap: 2px; padding: 0 4px">'
                f'<span style="font-size: 15px; font-weight: 700">{t}</span><span style="font-size: 12px; color: #4F5468">{n}</span></span>{stage(v)}</div>' for v, t, n in OPTS)

icons = ''.join(f'<span style="display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center">'
                f'<span style="width: 60px; height: 60px; border-radius: 20px; background: {TILE[k]}; display: flex; align-items: center; justify-content: center">{svg(I[k], 36)}</span>'
                f'<span style="font-size: 12px; font-weight: 600">{a}</span><span style="font-size: 11px; color: #6A6F82; line-height: 1.3">{b}</span></span>' for k, a, b in NAMES)

def header_row(k, title):
    return (f'<div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 36px">'
            f'<span style="display: flex; align-items: center; gap: 8px">{svg(I[k], 26)}<span style="font-size: 20px; font-weight: 600">{title}</span></span>'
            f'<span style="font-size: 14px; font-weight: 600; color: #5B3FD9">عرض الكل ›</span></div>')

small = ''.join(f'<span style="display: inline-flex">{svg(I[k], 24)}</span>' for k, _, _ in NAMES)
sysrow = ''.join(f'<span style="display: flex; flex-direction: column; align-items: center; gap: 6px"><span style="width: 44px; height: 44px; border-radius: 22px; background: #FFFFFF; box-shadow: 0 0 0 1px #E8E9F1; display: flex; align-items: center; justify-content: center">{ic}</span>'
                 f'<span style="font-size: 11px; color: #4F5468">{t}</span></span>' for t, ic in SYS)

# ── round 2 (user: deck icons unclear; try other colours for the companion) ──
I['notes'] = (f'<rect x="5" y="4" width="18" height="25" rx="3" fill="#FFFFFF"></rect><rect x="5" y="4" width="5" height="25" rx="2.5" fill="{C["coral"]}"></rect>'
              f'<path d="M13 11h6M13 16h6M13 21h4" stroke="{C["water"]}" stroke-width="2.2" stroke-linecap="round"></path>'
              f'<g transform="rotate(38 24 18)"><rect x="21.5" y="5" width="5" height="17" rx="1.2" fill="{C["sun"]}"></rect><rect x="21.5" y="5" width="2.5" height="17" fill="#FFE07A"></rect>'
              f'<rect x="21.5" y="5" width="5" height="3.2" rx="1.2" fill="{C["coral"]}"></rect><path d="M21.5 22 H26.5 L24 27.5z" fill="{C["woodHi"]}"></path><path d="M23 25.3 H25 L24 27.5z" fill="{C["rope"]}"></path></g>')
I['search'] = (f'<path d="M19.5 19.5 L27 27" stroke="{C["woodSh"]}" stroke-width="5.5" stroke-linecap="round"></path>'
               f'<circle cx="13" cy="13" r="10" fill="{C["sun"]}"></circle><circle cx="13" cy="13" r="7" fill="{C["waterHi"]}"></circle>'
               f'<path d="M8.6 12 a4.6 4.6 0 0 1 4.4 -4.4" stroke="#FFFFFF" stroke-width="2.2" fill="none" stroke-linecap="round"></path>')
TILE['notes'] = C['sandHi']; TILE['search'] = 'rgba(181,232,250,0.55)'
# trimmed (2026-11-15): the deck uses white symbols on coloured buttons, so no notes/search icons here; no icons on section headers
NAMES = [('plans', 'خطة', 'بطاقات الخطط، صفحة الخطط، معالج خطة جديدة، إنهاء خطة'),
         ('library', 'مكتبة', 'المكتبة الفارغة'),
         ('practice', 'بطاقات', 'بطاقة البدء، صفوف التمارين، اختيار النوع'),
         ('quiz', 'اختبار', 'بطاقة البدء، صفوف التمارين، اختيار النوع'),
         ('map', 'خريطة', 'بطاقة «افتح عالمك»'),
         ('gem', 'معلومة', 'كل عدّ للمعلومات؛ أيقونة فقط بلا كلمة'),
         ('star', 'يوم تعلّم', 'بطاقة الأسبوع واحتفال الهدف'),
         ('chest', 'مكافأة', 'الاحتفالات: إنهاء خطة، ملخّص التمرين')]

FACES = [('1 · ليل (اليوم)', 'كما في التطبيق الآن: داكن ووجه بلون الفيروز والبنفسجي', None),
         ('2 · بحر', 'أزرق البحر ووجه أبيض: يشبه العالم ويبقى هادئاً', ('#3AA8E4', C['sea2'], '#FFFFFF', C['sandHi'])),
         ('3 · مرجان', 'دافئ ويلفت النظر؛ لون الأسقف والمراسي', (C['coral'], C['coralSh'], '#FFFFFF', C['wall'])),
         ('4 · بنفسجي', 'لون التطبيق والراية؛ وجه أبيض بلمسة ذهبية', (C['violet'], C['gem'], '#FFFFFF', '#FFE07A')),
         ('5 · شمس', 'ذهبي مشرق ووجه بلون الخشب الداكن', (C['sun'], C['sandSh'], C['rope'], C['woodSh']))]
def comp2(tag, f):
    s = companion(tag)
    if f:
        t0, t1, a, b = f
        s = (s.replace('rgb(38,40,52)', t0).replace('rgb(18,19,26)', t1).replace('rgb(96,225,210)', a).replace('rgb(168,150,255)', b)
              .replace('stop-opacity="0.26"', 'stop-opacity="0.35"').replace('rgb(255,196,128)', '#FFFFFF'))
    return s
def deck2(n, f):
    notes = tile('ملاحظاتي', C['sandHi'], C['rope'], svg(I['notes'], 32)); search = tile('ابحث في كتبي', 'rgba(181,232,250,0.55)', '#0D3346', svg(I['search'], 32))
    return (f'<nav aria-label="رفيقك" style="position: absolute; left: 50%; transform: translateX(-50%); bottom: 14px; box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; '
            f'background: #FFFFFF; width: 252px; height: 88px; padding: 0 14px; border-radius: 34px; box-shadow: 0 0 0 1.5px {C["waterHi"]}, 0 1px 2px rgba(18,20,28,0.06), 0 16px 34px -12px rgba(30,90,140,0.38)">'
            f'{cap(notes, "ملاحظاتي")}{comp2("F" + str(n), f)}{cap(search, "ابحث")}</nav>')
def stage2(n, f):
    return (f'<div style="position: relative; height: 150px; border-radius: 24px; overflow: hidden; background: #F4F5FB; box-shadow: 0 0 0 1px #E8E9F1">'
            f'<div style="position: absolute; inset: 14px 16px auto; height: 100px; border-radius: 22px; background: #FFFFFF; box-shadow: 0 0 0 1px #E8E9F1"></div>'
            f'<span style="position: absolute; left: 0; right: 0; bottom: 0; height: 110px; background: linear-gradient(180deg, #F4F5FB00 0%, #F4F5FBEB 55%, #F4F5FB 100%)"></span>{deck2(n, f)}</div>')
decks = ''.join(f'<div style="display: flex; flex-direction: column; gap: 8px"><span style="display: flex; flex-direction: column; gap: 2px; padding: 0 4px">'
                f'<span style="font-size: 15px; font-weight: 700">{t}</span><span style="font-size: 12px; color: #4F5468">{d}</span></span>{stage2(n, f)}</div>' for n, (t, d, f) in enumerate(FACES))

icons = ''.join(f'<span style="display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center">'
                f'<span style="width: 60px; height: 60px; border-radius: 20px; background: {TILE[k]}; display: flex; align-items: center; justify-content: center">{svg(I[k], 36)}</span>'
                f'<span style="font-size: 12px; font-weight: 600">{a}</span><span style="font-size: 11px; color: #6A6F82; line-height: 1.3">{b}</span></span>' for k, a, b in NAMES)
small = ''.join(f'<span style="display: inline-flex">{svg(I[k], 36)}</span>' for k, _, _ in NAMES)
H = 2060
card = 'background: #FFFFFF; border-radius: 24px; padding: 16px; box-shadow: 0 0 0 1px #E8E9F1'
html = f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>البحّار – الشريط والأيقونات</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;600;700&amp;display=swap">
<style>
body{{margin:0}}
</style>
</helmet>
<div dir="rtl" style="width: 390px; min-height: {H}px; box-sizing: border-box; background: #F4F5FB; font-family: 'Readex Pro', system-ui, sans-serif; color: #12141C; padding: 20px 16px 32px; display: flex; flex-direction: column; gap: 24px">
  {head('الشريط · مقارنة سابقة', 'تقرّر: شمس في الفاتح وقمر في الداكن، وأزرار ملوّنة برمز أبيض (لوحة شمس وقمر). هذه الألوان الخمسة للمقارنة فقط')}
  {decks}
  {head('أيقونات البحّار · أين تُستعمل', 'للاختيار والمكافآت والصفحات الفارغة والاحتفالات فقط. لا على عناوين الأقسام ولا في الشريط ولا أزرار التحكّم. مسطّحة، 2–3 درجات، الضوء من أعلى اليسار، بلا حدود')}
  <div style="{card}; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 12px">{icons}</div>
  <div style="{card}; display: flex; flex-direction: column; gap: 12px">
    <span style="font-size: 13px; color: #4F5468">الأحجام: 36 في البطاقات، 64 فأكثر في الصفحات الفارغة والاحتفالات</span>
    <div style="display: flex; justify-content: space-between; align-items: center">{small}</div>
    <div style="display: flex; justify-content: space-around; align-items: end">{svg(I['chest'], 64)}{svg(I['plans'], 64)}{svg(I['library'], 64)}</div>
  </div>
  {head('أيقونات النظام · كما هي', 'أزرار تحكّم بخطّ داكن، متشابهة في كل مكان: لا تأخذ شكل البحّار')}
  <div style="{card}; display: flex; justify-content: space-between">{sysrow}</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":390,"height":{H}}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
open(f'{P}/SailorDeckIcons.dc.html', 'w').write(html)
c = json.load(open(f'{P}/canvas.json'))
if 'SailorDeckIcons.dc.html' not in c['boards']:
    for k in ('KidsShapesHome', 'KidsShapesScreen', 'KidsShapesSoft', 'KidsShapesSky', 'KidsShapesMosaic'):
        c['boards'][k + '.dc.html']['x'] += 470
    c['notes']['kidsM']['x'] += 470; c['notes']['kidsMvar']['x'] += 470
    c['order'].append('SailorDeckIcons.dc.html')
c['boards']['SailorDeckIcons.dc.html'] = {"x": 9060, "y": 260, "w": 390, "h": H, "title": "Sailor · the deck (clearer icons, companion colour options) and themed icons", "radius": 28, "page": "kids"}
json.dump(c, open(f'{P}/canvas.json', 'w'), ensure_ascii=False)
# a standalone sheet for a quick look
open(f'{ROOT}/../icons_preview.svg', 'w').write(
    '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="200" viewBox="0 0 640 200"><rect width="640" height="200" fill="#FFFFFF"></rect>'
    + ''.join(f'<g transform="translate({10 + n * 63} 20) scale(1.6)">{I[k]}</g><g transform="translate({18 + n * 63} 120)">{I[k]}</g>' for n, (k, _, _) in enumerate(NAMES)) + '</svg>')
print('ok', ids)
