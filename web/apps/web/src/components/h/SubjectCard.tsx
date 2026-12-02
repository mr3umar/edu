import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { AppLang } from '@edu-ai/core/lang';
import { PLAN_WIZARD_WORDS } from '@edu-ai/core/lib/planWizardWords';
import { cn } from '../../lib/utils';
import { SubjectIcon } from '../learning/SubjectIcon';
import { GemIcon } from './GemIcon';
import { useSubjectInfo } from './useSubjectInfo';
import { RING, useSailor } from './scope/wizardStyle';

const TILTS = [-4, 3, -3, 4];

// A subject as a card: the plan and practice wizards' subject step, and home's map section (the user, 2026-11-18:
// the same cards in both). Its name, icon and what's learned in it.
// - Standard look: on the subject's tint, its icon, name and learned count.
// - Sailor (the user's pick, 2026-11-16: idea 2 of the canvas's "Sailor · plan wizard: subject tiles"): white with the
//   hairline, the icon on a tilted sticker in its tint, a wave of its tint at the foot; chosen, it fills with its tint,
//   raised, with a tick (never a ring).
// A choice (`on` + `onSelect`: a radio, `mark` its tick or box) or a link (`to`).
export function SubjectCard({ subjectKey, learned, index, lang, on = false, mark, onSelect, to }: {
  subjectKey: string; learned: number; index: number; lang: AppLang;
  on?: boolean; mark?: ReactNode; onSelect?: () => void; to?: string;
}) {
  const t = PLAN_WIZARD_WORDS[lang];
  const info = useSubjectInfo(lang), tint = info.tint(subjectKey), name = info.name(subjectKey);
  const sailor = useSailor();
  const root = (className: string, style: React.CSSProperties | undefined, children: ReactNode) => to
    ? <Link to={to} className={className} style={style}>{children}</Link>
    : <button type="button" role="radio" aria-checked={on} onClick={onSelect} className={className} style={style}>{children}</button>;
  if (sailor) {
    return root(
      cn('relative flex flex-col items-start gap-2 overflow-hidden rounded-3xl px-3.5 pb-7.5 pt-3.5 text-start text-text transition-transform duration-100 active:scale-97', on ? 'scale-[1.03] shadow-[var(--sailor-shadow-float)]' : cn('bg-surface', RING)),
      on ? { backgroundColor: tint.fill } : undefined,
      <>
        {on && mark && <span className="absolute end-2.5 top-2.5">{mark}</span>}
        <SubjectIcon subjectKey={subjectKey} size={56} onTint={on} className={cn('rounded-[18px]', !on && 'shadow-[var(--sailor-shadow-sticker)]')} style={{ transform: `rotate(${TILTS[index % TILTS.length]}deg)` }} />
        <span className="text-[17px] font-semibold">{name}</span>
        <span className="flex items-center gap-1.5 text-[13px] text-text-muted"><GemIcon size={14} dim={!learned} /> {t.learnedIn(learned)}</span>
        {!on && (
          <svg aria-hidden viewBox="0 0 160 34" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-[34px] w-full">
            <path d="M0 14 C30 4 60 22 90 12 S140 4 160 12 V34 H0Z" fill={tint.fill} />
          </svg>
        )}
      </>,
    );
  }
  return root(
    cn('flex flex-col items-start gap-3 rounded-[22px] p-4 text-start transition-transform duration-100 active:scale-97', on && 'shadow-[0_0_0_2.5px_var(--color-primary)]'),
    { backgroundColor: tint.fill, color: tint.ink },
    <>
      <span className="flex w-full items-center justify-between">
        <SubjectIcon subjectKey={subjectKey} size={40} onTint />
        {on && mark}
      </span>
      <span className="text-[17px] font-semibold">{name}</span>
      <span className="flex items-center gap-1.5 text-[13px]"><GemIcon size={14} /> {t.learnedIn(learned)}</span>
    </>,
  );
}
