// Sailor v2 · round 1 art, from OpenAI's image API (design/sailor-v2/brief.md). Design tool, not the app.
// Usage: node design/sailor-v2/gen_images.mjs [only=<name>[,<name>]] [n=2] [ref=<png>]
// The key: OPENAI_API_KEY from the environment, or from /workspace/.env.local (never printed, never written anywhere).
// The model: OPENAI_IMAGE_MODEL (default gpt-image-1). Output: design/sailor-v2/out/<name>-<k>.png + prompts.json.
// With ref=<png>, every piece is made from that picture as a style reference (the images/edits endpoint).
import fs from 'fs'; import path from 'path'; import url from 'url';
const here = path.dirname(url.fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));

function key() {
  if (process.env.OPENAI_API_KEY) return process.env.OPENAI_API_KEY;
  const f = path.resolve(here, '../../.env.local');
  if (fs.existsSync(f)) { const m = fs.readFileSync(f, 'utf8').match(/^OPENAI_API_KEY=(.+)$/m); if (m) return m[1].trim(); }
  throw new Error('No OPENAI_API_KEY (environment or /workspace/.env.local)');
}

const LOOK = `Storybook game art for children aged 6 to 12, hand-painted in soft gouache and watercolour texture, clean readable shapes, gentle edge lighting, detailed but calm. Warm sunlight from the top-left, soft coloured shadows, never black. Palette: sea blues #2E9BDA and #5CC3EE, pale shallows #B5E8FA, warm sand #F4D58D, fresh grass #7ACB5A, coral #F07A5A, sunny yellow #FFC93D, warm wood #C98F55, flag violet #8E78FF. No text, no letters, no numbers, no logos, no people, no characters, no faces, no animals' faces, no UI, no frame, no border, no vignette.`;
const ISLE = `Seen from a fixed three-quarter view from above, about 45 degrees, centred, filling about 80% of the image, on a fully transparent background with nothing around it except its own pale shallows fading out.`;

const PIECES = {
  'home-day': { size: '1536x1024', prompt: `${LOOK} A wide morning seascape for the top of a children's learning app. The sky fills the top 45% (soft sunrise colours, a few small clouds), the horizon at the middle, calm sea below. On the horizon: one larger tropical island with palms and a small striped lighthouse right of centre, two small hazy islands further away. A small wooden sailing boat with a white sail and a violet pennant pointing right, sailing near the centre. The warm sun low in the sky, left of centre but not in the top-left corner, with its sparkling light path on the water. The bottom 30% is calm, gently lit open water with no objects. The top-left and top-right corners stay plain sky.` },
  'home-day-b': { size: '1536x1024', prompt: `${LOOK} A wide, joyful morning seascape for the top of a children's learning app, a little more playful: the sky in the top 45% with puffy clouds and two seagulls far away, the horizon at the middle, a bright turquoise sea. Right of centre a lush island with a waterfall, palms and a sandy beach; a tiny islet with one palm further left; a small wooden sailing boat with a white sail and a violet pennant pointing right, close to the centre. The sun left of centre, not in the corners. The bottom 30% calm water only; the top corners plain sky.` },
  // home's scene as layers, for depth while scrolling (the user, 2026-11-28). Made with ref=<the picked full scene>,
  // so each layer keeps its painting; composed in code (each layer placed and moved on its own).
  'layer-sky': { size: '1536x1024', prompt: `${LOOK} Only the sky of a morning seascape, filling the whole image: soft sunrise colours, a warm sun left of centre at about 40% from the top with a gentle glow, a few soft painted clouds. Below the middle the sky simply carries on into pale haze down to the bottom edge. No sea, no islands, no boat, no horizon line.` },
  'layer-far': { size: '1536x1024', background: 'transparent', prompt: `${LOOK} Only a few distant, hazy, pale blue-green islands sitting on one straight horizontal line at exactly the middle of the image, spread across its width with gaps, softly faded by distance. Everything else fully transparent: no sky, no sea, no boat.` },
  'layer-sea': { size: '1536x1024', background: 'transparent', prompt: `${LOOK} Only the sea of a morning seascape: calm painted water from a straight horizon at exactly the middle of the image down to the bottom edge, darker blue towards the bottom, soft light ripples, the sun's sparkling light path on the water left of centre. The top half fully transparent. No islands, no boat, no sky.` },
  'layer-island': { size: '1536x1024', background: 'transparent', prompt: `${LOOK} Only one tropical island seen from the side at sea level, as on a horizon: a sandy beach, palms, a lush green hill, a small red-and-white striped lighthouse, a little surf at its waterline, filling about 70% of the width. Everything else fully transparent: no sky, no open sea.` },
  'layer-boat': { size: '1024x1024', background: 'transparent', prompt: `${LOOK} Only one small wooden sailing boat seen from the side, sailing to the right, a white sail, a violet pennant pointing right, a little splash at its waterline, centred, filling about 60% of the image. Everything else fully transparent.` },
  // a frame of home-day-1's living sea (made with img=out/home-day-1.png mask=frames/mask.png; composited by
  // frames/composite.mjs so only the sea and the sail change)
  'frame-sea': { size: '1536x1024', prompt: `Keep this picture exactly as it is: the same painting, the same style, colours, light and composition. Repaint only the transparent areas of the mask, as the next moment of a gentle looping animation: the sea is the same calm painted water in the same colours, with its small waves and ripples moved slightly to the right and the sun's sparkles on the water in new places; the white sail is the same sail, very slightly fuller with the breeze. Do not change the boat's hull, mast or flag, the islands, the lighthouse, the sky or the sun.` },
  // the plan page as old papers (the user, 2026-11-28): three concept sketches before any detailed painting
  'sketch-a': { size: '1024x1536', prompt: `Loose concept sketch, pencil and light watercolour wash on paper, for a children's learning game screen in portrait (a phone screen). Not a finished painting: quick, expressive lines, a few colours. No readable text anywhere: draw any writing as short scribbled ink lines. No people, no characters, no faces. A vertical sea chart (old parchment map) fills the screen. Down it runs a dotted ink route. Along the route, five small old paper letters are pinned to the map, one per stop of a learning plan, each with a short list of three tasks drawn as tiny checkboxes and scribbles: the first two papers are open, their tasks ticked in red ink and three small gold stars at the bottom; the third paper is open, glowing softly, with two tasks still unticked; the last two are folded letters sealed with red wax, unopened. At the bottom of the route, a small treasure chest.` },
  'sketch-b': { size: '1024x1536', prompt: `Loose concept sketch, pencil and light watercolour wash on paper, for a children's learning game screen in portrait (a phone screen). Not a finished painting: quick, expressive lines, a few colours. No readable text anywhere: draw any writing as short scribbled ink lines. No people, no characters, no faces. A vertical screen with a soft sea-blue background. A thick sailor's rope winds down the screen like a path. Tied along the rope are five small parchment scrolls, one per stop of a learning plan: the first two are unrolled, showing a short list of three tasks as tiny ink checkboxes ticked in red and three small gold stars; the third is unrolled and highlighted, half its tasks done; the last two are still rolled up and tied with a ribbon. The rope ends at a small treasure chest at the bottom.` },
  'sketch-c': { size: '1024x1536', prompt: `Loose concept sketch, pencil and light watercolour wash on paper, for a children's learning game screen in portrait (a phone screen). Not a finished painting: quick, expressive lines, a few colours. No readable text anywhere: draw any writing as short scribbled ink lines. No people, no characters, no faces. A vertical screen like a captain's logbook spread on a wooden desk. Down the screen, five torn old logbook pages are stuck at slight angles with tape and red wax seals, one per stop of a learning plan, linked by hand-drawn ink arrows. Each page has a small sketched header and a list of three tasks as tiny checkboxes and scribbles: the first two pages have ticks in red ink, a wax seal and three small gold stars; the third page is fresh and highlighted with half its tasks done; the last two pages are blank and faded, waiting. A small compass and a treasure chest sketched at the bottom.` },
  // the plan page's style reference (docs/art-consistency.md): made with ref=out/sketch-a-1.png,out/home-day-1.png
  'ref-plan-a': { size: '1024x1536', refNote: 'Two reference images: the FIRST is a rough sketch that sets the layout and the ideas to keep; the SECOND is a finished painting that sets the palette, the light and the watercolour brushwork to match.', prompt: `Turn the sketch into a finished, detailed illustration for a children's learning game screen in portrait (a phone screen), keeping its layout: an old parchment sea chart filling the screen, a compass rose at the top right, a small sailing ship at the top left, coastlines and pale sea washes around the edges. A dotted ink route runs down the chart. Along it, five old paper notes pinned to the map, one per stop of a learning plan: the first two open, each with a short list of three tasks as small ink checkboxes ticked in red ink and three small gold stars; the third open and softly glowing, two tasks still unticked; the last two are folded envelopes sealed with red wax, unopened. The route ends at a small wooden treasure chest at the bottom. Medium: fine sepia ink lines with soft watercolour washes on warm paper, detailed and carefully finished, the same warm morning light and the same gentle palette as the second image (sea blues, sage green, warm sand, cream paper, red wax, gold stars, a touch of violet). No readable text anywhere: any writing is short scribbled ink lines. No people, no characters, no faces.` },
  'sea': { size: '1024x1536', prompt: `${LOOK} A portrait painting of open sea seen from above at about 45 degrees: deep and mid blues with soft lighter patches, faint painted ripples and a few small sparkles of sunlight. Nothing in it: no islands, no boats, no rocks. Evenly spread so the top and bottom edges join when stacked (tileable vertically).` },
  'isle-tropical': { size: '1024x1024', background: 'transparent', prompt: `${LOOK} ${ISLE} A small tropical island: sandy beach ring, lush green hill, palm trees, a few rocks, turquoise shallows, a small wooden pier on its right side.` },
  'isle-forest': { size: '1024x1024', background: 'transparent', prompt: `${LOOK} ${ISLE} A small island of rounded green forest: pine and round trees, a meadow with flowers, a stream, a pebble shore, a small wooden pier on its right side.` },
  'isle-desert': { size: '1024x1024', background: 'transparent', prompt: `${LOOK} ${ISLE} A small desert island: golden dunes, a little oasis with palms and a blue pool, cacti, sandstone rocks, a small wooden pier on its right side.` },
  'isle-snow': { size: '1024x1024', background: 'transparent', prompt: `${LOOK} ${ISLE} A small snowy island: soft snow fields, a few snowy pines, ice shelves at the edge, a frozen pond, a small wooden pier on its right side.` },
  'isle-volcano': { size: '1024x1024', background: 'transparent', prompt: `${LOOK} ${ISLE} A small friendly volcanic island: a gentle volcano with a soft wisp of steam (not scary), green slopes, dark sand beach, a small wooden pier on its right side.` },
  'isle-finish': { size: '1024x1024', background: 'transparent', prompt: `${LOOK} ${ISLE} The voyage's final island: a sandy hill with a tall wooden flagpole and a big violet flag pointing right, a wooden treasure chest with gold trim on the beach, palms, a small wooden pier on its right side.` },
  'chest': { size: '1024x1024', background: 'transparent', prompt: `${LOOK} Two treasure chests side by side, three-quarter view, centred, on a fully transparent background: on the left a closed wooden chest with gold trim and a lock; on the right the same chest open with a soft golden glow and gold stars inside.` },
  'star': { size: '1024x1024', background: 'transparent', prompt: `${LOOK} One shiny golden reward star for a kids' game, plump and rounded, soft painted highlights, a thin white rim, centred, filling 70% of the image, on a fully transparent background.` },
  'badges': { size: '1536x1024', background: 'transparent', prompt: `${LOOK} Three round reward badges for a kids' learning game in a row, each a painted medallion with a small ribbon, on a fully transparent background: one with a little island and a flag (first stop), one with a golden star (perfect score), one with a ship's wheel (halfway). No text.` },
};

const want = args.only ? args.only.split(',') : Object.keys(PIECES);
const n = +(args.n ?? 2);
const model = process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1';
const outDir = path.join(here, 'out'); fs.mkdirSync(outDir, { recursive: true });
const log = fs.existsSync(path.join(outDir, 'prompts.json')) ? JSON.parse(fs.readFileSync(path.join(outDir, 'prompts.json'), 'utf8')) : {};
const KEY = key();

for (const name of want) {
  const p = PIECES[name]; if (!p) { console.log('unknown piece', name); continue; }
  console.log(`… ${name} (${p.size}${p.background ? ', ' + p.background : ''}) × ${n}`);
  let res;
  if (args.mask) {
    // an edit of one picture, only where the mask is transparent
    const form = new FormData();
    form.append('model', model); form.append('prompt', p.prompt); form.append('size', p.size); form.append('n', String(n));
    form.append('quality', args.quality ?? 'high'); form.append('input_fidelity', 'high');
    form.append('image[]', new Blob([fs.readFileSync(path.resolve(here, args.img))], { type: 'image/png' }), 'scene.png');
    form.append('mask', new Blob([fs.readFileSync(path.resolve(here, args.mask))], { type: 'image/png' }), 'mask.png');
    res = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: `Bearer ${KEY}` }, body: form });
  } else if (args.ref) {
    const form = new FormData();
    form.append('model', model); form.append('prompt', p.refNote ? `${p.refNote} ${p.prompt}` : `Match the painting style of the reference image exactly. ${p.prompt}`);
    form.append('size', p.size); form.append('n', String(n)); form.append('quality', args.quality ?? 'high');
    if (p.background) form.append('background', p.background);
    for (const r of args.ref.split(',')) form.append('image[]', new Blob([fs.readFileSync(path.resolve(here, r))], { type: 'image/png' }), path.basename(r));
    res = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: `Bearer ${KEY}` }, body: form });
  } else {
    res = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST', headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, prompt: p.prompt, size: p.size, n, quality: args.quality ?? 'high', ...(p.background ? { background: p.background } : {}) }),
    });
  }
  const j = await res.json();
  if (!res.ok) { console.log(`  ✗ ${name}: ${j.error?.message ?? res.status}`); continue; }
  j.data.forEach((d, k) => fs.writeFileSync(path.join(outDir, `${name}${args.tag ? '.' + args.tag : ''}-${k + 1}.png`), Buffer.from(d.b64_json, 'base64')));
  log[name + (args.tag ? '.' + args.tag : '')] = { model, size: p.size, background: p.background ?? null, ref: args.ref ?? null, prompt: p.prompt, at: new Date().toISOString() };
  fs.writeFileSync(path.join(outDir, 'prompts.json'), JSON.stringify(log, null, 2));
  console.log(`  ✓ ${name}: ${j.data.length} saved`);
}
