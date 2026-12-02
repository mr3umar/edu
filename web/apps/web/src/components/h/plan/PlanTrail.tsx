import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { TargetMilestone } from '@edu-ai/core/api/learning';
import { gemFill } from '@edu-ai/core/api/bookDetails';
import type { AppLang } from '@edu-ai/core/lang';
import { PLAN_PAGE_WORDS } from '@edu-ai/core/lib/planPageWords';
import { TRAIL, trailLabelRoom, trailTagScale, type TrailLayout } from '@edu-ai/core/lib/planTrail';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { cn } from '../../../lib/utils';
import { GemIcon } from '../GemIcon';
import { startTrailMotion, windowView } from './trailMotion';
import { CloudShadows, SeaBands, TrailDefs, TrailEnds, TrailFlag, TrailIslandArt, TrailRouteLine, TrailSurf, TrailWorld } from './TrailArt';

// A plan's trail (docs/plan-trail.md): the paper sea across the page's width
// (fading out at its sides), the islands top to bottom in core's layout
// (trailLayout), each a button that opens its sheet (any island, any order),
// its label beside it on a pill (its name; the gem, how many learned of how
// many), section or book names on the sea, the flag at the end. Drawn at the
// world's size and scaled to the width it's given (the labels at their own
// sizes, placed by percent).
// Drawn again only when its layout, language or handler change: opening an
// island's sheet (the page's state) doesn't redraw the trail (INP).
export const PlanTrail = memo(PlanTrailView);

function PlanTrailView({ layout, lang, onOpen }: { layout: TrailLayout; lang: AppLang; onOpen: (milestone: TargetMilestone) => void }) {
  const t = PLAN_PAGE_WORDS[lang];
  const { width, height } = layout;
  const px = (x: number) => `${(x / width) * 100}%`;
  const py = (y: number) => `${(y / height) * 100}%`;
  const islands = useMemo(() => layout.islands.map((island, i) => ({ ...island, index: i })), [layout.islands]);
  // The drawing, made once per layout (hundreds of SVG elements and the
  // islands' outlines: not remade by a re-render).
  const art = useMemo(() => <PlanTrailArt layout={layout} lang={lang} />, [layout, lang]);
  const box = useRef<HTMLDivElement>(null);
  // The labels' size by the trail's drawn width (core's trailTagScale): a
  // phone's trail is a third of its world, its labels at full size crowded it.
  const [drawn, setDrawn] = useState(0);
  const tagScale = trailTagScale(drawn || width);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => setDrawn(el.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  // One island lifted at a time (its art and label: trail-focus): the one
  // under the pointer (hovered with a mouse, or pressed), else the one in the
  // middle of the view (the scroll, below). Set on the elements (no redraw).
  const lift = useRef({ pointer: -1, middle: -1, lifted: -1 });
  const applyLift = useCallback(() => {
    const state = lift.current;
    const next = state.pointer >= 0 ? state.pointer : state.middle;
    if (next === state.lifted) return;
    const parts = (index: number) => box.current?.querySelectorAll<Element>(`[data-island="${index}"]`) ?? [];
    if (state.lifted >= 0) parts(state.lifted).forEach(el => el.classList.remove('trail-focus'));
    if (next >= 0) parts(next).forEach(el => el.classList.add('trail-focus'));
    state.lifted = next;
  }, []);
  // Leaving (the island for its tag, or the tag for its island) waits a
  // moment: entering the other in that time keeps the lift (no drop and lift
  // again between the two).
  const leaveTimer = useRef<number | undefined>(undefined);
  const point = (index: number) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    window.clearTimeout(leaveTimer.current);
    const set = () => {
      lift.current.pointer = index;
      applyLift();
    };
    if (index < 0) leaveTimer.current = window.setTimeout(set, 90);
    else set();
  };
  useEffect(() => () => window.clearTimeout(leaveTimer.current), []);

  // As it scrolls (trailMotion, core's rules): islands settle in as they
  // come into view, the layers drift, the island in the middle of the view
  // lifts. (The clouds' speed-up while scrolling is off, 2026-11-08: it
  // lagged the scroll; they drift at their own pace.)
  useEffect(() => {
    const root = box.current;
    if (!root) return;
    return startTrailMotion(root, layout, windowView(root), index => {
      lift.current.middle = index;
      applyLift();
    });
  }, [layout, applyLift]);

  return (
    <div ref={box} className="relative w-full" style={{ aspectRatio: `${width} / ${height}` }}>
      {art}

      {/* Names on the sea: where a book (several books) or a section (topic islands) begins. */}
      {layout.pills.map((pill, i) => (
        <span
          key={i}
          dir={textDirection(pill.title)}
          className="absolute max-w-[40%] truncate rounded-full bg-[var(--trail-pill)] px-3.5 py-1 font-title text-[13px] font-semibold text-text shadow-[0_4px_12px_-6px_rgba(18,20,28,0.25)]"
          style={{ top: py(pill.y), scale: tagScale, transformOrigin: pill.side === 'right' ? 'right top' : 'left top', ...(pill.side === 'right' ? { right: `${100 - (pill.x / width) * 100}%` } : { left: px(pill.x) }) }}
        >
          {pill.title}
        </span>
      ))}

      {islands.map(island => {
        const m = island.milestone;
        const right = island.labelSide === 'right';
        // The label beside the island, on the side away from its object.
        const r = TRAIL.R + 14;
        return (
          // The island's own box covers the trail (so moving it keeps its
          // buttons and labels where they are); only the button takes taps.
          <div key={m.id} data-island={island.index} className="trail-island pointer-events-none absolute inset-0">
            {/* The island is the button (its shape's box). */}
            <button
              type="button"
              data-anchor={island.index}
              // Lifts under a mouse (hover screens only: a touch screen keeps
              // hover after a tap) and while a finger presses it; the button
              // itself stays put, so the lift can't slip out from under the pointer.
              onPointerEnter={e => { if (e.pointerType === 'mouse' && window.matchMedia('(hover: hover)').matches) point(island.index); }}
              onPointerLeave={() => point(-1)}
              onPointerDown={() => point(island.index)}
              onPointerUp={e => { if (e.pointerType !== 'mouse') point(-1); }}
              onPointerCancel={() => point(-1)}
              aria-label={t.islandLabel(m.title, m.learnedCount, m.itemsCount, m.done)}
              onClick={() => onOpen(m)}
              className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform duration-100 active:scale-97"
              style={{ left: px(island.x), top: py(island.y), width: px(160), height: py(110) }}
            />
            {/* Its label beside it, on the side away from its object. */}
            {/* Lined up against the island on either side, whatever the
                language (the pills inside read in their own direction). */}
            <div
              aria-hidden="true"
              dir="ltr"
              className={cn('trail-label pointer-events-none absolute flex flex-col', right ? 'items-start' : 'items-end')}
              // Scaled from its edge by the island (trailTagScale), no wider
              // than the room to the trail's side (trailLabelRoom: a long
              // name wraps rather than running out of the trail).
              style={{ top: py(island.y - 34), scale: tagScale, maxWidth: drawn ? trailLabelRoom(((right ? island.x + r : island.x - r) / width) * drawn, island.labelSide, drawn, tagScale, 220) : 220, transformOrigin: right ? 'left top' : 'right top', ...(right ? { left: px(island.x + r) } : { right: `${100 - ((island.x - r) / width) * 100}%` }) }}
            >
              {/* One box: the name, then the gem with "5 of 9" in the page's
                  direction (the box above is ltr only to line up). */}
              {/* A scrap of map paper (PlanTrail.css, trail-tag): warm parchment
                  with a wavy cut edge and a dashed chart frame, tilted a little
                  (alternating), stuck beside the island; the name, then the gem
                  and the count (a violet stamp once the island's done). */}
              {/* The tag opens the island too, and lifts with it under a mouse
                  or a finger (the island's button stays the one for keyboards
                  and screen readers: this one's out of the tab order). */}
              <button
                type="button"
                tabIndex={-1}
                onClick={() => onOpen(m)}
                onPointerEnter={e => { if (e.pointerType === 'mouse' && window.matchMedia('(hover: hover)').matches) point(island.index); }}
                onPointerLeave={() => point(-1)}
                onPointerDown={() => point(island.index)}
                onPointerUp={e => { if (e.pointerType !== 'mouse') point(-1); }}
                onPointerCancel={() => point(-1)}
                className="pointer-events-auto cursor-pointer text-start transition-transform duration-100 active:scale-97"
              >
              <span dir={lang === 'ar' ? 'rtl' : 'ltr'} className={cn('trail-tag flex min-w-24 flex-col items-start gap-1 px-3.5 pb-2.5 pt-2', island.index % 2 ? 'trail-tilt-a' : 'trail-tilt-b')}>
                <span dir={textDirection(m.title)} className="font-title text-[15px] font-semibold leading-5 text-[var(--trail-tag-ink)]">{m.title}</span>
                <span className="inline-flex items-center gap-1.5">
                  <GemIcon size={15} fill={gemFill(m.learnedCount, m.itemsCount)} />
                  <span className={cn('text-[12.5px] font-semibold tabular-nums', m.done ? 'rounded-full bg-[#7C5CFA] px-2 py-px text-white' : 'text-[var(--trail-tag-soft)]')}>{t.learnedOf(m.learnedCount, m.itemsCount)}</span>
                </span>
              </span>
              </button>
            </div>
          </div>
        );
      })}
      <span className="sr-only">{t.finish}</span>
    </div>
  );
}

// The trail's drawing alone (no labels or buttons): the sea and its bands,
// the paper world, the route, the islands, the flag, the clouds' shadows; at
// the world's size, scaled to its box. The page's trail draws its labels and
// buttons over it (the phone draws the same shapes natively: core's
// lib/trailShapes).
export function PlanTrailArt({ layout, lang }: { layout: TrailLayout; lang: AppLang }) {
  const { width, height } = layout;
  const view = `0 0 ${width} ${height}`;
  const north = lang === 'ar' ? 'ش' : 'N';
  const islands = layout.islands.map((island, i) => ({ ...island, index: i }));
  return (
    <>
        {/* Layers, back to front: the still paper (every filter: painted once),
            then only what moves (no filters: cheap to repaint each frame), so
            a wave never repaints the islands' shadows (TrailArt). */}
        {/* The sea: its deepest blue under everything, then its bands, each
            its own layer swaying gently (SeaBands). */}
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden bg-[var(--trail-sea-0)]">
          <SeaBands layout={layout} />
        </div>
        <svg aria-hidden="true" viewBox={view} className="plan-trail-world trail-layer absolute inset-0 size-full">
          <TrailDefs />
          <TrailWorld layout={layout} north={north} />
        </svg>
        <svg aria-hidden="true" viewBox={view} className="plan-trail-world trail-layer trail-alive absolute inset-0 size-full">
          <TrailWorld layout={layout} north={north} alive />
        </svg>
        <svg aria-hidden="true" viewBox={view} className="trail-layer trail-alive absolute inset-0 size-full">
          <TrailRouteLine layout={layout} />
          <TrailSurf layout={layout} />
        </svg>
        <svg aria-hidden="true" viewBox={view} className="trail-layer absolute inset-0 size-full">
          <TrailEnds layout={layout} />
          {islands.map(island => (
            <TrailIslandArt key={island.milestone.id} x={island.x} y={island.y} index={island.index} nature={island.nature} labelSide={island.labelSide} done={island.milestone.done} />
          ))}
        </svg>
        <svg aria-hidden="true" viewBox={view} className="trail-layer trail-alive absolute inset-0 size-full">
          <TrailFlag layout={layout} />
        </svg>
        {/* Clouds' shadows drifting over the sea and the islands (under the labels). */}
        <CloudShadows height={height} sea={layout.end.y - 90} />
    </>
  );
}
