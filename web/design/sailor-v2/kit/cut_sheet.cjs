// Cuts a sheet of pieces drawn on a plain light background (Kling, Gemini… no transparency) into transparent PNGs.
// The piece is everything inside its own ink outline: the background and the baked-in drop shadow are reached by a
// flood fill from the image edge that can't cross ink, so both go. Tone: a little less saturation to match the
// reference's paler cream. Usage: node cut_sheet.cjs <sheet.png> <out-dir> <name1,name2,...> [ink=150] [sat=0.85]
const { PNG } = require('/workspace/node_modules/pngjs'); const fs = require('fs'); const path = require('path');
const [src, out, namesArg, inkArg, satArg] = process.argv.slice(2);
const INK = +(inkArg || 150), SAT = +(satArg || 0.85), PAD = 6;
const im = PNG.sync.read(fs.readFileSync(src)); const W = im.width, H = im.height, d = im.data;
const lum = i => 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
// ink barrier, thickened by 2px so torn edges with thin gaps still hold
let bar = new Uint8Array(W * H);
for (let p = 0; p < W * H; p++) if (lum(p * 4) < INK) bar[p] = 1;
for (let k = 0; k < 2; k++) { const b2 = bar.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const p = y * W + x; if (!bar[p] && (bar[p - 1] || bar[p + 1] || bar[p - W] || bar[p + W])) b2[p] = 1; } bar = b2; }
// flood the outside
const outside = new Uint8Array(W * H); const st = [];
for (let x = 0; x < W; x++) { st.push(x, (H - 1) * W + x); } for (let y = 0; y < H; y++) { st.push(y * W, y * W + W - 1); }
while (st.length) { const p = st.pop(); if (outside[p] || bar[p]) continue; outside[p] = 1; const x = p % W; if (x > 0) st.push(p - 1); if (x < W - 1) st.push(p + 1); if (p >= W) st.push(p - W); if (p < W * (H - 1)) st.push(p + W); }
// pieces = connected regions not outside
const lab = new Int32Array(W * H); const boxes = []; let n = 0;
for (let p0 = 0; p0 < W * H; p0++) { if (outside[p0] || lab[p0]) continue; n++; let x0 = W, y0 = H, x1 = 0, y1 = 0, area = 0; const s = [p0];
  while (s.length) { const p = s.pop(); if (outside[p] || lab[p]) continue; lab[p] = n; area++; const x = p % W, y = (p / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (x > 0) s.push(p - 1); if (x < W - 1) s.push(p + 1); if (y > 0) s.push(p - W); if (y < H - 1) s.push(p + W); }
  boxes.push({ n, x0, y0, x1, y1, area }); }
const big = boxes.filter(b => b.area > W * H * 0.01).sort((a, b) => (Math.round(a.y0 / (H / 4)) - Math.round(b.y0 / (H / 4))) || a.x0 - b.x0);
console.log('regions', boxes.length, 'pieces', big.length, big.map(b => `${b.x1 - b.x0}x${b.y1 - b.y0}@${b.x0},${b.y0} a=${b.area}`).join(' | '));
const names = namesArg.split(','); fs.mkdirSync(out, { recursive: true });
big.forEach((b, k) => {
  // small regions inside the box (a pin's head cut off by its own outline) join the piece
  const keep = new Set([b.n, ...boxes.filter(o => o !== b && o.x0 >= b.x0 - 4 && o.x1 <= b.x1 + 4 && o.y0 >= b.y0 - 4 && o.y1 <= b.y1 + 4).map(o => o.n)]);
  const w = b.x1 - b.x0 + 1 + PAD * 2, h = b.y1 - b.y0 + 1 + PAD * 2; const o = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sx = x + b.x0 - PAD, sy = y + b.y0 - PAD, q = (y * w + x) * 4; if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
    const p = sy * W + sx; let a = 0;
    const i = p * 4, L = lum(i);
    if (keep.has(lab[p])) {
      // the edge band (within 4px of the outside) holds the thickened barrier: keep only its ink, fading out the
      // light background and shadow left between the ink and the flood
      let near = false; for (let r = 1; r <= 6 && !near; r++) for (const dp of [-r, r, -r * W, r * W]) if (outside[p + dp]) { near = true; break; }
      a = near ? Math.max(0, Math.min(255, Math.round((158 - L) / 30 * 255))) : 255;
    }
    for (let ch = 0; ch < 3; ch++) o.data[q + ch] = Math.max(0, Math.min(255, Math.round(L + (d[i + ch] - L) * SAT)));
    o.data[q + 3] = a; }
  // drop specks left on their own (shadow grain outside the ink line)
  const seen = new Uint8Array(w * h);
  for (let p0 = 0; p0 < w * h; p0++) { if (seen[p0] || o.data[p0 * 4 + 3] < 40) continue; const comp = [], s = [p0];
    while (s.length) { const p = s.pop(); if (seen[p] || o.data[p * 4 + 3] < 40) continue; seen[p] = 1; comp.push(p); const x = p % w; if (x > 0) s.push(p - 1); if (x < w - 1) s.push(p + 1); if (p >= w) s.push(p - w); if (p < w * (h - 1)) s.push(p + w); }
    if (comp.length < 400) for (const p of comp) o.data[p * 4 + 3] = 0; }
  for (let p = 0; p < w * h; p++) if (!seen[p] && o.data[p * 4 + 3] < 40) o.data[p * 4 + 3] = 0;
  const f = path.join(out, (names[k] || 'piece-' + k) + '.png'); fs.writeFileSync(f, PNG.sync.write(o)); console.log('wrote', f, w + 'x' + h);
});
