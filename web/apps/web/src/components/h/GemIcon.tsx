import type { GemFill } from '@edu-ai/core/api/bookDetails';
import { cn } from '../../lib/utils';

// The learned-item icon (docs/gems.md: the icon only, never the word): a cut
// gem. `dim`: not collected (an outline in the faint text colour). `fill`:
// progress (core's gemFill, itemGemFill): a faint outline (nothing learned
// yet), an outline in its colour (some: the middle level), or full (all of
// it). Its colour: the app's violet (learning in general), or, for a single
// item, its `level` of difficulty (the design system's colours under level
// names: basic the live teal, intermediate the amber, advanced the violet).
export type GemLevel = 'basic' | 'intermediate' | 'advanced';

type Palette = { top: string; body: string; lower: string; stripe: string; outline: string };
const GENERAL: Palette = { top: '#B9A6FF', body: '#8B6CFF', lower: '#6D45F0', stripe: '#5B2BD0', outline: 'text-[#8B6CFF]' };
const PALETTES: Record<GemLevel, Palette> = {
  // --color-live's.
  basic: { top: '#7ADBCF', body: '#14B8A6', lower: '#0F9A8B', stripe: '#0F766E', outline: 'text-live' },
  // The amber (--color-warning's values, as a level: not a warning).
  intermediate: { top: '#FCD27A', body: '#F59E0B', lower: '#D98606', stripe: '#9A5800', outline: 'text-warning' },
  advanced: GENERAL,
};

export function GemIcon({ size = 18, dim = false, fill, level, className }: { size?: number; dim?: boolean; fill?: GemFill; level?: GemLevel; className?: string }) {
  const state: GemFill = fill ?? (dim ? 'empty' : 'full');
  const palette = level ? PALETTES[level] : GENERAL;
  // (Lighter than the faint text: it shouldn't compete with the coloured ones.)
  if (state === 'empty') return <Outline size={size} className={cn('text-text-faint opacity-50', className)} />;
  if (state === 'full') return <Solid size={size} palette={palette} className={className} />;
  // Some learned: the gem's outline in its colour, no fill yet.
  return <Outline size={size} className={cn(palette.outline, className)} />;
}

function Facets({ palette }: { palette: Palette }) {
  return (
    <>
      <path d="M6 3h12l4 6-10 13L2 9z" fill={palette.body} />
      <path d="M2 9h20L12 22z" fill={palette.lower} />
      <path d="M6 3l3 6h6l3-6z" fill={palette.top} />
      <path d="M9 9l3 13 3-13z" fill={palette.stripe} opacity="0.5" />
    </>
  );
}

function Solid({ size, palette, className }: { size: number; palette: Palette; className?: string }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" className={cn('shrink-0', className)}>
      <Facets palette={palette} />
    </svg>
  );
}

function Outline({ size, className }: { size: number; className?: string }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" className={cn('shrink-0', className)}>
      <path d="M6 3h12l4 6-10 13L2 9z" />
      <path d="M2 9h20M9 9l3 13 3-13M6 3l3 6h6l3-6" />
    </svg>
  );
}
