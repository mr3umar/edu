// The goal on a plan's bar (home's plan cards, the plan's sheet; the
// phone's PlanCard): a pennant on a tall pole, its foot just before the
// bar's end (3 in, its middle), the pennant flying back over the bar; in the
// bar's track colour, the bar's own once the plan is done. Placed in the
// bar's `relative` box; the label above keeps clear of it (pe-6).
export function PlanFlag({ color }: { color: string }) {
  return (
    <svg width={14} height={28} viewBox="0 0 14 28" aria-hidden className="absolute end-[3px] bottom-0.5 ltr:-scale-x-100">
      <path d="M1.5 27V1" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <path d="M1.5 1.5 12.5 6 1.5 10.5z" fill={color} stroke={color} strokeWidth={1.5} strokeLinejoin="round" />
    </svg>
  );
}
