import { useEffect, useRef } from 'react';
import { getMicLevel, getTutorLevel } from '@edu-ai/core/lib/voiceLevel';
import { takeAiBlinkRequest } from '@edu-ai/core/lib/aiBlink';
import { takeThinkingStarted } from '@edu-ai/core/lib/aiThinking';
import type { AiAgentStatus } from '../types/book';
import { CHARACTER, type CharacterBackground, type CharacterFace, type CharacterShape, type Rgb } from '@edu-ai/core/config/aiIcon';
import './AiCharacter.css';

// What it shows: the tutor's status, or offline (no connection to the tutor).
type CharacterStatus = AiAgentStatus | 'offline';
const STATUSES: CharacterStatus[] = ['ready', 'listening', 'thinking', 'speaking', 'paused', 'offline'];

// The icon's size in CSS pixels.
const SIZE = 40;
// Drawn at this many times its size (on top of the screen's pixel ratio), so
// it stays sharp shown larger (the panel collapsed to just the icon).
const SHARPNESS = 1.6;
// How much bigger than drawn the face is shown, so it fills the shape.
const FACE_SCALE = 1.5;
// Where the eyes sit, in units of the icon's radius from its centre (y down).
const EX = 0.26;
const EY = -0.06;

const TAU = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
// Eases `value` towards `target` at `speed`, independent of frame rate.
const approach = (value: number, target: number, speed: number, dt: number) =>
  value + (target - value) * (1 - Math.exp(-speed * dt));
const rgba = (c: Rgb, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

type Weights = Record<CharacterStatus, number>;
type Ink = string | CanvasGradient;

// What the eyes are doing between frames.
type Eyes = {
  blinkAt: number;
  nextGlance: number;
  gx: number; gy: number; tx: number; ty: number;
  // The line being read, while thinking.
  readY: number;
  // Speech heard since the last nod, and when that nod was.
  spoke: boolean;
  nodAt: number;
  // When the next content smile starts (scholar and monocle, while ready).
  smileAt: number;
};
const newEyes = (t: number): Eyes => ({
  blinkAt: t + 1.5 + Math.random() * 2, nextGlance: t + 1, gx: 0, gy: 0, tx: 0, ty: 0,
  readY: 0, spoke: false, nodAt: -9, smileAt: t + 3 + Math.random() * 6,
});

// ── Drawing helpers (coordinates in units of the radius R) ──────────────

const capsule = (ctx: CanvasRenderingContext2D, R: number, x: number, y: number, w: number, h: number) => {
  ctx.beginPath();
  ctx.roundRect((x - w / 2) * R, (y - h / 2) * R, w * R, h * R, Math.min(w, h) * R / 2);
  ctx.fill();
};
// Draws each look at its state's weight, so states fade into each other.
const each = (ctx: CanvasRenderingContext2D, looks: [number, () => void][]) => {
  for (const [weight, draw] of looks) {
    if (weight > 0.01) {
      ctx.globalAlpha = weight;
      draw();
    }
  }
  ctx.globalAlpha = 1;
};
// An eye smiling: an arc, curved up.
const smile = (ctx: CanvasRenderingContext2D, R: number, x: number, y: number, r: number, width: number) => {
  ctx.lineWidth = R * width;
  ctx.beginPath();
  ctx.arc(x * R, y * R, r * R, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();
};
// The mouth: a capsule, taller as the voice rises. Speech mostly sits high in
// the level's range, so the level is curved (squared and a bit): quiet parts
// close it to almost a line, loud ones open it wide, rather than it staying
// half open throughout.
// Shut: barely a line. Fully open: 0.27, as it always was.
const MOUTH_MIN = 0.02;
const MOUTH_RANGE = 0.25;
const MOUTH_CURVE = 2.2;
const mouth = (ctx: CanvasRenderingContext2D, R: number, level: number, y: number, w: number) =>
  capsule(ctx, R, 0, y, w, MOUTH_MIN + MOUTH_RANGE * Math.pow(Math.min(1, Math.max(0, level)), MOUTH_CURVE));
// The play button, alone, while paused (nudged right to look centred).
const play = (ctx: CanvasRenderingContext2D, R: number) => {
  const h = 0.14;
  ctx.beginPath();
  ctx.moveTo(-h * 0.75 * R, -h * R);
  ctx.lineTo(h * 1.1 * R, 0);
  ctx.lineTo(-h * 0.75 * R, h * R);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = R * 0.045;
  ctx.stroke();
  ctx.fill();
};
// Offline, in the face's place: a wifi signal searching, its three bars
// lighting up one after another from the dot outwards, then a pause, dim, and
// again (as a phone looking for a network).
const WIFI_CYCLE_S = 1.8;
const WIFI_Y = 0.2;
const WIFI_RADII = [0.14, 0.26, 0.38];
const WIFI_DIM = 0.22;
const wifi = (ctx: CanvasRenderingContext2D, R: number, t: number, alpha: number) => {
  const p = (t % WIFI_CYCLE_S) / WIFI_CYCLE_S;
  ctx.globalAlpha = alpha * 0.9;
  ctx.beginPath();
  ctx.arc(0, WIFI_Y * R, 0.045 * R, 0, TAU);
  ctx.fill();
  ctx.lineWidth = R * 0.075;
  WIFI_RADII.forEach((r, i) => {
    // Each bar's moment, a little after the one inside it.
    const k = (p - i * 0.2) / 0.35;
    const lit = k > 0 && k < 1 ? Math.sin(Math.PI * k) : 0;
    ctx.globalAlpha = alpha * lerp(WIFI_DIM, 0.95, lit);
    ctx.beginPath();
    ctx.arc(0, WIFI_Y * R, r * R, Math.PI * 1.25, Math.PI * 1.75);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
};

// Connected again (or for the first time), a welcome for a moment: happy,
// smiling eyes and a smile, as it hops (the FINISH bounce), then its usual
// face. How long, and its fade in and out (seconds).
const WELCOME_S = 1.6;
const WELCOME_IN_S = 0.15;
const WELCOME_OUT_S = 0.4;
const welcomeWeight = (since: number) =>
  since < 0 || since > WELCOME_S ? 0 : clamp(Math.min(since / WELCOME_IN_S, (WELCOME_S - since) / WELCOME_OUT_S));
// Going offline and back is paced (see docs/theme.md, "Status changes"):
// hidden while it first connects (opening offline, as the page loads, for this
// long; then the wifi if still offline, else the welcome); later,
// offline only once the connection has been gone this long (a blip doesn't
// flash the wifi); once the wifi shows, it stays at least one search cycle
// before the welcome (seconds).
const FIRST_CONNECT_S = 2;
const OFFLINE_DELAY_S = 1;
const OFFLINE_MIN_S = 1.8;
const REVEAL_S = 0.3;

// One after the other, never two faces at once: the wifi goes first, then the
// welcome comes and goes, then the usual face comes back (seconds).
const WIFI_OUT_S = 0.12;
const FACE_BACK_S = 0.2;
// How much of the wifi and of the usual face show, `since` the welcome began.
const welcomeCover = (since: number): { wifi: number; face: number } => {
  if (since < 0 || since > WIFI_OUT_S + WELCOME_S + FACE_BACK_S) return { wifi: 1, face: 1 };
  return {
    wifi: clamp(1 - since / WIFI_OUT_S),
    face: clamp((since - WIFI_OUT_S - WELCOME_S) / FACE_BACK_S),
  };
};
const welcome = (ctx: CanvasRenderingContext2D, R: number, alpha: number) => {
  ctx.globalAlpha = alpha;
  for (const s of [-1, 1]) smile(ctx, R, s * EX, EY + 0.06, 0.09, 0.07);
  ctx.lineWidth = R * 0.065;
  ctx.beginPath();
  ctx.arc(0, 0.2 * R, 0.13 * R, Math.PI * 0.18, Math.PI * 0.82);
  ctx.stroke();
  ctx.globalAlpha = 1;
};

// ── Eye behaviour ───────────────────────────────────────────────────────

// How open the eyes are (blinking now and then), 0.1 to 1.
function blink(eyes: Eyes, t: number, rare: boolean) {
  const since = t - eyes.blinkAt;
  if (since >= 0.18) eyes.blinkAt = t + (rare ? 6 : 2.6) + Math.random() * 3;
  return since > 0 && since < 0.18 ? Math.max(0.1, Math.abs(since - 0.09) / 0.09) : 1;
}
// Glancing around, by `amount` (0 looks straight ahead).
function glance(eyes: Eyes, t: number, dt: number, amount: number) {
  if (t > eyes.nextGlance) {
    const a = Math.random() * TAU, d = Math.random();
    eyes.tx = Math.cos(a) * d;
    eyes.ty = Math.sin(a) * d * 0.6;
    eyes.nextGlance = t + 1.4 + Math.random() * 2.4;
  }
  eyes.gx = approach(eyes.gx, eyes.tx * amount, 8, dt);
  eyes.gy = approach(eyes.gy, eyes.ty * amount, 8, dt);
}
// Reading: gliding across a line in reading direction, then flicking back
// and down to the next; three lines, then the top again. How far across the
// line the reading is, from -1 (start) to 1 (end), unmirrored.
const READ_LINE_S = 1.5;
function readingAcross(t: number) {
  const p = (t % READ_LINE_S) / READ_LINE_S;
  const ease = (k: number) => k * k * (3 - 2 * k);
  return p < 0.8 ? lerp(-1, 1, ease(p / 0.8)) : lerp(1, -1, ease((p - 0.8) / 0.2));
}
function reading(eyes: Eyes, t: number, dt: number, dir: number): [number, number] {
  const line = Math.floor(t / READ_LINE_S) % 3;
  eyes.readY = approach(eyes.readY, -0.12 + line * 0.06, 14, dt);
  return [readingAcross(t) * 0.09 * dir, eyes.readY];
}
// A small nod when the voice falls quiet after speech, 0 to 1.
function nod(eyes: Eyes, level: number, t: number) {
  if (level > 0.4) eyes.spoke = true;
  if (eyes.spoke && level < 0.12) {
    eyes.spoke = false;
    eyes.nodAt = t;
  }
  const since = t - eyes.nodAt;
  return since < 0.6 ? Math.sin(Math.PI * since / 0.6) : 0;
}
// A content, eyes-closed smile for a moment every few seconds, 0 to 1.
function contentSmile(eyes: Eyes, t: number) {
  const since = t - eyes.smileAt, LEN = 1.3;
  if (since > LEN) eyes.smileAt = t + 6 * (0.6 + Math.random() * 0.8);
  return since > 0 && since < LEN ? clamp(Math.min(since, LEN - since) / 0.22) : 0;
}

// ── Faces ───────────────────────────────────────────────────────────────

type FaceArgs = {
  ctx: CanvasRenderingContext2D; R: number; t: number; dt: number; w: Weights; level: number; eyes: Eyes; dir: number;
  // Paused with the badge showing play (see CHARACTER.badge): the face rests
  // (eyes lowered) instead of drawing its own play sign.
  rest: boolean;
};

// Paused with the badge showing play: eyes lowered, resting.
const resting = (ctx: CanvasRenderingContext2D, R: number, y: number) => {
  for (const s of [-1, 1]) capsule(ctx, R, s * EX, y + 0.03, 0.15, 0.045);
};

// Capsule eyes. Ready: glancing and blinking. Listening: looking at you,
// taller with your voice. Thinking: reading lines, with no mouth.
// Speaking: smiling eyes and a mouth that moves with the voice.
function reader({ ctx, R, t, dt, w, level, eyes, dir, rest }: FaceArgs) {
  glance(eyes, t, dt, w.ready);
  const lid = blink(eyes, t, w.listening > 0.5);
  each(ctx, [
    [w.ready, () => { for (const s of [-1, 1]) capsule(ctx, R, s * EX + eyes.gx * 0.1, EY + eyes.gy * 0.1, 0.13, 0.3 * lid); }],
    [w.listening, () => { for (const s of [-1, 1]) capsule(ctx, R, s * EX, EY, 0.14, (0.3 + 0.16 * level) * lid); }],
    [w.thinking, () => {
      const [rx, ry] = reading(eyes, t, dt, dir);
      for (const s of [-1, 1]) capsule(ctx, R, s * EX + rx, EY + ry + 0.04, 0.13, 0.2);
    }],
    [w.speaking, () => {
      for (const s of [-1, 1]) smile(ctx, R, s * EX, EY - 0.02 - 0.03 * level, 0.11, 0.075);
      mouth(ctx, R, level, 0.33, 0.14);
    }],
    [w.paused, () => (rest ? resting(ctx, R, EY) : play(ctx, R))],
  ]);
}

// The reader in spectacles (or a monocle), calmer: a content smile now and
// then while ready, a nod each time you pause while listening and at the end
// of its own phrases, and a glint sliding across the lenses while it reads.
function scholar(args: FaceArgs, monocle: boolean) {
  const { ctx, R, t, dt, w, level, eyes, dir, rest } = args;
  glance(eyes, t, dt, w.ready);
  const lid = blink(eyes, t, true);
  const nodding = nod(eyes, level, t) * (w.listening + w.speaking);
  const content = contentSmile(eyes, t) * w.ready;
  const ny = 0.06 * nodding;
  const lensR = 0.19, lensY = EY + 0.02 + ny, eyeY = EY + 0.02 + ny;
  const sides = monocle ? [1] : [-1, 1];
  const lens = (x: number) => {
    ctx.beginPath();
    ctx.arc(x * R, lensY * R, lensR * R, 0, TAU);
  };

  // The glasses fade out with the face when paused (half, resting) or offline.
  ctx.globalAlpha = clamp(1 - (rest ? 0.5 : 1) * w.paused - w.offline) * (0.6 + 0.35 * w.listening);
  ctx.lineWidth = R * 0.035;
  for (const s of sides) { lens(s * EX); ctx.stroke(); }
  ctx.beginPath();
  if (monocle) {
    // A fine chain hanging from the lens.
    ctx.lineWidth = R * 0.022;
    ctx.moveTo((EX + 0.13) * R, (lensY + 0.14) * R);
    ctx.quadraticCurveTo((EX + 0.22) * R, (lensY + 0.45) * R, (EX + 0.42) * R, (lensY + 0.5) * R);
  } else {
    ctx.arc(0, lensY * R, 0.08 * R, Math.PI * 1.15, Math.PI * 1.85);
  }
  ctx.stroke();

  // The glint: a light streak sliding across the lenses while thinking.
  const glint = ((t % 2.8) / 2.8) * 1.6 - 0.3;
  if (w.thinking > 0.01 && glint > 0 && glint < 1) {
    ctx.save();
    ctx.globalAlpha = w.thinking * 0.5 * Math.sin(Math.PI * glint);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = R * 0.03;
    for (const s of sides) {
      ctx.save();
      lens(s * EX);
      ctx.clip();
      const gx = s * EX - 0.2 + glint * 0.4;
      ctx.beginPath();
      ctx.moveTo((gx - 0.08) * R, (lensY + 0.18) * R);
      ctx.lineTo((gx + 0.08) * R, (lensY - 0.18) * R);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  each(ctx, [
    [w.ready * (1 - content), () => { for (const s of [-1, 1]) capsule(ctx, R, s * EX + eyes.gx * 0.06, eyeY + eyes.gy * 0.05, 0.11, 0.22 * lid); }],
    [w.ready * content, () => { for (const s of [-1, 1]) smile(ctx, R, s * EX, eyeY + 0.05, 0.085, 0.065); }],
    [w.listening, () => { for (const s of [-1, 1]) capsule(ctx, R, s * EX, eyeY, 0.12, (0.22 + 0.1 * level) * (1 - 0.3 * nodding) * lid); }],
    [w.thinking, () => {
      const [rx, ry] = reading(eyes, t, dt, dir);
      for (const s of [-1, 1]) capsule(ctx, R, s * EX + rx * 0.6, EY + 0.06 + ry * 0.5, 0.11, 0.15);
    }],
    [w.speaking, () => {
      for (const s of [-1, 1]) smile(ctx, R, s * EX, eyeY + 0.06, 0.085, 0.065);
      mouth(ctx, R, level, 0.38 + ny, 0.12);
    }],
    [w.paused, () => (rest ? resting(ctx, R, eyeY) : play(ctx, R))],
  ]);
}

const FACES: Record<CharacterFace, (args: FaceArgs) => void> = {
  reader,
  scholar: args => scholar(args, false),
  monocle: args => scholar(args, true),
};

// ── Backgrounds ─────────────────────────────────────────────────────────

const WARM: Rgb = [255, 196, 128];
// A pale tile's lamp and bounce (see Tile's `light`): the face's violet and teal.
const PALE_LAMP: Rgb = [150, 125, 255];
const PALE_BOUNCE: Rgb = [60, 205, 190];
const DAYLIGHT: Rgb = [214, 226, 255];
const PAGE: Rgb = [235, 238, 250];
const ink = (a: number) => `rgba(18,19,26,${a})`;

// In the light theme the fill is opaque, with a crisp edge: fading out as in
// the dark theme, it would turn a muddy grey on the light panel. Also when the
// panel is collapsed to just the icon, in any theme: alone over the page, a
// fading edge melts into it.
const isLight = () => document.documentElement.dataset.theme === 'light';
// On trial (lib/aiIconWhite): its tile from the app's colours, in either
// theme (each theme's token values), and the face's colours where the usual
// bright pair wouldn't read on it (the light theme's deeper pair on light
// tiles, a light pair on the light theme's solid violet, deep ink on the
// dark theme's).
// `light`: a pale tile, where a warm lamp adds nothing: its lamp and the
// page's bounce drawn in the face's own tints instead (violet from above,
// teal from below), its rim a step darker, so it keeps the dark tile's depth.
type Tile = { centre: string; edge: string; face?: { from: Rgb; to: Rgb }; light?: boolean };
const DEEP: { from: Rgb; to: Rgb } = { from: [13, 148, 136], to: [109, 40, 217] };
const TILES_DARK: Record<string, Tile> = {
  on: { centre: 'rgb(246,247,252)', edge: 'rgb(214,219,233)', face: DEEP, light: true },
  tint: { centre: 'rgb(48,42,74)', edge: 'rgb(37,33,58)' },
  fill: { centre: 'rgb(186,170,250)', edge: 'rgb(168,151,245)', face: { from: [26, 21, 48], to: [44, 30, 92] } },
  surface: { centre: 'rgb(52,54,60)', edge: 'rgb(42,44,49)' },
  live: { centre: 'rgb(36,60,57)', edge: 'rgb(27,45,43)' },
};
const TILES_LIGHT: Record<string, Tile> = {
  on: { centre: 'rgb(246,247,252)', edge: 'rgb(214,219,233)', face: DEEP, light: true },
  tint: { centre: 'rgb(240,236,255)', edge: 'rgb(216,208,250)', face: DEEP, light: true },
  fill: { centre: 'rgb(124,58,237)', edge: 'rgb(109,40,217)', face: { from: [180, 245, 236], to: [233, 226, 255] } },
  surface: { centre: 'rgb(238,240,245)', edge: 'rgb(214,218,228)', face: DEEP, light: true },
  live: { centre: 'rgb(230,247,244)', edge: 'rgb(200,234,228)', face: DEEP, light: true },
};
// The default ('auto', the attribute unset; decided 2026-11-09): white in the
// dark theme, the original dark tile in the light one.
// The kids' theme «البحّار» (docs/kids-theme.md; <html data-style='sailor'>):
// the companion is the sun in the light theme (a soft gold, lighter in the
// middle, not orange: the user's call 2026-11-16; not the rewards' flat gold) and the moon in the dark one (pale
// moonlight, a night-blue face); its shape and face are the same (the
// tokens' sailor.companion).
const SAILOR_SUN: Tile = { centre: 'rgb(255,224,138)', edge: 'rgb(242,190,69)', face: { from: [122, 74, 18], to: [140, 90, 20] } };
const SAILOR_MOON: Tile = { centre: 'rgb(236,237,240)', edge: 'rgb(201,208,216)', face: { from: [30, 63, 122], to: [46, 26, 120] }, light: true };
const trialTile = (): Tile | undefined => {
  if (document.documentElement.dataset.style === 'sailor') return isLight() ? SAILOR_SUN : SAILOR_MOON;
  const pick = document.documentElement.dataset.aiWhite ?? 'auto';
  if (pick === 'auto') return isLight() ? undefined : TILES_DARK.on;
  return (isLight() ? TILES_LIGHT : TILES_DARK)[pick];
};
const whiteTile = () => !!trialTile();

// How the fill is drawn: fading out at the edge (dark theme, in the panel),
// an opaque tile (light theme), or a deeper one for the icon alone.
type Fill = 'fade' | 'tile' | 'alone';

const darkFill = (ctx: CanvasRenderingContext2D, R: number, edge: number, fill: Fill) => {
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
  const tile = trialTile();
  if (tile) {
    g.addColorStop(0, tile.centre);
    g.addColorStop(1, tile.edge);
  } else if (fill === 'alone') {
    g.addColorStop(0, 'rgb(24,25,33)');
    g.addColorStop(1, 'rgb(10,11,15)');
  } else if (fill === 'tile') {
    g.addColorStop(0, 'rgb(38,40,52)');
    g.addColorStop(1, 'rgb(18,19,26)');
  } else {
    g.addColorStop(0, ink(0.88));
    g.addColorStop(1, ink(edge));
  }
  ctx.fillStyle = g;
  ctx.fillRect(-R, -R, 2 * R, 2 * R);
};
const glow = (ctx: CanvasRenderingContext2D, R: number, x: number, y: number, r: number, color: Rgb, alpha: number) => {
  const g = ctx.createRadialGradient(x * R, y * R, 0, x * R, y * R, r * R);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(-R, -R, 2 * R, 2 * R);
};

// Each background: dark, lighter in the middle, fading to `edge` at the rim.
// With a `lamp`, a glow from above; while thinking it glides along with the
// eyes as they read each line, as if lighting the words. `living` lamps also
// brighten with the voice and dim when paused. `bounce` adds light reflected
// up from the page below.
type Lamp = { color: Rgb; alpha: number; radius: number };
const BACKGROUNDS: Record<CharacterBackground, { edge: number; lamp?: Lamp; living?: boolean; bounce?: boolean }> = {
  'soft-edge': { edge: 0.25 },
  'study-lamp': { edge: 0.3, lamp: { color: WARM, alpha: 0.28, radius: 1.1 } },
  'reading-nook': { edge: 0.3, lamp: { color: WARM, alpha: 0.26, radius: 1.05 }, bounce: true },
  'daylight-lamp': { edge: 0.3, lamp: { color: DAYLIGHT, alpha: 0.24, radius: 1.1 } },
  'living-lamp': { edge: 0.3, lamp: { color: WARM, alpha: 0.22, radius: 1.1 }, living: true },
};

// A pale tile's gloss (the dark tile's lamp-lit depth, on light): darker
// towards its foot and a bright sheen across its top (no rim: the dark one
// has none), so it reads as a glossy, rounded tile rather than a flat one.
function paleGloss(ctx: CanvasRenderingContext2D, R: number) {
  const shade = ctx.createLinearGradient(0, -R, 0, R);
  shade.addColorStop(0, 'rgba(18,20,40,0)');
  shade.addColorStop(0.55, 'rgba(18,20,40,0.03)');
  shade.addColorStop(1, 'rgba(18,20,40,0.16)');
  ctx.fillStyle = shade;
  ctx.fillRect(-R, -R, 2 * R, 2 * R);
  ctx.save();
  ctx.translate(0, -0.52 * R);
  ctx.scale(1, 0.48);
  const sheen = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.95 * R);
  sheen.addColorStop(0, 'rgba(255,255,255,0.95)');
  sheen.addColorStop(0.6, 'rgba(255,255,255,0.45)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-R, -R, 2 * R, 2 * R);
  ctx.restore();
}

function drawBackground(ctx: CanvasRenderingContext2D, R: number, t: number, w: Weights, level: number, dir: number, name: CharacterBackground, fill: Fill) {
  const bg = BACKGROUNDS[name];
  darkFill(ctx, R, bg.edge, fill);
  const pale = trialTile()?.light;
  // Alone, the lamp and the page's bounce are softer, so it stays deep.
  const light = fill === 'alone' ? 0.55 : 1;
  if (bg.lamp) {
    const { color, radius } = bg.lamp;
    let alpha = bg.lamp.alpha * light;
    if (bg.living) alpha += 0.16 * level * (w.listening + w.speaking) - 0.12 * w.paused;
    // Offline, the lamp is low.
    alpha *= 1 - 0.6 * w.offline;
    // At rest above, a little to the left; while thinking, following the reading.
    const x = lerp(-0.15, readingAcross(t) * 0.6 * dir, w.thinking);
    glow(ctx, R, x, lerp(-0.95, -0.9, w.thinking), lerp(radius, 0.95, w.thinking), pale ? PALE_LAMP : color, (alpha + 0.06 * w.thinking) * (pale ? 0.9 : 1));
  }
  if (bg.bounce) glow(ctx, R, 0, 1, 0.75, pale ? PALE_BOUNCE : PAGE, pale ? 0.2 * light : 0.12 * light);
  if (pale) paleGloss(ctx, R);
}

// ── Pose ────────────────────────────────────────────────────────────────

// Starting to think, the whole shape moves, not just the face, as someone
// shifting in their seat to look something up (enough to catch the eye, then
// still): a quick squash, as if drawing breath, then it springs up, a little
// stretched, and leans its head to one side, overshooting a touch before it
// settles. While it thinks it holds the lean (towards where the line starts,
// as the reading does), swaying very slowly, drawn a little smaller so the
// tilted corners stay inside; it straightens up as thinking ends, with a
// bounce when the answer starts (see FINISH).
const POSE_TILT = 8 * Math.PI / 180;
const POSE_SWAY = 1.2 * Math.PI / 180;
const POSE_SWAY_S = 3.2;
const POSE_SHRINK = 0.05;
// The gesture's keys: seconds from the start, then width and height (scale),
// rise (in radii, down is +) and how much of the lean.
const GESTURE: [number, number, number, number, number][] = [
  [0, 1, 1, 0, 0],
  [0.16, 1.03, 0.93, 0.03, 0],
  [0.38, 0.97, 1.04, -0.035, 1.15],
  [0.6, 1.01, 0.99, 0.01, 0.95],
  [0.75, 1, 1, 0, 1],
];
const GESTURE_S = GESTURE[GESTURE.length - 1][0];
// Drawn this much smaller still at the gesture's height, so the squash and
// stretch never reach past the canvas (it's exactly the icon's size).
const GESTURE_SHRINK = 0.04;
// Finishing (the answer starting, or back to ready or listening), it bounces
// back up, as if to say "got it": a quick squash, then a pop up a little stretched, as it straightens
// (the lean fades). Keys as GESTURE's, without the lean.
const FINISH: [number, number, number, number][] = [
  [0, 1, 1, 0],
  [0.12, 1.03, 0.94, 0.025],
  [0.32, 0.97, 1.04, -0.04],
  [0.5, 1.01, 0.99, 0.008],
  [0.62, 1, 1, 0],
];
const FINISH_S = FINISH[FINISH.length - 1][0];
// The finishing bounce `s` seconds after the answer started: [width, height, rise].
function finish(s: number): [number, number, number] {
  if (s < 0 || s >= FINISH_S) return [1, 1, 0];
  let i = 0;
  while (s > FINISH[i + 1][0]) i++;
  const a = FINISH[i], b = FINISH[i + 1];
  const k = (s - a[0]) / (b[0] - a[0]);
  const e = k * k * (3 - 2 * k);
  return [lerp(a[1], b[1], e), lerp(a[2], b[2], e), lerp(a[3], b[3], e)];
}

// The gesture `s` seconds after thinking started: [width, height, rise, lean].
function gesture(s: number): [number, number, number, number] {
  const end = GESTURE[GESTURE.length - 1];
  if (s >= end[0]) return [end[1], end[2], end[3], end[4]];
  let i = 0;
  while (s > GESTURE[i + 1][0]) i++;
  const a = GESTURE[i], b = GESTURE[i + 1];
  const k = (s - a[0]) / (b[0] - a[0]);
  const e = k * k * (3 - 2 * k);
  return [lerp(a[1], b[1], e), lerp(a[2], b[2], e), lerp(a[3], b[3], e), lerp(a[4], b[4], e)];
}

// How soon after it's asked for (see lib/aiBlink) a blink comes: as the bar
// settles.
const REQUESTED_BLINK_S = 0.22;

// ── Shapes ──────────────────────────────────────────────────────────────

// Superellipses |x|^n + |y|^n = 1: n = 2 is a circle, n = 4 a squircle (like
// modern app icons); in between, a circle with gentle shoulders. Squarer ones
// are drawn a little smaller, so they look the same size.
const superellipse = (n: number) => (ctx: CanvasRenderingContext2D, R: number) => {
  const k = lerp(1, 0.97, (n - 2) / 2);
  for (let i = 0; i <= 120; i++) {
    const th = i / 120 * TAU, c = Math.cos(th), s = Math.sin(th);
    const x = Math.sign(c) * Math.abs(c) ** (2 / n) * R * k, y = Math.sign(s) * Math.abs(s) ** (2 / n) * R * k;
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.closePath();
};
const SHAPES: Record<CharacterShape, (ctx: CanvasRenderingContext2D, R: number) => void> = {
  circle: (ctx, R) => ctx.arc(0, 0, R, 0, TAU),
  'barely-squared': superellipse(2.5),
  'soft-squircle': superellipse(3),
  squircle: superellipse(4),
};

// The badge (see CHARACTER.badge): what a tap does now.
export type CharacterControl = 'stop' | 'pause' | 'play';
// Its pacing (see docs/theme.md, "Status changes"): a change shows only once
// it has been asked for this long (a blip, such as the short thinking between
// an answer's lines, doesn't flash it), and what shows stays at least this
// long; a swap fades the old glyph out, then the new one in (SWAP_OUT_MS).
const BADGE_DELAY_S = 0.35;
const BADGE_MIN_S = 0.9;
const BADGE_SWAP_OUT_MS = 130;
// The spot it sits on, in radii from the centre (top trailing corner): it
// follows that spot as the icon leans, rises and squashes, staying upright.
const BADGE_AT = 0.9;

type Props = {
  status: CharacterStatus;
  // What a tap on the icon does now, shown on its badge (none: no badge).
  control?: CharacterControl;
  // Resting, eyes closed (practice: the learner working it out alone,
  // core's lib/companionRest, paced there): while ready, the paused face at
  // rest, with no badge of its own.
  resting?: boolean;
  // Arabic: reads right to left.
  rtl?: boolean;
  shape?: CharacterShape;
  background?: CharacterBackground;
  face?: CharacterFace;
};

// The AI icon as a character, chosen in config/aiIcon (CHARACTER). Offline,
// the same shape with a searching wifi signal in the face's place.
export default function AiCharacter({
  status, control, resting = false, rtl = false, shape = CHARACTER.shape, background = CHARACTER.background, face = CHARACTER.face,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLSpanElement>(null);
  const badgeRef = useRef<HTMLSpanElement>(null);
  const propsRef = useRef({ status, control, resting, rtl, shape, background, face });
  propsRef.current = { status, control, resting, rtl, shape, background, face };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const dpr = Math.min(3, window.devicePixelRatio || 1) * SHARPNESS;
    canvas.width = canvas.height = Math.round(SIZE * dpr);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    // How much each state shows, fading between them.
    const weights: Weights = { ready: 0, listening: 0, thinking: 0, speaking: 0, paused: 0, offline: 0 };
    // Shown first as ready (it's hidden while it first connects, see
    // FIRST_CONNECT_S, and shows offline only after).
    weights[propsRef.current.status === 'offline' ? 'ready' : propsRef.current.status] = 1;
    const eyes = newEyes(performance.now() / 1000);
    // When it last started thinking and finished (real seconds), for its
    // gestures (see GESTURE, FINISH); long ago at first, so neither plays on
    // load. Only thinking about a new question counts (see lib/aiThinking),
    // not the short gaps between an answer's lines, which show thinking too.
    let thinkingSince = -9;
    let finishedAt = -9;
    let pondering = false;
    // A new question's start, waiting for the icon to show thinking (it can
    // still show paused for a moment, as the old answer is stopped).
    let questionAt: number | undefined;
    // How long that waits before it's dropped (ms).
    const QUESTION_WAIT_MS = 1500;
    // How much of the lean shows (easing in and out with `pondering`).
    let leaning = 0;
    let lastStatus: CharacterStatus = 'ready';
    // The paused face drawn at rest for `resting`: kept until it has faded
    // out, so the play sign doesn't flash as the eyes open.
    let restFace = false;
    // When it last connected (real seconds), for its welcome (see WELCOME_S).
    let welcomedAt = -9;
    // Pacing offline (see FIRST_CONNECT_S): when it opened, when the
    // connection went (undefined while connected), whether the wifi shows and
    // since when, and the status it shows meanwhile (its last one connected).
    // Hidden only while it first connects: already connected (a book opened
    // later), it shows at once, without a welcome.
    const openedAt = performance.now() / 1000;
    let revealed = propsRef.current.status !== 'offline';
    let revealedAt = -9;
    let goneAt: number | undefined;
    let showingOffline = false;
    let offlineShownAt = -9;
    let held: CharacterStatus = 'ready';
    let level = 0;
    let last = performance.now();
    let frameId = 0;
    // The badge (see BADGE_DELAY_S): what it was last asked to show and
    // since when, what it shows and since when, and a swap under way.
    let badgeWanted: CharacterControl | undefined;
    let badgeWantedSince = 0;
    let badgeShown: CharacterControl | undefined;
    let badgeShownAt = -9;
    let badgeSwap = 0;
    // The canvas's shown size (the badge follows its corner in CSS pixels).
    let shownSize = SIZE;
    const resize = new ResizeObserver(([entry]) => { shownSize = entry.contentRect.width || SIZE; });
    resize.observe(canvas);
    const showBadge = (next: CharacterControl | undefined, now: number) => {
      const badge = badgeRef.current;
      const from = badgeShown;
      badgeShown = next;
      badgeShownAt = now;
      if (!badge) return;
      if (!next) {
        badge.dataset.open = 'false';
      } else if (!from) {
        badge.dataset.control = next;
        badge.dataset.open = 'true';
      } else {
        // The old glyph out, then the new one in.
        badge.classList.add('swapping');
        badgeSwap = window.setTimeout(() => {
          badge.dataset.control = next;
          badge.classList.remove('swapping');
        }, BADGE_SWAP_OUT_MS);
      }
    };

    const draw = (nowMs: number) => {
      const dt = Math.max(0, Math.min(0.05, (nowMs - last) / 1000));
      last = nowMs;
      const calm = reduceMotion.matches;
      // Slowed right down for reduced motion, so changes still show.
      const t = (calm ? 0.25 : 1) * nowMs / 1000;
      const current = propsRef.current;
      if (takeAiBlinkRequest()) eyes.blinkAt = t + REQUESTED_BLINK_S;

      // The status it shows, paced (see FIRST_CONNECT_S).
      const now = nowMs / 1000;
      const isOffline = current.status === 'offline';
      if (isOffline) goneAt ??= now;
      else {
        goneAt = undefined;
        held = current.status;
      }
      const welcomeNow = () => {
        welcomedAt = now;
        finishedAt = now;
      };
      if (!revealed) {
        // Hidden while it first connects; then it shows, with the wifi if
        // it's still offline, else greeting.
        if (now - openedAt >= FIRST_CONNECT_S) {
          revealed = true;
          revealedAt = now;
          if (isOffline) {
            showingOffline = true;
            offlineShownAt = now;
            weights.offline = 1;
          } else {
            welcomeNow();
          }
        }
      } else if (!showingOffline && isOffline && now - goneAt! >= OFFLINE_DELAY_S) {
        showingOffline = true;
        offlineShownAt = now;
      } else if (showingOffline && !isOffline && now - offlineShownAt >= OFFLINE_MIN_S) {
        // Connected again: the welcome, and its hop.
        showingOffline = false;
        welcomeNow();
      }
      const restingNow = current.resting && current.status === 'ready' && !showingOffline;
      const status: CharacterStatus = showingOffline ? 'offline' : isOffline ? held : restingNow ? 'paused' : current.status;
      if (restingNow) restFace = true;
      else if (weights.paused < 0.01) restFace = false;
      questionAt = takeThinkingStarted() ?? questionAt;
      if (questionAt !== undefined && nowMs - questionAt > QUESTION_WAIT_MS) questionAt = undefined;
      if (status === 'thinking' && questionAt !== undefined) {
        questionAt = undefined;
        pondering = true;
        thinkingSince = nowMs / 1000;
      } else if (status !== lastStatus && lastStatus === 'thinking' && pondering) {
        pondering = false;
        // Done thinking (the answer starting, or back to ready or listening):
        // the bounce. Not into paused.
        if (status !== 'paused') finishedAt = nowMs / 1000;
      }
      lastStatus = status;
      leaning = approach(leaning, pondering ? 1 : 0, 6, dt);

      for (const s of STATUSES) weights[s] = approach(weights[s], s === status ? 1 : 0, 6, dt);
      const raw = status === 'listening' ? getMicLevel() : status === 'speaking' ? getTutorLevel() : 0;
      // Rises quickly and falls back slowly.
      level = approach(level, calm ? Math.min(raw, 0.4) : raw, raw > level ? 20 : 7, dt);

      const R = SIZE / 2;
      const dir = current.rtl ? -1 : 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, SIZE, SIZE);
      // Hidden until it shows (see FIRST_CONNECT_S), then fading in, its
      // glow with it.
      const reveal = revealed ? clamp((now - revealedAt) / REVEAL_S) : 0;
      canvas.style.opacity = String(reveal);
      glowRef.current?.style.setProperty('--reveal', String(reveal));
      if (!revealed) {
        frameId = requestAnimationFrame(draw);
        return;
      }

      // The badge, paced (see BADGE_DELAY_S); none offline.
      const wanted = CHARACTER.badge && status !== 'offline' ? current.control : undefined;
      if (wanted !== badgeWanted) {
        badgeWanted = wanted;
        badgeWantedSince = now;
      }
      if (badgeWanted !== badgeShown && now - badgeWantedSince >= BADGE_DELAY_S && now - badgeShownAt >= BADGE_MIN_S) {
        showBadge(badgeWanted, now);
      }
      ctx.save();
      ctx.translate(R, R);

      // Its pose (see GESTURE, FINISH): the gesture just after it starts
      // thinking, or the bounce as it finishes, whichever came last (neither
      // for reduced motion), and the lean it holds while it thinks.
      const since = nowMs / 1000 - thinkingSince;
      const sinceFinish = nowMs / 1000 - finishedAt;
      const finishing = finishedAt > thinkingSince;
      const [gw, gh, rise, lean]: [number, number, number, number] = calm ? [1, 1, 0, 1]
        : finishing ? [...finish(sinceFinish), 1] : gesture(since);
      const hold = leaning;
      const tilt = -dir * (POSE_TILT * lean + POSE_SWAY * Math.sin(TAU * t / POSE_SWAY_S)) * hold;
      const during = calm ? 0
        : finishing ? (sinceFinish < FINISH_S ? Math.sin(Math.PI * sinceFinish / FINISH_S) : 0)
        : since < GESTURE_S ? Math.sin(Math.PI * since / GESTURE_S) : 0;
      const size = (1 - POSE_SHRINK * hold) * (1 - GESTURE_SHRINK * during);
      ctx.translate(0, rise * R);
      ctx.rotate(tilt);
      ctx.scale(gw * size, gh * size);
      // The badge with its corner: that point through the same rise, lean
      // and squash, the difference a translate (it stays upright).
      if (badgeRef.current) {
        const r = shownSize / 2, sx = gw * size, sy = gh * size;
        const x = dir * BADGE_AT * r, y = -BADGE_AT * r;
        const c = Math.cos(tilt), n = Math.sin(tilt);
        badgeRef.current.style.setProperty('--badge-dx', `${(sx * x * c - sy * y * n - x).toFixed(2)}px`);
        badgeRef.current.style.setProperty('--badge-dy', `${(rise * r + sx * x * n + sy * y * c - y).toFixed(2)}px`);
      }

      ctx.beginPath();
      SHAPES[current.shape](ctx, R);
      ctx.clip();

      const alone = !!canvas.closest('.panel.collapsed');
      // In the dark bar its edge fades out, unless the glow asks for it solid
      // (see CHARACTER.glow), so the glow doesn't tint it.
      const solid = isLight() || (CHARACTER.glow && CHARACTER.glow.solid);
      drawBackground(ctx, R, t, weights, level, dir, current.background, alone ? 'alone' : solid ? 'tile' : 'fade');
      // Alone on a dark screen its shadow doesn't show: a faint light rim
      // holds its shape instead (half the line is clipped, leaving 1px).
      if (alone && !isLight() && !whiteTile()) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.stroke();
      }

      // The face's colours, split along a slowly turning axis.
      const turn = (t / CHARACTER.turnSeconds) * TAU;
      // The glow behind it, its colours turning with the face's (a CSS angle:
      // 0 points up, clockwise).
      glowRef.current?.style.setProperty('--glow-angle', `${(turn * 180 / Math.PI + 90).toFixed(1)}deg`);
      const ax = Math.cos(turn) * R * 0.85, ay = Math.sin(turn) * R * 0.85;
      const color: Ink = ctx.createLinearGradient(-ax, -ay, ax, ay);
      const faceColors = trialTile()?.face ?? CHARACTER.colors;
      color.addColorStop(0, rgba(faceColors.from, 1));
      color.addColorStop(1, rgba(faceColors.to, 1));
      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      ctx.lineCap = 'round';

      ctx.scale(FACE_SCALE, FACE_SCALE);
      // Connecting: the wifi goes, then the welcome comes and goes, then the
      // usual face comes back, one after the other (cross-fading, two faces
      // showed at once: on every load). See welcomeCover.
      const sinceWelcome = nowMs / 1000 - welcomedAt;
      const welcoming = welcomeWeight(sinceWelcome - WIFI_OUT_S);
      const cover = welcomeCover(sinceWelcome);
      const faceWeights = cover.face < 1
        ? Object.fromEntries(STATUSES.map(st => [st, weights[st] * cover.face])) as Weights
        : weights;
      // Resting from the moment play is asked for (not once the badge shows
      // it, 0.35s on: the face's play sign flashed before the eyes rested).
      FACES[current.face]({ ctx, R, t, dt, w: faceWeights, level, eyes, dir, rest: restFace || badgeWanted === 'play' || badgeShown === 'play' });
      if (welcoming > 0.01) welcome(ctx, R, welcoming);
      const offline = weights.offline * cover.wifi;
      if (offline > 0.01) wifi(ctx, R, t, offline);
      ctx.restore();

      frameId = requestAnimationFrame(draw);
    };

    frameId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(badgeSwap);
      resize.disconnect();
    };
  }, []);

  return (
    <>
      {/* A faint glow behind it, in the face's colours, as set in
          config/aiIcon (CHARACTER.glow; see .ai-glow). */}
      {CHARACTER.glow && (
        <span
          ref={glowRef}
          className="ai-glow"
          aria-hidden="true"
          style={{
            '--glow-from': `rgb(${CHARACTER.colors.from.join(' ')})`,
            '--glow-to': `rgb(${CHARACTER.colors.to.join(' ')})`,
            '--glow-dark': CHARACTER.glow.dark,
            '--glow-light': CHARACTER.glow.light,
            '--glow-spread': `${CHARACTER.glow.spread}px`,
            '--glow-blur': `${CHARACTER.glow.blur}px`,
            '--glow-collapsed-spread': `${CHARACTER.glow.collapsedSpread}px`,
            '--glow-collapsed-blur': `${CHARACTER.glow.collapsedBlur}px`,
          } as React.CSSProperties}
        />
      )}
      <canvas ref={canvasRef} className="ai-meter" aria-hidden="true" />
      {/* What a tap does now, on its top trailing corner (see
          CHARACTER.badge); the button's label says it, so hidden here. */}
      {CHARACTER.badge && (
        <span
          ref={badgeRef}
          className={`ai-badge ${rtl ? 'rtl' : ''}`}
          data-color={CHARACTER.badge.color}
          data-open="false"
          aria-hidden="true"
          style={{
            '--badge-from': `rgb(${CHARACTER.colors.from.join(' ')})`,
            '--badge-to': `rgb(${CHARACTER.colors.to.join(' ')})`,
          } as React.CSSProperties}
        >
          <svg className="ai-badge-stop" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2.5" /></svg>
          <svg className="ai-badge-pause" viewBox="0 0 24 24"><rect x="6" y="5" width="4.2" height="14" rx="1.6" /><rect x="13.8" y="5" width="4.2" height="14" rx="1.6" /></svg>
          <svg className="ai-badge-play" viewBox="0 0 24 24"><path d="M8 5.6c0-1 1.1-1.6 2-1.1l9.2 6.1c.8.5.8 1.7 0 2.2L10 18.9c-.9.5-2-.1-2-1.1V5.6Z" /></svg>
        </span>
      )}
    </>
  );
}
