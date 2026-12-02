import { build } from 'esbuild'; import { chromium } from 'playwright'; import path from 'path'; import url from 'url'; import fs from 'fs';
const here = path.dirname(url.fileURLToPath(import.meta.url));
await build({ entryPoints: [path.join(here, 'entry.ts')], bundle: true, outfile: path.join(here, '.build/entry.js'), format: 'iife', logLevel: 'error' });
fs.writeFileSync(path.join(here, '.build/index.html'), '<!doctype html><body style="margin:0"><script src="entry.js"></script></body>');
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); p.on('console', (m) => console.log('c:', m.type(), m.text().slice(0, 200))); p.on('pageerror', (e) => console.log('err', e.message));
await p.goto('file://' + path.join(here, '.build/index.html') + '?w=390&h=1300');
for (let i = 0; i < 12; i++) { await new Promise((r) => setTimeout(r, 5000)); console.log(i, JSON.stringify(await p.evaluate(() => window.__st && window.__st()))); }
await b.close();
