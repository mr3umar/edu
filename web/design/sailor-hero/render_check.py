"""Render a board here, to look at it before sending it. The only rasteriser in this container is ImageMagick's own
SVG renderer, which paints every gradient black, ignores filters, and strokes every shape in black. So a board is
flattened first: each `url(#id)` fill becomes that gradient's middle colour, filters are dropped, and the root
turns the default stroke off. Colours and shapes then read true; soft edges (blur, shadows) do not exist in the
check, and the real page keeps them.
Usage: python3 render_check.py <name> <out.png>   (names: c_lines, c_bare, b_sailor, b_asis, b_sunk, ribbons)"""
import importlib.util, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))


def load(name):
    spec = importlib.util.spec_from_file_location(name.replace('.', '_'), os.path.join(HERE, name))
    mod = importlib.util.module_from_spec(spec)
    argv, sys.argv = sys.argv, ['gen']
    spec.loader.exec_module(mod)
    sys.argv = argv
    return mod


def mid_colour(defs, gid):
    """A gradient's middle stop, so a flattened shape sits where the gradient's eye lands."""
    block = re.search(rf'<(linear|radial)Gradient id="{re.escape(gid)}".*?</\1Gradient>', defs, re.S)
    if not block:
        return '#888888'
    stops = re.findall(r'stop-color="([^"]+)"', block.group(0))
    return stops[len(stops) // 2] if stops else '#888888'


def flatten(body):
    for gid in set(re.findall(r'fill="url\(#([^)]+)\)"', body)):
        body = body.replace(f'fill="url(#{gid})"', f'fill="{mid_colour(body, gid)}"')
    body = re.sub(r'\s+filter="url\([^)]+\)"', '', body)
    return body


def render(body, path, w, h, scale=2):
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w*scale}" height="{h*scale}" '
           f'stroke="none">{flatten(body)}</svg>')
    tmp = path.replace('.png', '.svg')
    open(tmp, 'w').write(svg)
    subprocess.run(['convert', '-background', 'white', tmp, path], check=True)
    return path


if __name__ == '__main__':
    what, out = sys.argv[1], sys.argv[2]
    r1, r2, rb = load('gen_hero_refs.py'), load('gen_hero_refs2.py'), load('gen_hero_ribbons.py')
    U, H = r2.U, r2.HEIGHT
    bodies = {
        'c_lines': lambda: r2.scene_c2('k', True),
        'c_bare': lambda: r2.scene_c2('k', False),
        'b_asis': lambda: r2.scene_b2(r2.B_WAYS[0][2], 'k'),
        'b_sailor': lambda: r2.scene_b2(r2.B_WAYS[1][2], 'k'),
        'b_sunk': lambda: r2.scene_b2(r2.B_WAYS[1][2], 'k', True),
        'ribbons': lambda: rb.scene(rb.DAY, 'k', True),
        'a_sunset': lambda: r1.scene_a('k'),
    }
    print(render(bodies[what](), out, U, H))
