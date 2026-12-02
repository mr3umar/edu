import { useState } from 'react';
import type { AppLang } from '@edu-ai/core/lang';
import { SAILOR_ICONS } from '@edu-ai/core/lib/sailorIcons';
import { PLAN_DEMO, demoDate, planDemoTotals, stopKind, type StopKind } from '@edu-ai/core/lib/planDemo';
import { PLAN_PATH_WORDS } from '@edu-ai/core/lib/planPathWords';
import { GemIcon } from '../../h/GemIcon';
import { SmallSheet } from '../../h/SmallSheet';
import { PathHeader } from '../../h/plan/MilestonePath';
import { Star, Stars, StopDetails } from '../../h/plan/StopDetails';
import { cn } from '../../../lib/utils';

// «البحّار ٢»'s plan page (docs/plan-trail.md; the canvas's Sailor v2 page, "plan, islands A1–A4", 2026-11-28): the
// plan's header as the standard look's, «رحلتك» in any order with the tasks done (a star) and what's learned (the gem),
// then the voyage: a painted island per stop down the sea (design/sailor-v2, their water rims faded so the shallows
// melt into the sea), a route from island to island (solid where sailed, dots ahead, 70% white, hidden under every
// island), each island's label beside it (its name and a star per task; a done one its date), the current island's
// ripples, the finish island with its date, and the voyage's badges under it. Islands ahead are faded. A tap on an
// island opens its details in a small-sheet (StopDetails, Sailor's stars). The plan is core's sample (lib/planDemo).
// Drawn at a phone's width (390), centred on the sea on wider screens.
const W = 390;
const SIZE = 150;
const FINISH = 170;
const POS: [number, number][] = [[206, 20], [34, 230], [206, 440], [34, 650], [206, 860]];
const FINISH_POS: [number, number] = [24, 1070];
const HEIGHT = 1260;
const ISLES = ['tropical', 'forest', 'desert', 'snow', 'volcano'];
// Each island picture's land (left, bottom, right, as parts of the picture): the ripples and the route's cut-outs.
const LAND: Record<string, [number, number, number]> = {
  tropical: [0.079, 0.669, 0.807], forest: [0.06, 0.731, 0.914], desert: [0.055, 0.726, 0.905],
  snow: [0.152, 0.614, 0.84], volcano: [0.086, 0.705, 0.843], finish: [0.043, 0.771, 0.812],
};
const isle = (name: string) => `${import.meta.env.BASE_URL}sailor-v2/isles/${name}.png`;

export function IslandsVoyage({ lang }: { lang: AppLang }) {
  const t = PLAN_PATH_WORDS[lang];
  const stops = PLAN_DEMO.stops.slice(0, POS.length);
  const totals = planDemoTotals(PLAN_DEMO.stops);
  const [opened, setOpened] = useState<number>();
  const current = stops.findIndex((_, i) => stopKind(stops, i) === 'current');
  const placed = [...POS.slice(0, stops.length).map(([x, y], i) => ({ x, y, size: SIZE, name: ISLES[i % ISLES.length] })), { x: FINISH_POS[0], y: FINISH_POS[1], size: FINISH, name: 'finish' }];
  const points = placed.map(p => [p.x + p.size / 2, p.y + p.size * 0.6] as const);
  return (
    <div className="flex flex-col gap-3 pb-28">
      <div className="mx-auto w-full max-w-[834px] px-3.5 sm:px-8">
        <PathHeader lang={lang} sailor />
        <div className="flex items-start justify-between gap-3 px-0.5 pt-5">
          <span className="flex flex-col gap-1">
            <h2 className="font-title text-[20px] font-semibold text-text">{t.voyage}</h2>
            <span className="text-[13px] text-text-faint">{t.anyOrder}</span>
          </span>
          <span className="flex flex-col items-start gap-1 text-[13px] text-text-faint tabular-nums">
            <span className="inline-flex items-center gap-1"><Star on size={16} />{t.tasksOf(totals.tasksDone, totals.tasks)}</span>
            <span className="inline-flex items-center gap-1"><GemIcon size={16} />{t.itemsOf(totals.learned, totals.items)}</span>
          </span>
        </div>
      </div>
      <div className="w-full sailor-v2-sea">
        <div className="relative mx-auto" style={{ width: W, height: HEIGHT }}>
          <Route points={points} current={current} placed={placed} />
          {placed.map((p, i) => {
            const kind: StopKind | 'finish' = i < stops.length ? stopKind(stops, i) : 'finish';
            const image = (
              <>
                {kind === 'current' && <Ripples name={p.name} size={p.size} />}
                <img src={isle(p.name)} alt="" draggable={false} className={cn('relative block select-none', kind === 'ahead' && 'opacity-55 saturate-[0.25]')} style={{ width: p.size, height: p.size }} />
              </>
            );
            return i < stops.length ? (
              <button key={i} type="button" aria-label={stops[i].name[lang]} onClick={() => setOpened(i)} className="absolute transition-transform duration-100 active:scale-97" style={{ left: p.x, top: p.y, width: p.size, height: p.size }}>{image}</button>
            ) : (
              <div key={i} aria-hidden="true" className="absolute" style={{ left: p.x, top: p.y, width: p.size, height: p.size }}>{image}</div>
            );
          })}
          {stops.map((stop, i) => {
            const [x, y] = POS[i];
            const kind = stopKind(stops, i);
            const left = x + SIZE / 2 < W / 2;
            return (
              <button
                key={i}
                type="button"
                tabIndex={-1}
                onClick={() => setOpened(i)}
                className="absolute -translate-y-1/2 transition-transform duration-100 active:scale-97"
                style={{ top: y + SIZE * 0.52, ...(left ? { left: x + SIZE - 6 } : { right: W - x - 6 }) }}
              >
                <span className="flex flex-col items-start gap-0.5 whitespace-nowrap rounded-2xl bg-surface px-3 py-1.5 shadow-[0_0_0_1px_var(--color-card-ring),var(--sailor-shadow-sticker)]">
                  <span className={cn('flex items-center gap-1.5 text-[13px] font-semibold', kind === 'ahead' ? 'text-text-muted' : 'text-text')}>{stop.name[lang]}<Stars stop={stop} size={14} /></span>
                  {kind === 'done' && <span className="text-[13px] text-text-muted">{t.doneOn(demoDate(-(stop.doneDaysAgo ?? 0), lang))}</span>}
                </span>
              </button>
            );
          })}
          <span className="absolute -translate-y-1/2 whitespace-nowrap rounded-2xl bg-surface px-3 py-1.5 shadow-[0_0_0_1px_var(--color-card-ring),var(--sailor-shadow-sticker)]" style={{ left: FINISH_POS[0] + FINISH - 4, top: FINISH_POS[1] + 92 }}>
            <span className="block text-[13px] font-semibold text-text">{t.finish}</span>
            <span className="block text-[13px] text-text-muted">{t.finishWhen(demoDate(PLAN_DEMO.dueInDays, lang), PLAN_DEMO.dueInDays)}</span>
          </span>
        </div>
        <div className="mx-auto w-full max-w-[834px] px-4 pb-6 sm:px-8"><Badges lang={lang} /></div>
      </div>
      <SmallSheet open={opened !== undefined} onOpenChange={open => { if (!open) setOpened(undefined); }} lang={lang}>
        {opened !== undefined && <StopDetails stops={stops} index={opened} lang={lang} sailor />}
      </SmallSheet>
    </div>
  );
}

// The route: a curve from island to island (solid white where sailed, up to the current island; small dots ahead), at
// 70%, cut out under every island so it never shows through their clear water or the faded ones.
function Route({ points, current, placed }: { points: (readonly [number, number])[]; current: number; placed: { x: number; y: number; size: number; name: string }[] }) {
  return (
    <svg aria-hidden="true" width={W} height={HEIGHT} className="absolute inset-0">
      <defs>
        <mask id="voyage-route" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={HEIGHT}>
          <rect width={W} height={HEIGHT} fill="#FFFFFF" />
          {placed.map((p, i) => {
            const [l, b, r] = LAND[p.name];
            const rx = ((r - l) / 2 + 0.08) * p.size;
            return <ellipse key={i} cx={p.x + ((l + r) / 2) * p.size} cy={p.y + (b - 0.16) * p.size} rx={rx} ry={rx * 0.62} fill="#000000" />;
          })}
        </mask>
      </defs>
      <g mask="url(#voyage-route)">
        {points.slice(0, -1).map(([x0, y0], i) => {
          const [x1, y1] = points[i + 1];
          const my = (y0 + y1) / 2;
          const sailed = current < 0 || i < current;
          return <path key={i} d={`M${x0} ${y0} C${x0} ${my} ${x1} ${my} ${x1} ${y1}`} fill="none" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth={sailed ? 2.5 : 3.5} strokeLinecap="round" strokeDasharray={sailed ? undefined : '0.1 8'} />;
        })}
      </g>
    </svg>
  );
}

// The current island: a soft light on the water under it and two thin ripples spreading round its shore, behind it.
function Ripples({ name, size }: { name: string; size: number }) {
  const [l, b, r] = LAND[name];
  const cx = ((l + r) / 2) * size;
  const rx = ((r - l) / 2 + 0.08) * size;
  const ry = rx * 0.42;
  const cy = (b - 0.13) * size;
  return (
    <svg aria-hidden="true" width={size} height={size} className="pointer-events-none absolute inset-0 overflow-visible">
      <defs>
        <radialGradient id={`voyage-glow-${name}`}><stop offset="0" stopColor="#FFFFFF" stopOpacity="0.75" /><stop offset="1" stopColor="#FFFFFF" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx={cx} cy={cy} rx={rx * 1.25} ry={ry * 1.35} fill={`url(#voyage-glow-${name})`} />
      {[0, 1.6].map(delay => (
        <ellipse key={delay} className="voyage-ripple" style={{ animationDelay: `${delay}s`, transformOrigin: `${cx}px ${cy}px` }} cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke="#FFFFFF" strokeWidth="2" />
      ))}
    </svg>
  );
}

// The voyage's badges (Sailor's own badges: a flat icon on a tinted disc, white-ringed, tilted; one still to win on
// surface-2, faint): full width, as Sailor's badges box. `onPicture` (N's plan page, the box on the sea): white UI on a
// picture, so the sticker shadow without the hairline (docs/kids-theme.md, Rules).
export function Badges({ lang, onPicture = false }: { lang: AppLang; onPicture?: boolean }) {
  const t = PLAN_PATH_WORDS[lang];
  const won = PLAN_DEMO.badges.filter(badge => badge.won).length;
  const look = { first: { icon: 'plans', tint: 'var(--color-live-tint)', tilt: -6 }, perfect: { icon: 'star', tint: 'var(--sailor-sand-tint)', tilt: 5 }, halfway: { icon: 'plans', tint: 'var(--sailor-sea-tint)', tilt: 0 } } as const;
  return (
    <section className={cn('flex flex-col gap-3.5 rounded-[24px] bg-surface p-4', onPicture ? 'shadow-[var(--sailor-shadow-sticker)]' : 'shadow-[0_0_0_1px_var(--color-card-ring),var(--sailor-shadow-sticker)]')}>
      <span className="flex items-baseline justify-between gap-2">
        <h3 className="font-title text-[17px] font-semibold text-text">{t.badges}</h3>
        <span className="text-[13px] text-text-faint tabular-nums">{t.badgesOf(won, PLAN_DEMO.badges.length)}</span>
      </span>
      <div className="grid grid-cols-3 gap-1">
        {PLAN_DEMO.badges.map(badge => {
          const l = look[badge.key];
          return (
            <div key={badge.key} className="flex flex-col items-center gap-2 pt-1 text-center">
              <span
                aria-hidden="true"
                className={cn('flex size-15 items-center justify-center rounded-full', badge.won ? 'shadow-[0_0_0_4px_var(--color-surface),var(--sailor-shadow-sticker)]' : 'bg-surface-2')}
                style={badge.won ? { background: l.tint, transform: `rotate(${l.tilt}deg)` } : undefined}
              >
                <svg width="36" height="36" viewBox="0 0 32 32" className={badge.won ? undefined : 'opacity-30 grayscale'} dangerouslySetInnerHTML={{ __html: SAILOR_ICONS[l.icon] }} />
              </span>
              <span className="flex flex-col">
                <span className={cn('text-[13px] font-semibold', badge.won ? 'text-text' : 'text-text-faint')}>{badge.name[lang]}</span>
                <span className="text-[13px] text-text-faint">{badge.line[lang]}</span>
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
