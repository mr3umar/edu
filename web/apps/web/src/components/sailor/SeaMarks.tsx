import { useId } from 'react';
import { useScheme } from '../h/useScheme';

// The kids' theme «البحّار»'s small drawings for practice (docs/kids-theme.md;
// the canvas's "Sailor · practice" boards): the boat (where the learner is
// on a route), the flag (its end) and the companion's face (the sun by day,
// the moon by night) on buttons and scenes. Drawn for right to left (the
// boat sails toward the left); mirrored in English by the caller.

export function Boat({ width = 30, className }: { width?: number; className?: string }) {
  const dark = useScheme() === 'dark';
  const [hull, sail, edge] = dark ? ['#A9784A', '#EEF1FA', '#7FD3F5'] : ['#C98F55', '#FFFFFF', '#5CC3EE'];
  return (
    <svg aria-hidden width={width} height={Math.round(width * 0.87)} viewBox="0 0 30 26" className={className}>
      <path d="M16 2 V17 H5 Z" fill={sail} stroke={edge} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M18 5 V17 H25 Z" fill={sail} stroke={edge} strokeWidth="1.6" strokeLinejoin="round" opacity="0.9" />
      <path d="M16 2 L20 3.5 L16 5z" fill="#8E78FF" />
      <path d="M2 18 H28 L24 24 H7 Z" fill={hull} />
    </svg>
  );
}

export function Flag({ height = 22, className }: { height?: number; className?: string }) {
  const dark = useScheme() === 'dark';
  return (
    <svg aria-hidden width={Math.round((height * 18) / 22)} height={height} viewBox="0 0 18 22" className={className}>
      {/* The pennant flies toward the leading side (the user, 2026-11-25): drawn for Arabic, pointing right; a
          caller mirrors the mark in English, which turns it left — leading there too. */}
      <path d="M3 3 V21" stroke={dark ? '#A9784A' : '#7A4E29'} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M3 3 L16 7 L3 11z" fill="#8E78FF" stroke="var(--color-surface)" strokeWidth="1.6" strokeLinejoin="round" paintOrder="stroke" />
      <circle cx="3" cy="2.5" r="1.8" fill="#FFC93D" />
    </svg>
  );
}

// The companion's face, still (its live, animated self is AiCharacter):
// the sun's colours by day, the moon's by night (AiCharacter's SAILOR_SUN / _MOON).
export function CompanionFace({ size = 26, className }: { size?: number; className?: string }) {
  const dark = useScheme() === 'dark';
  const id = `cf${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [centre, edge, face] = dark ? ['#ECEDF0', '#C9D0D8', '#1E3F7A'] : ['#FFE08A', '#F2BE45', '#7A4A12'];
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 64 64" className={className}>
      <defs>
        <radialGradient id={id} cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor={centre} />
          <stop offset="1" stopColor={edge} />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="28" fill={`url(#${id})`} />
      <circle cx="24" cy="30" r="3" fill={face} />
      <circle cx="40" cy="30" r="3" fill={face} />
      <path d="M24 39 Q32 45 40 39" stroke={face} strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}
