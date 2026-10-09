import type { SVGProps } from 'react';

// The conversation: two overlapping speech bubbles, the user's outlined
// behind and the tutor's filled in front, with "…" cut out of it. Drawn for
// left-to-right; mirror it in RTL.
export const ChatIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    {/* Stops short of the front bubble, so it reads as behind it. */}
    <path d="M15 6V5a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11l3.5-3.5H6" />
    <path
      fill="currentColor"
      stroke="none"
      fillRule="evenodd"
      d="M9.5 7.5h11a2 2 0 0 1 2 2v13l-4.5-4h-8.5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z
         M11.5 11.8a1.2 1.2 0 1 0 0 2.4a1.2 1.2 0 1 0 0-2.4z
         M15 11.8a1.2 1.2 0 1 0 0 2.4a1.2 1.2 0 1 0 0-2.4z
         M18.5 11.8a1.2 1.2 0 1 0 0 2.4a1.2 1.2 0 1 0 0-2.4z"
    />
  </svg>
);
