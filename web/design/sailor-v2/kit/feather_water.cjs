// Fades an island picture's water rim into transparency, so its pale shallows melt into whatever sea is behind it
// (the round-1 islands end in a hard, near-white ring). Only water-like pixels (bright, blue-green, or white foam) fade,
// by their distance from the picture's transparent outside; land, palms, flags and smoke keep their edges.
// Usage: node feather_water.cjs <in.png> <out.png> [band=110]
const { PNG } = require('/workspace/node_modules/pngjs'); const fs = require('fs');
const [src, out, bandArg] = process.argv.slice(2); const BAND = +(bandArg || 110);
const im = PNG.sync.read(fs.readFileSync(src)); const W = im.width, H = im.height, d = im.data;
const INF = 1e9, dist = new Float32Array(W * H).fill(INF);
for (let p = 0; p < W * H; p++) if (d[p * 4 + 3] < 20) dist[p] = 0;
// two-pass chamfer distance from the outside
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = y * W + x; if (!dist[p]) continue; let m = dist[p];
  if (x > 0) m = Math.min(m, dist[p - 1] + 1); if (y > 0) { m = Math.min(m, dist[p - W] + 1); if (x > 0) m = Math.min(m, dist[p - W - 1] + 1.414); if (x < W - 1) m = Math.min(m, dist[p - W + 1] + 1.414); } dist[p] = m; }
for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const p = y * W + x; if (!dist[p]) continue; let m = dist[p];
  if (x < W - 1) m = Math.min(m, dist[p + 1] + 1); if (y < H - 1) { m = Math.min(m, dist[p + W] + 1); if (x < W - 1) m = Math.min(m, dist[p + W + 1] + 1.414); if (x > 0) m = Math.min(m, dist[p + W - 1] + 1.414); } dist[p] = m; }
const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
for (let p = 0; p < W * H; p++) {
  const i = p * 4, r = d[i], g = d[i + 1], b = d[i + 2], a = d[i + 3]; if (!a || dist[p] >= BAND) continue;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  const water = (b >= r + 8 && g >= r) || (mn > 200 && mx - mn < 40);    // blue-green water, or white foam
  if (!water) continue;
  d[i + 3] = Math.round(a * smooth(dist[p] / BAND));
}
fs.writeFileSync(out, PNG.sync.write(im));
