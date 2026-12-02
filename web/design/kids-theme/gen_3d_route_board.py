"""Sailor 3D · route (the user, 2026-11-18): the three new islands on one board, placed in the 2D route's flow —
left, right, left going down the page — with no bridges and no main road. Each island keeps its own scene (from its
own generator, so every rule stays the same), drawn into its own transparent canvas with the SAME camera angle and
scale; the deep sea is the board's background, and each scene's water shows only over its shelf (shallows, lagoon,
foam), fading into that same deep blue, so the three scenes read as one sea. One shared camera moves over all
three (the user, 2026-11-18: swipe to move, pinch to zoom): each island sits at its place in one world and every
scene draws from that same camera, so the islands stay sharp at any zoom; closer in, the gems' names show.
Usage: python3 gen_3d_route_board.py <canvas root>"""
import os, sys, runpy, tempfile, io, contextlib
ROOT = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
THREE_URL = '/_blob/ce78503b87b5e14e4a69b88f8c89366c'
W, TOP, CH, SEA = 834, 112, 1000, '#218CD1'
# (script, its island's middle, side on the route, top on the board)
# (script, where its own origin sits in the shared world (x, z): left, right, left going down)
# The order and places follow the 2D board "Sailor map · zoom in, tablet" (the unfinished-chart one): its four islands'
# centres (px) scaled into the world (0.085 a px): the first island (cove) left, the crescent right, the teardrop left,
# the long island right (the user, 2026-11-18). A right island with a bay faces it to the right edge: drawn mirrored.
ISLANDS = [('gen_3d_island_board.py', (-17.3, -23.4), False),
           ('gen_3d_island_crescent.py', (18.2, 0.0), True),
           ('gen_3d_island_teardrop.py', (-16.6, 21.5), False),
           ('gen_3d_island_long.py', (15.3, 34.6), False)]
H = 1194

def grab(script):
    tmp = tempfile.mkdtemp(); os.makedirs(f'{tmp}/project')
    argv = sys.argv; sys.argv = [script, tmp]
    with contextlib.redirect_stdout(io.StringIO()):
        g = runpy.run_path(f'{here}/{script}')
    sys.argv = argv
    return g['JS'], g['labels']

def rep(s, a, b, all_=False):
    assert a in s, a[:90]
    return s.replace(a, b) if all_ else s.replace(a, b, 1)

classes, blocks = [], []
for n, (script, (wx, wz), mirror) in enumerate(ISLANDS):
    js, labels = grab(script)
    js = rep(js, "class Component extends DCLogic {", f"class Isl{n} {{\n  constructor(root) {{ this.root = root; }}")
    js = rep(js, "componentDidMount()", "start()")
    js = rep(js, "componentWillUnmount()", "stop()")
    js = rep(js, "const host = document.querySelector('.s3d');", "const host = this.root;")
    js = rep(js, "document.querySelectorAll('.d3b')", "this.root.querySelectorAll('.d3b')")
    js = rep(js, "Array.from(document.querySelectorAll('.tl3')), ils = Array.from(document.querySelectorAll('.il3'))", "Array.from(this.root.querySelectorAll('.tl3')), ils = Array.from(this.root.querySelectorAll('.il3'))")
    js = rep(js, "new T.WebGLRenderer({ canvas, antialias: true });", "new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); renderer.setClearColor(0x000000, 0);")
    # no sky, haze or clouds: the board's sea is the background
    js = rep(js, "skyDome.renderOrder = -1; scene.add(skyDome); scene.background = null; scene.fog = new T.Fog(HAZE, 60, 175);", "scene.background = null; scene.fog = null;")
    js = rep(js, "c.scale.set(40 + hash(k, 323) * 30, 18 + hash(k, 324) * 8, 1); scene.add(c); }", "c.scale.set(40 + hash(k, 323) * 30, 18 + hash(k, 324) * 8, 1); }")
    # the water only over the shelf, fading into the deep sea's own colour; solid wherever the floor would show
    # through it at a slant (seen from the camera, the floor behind the water lies nearer the island)
    js = rep(js, "col = mix(col, vec3(0.86, 0.94, 0.97), far * 0.92);", "col = mix(col, vec3(0.86, 0.94, 0.97), far * 0.0);")
    js = rep(js, "gl_FragColor = vec4(col, d > 0.02 ? 0.0 : 1.0);",
             "vec3 rdv = normalize(vW - cameraPosition); vec2 pq = vW.xz + rdv.xz / max(0.05, -rdv.y) * 2.3; float hq = h(vec2(" + ("-pq.x" if mirror else "pq.x") + ", pq.y)); "
             "gl_FragColor = vec4(col, (d > 0.02 ? 0.0 : 1.0) * (1.0 - smoothstep(2.25, 2.39, -max(d, hq))));")
    # the deep sea floor isn't drawn (the board's deep blue shows there)
    js = rep(js, "const land = new T.Mesh(geo, soft({ vertexColors: true }));",
             "const land = new T.Mesh(geo, soft({ vertexColors: true })); land.material.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying float vWy;\\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\\n vWy = (modelMatrix * vec4(transformed, 1.0)).y;'); sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying float vWy;\\nvoid main() {\\n if (vWy < -2.25) discard;'); };")
    # this island's place in the shared world; the shared camera, moved into its own coordinates every frame
    js = rep(js, "camera.position.copy(views.far[0]); controls.target.copy(views.far[1]);", f"this.W = [{wx}, {wz}]; controls.enabled = false; controls.minDistance = 0; controls.maxDistance = 1e4;")
    js = rep(js, "      controls.update();\n      const d = camera.position.distanceTo(controls.target);",
             "      if (this.view) { const v = this.view(); controls.target.set(v.tx - this.W[0], v.ty, v.tz - this.W[1]); camera.position.set(v.cx - this.W[0], v.cy, v.cz - this.W[1]); }\n      controls.update();\n      const d = camera.position.distanceTo(controls.target);")
    # performance (the user, 2026-11-18): an island out of view is frozen (not animated, not drawn) until it comes
    # back into view; its shadows are redrawn only every few frames (only the gems' turning changes them)
    js = rep(js, "      controls.update();\n      const d = camera.position.distanceTo(controls.target);",
             "      controls.update();\n      const d = camera.position.distanceTo(controls.target);\n"
             "      { camera.updateMatrixWorld(); this._pm = this._pm || new T.Matrix4(); this._fr = this._fr || new T.Frustum(); this._bs = this._bs || new T.Sphere(new T.Vector3(1, 1, 0), 25);\n"
             "        this._fr.setFromProjectionMatrix(this._pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));\n"
             "        if (!this._fr.intersectsSphere(this._bs)) { if (!this._off) { this._off = true; renderer.clear(); tls.concat(ils).forEach((el) => { el.style.transform = 'translate(-9999px,0)'; }); } return; }\n"
             "        this._off = false; this._fn = (this._fn || 0) + 1; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = this._fn < 3 || this._fn % 10 === 0; }")
    js = rep(js, "gm.visible = d < 52;", "gm.visible = d < 52 && Math.hypot(controls.target.x, controls.target.z) < 26;   /* zoomed in on this island */")
    js = rep(js, "tls.forEach((el, i) => place(el, topicPos[i].clone().add(new T.Vector3(0, 2.2, 0)), d >= 18));", "tls.forEach((el, i) => place(el, topicPos[i].clone().add(new T.Vector3(0, 2.2, 0)), d >= 18 && d < 135));   /* (no names when zoomed right out: they crowd) */")
    # labels follow the scene's own placement (a mirrored island)
    js = rep(js, "const v = p.clone().project(camera);", "const v = p.clone().applyMatrix4(scene.matrixWorld).project(camera);")
    if mirror:   # a right island with a bay: drawn mirrored, so its bay faces the right edge
        js = rep(js, "const scene = new T.Scene();", "const scene = new T.Scene(); scene.scale.x = -1; scene.updateMatrixWorld();")
        js = rep(js, "sun.position.set(-32, 46, 24);", "sun.position.set(32, 46, 24);   /* (mirrored with the island: the sun from the same side as the others) */")
        js = rep(js, "float d = h(vW.xz);", "float d = h(vec2(-vW.x, vW.z));")
    # a few gulls, close round their island
    js = rep(js, "const gulls = Array.from({ length: 7 }", "const gulls = Array.from({ length: 3 }")
    js = rep(js, "r: 9 + hash(k, 301) * 16", "r: 6 + hash(k, 301) * 9")
    js = js[:js.rindex("  renderVals() {")] + "}\n"
    classes.append(js)
    blocks.append(f'''  <div class="s3d" data-n="{n}" style="position: absolute; left: 0; top: {TOP}px; width: {W}px; height: {H - TOP}px; pointer-events: none">
    <canvas style="width: 100%; height: 100%" aria-hidden="true"></canvas>
    <div style="position: absolute; inset: 0">{labels}</div>
  </div>''')

JS = '\n'.join(classes) + r'''
class Component extends DCLogic {
  componentDidMount() {
    const T = window.THREE, hs = Array.from(document.querySelectorAll('.s3d'));
    // one shared camera, driven by the same controls as the single-island boards (their touch handling is what the
    // design canvas leaves to a board: on its own canvas element): one finger moves, two fingers pinch to zoom and
    // turn to rotate; the tilt stays fixed
    const padc = document.querySelector('.padc'), cam = new T.PerspectiveCamera(38, padc.clientWidth / padc.clientHeight, 0.1, 600);
    const ctl = new T.OrbitControls(cam, padc);
    ctl.target.set(-6, 1, -14); cam.position.set(-6, 1 + 56 * 1.6, -14 + 40 * 1.6);
    const tilt = Math.atan2(40, 56);
    Object.assign(ctl, { enableDamping: true, dampingFactor: 0.08, screenSpacePanning: false, minPolarAngle: tilt, maxPolarAngle: tilt, minDistance: 12, maxDistance: 230, zoomSpeed: 0.9 });
    ctl.touches = { ONE: T.TOUCH.PAN, TWO: T.TOUCH.DOLLY_ROTATE };
    ctl.mouseButtons = { LEFT: T.MOUSE.PAN, MIDDLE: T.MOUSE.DOLLY, RIGHT: T.MOUSE.ROTATE };
    const X0 = -44, X1 = 42, Z0 = -50, Z1 = 52;
    const view = () => ({ tx: ctl.target.x, ty: ctl.target.y, tz: ctl.target.z, cx: cam.position.x, cy: cam.position.y, cz: cam.position.z });
    this.isl = hs.map((h, i) => new [Isl0, Isl1, Isl2, Isl3][i](h));
    this.isl.forEach((i) => { i.view = view; i.start(); });
    // the buttons: zoom in, zoom out, back to north (smooth)
    let zoomTo = null, northTo = false;
    const btn = (sel, f) => { const b = document.querySelector(sel); if (b) b.addEventListener('click', f); };
    btn('.zin', () => { zoomTo = Math.max(ctl.minDistance, (zoomTo ?? cam.position.distanceTo(ctl.target)) / 1.45); });
    btn('.zout', () => { zoomTo = Math.min(ctl.maxDistance, (zoomTo ?? cam.position.distanceTo(ctl.target)) * 1.45); });
    btn('.north', () => { northTo = true; });
    const needle = document.querySelector('.north svg'), off = new T.Vector3();
    const loop = () => { if (this.dead) return; requestAnimationFrame(loop);
      off.copy(cam.position).sub(ctl.target);
      if (zoomTo !== null) { const d = off.length(), nd = d + (zoomTo - d) * 0.18; off.setLength(nd); if (Math.abs(zoomTo - nd) < 0.05) zoomTo = null; }
      if (northTo) { const a = Math.atan2(off.x, off.z), r = Math.hypot(off.x, off.z), na = a * 0.82; off.x = Math.sin(na) * r; off.z = Math.cos(na) * r; if (Math.abs(na) < 0.002) northTo = false; }
      cam.position.copy(ctl.target).add(off);
      ctl.update();
      // keep the view over the islands
      const cx = Math.min(X1, Math.max(X0, ctl.target.x)), cz = Math.min(Z1, Math.max(Z0, ctl.target.z));
      if (cx !== ctl.target.x || cz !== ctl.target.z) { const dx = cx - ctl.target.x, dz = cz - ctl.target.z; ctl.target.x += dx; ctl.target.z += dz; cam.position.x += dx; cam.position.z += dz; }
      if (needle) needle.style.transform = `rotate(${Math.atan2(off.x, off.z)}rad)`; };
    loop();
    this.ctl = ctl;
  }
  componentWillUnmount() { this.dead = true; if (this.ctl) this.ctl.dispose(); (this.isl || []).forEach((i) => i.stop()); }
  renderVals() { return {}; }
}
'''
html = f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>البحّار – مسار الجزر ثلاثية الأبعاد</title>
<script src="./support.js"></script>
<script src="{THREE_URL}"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;600;700&amp;display=swap">
<style>
body{{margin:0}}
.s3d canvas {{ display: block; width: 100%; height: 100%; }}
.mb {{ width: 48px; height: 48px; border: 0; border-radius: 999px; background: #EEF1F6; color: #12141C; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; }}
.mb:active {{ transform: scale(0.95); }}
.mb:focus-visible {{ outline: none; filter: brightness(0.92); }}
@media (hover: hover) {{ .mb:hover {{ background: #E4E8F0; }} }}
</style>
</helmet>
<div dir="rtl" role="img" aria-label="أربع جزر بالأبعاد الثلاثة على مسار المادة: يسار ثم يمين ثم يسار ثم يمين" style="position: relative; width: {W}px; height: {H}px; overflow: hidden; font-family: 'Readex Pro', system-ui, sans-serif; background: {SEA}">
  <div style="position: absolute; top: 0; left: 0; right: 0; height: {TOP}px; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 24px; background: rgba(255,255,255,0.92); z-index: 3">
    <span style="display: flex; flex-direction: column; gap: 2px">
      <span style="font-size: 13px; color: #4F5468">الرياضيات · أربع جزر على المسار</span>
      <span style="font-size: 22px; font-weight: 700; color: #12141C">خريطة المادة</span>
    </span>
    <span style="display: flex; gap: 8px">
      <button type="button" class="mb zin" aria-label="تقريب"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button>
      <button type="button" class="mb zout" aria-label="تبعيد"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 12h14"/></svg></button>
      <button type="button" class="mb north" aria-label="أعد الخريطة إلى الشمال"><svg viewBox="0 0 24 24" width="24" height="24"><path d="M12 3l4.5 9h-9z" fill="#E0533D"/><path d="M12 21l-4.5-9h9z" fill="#9AA3B5"/></svg></button>
    </span>
  </div>
{chr(10).join(blocks)}
  <canvas class="padc" aria-label="اسحب للتنقل بين الجزر، وقرّب أو بعّد بإصبعين، وأدر بإصبعين" style="position: absolute; left: 0; top: {TOP}px; width: {W}px; height: {H - TOP}px; touch-action: none; cursor: grab; z-index: 2"></canvas>
  <div style="position: absolute; inset: 0; pointer-events: none; background: radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 70%, rgba(10,40,70,0.14) 100%)"></div>
  <span class="s3err" style="position: absolute; left: 16px; right: 16px; bottom: 16px; text-align: center; color: #FFFFFF; font-size: 14px"></span>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{W},"height":{H}}}}}'>
{JS}
</script>
</body>
</html>
'''
name = 'Sailor3DRoute.dc.html'
open(f'{ROOT}/project/{name}', 'w').write(html)
print('ok', len(html), H)
