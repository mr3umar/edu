// Paste only the editable areas of a generated frame onto the original (feathered by keep.png), so everything
// else stays pixel-identical. Usage: node design/sailor-v2/frames/composite.mjs <generated.png> <out.png>
import { chromium } from '/workspace/node_modules/playwright/index.mjs';
import fs from 'fs'; import path from 'path'; import url from 'url';
const here = path.dirname(url.fileURLToPath(import.meta.url));
const [gen, out] = process.argv.slice(2);
const d = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const b = await chromium.launch(); const p = await b.newPage();
const res = await p.evaluate(async ([o, g, k]) => {
  const load = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = s; });
  const [io, ig, ik] = await Promise.all([load(o), load(g), load(k)]);
  const c = document.createElement('canvas'); c.width = 1536; c.height = 1024; const x = c.getContext('2d');
  const t = document.createElement('canvas'); t.width = 1536; t.height = 1024; const y = t.getContext('2d');
  y.drawImage(ik, 0, 0); y.globalCompositeOperation = 'source-in'; y.drawImage(ig, 0, 0, 1536, 1024);
  x.drawImage(io, 0, 0); x.drawImage(t, 0, 0);
  return c.toDataURL('image/png');
}, [d(path.resolve(here, '../out/home-day-1.png')), d(gen), d(path.join(here, 'keep.png'))]);
fs.writeFileSync(out, Buffer.from(res.split(',')[1], 'base64')); await b.close(); console.log('wrote', out);
