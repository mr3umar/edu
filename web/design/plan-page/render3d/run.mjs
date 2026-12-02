// node run.mjs <out.png> [query]  — bundles entry.ts, opens it in headless Chromium (software WebGL), saves the canvas.
import { build } from 'esbuild';
import { chromium } from 'playwright';
import fs from 'fs'; import path from 'path'; import url from 'url';
const here = path.dirname(url.fileURLToPath(import.meta.url));
const [out, query = ''] = process.argv.slice(2);
await build({ entryPoints: [path.join(here, 'entry.ts')], bundle: true, outfile: path.join(here, '.build/entry.js'), format: 'iife', logLevel: 'error', nodePaths: [path.resolve(here, '../../../node_modules')] });
fs.writeFileSync(path.join(here, '.build/index.html'), '<!doctype html><body style="margin:0"><script src="entry.js"></script></body>');
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 400, height: 400 } });
page.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); });
page.on('pageerror', (e) => console.log('pageerror:', e.message));
await page.goto('file://' + path.join(here, '.build/index.html') + (query ? '?' + query : ''));
await page.waitForFunction(() => window.__done === true, null, { timeout: 300000 });
const data = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png'));
fs.writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'));
console.log(JSON.stringify({ route: await page.evaluate(() => window.__route), screen: await page.evaluate(() => window.__screen) }));
await browser.close();
