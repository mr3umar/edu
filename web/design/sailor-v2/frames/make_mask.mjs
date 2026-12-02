// The editable areas of home-day-1 for the frame trial (transparent = the model may repaint): the sea below the
// horizon (the boat's hull kept), and the sail. Also writes keep.png: the same areas, feathered, for compositing.
// Design tool. Usage: node design/sailor-v2/frames/make_mask.mjs
import { chromium } from '/workspace/node_modules/playwright/index.mjs';
import fs from 'fs'; import path from 'path'; import url from 'url';
const here = path.dirname(url.fileURLToPath(import.meta.url));
const b = await chromium.launch(); const p = await b.newPage();
const out = await p.evaluate(() => {
  const draw = (feather) => {
    const c = document.createElement('canvas'); c.width = 1536; c.height = 1024; const g = c.getContext('2d');
    // the editable shape, white on transparent
    const shape = document.createElement('canvas'); shape.width = 1536; shape.height = 1024; const s = shape.getContext('2d');
    s.fillStyle = '#fff'; s.fillRect(0, 588, 1536, 436);                     // the sea, from just under the horizon
    s.globalCompositeOperation = 'destination-out';
    s.beginPath(); s.ellipse(670, 634, 88, 32, 0, 0, Math.PI * 2); s.fill();  // keep the hull
    s.fillRect(586, 495, 168, 140);                                         // keep the boat above the water
    s.globalCompositeOperation = 'source-over';
    s.beginPath(); s.moveTo(683, 500); s.lineTo(736, 600); s.lineTo(690, 612); s.lineTo(632, 614); s.closePath(); s.fill(); // the sail
    s.globalCompositeOperation = 'destination-out'; s.fillRect(678, 496, 12, 122); s.globalCompositeOperation = 'source-over'; // keep the mast
    if (feather) { g.filter = `blur(${feather}px)`; }
    g.drawImage(shape, 0, 0);
    return c;
  };
  // mask.png for the API: opaque everywhere except the editable areas (alpha 0 there)
  const m = document.createElement('canvas'); m.width = 1536; m.height = 1024; const mg = m.getContext('2d');
  mg.fillStyle = '#000'; mg.fillRect(0, 0, 1536, 1024); mg.globalCompositeOperation = 'destination-out'; mg.drawImage(draw(0), 0, 0);
  return { mask: m.toDataURL('image/png'), keep: draw(6).toDataURL('image/png') };
});
fs.writeFileSync(path.join(here, 'mask.png'), Buffer.from(out.mask.split(',')[1], 'base64'));
fs.writeFileSync(path.join(here, 'keep.png'), Buffer.from(out.keep.split(',')[1], 'base64'));
await b.close(); console.log('mask.png, keep.png');
