import { trailMiddleIsland, type TrailLayout, type TrailView } from '@edu-ai/core/lib/planTrail';

// The trail's motion as it scrolls (PlanTrail),
// on the drawn elements themselves (the art isn't drawn again): the layers
// marked data-depth-x / -y move by that many px times how far the page has
// scrolled (0–1); the island nearest the middle of the view is reported
// (`onMiddle`: it lifts). Every island is drawn from the start (2026-11-13,
// the user's call: they used to settle in as they came into view, which read
// as drawing late). Where the view is comes from `source` (the window's
// scroll). Which island is in the middle is core's (lib/planTrail). None for
// reduced motion.
export type TrailViewSource = {
  read: () => TrailView & { progress: number };
  listen: (changed: () => void) => () => void;
};

// The window's scroll, for a trail in the page (`root`, the trail's box).
export function windowView(root: HTMLElement): TrailViewSource {
  return {
    read: () => {
      const range = document.documentElement.scrollHeight - window.innerHeight;
      return { top: -root.getBoundingClientRect().top, height: window.innerHeight, progress: range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0 };
    },
    listen: changed => {
      window.addEventListener('scroll', changed, { passive: true });
      window.addEventListener('resize', changed, { passive: true });
      return () => {
        window.removeEventListener('scroll', changed);
        window.removeEventListener('resize', changed);
      };
    },
  };
}

export function startTrailMotion(root: HTMLElement, layout: TrailLayout, source: TrailViewSource, onMiddle: (index: number) => void): () => void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const scale = () => root.clientWidth / layout.width;
  const layers = [...root.querySelectorAll<HTMLElement | SVGElement>('[data-depth-x], [data-depth-y]')].map(el => ({
    el,
    x: Number(el.dataset.depthX ?? 0),
    y: Number(el.dataset.depthY ?? 0),
  }));
  let frame = 0;
  const update = () => {
    frame = 0;
    const view = source.read();
    for (const { el, x, y } of layers) el.style.transform = `translate(${(x * view.progress).toFixed(1)}px, ${(y * view.progress).toFixed(1)}px)`;
    onMiddle(trailMiddleIsland(layout, scale(), view));
  };
  const changed = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  update();
  const stop = source.listen(changed);
  return () => {
    stop();
    if (frame) cancelAnimationFrame(frame);
  };
}
