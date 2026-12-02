import { useEffect, useMemo, useRef, useState } from 'react';
import { useWindowWidth } from '../../../lib/useWindowWidth';
import type { AppLang } from '@edu-ai/core/lang';
import { PLAN_DEMO, demoDate, planDemoTotals, stopKind, type StopKind } from '@edu-ai/core/lib/planDemo';
import { PLAN_PATH_WORDS } from '@edu-ai/core/lib/planPathWords';
import { N_GOLD, N_PLAN_HORIZON, nSkyTop } from '@edu-ai/core/lib/sailorNScene';
import { useScheme } from '../../h/useScheme';
import { N_ISLE_PATH, N_VOYAGE_SCROLL, N_SEA_WAVES_OPACITY, nSeaBands, nIsleFade, nLabelFade, nStickyHide, nVoyageScroll, N_SEA_BASE, N_SHALLOWS, N_VOYAGE_WIDTH as W, nVoyage } from '@edu-ai/core/lib/sailorNVoyage';
import { GemIcon } from '../../h/GemIcon';
import { SmallSheet } from '../../h/SmallSheet';
import { PathHeader } from '../../h/plan/MilestonePath';
import { Star, Stars, StopDetails } from '../../h/plan/StopDetails';
import { WelcomeScene } from '../WelcomeScene';
import { Badges } from './IslandsVoyage';
import { cn } from '../../../lib/utils';

// «البحّار ٢»'s plan page in style N (docs/plan-trail.md; the canvas board "Sailor v2 · plan page in N", 2026-11-29):
// the plan's header and «رحلتك» as the painted page's (IslandsVoyage, now archived: lib/sailorV2Archive), then home's
// N scene opening the voyage, then plain sea blue where the islands start (the user, 2026-11-29), an island per stop (the N set)
// in a zigzag, the route (solid where sailed, dots ahead), each label above its island (its name, a star per task; a
// done one its date, the current one «أنت هنا»), the current island's ripples, the volcano's and the chest's glows,
// the finish island with its date and the badges. Islands ahead a touch paler. A tap on an island or its label opens
// its details in a small-sheet. Where everything goes is core's (lib/sailorNVoyage); this only draws it. Day only
// until N has night art. The plan is core's sample (lib/planDemo).


export function NVoyage({ lang }: { lang: AppLang }) {
  const t = PLAN_PATH_WORDS[lang];
  const sky = useNSkyTop(true);
  const windowWidth = useWindowWidth();
  const skyEdge = nSkyTop(windowWidth, N_PLAN_HORIZON);
  const hide = nStickyHide(windowWidth);   // the pinned scene keeps the whole sun
  const rtl = lang === 'ar';
  const stops = PLAN_DEMO.stops.slice(0, 5);
  const totals = planDemoTotals(PLAN_DEMO.stops);
  const [opened, setOpened] = useState<number>();
  const current = stops.findIndex((_, i) => stopKind(stops, i) === 'current');
  const voyage = useMemo(() => nVoyage(stops.length, !rtl), [stops.length, rtl]);
  // the sky over the islands: solid to the horizon, then fading out under it (a soft edge, the user 2026-11-29)
  const skyMask = `linear-gradient(180deg, #000 ${voyage.horizon}px, transparent ${voyage.horizon + N_VOYAGE_SCROLL.skySoft}px)`;
  const kindOf = (i: number): StopKind | 'finish' => (i < stops.length ? stopKind(stops, i) : 'finish');
  const seaBottom = voyage.height + 1200;   // well past the badges: the waves reach the page's foot even on a tall screen
  // the waves as wide as the screen (and the drift's two wave lengths), not a fixed 2560: less to paint while scrolling
  const seaWidth = windowWidth + 260;
  const bands = useMemo(() => nSeaBands(seaWidth, voyage.sceneHeight, seaBottom), [seaWidth, voyage.sceneHeight, seaBottom]);
  // No page colour in the bounce past either end (the user, 2026-11-29; the bounce itself kept): the sky's colour above
  // and the sea's below (on <html>, which the browser paints beyond the page).
  useEffect(() => {
    const root = document.documentElement;
    // the colour itself is the page's top line (a browser that paints only the colour in the bounce shows that), the
    // picture over it puts the sea's blue under the foot where one paints it
    root.style.backgroundColor = sky ?? '';
    root.style.backgroundImage = `linear-gradient(180deg, transparent 50%, ${N_SEA_BASE} 50%)`;
    return () => { root.style.backgroundColor = ''; root.style.backgroundImage = ''; };
  }, [sky]);
  // The scroll drives the fade strip (core nVoyageScroll), set on the strip itself (a variable on the sea made the
  // browser restyle the whole sea on every scroll frame, so the page's foot drew late; no re-render).
  const sea = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const fading = useRef<(HTMLElement | null)[][]>([]);
  const fade = (i: number, k: number) => (el: HTMLElement | null) => { (fading.current[i] ??= [])[k] = el; };
  useEffect(() => {
    const element = sea.current;
    if (!element) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = element.getBoundingClientRect();
      const { strip } = nVoyageScroll(rect.top, hide);
      if (stripRef.current) stripRef.current.style.opacity = strip.toFixed(3);
      // each island and its label shrink and fade as they slide up under the scene (core nIsleFade)
      voyage.isles.forEach((isle, i) => {
        const { scale, opacity } = nIsleFade(rect.top + isle.y, isle.h, voyage.sceneHeight, voyage.horizon, hide);
        const [image, label] = fading.current[i] ?? [];
        if (image) {
          image.style.opacity = opacity.toFixed(3);
          image.style.transform = scale < 1 ? `scale(${scale.toFixed(3)})` : '';
        }
        if (label) {
          // the label goes earlier (core nLabelFade) and rides down with the island's shrinking top
          label.style.opacity = nLabelFade(rect.top + isle.y, isle.h, voyage.sceneHeight, voyage.horizon, hide).toFixed(3);
          label.style.transform = scale < 1 ? `translateY(${((1 - scale) * isle.h).toFixed(1)}px) scale(${scale.toFixed(3)})` : '';
        }
      });
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(frame); };
  }, [voyage, hide]);
  return (
    // (flex-1: the sea fills the page to its foot, no strip of the page under it; the user, 2026-11-29)
    <div className="flex flex-1 flex-col">
      <div className="mx-auto w-full max-w-[834px] px-3.5 sm:px-8">
        <PathHeader lang={lang} sailor />
      </div>
      {/* By day the page above is the sky's own colour (PlanView, useNSkyTop), so the two meet with no edge; by night the
          page fades into it. */}
      <div aria-hidden="true" className="h-2 w-full" style={{ background: `linear-gradient(180deg, ${sky ?? 'var(--color-bg)'}, ${skyEdge})` }} />
      {/* overflow clip both ways (not hidden: the sticky scene keeps working): the waves' drawing runs past the sea's foot
          and made the page longer, a strip of page under it (the user, 2026-11-29). */}
      <div ref={sea} className="welcome-scene-alive relative w-full flex-1 overflow-clip pb-28" style={{ background: N_SEA_BASE }}>
        {/* The scene sticks at the top (its top tucked away: the sky, the sun and the gold stay) while the islands scroll
            up over its sea, shrinking towards the horizon and gone there (core nIsleFade); the route and shallows fade in the
            strip under it; the whole sun stays in view (core N_VOYAGE_SCROLL, nStickyHide). */}
        {/* The sky over the islands (the user, 2026-11-29: with fast scrolling an island showed over the sky): the same
            scene again, its foot fading out just under the horizon, pinned the same way but over the islands, so nothing ever draws above the
            horizon, even a frame before the fade catches up. It carries «رحلتك». No room of its own (0 tall). */}
        <div className="pointer-events-none sticky z-30 h-0" style={{ top: -hide }}>
          <div aria-hidden="true" className="absolute inset-x-0 top-0" style={{ maskImage: skyMask, WebkitMaskImage: skyMask }}>
            <WelcomeScene painted night={false} plainSea={N_SEA_BASE} />
          </div>
          {/* The stars and items at the sky's top, on the leading side; «رحلتك» down on the sky just over the sea's edge
              (the user, 2026-11-29), on the same side, clear of the sun. */}
          <div className="absolute inset-x-0 top-0 mx-auto flex w-full max-w-[834px] flex-col justify-between px-3.5 pb-2.5 sm:px-8" style={{ height: voyage.horizon }}>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1 px-0.5 text-[13px] text-(color:--sailor-painted-muted) tabular-nums">
              <span className="inline-flex items-center gap-1"><Star on size={16} />{t.tasksOf(totals.tasksDone, totals.tasks)}</span>
              <span className="inline-flex items-center gap-1"><GemIcon size={16} />{t.itemsOf(totals.learned, totals.items)}</span>
            </span>
            <span className="flex flex-col items-start gap-1 px-0.5">
              <h2 className="font-title text-[20px] font-semibold text-(color:--sailor-painted-ink)">{t.voyage}</h2>
              <span className="text-[13px] text-(color:--sailor-painted-muted)">{t.anyOrder}</span>
            </span>
          </div>
        </div>
        {/* The sea's waves under the scene, all the way down (core nSeaBands; the user, 2026-11-29). */}
        <svg aria-hidden="true" width={seaWidth} height={seaBottom} className="pointer-events-none absolute left-0 top-0" style={{ opacity: N_SEA_WAVES_OPACITY }}>
          <defs>
            {bands.map((band, i) => (
              <linearGradient key={i} id={`nsea-${i}`} x1="0" y1={band.top - 6} x2="0" y2={band.top + 40} gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor={band.c1} /><stop offset="1" stopColor={band.c2} />
              </linearGradient>
            ))}
          </defs>
          {bands.map((band, i) => (
            <g key={i} className="n-drift" style={{ animationDuration: `${band.seconds}s`, ['--p' as string]: `${-band.period}px` }}><path d={band.d} fill={`url(#nsea-${i})`} /></g>
          ))}
        </svg>
        <div className="sticky z-10" style={{ top: -hide }}>
          {/* From the periwinkle band down the scene's sea is the page's own blue (the user, 2026-11-29: the purple
              layers cut out), so it runs straight into the plain sea under it. */}
          <WelcomeScene painted night={false} plainSea={N_SEA_BASE} className="relative" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-full" style={{ height: N_VOYAGE_SCROLL.fadeStrip, background: `linear-gradient(180deg, ${N_SEA_BASE}, transparent)`, opacity: 0 }} ref={stripRef} />
        </div>
        <div className="relative mx-auto" style={{ width: W, height: voyage.height - voyage.sceneHeight }}>
          <div className="absolute inset-x-0" style={{ top: -voyage.sceneHeight, height: voyage.height }}>
            <Water voyage={voyage} current={current} kindOf={kindOf} />
            {voyage.isles.map((isle, i) => {
              const kind = kindOf(i);
              const image = (
                <span ref={fade(i, 0)} className="block size-full origin-bottom">
                  <span className={cn('block size-full', kind === 'current' && 'scene-bob')}>
                    <img src={import.meta.env.BASE_URL + N_ISLE_PATH(isle.name)} alt="" draggable={false} className={cn('block size-full select-none', kind === 'ahead' && 'opacity-80')} />
                  </span>
                </span>
              );
              return i < stops.length ? (
                <button key={i} type="button" aria-label={stops[i].name[lang]} onClick={() => setOpened(i)} className="absolute z-20 transition-transform duration-100 active:scale-97" style={{ left: isle.x, top: isle.y, width: isle.w, height: isle.h }}>{image}</button>
              ) : (
                <div key={i} aria-hidden="true" className="absolute z-20" style={{ left: isle.x, top: isle.y, width: isle.w, height: isle.h }}>{image}</div>
              );
            })}
            <Light voyage={voyage} />
            {voyage.labels.map((at, i) => {
              const finish = i === stops.length;
              const kind = kindOf(i);
              const chip = 'flex flex-col items-start gap-0.5 whitespace-nowrap rounded-2xl bg-[var(--sailor-painted-chip)] px-3 pb-2 pt-1.5 shadow-[var(--sailor-painted-chip-shadow)]';
              const place = finish
                ? { top: at.y, left: at.x, transform: `translate(${rtl ? 0 : -100}%, -50%)` }
                : { top: at.y, left: at.x, transform: 'translate(-50%, -100%)' };
              if (finish) {
                return (
                  <span key={i} className="absolute z-20" style={place}><span ref={fade(i, 1)} className={cn('origin-bottom', chip)}>
                    <span className="text-[15px] font-semibold text-[var(--sailor-painted-ink)]">{t.finish}</span>
                    <span className="text-[13px] text-[var(--sailor-painted-muted)]">{t.finishWhen(demoDate(PLAN_DEMO.dueInDays, lang), PLAN_DEMO.dueInDays)}</span>
                  </span></span>
                );
              }
              const stop = stops[i];
              return (
                <button key={i} type="button" tabIndex={-1} onClick={() => setOpened(i)} className="absolute z-20 transition-transform duration-100 active:scale-97" style={place}>
                  <span ref={fade(i, 1)} className={cn('origin-bottom', chip)}>
                    <span className={cn('flex items-center gap-2 text-[15px] font-semibold', kind === 'ahead' ? 'text-[var(--sailor-painted-muted)]' : 'text-[var(--sailor-painted-ink)]')}>{stop.name[lang]}<Stars stop={stop} size={14} /></span>
                    {kind === 'done' && <span className="text-[13px] text-[var(--sailor-painted-muted)]">{t.doneOn(demoDate(-(stop.doneDaysAgo ?? 0), lang))}</span>}
                    {kind === 'current' && <span className="text-[13px] font-semibold text-[var(--sailor-sea-ink)]">{t.youAreHere}</span>}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[834px] px-4 pt-2 sm:px-8"><Badges lang={lang} onPicture /></div>
      </div>
      <SmallSheet open={opened !== undefined} onOpenChange={open => { if (!open) setOpened(undefined); }} lang={lang}>
        {opened !== undefined && <StopDetails stops={stops} index={opened} lang={lang} sailor />}
      </SmallSheet>
    </div>
  );
}

// Under the islands: each one's shallows (the sheet has none: code), the current one's ripples, and the route (white;
// sailed solid up to the current island, dots ahead) fading under the shallows.
function Water({ voyage, current, kindOf }: { voyage: ReturnType<typeof nVoyage>; current: number; kindOf: (i: number) => StopKind | 'finish' }) {
  return (
    <svg aria-hidden="true" width={W} height={voyage.height} className="pointer-events-none absolute inset-0 overflow-visible">
      <defs>
        <radialGradient id="nvoyage-shallows">
          <stop offset="0" stopColor={N_SHALLOWS.inner} stopOpacity="0.95" />
          <stop offset="0.62" stopColor={N_SHALLOWS.outer} stopOpacity="0.75" />
          <stop offset="1" stopColor={N_SHALLOWS.outer} stopOpacity="0" />
        </radialGradient>
        <mask id="nvoyage-route" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={voyage.height}>
          <rect width={W} height={voyage.height} fill="#FFFFFF" />
          {voyage.isles.map(({ shallows: s }, i) => <ellipse key={i} cx={s.cx} cy={s.cy} rx={s.rx * 0.8} ry={s.ry * 1.1} fill="#000000" />)}
        </mask>
      </defs>
      <g mask="url(#nvoyage-route)">
        {voyage.route.map((d, i) => {
          const sailed = current < 0 || i < current;
          return <path key={i} d={d} fill="none" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth={sailed ? 3 : 4} strokeLinecap="round" strokeDasharray={sailed ? undefined : '0.1 9'} />;
        })}
      </g>
      {voyage.isles.map(({ shallows: s }, i) => (
        <g key={i}>
          <ellipse cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} fill="url(#nvoyage-shallows)" opacity={kindOf(i) === 'ahead' ? 0.6 : 1} />
          {kindOf(i) === 'current' && [0, 1.6].map(delay => (
            <ellipse key={delay} className="voyage-ripple" style={{ animationDelay: `${delay}s`, transformOrigin: `${s.cx}px ${s.cy}px` }} cx={s.cx} cy={s.cy} rx={s.rx * 0.9} ry={s.ry * 0.9} fill="none" stroke="#FFFFFF" strokeWidth="2" />
          ))}
        </g>
      ))}
    </svg>
  );
}

// Over the islands: the volcano's and the chest's glows (breathing) and the chest's sparkles (twinkling).
function Light({ voyage }: { voyage: ReturnType<typeof nVoyage> }) {
  return (
    <svg aria-hidden="true" width={W} height={voyage.height} className="pointer-events-none absolute inset-0 overflow-visible">
      <defs>
        <radialGradient id="nvoyage-gold">
          <stop offset="0" stopColor={N_GOLD.mid} stopOpacity="0.95" />
          <stop offset="0.45" stopColor={N_GOLD.edge} stopOpacity="0.55" />
          <stop offset="1" stopColor={N_GOLD.edge} stopOpacity="0" />
        </radialGradient>
      </defs>
      {voyage.glows.map((g, i) => (
        <g key={i} className="n-breathe" style={{ transformOrigin: `${g.cx}px ${g.cy}px` }}><circle cx={g.cx} cy={g.cy} r={g.r} fill="url(#nvoyage-gold)" /></g>
      ))}
      {voyage.sparkles.map((s, i) => (
        <g key={i} transform={`translate(${s.x - s.size / 2} ${s.y - s.size / 2}) scale(${s.size / 10})`}>
          <path className="n-twinkle" style={{ animationDelay: `${s.delay}s`, transformOrigin: '5px 5px' }} d="M5 0 C5.6 3.6 6.4 4.4 10 5 C6.4 5.6 5.6 6.4 5 10 C4.4 6.4 3.6 5.6 0 5 C3.6 4.4 4.4 3.6 5 0Z" fill={N_GOLD.mid} />
        </g>
      ))}
    </svg>
  );
}

/** The plan page's background by day with N's voyage: the sky's colour at the scene's top edge (core nSkyTop), so the
 *  header and the sky meet with no edge (the user, 2026-11-29). By night none (the page keeps its own: its words are
 *  light, the sky is day). */
export function useNSkyTop(on: boolean): string | undefined {
  const width = useWindowWidth();
  const dark = useScheme() === 'dark';
  return on && !dark ? nSkyTop(width, N_PLAN_HORIZON) : undefined;
}
