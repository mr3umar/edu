"""The cards that start a practice, in the default look (H): Sailor's idea (a drawing of what you get) in H's own
palette. Boards: 1 what's built today (the small mark on a white card), 2 the drawings on a neutral panel, 3 the
drawings straight on the card; 2 again by night. The drawings echo the Sailor pair (core's lib/sailorPracticeArt):
fanned cards with the question in front and a checked one behind; a question bubble over three answer chips, one
chosen and right. H's rule: one neutral panel, the accent the only colour (design-system.md, Colour roles).
Usage: python3 gen_start_cards.py [canvas root]   (boards into <root>/project when given; always writes preview.html)"""
import sys, os

OUT = os.path.dirname(os.path.abspath(__file__))
L = dict(bg='#F3F4F8', surface='#FFFFFF', s2='#F1F2F6', s3='#ECEEF3', line='#E3E5EC', strong='#D3D6E0',
         text='#12141C', muted='#5B6072', accent='#5B2BD0', tint='#EEEAFF', paper='#FFFFFF', shadow='rgba(18,20,28,0.10)')
D = dict(bg='#0F1012', surface='#1A1B1F', s2='#26282D', s3='#2A2C31', line='#34363C', strong='#3E4046',
         text='#ECEDF0', muted='#A0A3AD', accent='#B7A8FF', tint='#25213A', paper='#2E3036', shadow='rgba(0,0,0,0.45)')

CHECK = '<path d="M{x} {y} l3 3.4 6-7" fill="none" stroke="{c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
QMARK = ('<g transform="translate({x} {y})"><path d="M-6 -5.5 a6 6 0 1 1 8.2 5.6c-1.4.6-2.2 1.9-2.2 3.3v1" fill="none" '
         'stroke="{c}" stroke-width="3" stroke-linecap="round"/><circle cx="0" cy="10" r="2.3" fill="{c}"/></g>')


def art_cards(T):
    """A fan of three: the question in front, a checked one behind it, a bare one at the back."""
    def card(x, y, rot, inner=''):
        return (f'<g transform="translate({x} {y}) rotate({rot})">'
                f'<rect x="-30" y="-38" width="60" height="76" rx="12" fill="{T["shadow"]}" opacity="0.5" transform="translate(1.5 3)"/>'
                f'<rect x="-30" y="-38" width="60" height="76" rx="12" fill="{T["paper"]}" stroke="{T["line"]}" stroke-width="1.5"/>{inner}</g>')
    ruled = f'<path d="M-16 -24 h32 M-16 -16 h22" stroke="{T["s3"] if T is L else T["line"]}" stroke-width="3" stroke-linecap="round"/>'
    return (card(111, 56, 14)
            + card(93, 52, 6, '<g transform="translate(6 -2)">' + CHECK.format(x=-10, y=-1, c=T['accent']).replace('l3 3.4 6-7', 'l4.5 5 9-10.5') + '</g>')
            + card(57, 54, -8, ruled + QMARK.format(x=0, y=8, c=T['accent'])))


def art_quiz(T):
    """A question bubble over three answers, the chosen one right."""
    def chip(y, chosen=False):
        fill, edge = (T['tint'], T['accent']) if chosen else (T['paper'], T['line'])
        mark = (f'<circle cx="34" cy="0" r="7.5" fill="{T["accent"]}"/>' + CHECK.format(x=30.5, y=-0.4, c=T['surface'] if T is L else '#1A1B1F')
                if chosen else f'<circle cx="34" cy="0" r="6.5" fill="none" stroke="{T["strong"]}" stroke-width="2"/>')
        return (f'<g transform="translate(71 {y})"><rect x="-46" y="-11.5" width="92" height="23" rx="11.5" fill="{fill}" '
                f'stroke="{edge}" stroke-width="1.5" stroke-opacity="{0.55 if chosen else 1}"/>{mark}'
                f'<path d="M-36 0 h{52 if chosen else 44}" stroke="{T["strong"] if not chosen else T["accent"]}" stroke-opacity="{1 if not chosen else 0.45}" stroke-width="3.2" stroke-linecap="round"/></g>')
    bubble = (f'<g transform="translate(93 26)"><rect x="-34" y="-17" width="68" height="34" rx="14" fill="{T["paper"]}" stroke="{T["line"]}" stroke-width="1.5"/>'
              f'<path d="M-14 14.5 L-22 26 L-5 14.5z" fill="{T["paper"]}"/>' + QMARK.format(x=0, y=-4, c=T['accent']) + '</g>')
    return bubble + chip(60) + chip(83, True) + chip(106)


VIEWBOX = {'flashcards': '0 0 150 104', 'quiz': '0 0 150 118'}
WORDS = {'flashcards': ('بطاقات جديدة', '٢٠ بطاقة من معلوماتك'), 'quiz': ('اختبار جديد', '١٠ أسئلة من معلوماتك')}


def mark(kind, T):
    """What's built today: the type's line icon on the accent's tint, 48 at radius 15."""
    icon = ('<rect x="4" y="7" width="16" height="12" rx="2.5"/><path d="M7 4h13a2.5 2.5 0 0 1 2.5 2.5v10"/>' if kind == 'flashcards'
            else '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .9-1 1.6v.4"/><circle cx="12" cy="17.2" r="0.9" fill="currentColor" stroke="none"/>')
    return (f'<span style="display: inline-flex; width: 48px; height: 48px; border-radius: 15px; background: {T["tint"]}; color: {T["accent"]}; '
            f'align-items: center; justify-content: center"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
            f'stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{icon}</svg></span>')


def start_card(kind, T, look):
    """look: 'mark' what's built, 'panel' the drawing on a neutral panel, 'bare' the drawing on the card itself."""
    title, line = WORDS[kind]
    art = (art_cards if kind == 'flashcards' else art_quiz)(T)
    if look == 'mark':
        top = f'<span style="padding: 2px 4px 4px">{mark(kind, T)}</span>'
    else:
        box = (f'background: {T["s2"]}; border-radius: 18px; padding: 6px 4px' if look == 'panel' else 'padding: 2px 0 0')
        top = (f'<span style="display: block; height: 96px; {box}"><svg aria-hidden="true" width="100%" height="100%" '
               f'viewBox="{VIEWBOX[kind]}" style="display: block">{art}</svg></span>')
    return (f'<div style="display: flex; flex-direction: column; gap: 8px; padding: 12px 12px 14px; border-radius: 24px; background: {T["surface"]}">'
            f'{top}<span style="padding: 0 4px; font-size: 17px; font-weight: 600; color: {T["text"]}">{title}</span>'
            f'<span style="padding: 0 4px; font-size: 13px; color: {T["muted"]}">{line}</span></div>')


def pair(T, look, note):
    return (f'<span style="display: flex; flex-direction: column; gap: 3px; padding: 0 4px">'
            f'<span style="font-size: 15px; font-weight: 600; color: {T["text"]}">{note[0]}</span>'
            f'<span style="font-size: 12.5px; line-height: 1.5; color: {T["muted"]}">{note[1]}</span></span>'
            f'<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px">'
            f'{start_card("flashcards", T, look)}{start_card("quiz", T, look)}</div>')


def board(title, inner, T, h):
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
</style>
</helmet>
<div dir="rtl" style="width: 390px; height: {h}px; box-sizing: border-box; background: {T["bg"]}; font-family: 'Readex Pro', system-ui, sans-serif; color: {T["text"]}; padding: 20px 16px; display: flex; flex-direction: column; gap: 12px">
  {inner}
</div>
</x-dc>
</body>
</html>
'''


NOTES = {
    'mark': ('١ · اليوم', 'المبني الآن: علامة النوع على بطاقة بيضاء.'),
    'panel': ('٢ · الرسم على لوح رمادي', 'فكرة «البحّار» بلغة H: لوح surface-2 واحد للنوعين، الرسم بالرمادي واللون المميّز وحده للإشارة (صح / ؟).'),
    'bare': ('٣ · الرسم على البطاقة', 'نفس الرسم بلا لوح، على بياض البطاقة.'),
}
B = [('HStartToday.dc.html', 'H · تماريني ١', 'mark', L, 300, '1 · Today: the type mark on a white card'),
     ('HStartPanel.dc.html', 'H · تماريني ٢', 'panel', L, 320, '2 · The drawings on a neutral panel'),
     ('HStartBare.dc.html', 'H · تماريني ٣', 'bare', L, 320, '3 · The drawings on the card itself'),
     ('HStartPanelNight.dc.html', 'H · تماريني ٢ (ليل)', 'panel', D, 320, '2b · The drawings on a neutral panel, by night')]

root = sys.argv[1] if len(sys.argv) > 1 else None
if root:
    P = f'{root}/project'
    os.makedirs(P, exist_ok=True)
    for f, t, look, T, h, _ in B:
        open(f'{P}/{f}', 'w').write(board(t, pair(T, look, NOTES[look]), T, h))
    print(f'boards → {P}')

cols = ''.join(f'<div style="background: {T["bg"]}; border-radius: 20px; padding: 18px 14px; width: 390px; box-sizing: border-box; '
               f'display: flex; flex-direction: column; gap: 12px; font-family: \'Readex Pro\', system-ui, sans-serif">{pair(T, look, NOTES[look])}</div>'
               for _, _, look, T, _, _ in B)
open(f'{OUT}/preview.html', 'w').write(
    '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>H · بطاقات بدء التمرين</title>'
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600&display=swap">'
    '<style>body{margin:0;padding:24px;background:#DFE2EA;display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start}</style>'
    f'</head><body>{cols}</body></html>')
print(f'preview → {OUT}/preview.html')
