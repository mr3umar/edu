import { partCard, type PartLift } from '../lib/partLift';

// Drawn in its own layer, over the page's image and under the companion's
// writing and laser (they stay on top of it): a copy of the page cut to the
// part, casting a shadow. It lets taps through.
export default function PagePartLift({ lift, size, imageUrl, pageUid, warm }: {
  lift: PartLift | undefined;
  // The page is the current one: its image is kept ready for a lift (the
  // first lift waited for the browser to prepare it, later ones didn't).
  warm: boolean;
  size: { w: number; h: number };
  imageUrl: string | undefined;
  pageUid: string;
}) {
  if (!imageUrl) return null;
  if (!lift) return warm ? <image className='page-part-lift-warm' href={imageUrl} width={size.w} height={size.h} preserveAspectRatio='none' /> : null;
  const id = `lift-${pageUid}`;
  const { coordinates: c } = lift.part;
  const card = partCard(lift.part, size);
  return (
    <g
      className='page-part-lift'
      data-phase={lift.phase}
      data-was={lift.phase === 'leaving' ? lift.was : undefined}
    >
      <defs>
        <clipPath id={`${id}-clip`}>
          <rect {...card} />
        </clipPath>
        <filter id={`${id}-shadow`} x='-30%' y='-30%' width='160%' height='170%'>
          <feDropShadow dx='0' dy={size.w * 0.004} stdDeviation={size.w * 0.004} floodOpacity='0.18' />
          <feDropShadow dx='0' dy={size.w * 0.014} stdDeviation={size.w * 0.016} floodOpacity='0.22' />
        </filter>
      </defs>
      <rect className='page-part-lift-dim' x={0} y={0} width={size.w} height={size.h} />
      <g className='page-part-lift-card' style={{ transformOrigin: `${c.x + c.width / 2}px ${c.y + c.height / 2}px` }}>
        {/* The shadow from the card's own box (filtering the page-sized
            copy blurred the whole page each frame, slowing the lift). */}
        <rect {...card} fill='#fff' filter={`url(#${id}-shadow)`} />
        <g clipPath={`url(#${id}-clip)`}>
          <image href={imageUrl} x={0} y={0} width={size.w} height={size.h} preserveAspectRatio='none' />
        </g>
      </g>
    </g>
  );
}
