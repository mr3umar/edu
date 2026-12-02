"""Sailor's design values for the design generators (boards on the canvas), read from the one source: the app's tokens
(packages/tokens/tokens.json: H's colour roles with Sailor's overrides, Sailor's own groups) and core's drawings
(lib/sailorIcons, lib/sailorPlanLayers). Never hard-code a Sailor value in a generator, and never copy one from another
generator or from look H: take it from here (docs/kids-theme.md, "Rules").

`check(html)` refuses a board that breaks Sailor's rules: text under 13px, a colour that isn't a token (or core's
drawings), a shadow that isn't Sailor's (the sticker, the float, the hairline). `write_board(path, html)` checks, then
writes. Usage: `from sailor_tokens import T, S, write_board` (the generator's folder on sys.path)."""
import json, os, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
_tok = json.load(open(os.path.join(ROOT, 'packages/tokens/tokens.json'), encoding='utf-8'))
_sl = _tok['sailor']


def _roles(scheme):
    roles = dict(_tok['color'][scheme]); roles.update(_sl[scheme]); return roles


# Sailor's colour roles by day (H's roles with Sailor's overrides): T['text'], T['card-ring'], T['surface']…
T = _roles('light')
T_NIGHT = _roles('dark')
# Sailor's own: S['world']['sea'], S['pairs']['light']['sea-tint'], S['shadow']['sticker']…
S = _sl
HAIRLINE = f"0 0 0 1px {T['card-ring']}"          # Sailor's hairline (white boxes, chips, round buttons; none by night)
STICKER = _sl['shadow']['sticker']                  # pictures, covers, picture cards
FLOAT = _sl['shadow']['float']                      # what floats (the week card)
SIZES = (28, 20, 17, 15, 13)                        # Sailor's five text sizes; nothing below 13

_core = lambda rel: open(os.path.join(ROOT, 'packages/core/src/lib', rel), encoding='utf-8').read()
_icons = _core('sailorIcons.ts')
STAR_SVG = re.search(r"star: '([^']+)'", _icons).group(1)   # Sailor's star (viewBox 0 0 32 32)


def star(size=16):
    return f'<svg width="{size}" height="{size}" viewBox="0 0 32 32" aria-hidden="true" style="flex: none">{STAR_SVG}</svg>'


_layers = _core('sailorPlanLayers.ts')
# core's nature bands for the plan pictures (lib/sailorPlanLayers NATURES)
NATURES = {k: re.findall(r"'(#[0-9A-Fa-f]{6})'", v) for k, v in re.findall(r"(forest|desert): \{ bands: \[([^\]]+)\]", _layers)}

_HEX = re.compile(r'#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b')
_scene = _core('sailorScene.ts')
SCENE_BIRDS = re.search(r"birds: '(#[0-9A-Fa-f]{6})'", _scene).group(1)   # the drawn scene's birds (day)
_allowed_text = json.dumps(_tok['color']) + json.dumps(_sl) + _icons + _core('sailorPlanLayers.ts') + _core('natureObjects.ts') + _scene
ALLOWED = {h.upper() for h in _HEX.findall(_allowed_text)} | {'#FFFFFF', '#FFF', '#000000', '#000'}
_SHADOWS = {STICKER, FLOAT, _sl['shadow']['sticker-dark'], _sl['shadow']['float-dark']}
# a shadow token may be layered (the float, 2026-11-29): each of its layers counts as Sailor's
_SHADOWS |= {p.strip() for sh in list(_SHADOWS) for p in re.split(r',(?![^(]*\))', sh)}


def check(html, art=()):
    """The rules a board must keep (docs/kids-theme.md, "Rules"); returns the problems found. `art`: colours taken from a
    picture the board traces (a painting's own colours, like core's nature bands), named by the generator."""
    body = re.sub(r'<script[\s\S]*?</script>', '', html)
    body = re.sub(r'src="[^"]*"', '', body)
    problems = []
    for px in re.findall(r'font-size:\s*(\d+(?:\.\d+)?)px', body):
        if float(px) < 13:
            problems.append(f'text {px}px (Sailor: nothing below 13)')
    for h in _HEX.findall(body):
        if h.upper() not in ALLOWED and h.upper() not in {a.upper() for a in art}:
            problems.append(f'colour {h} is not a token')
    for sh in re.findall(r'box-shadow:\s*([^;"]+)', body):
        parts = [p.strip() for p in re.split(r',(?![^(]*\))', sh)]
        for p in parts:
            if p in ('none',) or p in _SHADOWS or re.fullmatch(r'0 0 0 1px (#[0-9A-Fa-f]{6}|var\(--[a-z0-9-]+\))', p):
                continue
            problems.append(f'shadow "{p}" is not Sailor\'s (sticker, float, hairline)')
    for rgba in re.findall(r'rgba\(([^)]*)\)', body):
        nums = [x.strip() for x in rgba.split(',')]
        if nums[:3] != ['255', '255', '255'] and f'rgba({rgba})' not in _allowed_text.replace(' ', '') and f'rgba({rgba.replace(" ", "")})' not in _allowed_text.replace(' ', ''):
            problems.append(f'rgba({rgba}) is not a token (only white washes are free)')
    return sorted(set(problems))


def write_board(path, html, art=()):
    problems = check(html, art)
    if problems:
        raise SystemExit(f'{os.path.basename(path)} breaks Sailor\'s rules (docs/kids-theme.md, "Rules"):\n  - ' + '\n  - '.join(problems))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w', encoding='utf-8').write(html)
    print('wrote', path)
