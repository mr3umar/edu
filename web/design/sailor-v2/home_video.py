"""Sailor v2 · home's top as a video loop (the user, 2026-11-28: try the image-to-video route). The same board as
home_live.py, scene A1 only, with the painting replaced by Kling's animation of home-day-1 (start = end frame,
request 08-home-video): the watermark cropped off, the join crossfaded so it loops, no sound (video/home-loop.mp4).
The video is one layer, so the whole scene moves at the front's scroll rate; the greeting and the rest as before.
Tablet (the user, 2026-11-28: "wide screen for tablet"): a 1024 × 768 landscape board, the scene 420 tall across
the full width (the video at 1024 wide, its top sky cropped so the horizon sits about 60% down), the content below in
a centred 720 column. No sound on either.
Usage: python3 home_video.py <out-dir> <video-url> [tablet]"""
import os, sys
OUT, VIDEO = sys.argv[1], sys.argv[2]
TABLET = len(sys.argv) > 3 and sys.argv[3] == 'tablet'
_here = os.path.dirname(os.path.abspath(__file__))
_s = open(os.path.join(_here, 'home_live.py'), encoding='utf-8').read()
_s = _s[:_s.index('os.makedirs(OUT')]
sys.argv = [sys.argv[0], OUT]
exec(_s)

A = SCENES['A1']
LEFT = round(W / 2 - A['cx'] * S); TOP = round(HZ - A['h'] * S)
VW = round(1536 * S); VH = round(1024 * 736 / 776 * S)      # the video covers the painting minus its cropped bottom


def scene():
    return f'''<div style="position: absolute; inset: 0; overflow: hidden; background: #8FD0EE"><div style="position: absolute; inset: 0; transform: translate3d(0, {{{{ frontY }}}}px, 0)">
        <video src="{VIDEO}" poster="{A['url']}" autoplay muted loop playsinline aria-hidden="true" style="position: absolute; left: {LEFT}px; top: {TOP}px; width: {VW}px; height: {VH}px; object-fit: cover; display: block"></video>
      </div></div>'''


html = board()
start = html.index('<sc-if value="{{ isA1 }}"')
end = html.index('<div style="position: absolute; z-index: 1; top: 0;')
html = html[:start] + scene() + '\n      ' + html[end:]
html = html.replace('<title>Sailor v2 · home, live</title>', '<title>Sailor v2 · home, video loop' + (', tablet' if TABLET else '') + '</title>')
if TABLET:
    TW, TH, TSH = 1024, 768, 420
    vw = TW; vh = round(TW * 736 / 1164); vs = TW / 1536                 # the video's size; the painting's scale
    vtop = round(TSH * 0.6 - A['h'] * vs)                                # the horizon about 60% down the scene
    html = html.replace(f'left: {LEFT}px; top: {TOP}px; width: {VW}px; height: {VH}px', f'left: 0; top: {vtop}px; width: {vw}px; height: {vh}px')
    html = html.replace(f'width: {W}px; height: 844px', f'width: {TW}px; height: {TH}px')
    html = html.replace(f'"$preview":{{"width":{W},"height":844}}', f'"$preview":{{"width":{TW},"height":{TH}}}')
    html = html.replace(f'<div style="position: relative; height: {SH}px; overflow: hidden; background: #BDE7F7">', f'<div style="position: relative; height: {TSH}px; overflow: hidden; background: #BDE7F7">')
    html = html.replace('padding: 14px 16px; display: flex; justify-content: space-between', 'padding: 20px 32px; display: flex; justify-content: space-between')
    a = html.index('</div>', html.index('<button aria-label="الحساب"')) + len('</div>')     # the greeting's end
    a = html.index('</div>', a) + len('</div>')                                                  # the scene's end
    b = html.rindex('<div style="height: 120px"></div>')
    html = html[:a] + '\n    <div style="max-width: 720px; margin: 0 auto; padding-top: 8px">' + html[a:b] + '</div>\n    ' + html[b:]
html = html.replace('"scene":{"editor":"enum","options":["B2","B1","A1","A2"],"default":"B2"},', '')
html = html.replace("const scene = this.props.scene || 'B2';", "const scene = 'A1';")
os.makedirs(OUT, exist_ok=True)
open(os.path.join(OUT, 'SailorV2HomeVideo' + ('Tablet' if TABLET else '') + '.dc.html'), 'w', encoding='utf-8').write(html)
print('wrote SailorV2HomeVideo', LEFT, TOP, VW, VH)
