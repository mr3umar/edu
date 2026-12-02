const { Resvg } = require('@resvg/resvg-js'); const fs = require('fs');
const [,, src, out, w] = process.argv;
const r = new Resvg(fs.readFileSync(src, 'utf8'), { fitTo: { mode: 'width', value: Number(w || 724) }, font: { loadSystemFonts: true } });
fs.writeFileSync(out, r.render().asPng()); console.log('ok');
