import type React from 'react';
import { GLARE_SWEEP_MS, glareSchedule } from '@edu-ai/core/lib/partsGlare';
import type { PagePart } from './PagePartMarker';
import { partCard } from '../lib/partLift';

// The parts' glare (the "glare" look, run by PagePartsGlare; when: core's
// partsGlare), drawn in HTML over the page rather than in its SVG: each part
// a box (a plain rectangular clip: a rounded one made the browser build a
// mask per part) holding a faint rounded tint that comes and goes and a
// leaning band of light, as wide as half the part, that slides across it, both moved by transform and opacity
// only, so the browser animates them on the graphics side without redrawing
// the page each frame (in SVG, every frame was redrawn on the main thread,
// and taps waited behind it). Mirrored in RTL, so it sweeps in the reading
// direction. Mounted only while a glare runs.
export default function PageGlareLayer({ glare, parts, size, rtl }: {
  // The run (0: none); a new run starts the animations afresh.
  glare: number;
  parts: PagePart[];
  size: { w: number; h: number };
  rtl: boolean;
}) {
  if (!glare) return null;
  const { steps } = glareSchedule(parts);
  return (
    <div
      key={glare}
      className='page-glare-layer'
      data-rtl={rtl ? '' : undefined}
      style={{ '--glare-ms': `${GLARE_SWEEP_MS}ms` } as React.CSSProperties}
      aria-hidden='true'
    >
      {steps.map(({ part, delayMs }) => {
        const card = partCard(part, size);
        // The band's lean reaches past its ends by this much, as a share of
        // the page's height (so the sweep starts and ends clear of the box).
        const lean = (card.height / size.h) * 0.19;
        return (
          <div
            key={part.id}
            className='page-glare-part'
            style={{
              left: `${(card.x / size.w) * 100}%`,
              top: `${(card.y / size.h) * 100}%`,
              width: `${(card.width / size.w) * 100}%`,
              height: `${(card.height / size.h) * 100}%`,
              '--glare-delay': `${delayMs}ms`,
              '--glare-lean': `calc(var(--page-h) * ${lean.toFixed(4)})`,
            } as React.CSSProperties}
          >
            <div className='page-glare-tint' />
            <div className='page-glare-band' />
          </div>
        );
      })}
    </div>
  );
}
