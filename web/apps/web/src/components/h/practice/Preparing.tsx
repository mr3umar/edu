import { useAppStyle } from '../../../lib/appStyle';
import { Boat, CompanionFace } from '../../sailor/SeaMarks';

// While the session is prepared (the canvas's PracticePreparing; the
// phone's): the shape of a question, its lines lighting up one after another
// as though being written (a CSS sweep, h-prep-row), and what's happening.
// Reduced motion: the whole card breathes slowly instead (styles.css).
const ROWS = ['h-6.5 w-1/3 rounded-md bg-surface-3', 'h-5 w-11/12 rounded-md bg-surface-3', 'h-5 w-2/3 rounded-md bg-surface-3', 'h-15 rounded-[18px] bg-surface-2', 'h-15 rounded-[18px] bg-surface-2', 'h-15 rounded-[18px] bg-surface-2', 'h-15 rounded-[18px] bg-surface-2'];

export function Preparing({ title, line }: { title: string; line: string }) {
  if (useAppStyle() === 'sailor') return <SailorPreparing title={title} line={line} />;
  return (
    <div className="flex flex-1 flex-col gap-3.5 pt-4">
      <div className="flex flex-col gap-3.5 rounded-2xl bg-surface p-5">
        {ROWS.map((row, i) => (
          <span key={i} className={`h-prep-row block ${row}`} style={{ animationDelay: `${(i * 1600) / ROWS.length}ms` }} />
        ))}
      </div>
      <div aria-live="polite" className="flex flex-col items-center gap-1 pt-1.5 text-center">
        <span className="font-title text-[17px] font-semibold text-text">{title}</span>
        <span className="text-[14px] text-text-muted">{line}</span>
      </div>
    </div>
  );
}

// The kids' theme «البحّار» (docs/kids-theme.md; the canvas's "Sailor ·
// practice: being written"): the companion over the sea, a bubble of dots
// coming one after another as it writes, the boat rocking on the waves
// (styles.css, sailor-prep-*; still with reduced motion).
function SailorPreparing({ title, line }: { title: string; line: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 pb-16 pt-6 text-center">
      <div aria-hidden className="relative h-[210px] w-full max-w-[300px] overflow-hidden rounded-[28px] bg-[linear-gradient(180deg,var(--sailor-sky),var(--color-surface))] shadow-[0_0_0_1px_var(--color-card-ring)]">
        <CompanionFace size={84} className="absolute start-1/2 top-4.5 -translate-x-1/2 rtl:translate-x-1/2 drop-shadow-[0_0_16px_var(--sailor-companion-glow)]" />
        <span className="absolute start-[30px] top-[34px] flex gap-[5px] rounded-[16px] rounded-es-[4px] bg-surface px-3 py-2.5 shadow-[var(--sailor-shadow-sticker)]">
          {[0, 1, 2].map(i => <span key={i} className="sailor-prep-dot size-2.5 rounded-full bg-[var(--sailor-sea)]" style={{ animationDelay: `${i * 220}ms` }} />)}
        </span>
        <svg viewBox="0 0 320 120" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[120px] w-full">
          <path d="M0 60 C40 48 80 72 120 60 S200 48 240 60 S300 72 320 58 V120 H0Z" fill="var(--sailor-wave-1)" />
          <path d="M0 80 C50 70 90 90 140 80 S230 70 270 82 S310 86 320 78 V120 H0Z" fill="var(--sailor-wave-2)" />
          <path d="M0 100 C40 92 80 108 120 100 S200 92 240 100 S300 108 320 98 V120 H0Z" fill="var(--sailor-wave-3)" />
        </svg>
        <span className="sailor-prep-boat absolute bottom-[52px] end-[92px] ltr:-scale-x-100"><Boat width={44} /></span>
      </div>
      <div aria-live="polite" className="flex flex-col items-center gap-1">
        <span className="font-title text-[20px] font-semibold text-text">{title}</span>
        <span className="text-[15px] text-text-muted">{line}</span>
      </div>
    </div>
  );
}
