import type { GemLevel } from './GemIcon';

// A difficulty's chip (its label beside the gem): the design system's chip,
// its tint and its ink (live, the amber, accent), no border.
export const GEM_LEVEL_INK: Record<GemLevel, string> = {
  basic: 'bg-live-tint text-live-ink',
  intermediate: 'bg-warning-tint text-warning-ink',
  advanced: 'bg-accent-tint text-accent',
};
