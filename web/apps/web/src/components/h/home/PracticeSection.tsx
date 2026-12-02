import { Link, useNavigate } from 'react-router-dom';
import { Check, ChevronRight } from 'lucide-react';
import type { PracticeSession } from '@edu-ai/core/api/practice';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { usePracticeName } from '@edu-ai/core/hooks/usePracticeName';
import type { AppLang } from '@edu-ai/core/lang';
import { ringPractices, practiceDone, practiceLearned, practiceResult, practiceScore, practiceWhen } from '@edu-ai/core/lib/practiceList';
import { PRACTICE_ART_BOX, practiceArt, practiceIcon, type PracticeArtInk } from '@edu-ai/core/lib/practiceArt';
import { PRACTICE_WORDS, usePracticeWords } from '@edu-ai/core/lib/practiceWords';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { cn } from '../../../lib/utils';
import { Button } from '../Button';
import { Notice } from '../Notice';
import { SectionHeader } from '../SectionHeader';
import { openPracticeStart, practicePath } from '../practice/practiceStart';
import { Fraction } from '../Fraction';
import { GemIcon } from '../GemIcon';
import { useAppStyle } from '../../../lib/appStyle';
import { PracticeArt } from '../../sailor/PracticeArt';
import { SailorIcon } from '../../sailor/SailorIcon';

import { FLASHCARDS_COUNT, QUIZ_COUNT } from '@edu-ai/core/api/practice';

// The rings of sessions: hidden for now (the user, 2026-11-30), the row to every session in their place; kept in code.
const SHOW_RINGS = false;

// تماريني (docs/practice.md; the phone's PracticeSection), on the book page since 2026-11-30 (home's before, in the five-block home (the user's call, 2026-10-30)): its title and line with Practice, the
// sessions as a row of rings (to carry on, then the latest ended, ending with a tile to every session), then a card
// to start each type; no last practice (the user, 2026-11-20). Both looks the same shape and order (H since
// 2026-11-25, the user's call: Sailor's idea in H's own look). Which: core's.
//
// The section itself, home's design (the user, 2026-11-30: moved to the book page, as the better one): `practices` the
// sessions to show (the book's on its page), `entry` where the start sheet opens from.
export function PracticeSection({ lang, practices, entry, subtitle }: {
  lang: AppLang;
  practices: { data?: PracticeSession[]; error?: unknown; reload: () => void };
  entry: { from: 'home' } | { from: 'book'; bookUid: string };
  subtitle: string;
}) {
  const t = usePracticeWords(lang);
  const whatOf = usePracticeName(lang);
  // the sessions to carry on, then the latest ended filling the row: core's
  const rings = practices.data ? ringPractices(practices.data) : [];
  const sailor = useAppStyle() === 'sailor';
  return (
    <section aria-label={t.myPractice} className="flex flex-col gap-2.5 sm:gap-3.5">
      <SectionHeader
        title={t.myPractice}
        subtitle={subtitle}
        // (no + Practice in its header: the start cards are under it; the user, 2026-11-30)
      />
      {practices.error && !practices.data ? (
        <Notice text={errorMessage(practices.error, lang)} action={{ label: t.tryAgain, onClick: practices.reload }} />
      ) : (
        // (the start cards at once, not waiting on the list: on the book page the contents came first and were pushed
        // down as it loaded; the user, 2026-11-30)
        (
          <>
            {/* A card to start each type, the start sheet opened on it: «ابدأ لعبة البطاقات» / «ابدأ ورقة عمل» (2026-11-30), and how many
                from what's learned (the default count; the cards due wait on the backend). Sailor: the boards' pictures
                on sand / the sea's tint (the canvas's practice option 5); H: its type mark on a white card. */}
            {/* One size on every screen, not stretched to the row (the user, 2026-11-30): 136 wide and upright (20% smaller, the user, 2026-11-30, with the plans' start cards; 168 before) (a 10% smaller try reverted, the user, 2026-11-30), side by side
                from the leading side (before: a grid filling the row, kept to 400 on a wider screen). */}
            <div className="flex gap-3">
              {(['flashcards', 'quiz'] as const).map(kind => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => openPracticeStart({ ...entry, kind })}
                  className={cn('flex w-[136px] shrink-0 flex-col gap-2 rounded-3xl px-3 pb-3.5 pt-3 text-start transition-transform duration-100 active:scale-[0.98]', sailor ? (kind === 'quiz' ? 'sailor-start-quiz' : 'sailor-start-cards') : 'bg-surface text-text')}
                >
                  {sailor ? <span className="block h-[80px]"><PracticeArt kind={kind} /></span> : <StartArt kind={kind} />}
                  <span className="px-1 text-[15px] font-semibold">{t.startNew[kind]}</span>
                  <span className={cn('px-1 text-[13px]', !sailor && 'text-text-muted')}>{t.fromLearned(kind === 'quiz' ? t.questions(QUIZ_COUNT) : t.cards(FLASHCARDS_COUNT))}</span>
                </button>
              ))}
            </div>
            {/* The sessions as a row of rings, under the start cards since 2026-11-30 (the user; over them before) (the user's pick for Sailor, 2026-11-20, over a group
                card under them, strips on the start cards and a boat card; H's too since 2026-11-25), each its type's
                icon in a ring of how far it got, its topic under it; scrolling sideways when there are more. */}
            {SHOW_RINGS && rings.length > 0 && <PracticeRings rings={rings} whatOf={whatOf} lang={lang} />}
            {/* Every session: the row to the practices page (the rings hidden, the user 2026-11-30; with them, their
                last tile) */}
            {(!SHOW_RINGS || rings.length === 0) && <SeeAll lang={lang} alone label={PRACTICE_WORDS[lang].pastPractices} />}
          </>
        )
      )}
    </section>
  );
}

export function SeeAll({ lang, alone = false, label }: { lang: AppLang; alone?: boolean; label?: string }) {
  return (
    // (pressed, a row tints — the platform's standard for a row, 2026-11-26; in a card with a little room each side,
    // the line above drawn where its edge was)
    <Link to="/practices" className={cn('see-all relative flex min-h-12 items-center justify-between gap-2 text-[14px] font-semibold text-text transition-colors duration-100', alone ? 'rounded-3xl bg-surface px-4.5 active:bg-surface-2' : "-mx-2.5 rounded-xl px-2.5 before:absolute before:inset-x-2.5 before:top-0 before:h-px before:bg-surface-3 before:content-[''] active:bg-surface-2")}>
      {label ?? PRACTICE_WORDS[lang].seeAll}
      <ChevronRight className="size-[18px] text-text-muted rtl:-scale-x-100" strokeWidth={2} />
    </Link>
  );
}

// H's drawing of what the practice gives (core's practiceArt; the user's pick, 2026-11-25, canvas
// «بطاقات بدء التمرين», option 2): on one neutral panel for both types, the accent on the «؟» and the ✓ alone —
// Sailor's idea in H's colours, not its two tints. The colours are the theme's (styles.css), so dark follows.
// (the theme's colours, styles.css, so dark follows; the rings' icons too)
const INK: PracticeArtInk = {
  paper: 'var(--practice-paper)',
  edge: 'var(--practice-edge)',
  rule: 'var(--practice-rule)',
  accent: 'var(--color-accent)',
  onAccent: 'var(--color-surface)',
  chosen: 'var(--color-accent-tint)',
};
function StartArt({ kind }: { kind: 'flashcards' | 'quiz' }) {
  const art = practiceArt(kind, INK);
  return (
    <span className="block h-[76px] rounded-[14px] bg-surface-2 px-1 py-1.5">
      <svg aria-hidden viewBox={PRACTICE_ART_BOX[kind]} width="100%" height="100%" className="block" dangerouslySetInnerHTML={{ __html: art }} />
    </span>
  );
}

function KindMark({ kind, large = false }: { kind: PracticeSession['kind']; large?: boolean }) {
  // The kids' theme: its own icons for the types (a list's marks, the user's call
  // 2026-11-16), on the sea's tint for a quiz, on sand for cards.
  if (useAppStyle() === 'sailor') {
    return (
      <span className={cn('flex shrink-0 items-center justify-center', kind === 'quiz' ? 'sailor-start-quiz' : 'sailor-start-cards', large ? 'size-13 rounded-[16px]' : 'size-9 rounded-[12px]')}>
        <SailorIcon name={kind === 'quiz' ? 'quiz' : 'cards'} size={large ? 36 : 28} />
      </span>
    );
  }
  // H: the rings' drawing (core's practiceIcon) on the start cards' neutral panel (the user, 2026-11-26: the practices
  // page styled as home's rings)
  return (
    <span className={cn('flex shrink-0 items-center justify-center bg-surface-2', large ? 'size-12 rounded-[15px]' : 'size-9 rounded-[11px]')}>
      <svg aria-hidden width={large ? 34 : 26} height={large ? 34 : 26} viewBox="0 0 32 32" dangerouslySetInnerHTML={{ __html: practiceIcon(kind === 'quiz' ? 'quiz' : 'flashcards', INK) }} />
    </span>
  );
}

// A session to carry on: its kind, what it's on, how far (or being
// prepared), Carry on (where it was left).
export function CarryOnCard({ session, what, lang }: { session: PracticeSession; what: string; lang: AppLang }) {
  const t = usePracticeWords(lang);
  const sailor = useAppStyle() === 'sailor';
  const navigate = useNavigate();
  const { done, total } = practiceDone(session);
  const open = () => navigate(practicePath(session.uid, what, session.kind));
  if (sailor) {
    // The kids' theme (the boards' card): the mark, «أسئلة · الجبر» with how
    // far at its end, a wider bar under it, Carry on round.
    return (
      <div className="relative flex items-center gap-3 rounded-3xl bg-surface p-3 shadow-[0_0_0_1px_var(--color-card-ring)]">
        <button type="button" aria-label={t.carryOnLabel(what)} onClick={open} className="absolute inset-0 rounded-3xl" />
        <KindMark kind={session.kind} large />
        <span className="pointer-events-none relative flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="flex items-baseline justify-between gap-2">
            <span dir={textDirection(what)} className="truncate text-[15px] font-semibold text-text">{t.kinds[session.kind].name} · {what}</span>
            {session.status !== 'preparing' && <span className="shrink-0 text-[13px] tabular-nums text-text-muted">{t.doneOf(done, total)}</span>}
          </span>
          {session.status === 'preparing' ? (
            <span className="text-[13px] text-text-muted">{t.being}</span>
          ) : (
            <span className="h-2 overflow-hidden rounded-full bg-surface-3">
              <span className="block h-full rounded-full bg-[var(--sailor-progress)]" style={{ width: `${total ? Math.round((done / total) * 100) : 0}%` }} />
            </span>
          )}
        </span>
        <button type="button" onClick={open} className="relative h-10 shrink-0 rounded-[16px] bg-primary px-3.5 text-[15px] font-semibold text-primary-foreground transition-transform duration-100 active:scale-97">{t.carryOn}</button>
      </div>
    );
  }
  // H: Sailor's layout in H's look (the user, 2026-11-26): «أسئلة · الجبر» with how far at its end, the wider bar
  // under it, Carry on; no hairline, the bar in the learned teal.
  return (
    <div className="relative flex items-center gap-3 rounded-3xl bg-surface p-3.5">
      <button type="button" aria-label={t.carryOnLabel(what)} onClick={open} className="absolute inset-0 rounded-3xl" />
      <KindMark kind={session.kind} large />
      <span className="pointer-events-none relative flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="flex items-baseline justify-between gap-2">
          <span dir={textDirection(what)} className="truncate text-[15px] font-semibold text-text">{t.kinds[session.kind].name} · {what}</span>
          {session.status !== 'preparing' && <span className="shrink-0 text-[13px] tabular-nums text-text-muted">{t.doneOf(done, total)}</span>}
        </span>
        {session.status === 'preparing' ? (
          <span className="text-[13px] text-text-muted">{t.being}</span>
        ) : (
          <span className="h-2 overflow-hidden rounded-full bg-surface-3">
            <span className="block h-full rounded-full bg-live" style={{ width: `${total ? Math.round((done / total) * 100) : 0}%` }} />
          </span>
        )}
      </span>
      <Button className="relative h-10 rounded-[13px] px-4 text-sm" onClick={open}>{t.carryOn}</Button>
    </div>
  );
}

// What a finished session made learned: the gem (an outline for none), "+n"
// and the word, the words for screen readers.
function LearnedBadge({ session, lang }: { session: PracticeSession; lang: AppLang }) {
  const n = practiceLearned(session);
  const t = usePracticeWords(lang);
  return (
    <span className="inline-flex items-center gap-1 text-[12px]">
      <GemIcon size={14} dim={!n} />
      <span aria-hidden="true" className={cn('font-semibold tabular-nums', n ? 'text-text' : 'text-text-faint')}>+{n}</span>
      <span aria-hidden="true" className="text-text-muted">{t.learnedIt}</span>
      <span className="sr-only">{`${t.newlyLearned} ${t.items(n)}`}</span>
    </span>
  );
}

// A session ended: what, its kind and when, its score or cards and what it made learned; opens its summary.
export function RecentRow({ session, what, lang, first = false }: { session: PracticeSession; what: string; lang: AppLang; first?: boolean }) {
  const t = usePracticeWords(lang);
  const when = practiceWhen(session.finishedAt ?? session.createdAt, lang);
  const score = practiceScore(session);
  // (Sailor's hairline between rows: none by night, kids-theme.md)
  const sailor = useAppStyle() === 'sailor';
  return (
    // (pressed, the row tints — the platform's standard for a row: edge to edge, the card clipping its corners; the line
    // between from where the text starts; the user, 2026-11-30, every look, over a little room each side)
    <Link to={practicePath(session.uid, what, session.kind)} className={cn('relative flex min-h-15 items-center gap-3 px-4.5 py-2.5 transition-colors duration-100 active:bg-surface-2', !first && cn("before:absolute before:end-0 before:start-[66px] before:top-0 before:h-px before:content-['']", sailor ? 'before:bg-[var(--color-card-ring)]' : 'before:bg-surface-3'))}>
      <KindMark kind={session.kind} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span dir={textDirection(what)} className="truncate text-[14px] font-medium text-text">{what}</span>
        <span className="text-xs text-text-muted">{[t.kinds[session.kind].name, when].filter(Boolean).join(' · ')}</span>
      </span>
      {/* At the end: a quiz's score in the page's direction (the score first on
          the reading side), cards their words; under it what it made learned,
          with the knowledge gem (an outline when nothing). */}
      <span className="flex shrink-0 flex-col items-end gap-0.5">
        {score ? (
          // The score, then what it counts («صحيحة» / "correct").
          <span className="inline-flex items-baseline gap-1">
            <span aria-hidden="true" className="font-title text-[15px] font-medium tabular-nums text-text"><Fraction value={score.score} total={score.total} /></span>
            <span aria-hidden="true" className="text-[12px] text-text-muted">{t.correct}</span>
            <span className="sr-only">{t.correctOf(score.score, score.total)}</span>
          </span>
        ) : (
          <span className="font-title text-[15px] font-medium tabular-nums text-text">{practiceResult(session, lang)}</span>
        )}
        <LearnedBadge session={session} lang={lang} />
      </span>
    </Link>
  );
}


// ── the sessions as rings ──

// The row of rings (home's practice, the book page's; both looks): the sessions (core's ringPractices), then a last
// tile to every session in place of a See all row under it (the user, 2026-11-20); scrolling sideways when there are more.
export function PracticeRings({ rings, whatOf, lang }: { rings: { session: PracticeSession; ended: boolean }[]; whatOf: (session: PracticeSession) => string; lang: AppLang }) {
  const sailor = useAppStyle() === 'sailor';
  return (
    <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
      {rings.map(({ session, ended }) => <RingCarryOn key={session.uid} session={session} what={whatOf(session)} lang={lang} ended={ended} />)}
      <Link to="/practices" className="flex w-[84px] shrink-0 flex-col items-center gap-1.5 transition-transform duration-100 active:scale-95">
        <span className={cn('flex size-[72px] items-center justify-center rounded-full text-text', sailor ? 'bg-surface-2 shadow-[0_0_0_1px_var(--color-card-ring)]' : 'bg-surface')}>
          <ChevronRight className="size-7 rtl:-scale-x-100" strokeWidth={2.25} aria-hidden="true" />
        </span>
        <span className="line-clamp-2 text-center text-[12.5px] font-semibold leading-4 text-text">{PRACTICE_WORDS[lang].seeAll}</span>
      </Link>
    </div>
  );
}

// The rings: a small round tile, its type's icon inside a ring of how far it got, the topic under it. `ended`: the ring
// full in the learned teal with a check on it, opening its summary (the row filled with the latest ended: core's
// ringPractices). Sailor: its own icons, the ring in its progress colour; H: Sailor's icons drawn as the start cards'
// pictures (core's practiceIcon: paper, grey writing, the accent on the «؟» and the ✓; the user, 2026-11-26), the ring
// in the accent.
export function RingCarryOn({ session, what, lang, ended = false }: { session: PracticeSession; what: string; lang: AppLang; ended?: boolean }) {
  const t = usePracticeWords(lang);
  const { done, total } = practiceDone(session), at = ended ? 1 : total ? done / total : 0, r = 30, c = 2 * Math.PI * r;
  const label = ended ? `${what}${lang === 'ar' ? '، ' : ', '}${practiceResult(session, lang)}` : t.carryOnLabel(what);
  const sailor = useAppStyle() === 'sailor';
  return (
    <Link to={practicePath(session.uid, what, session.kind)} aria-label={label} className="flex w-[84px] shrink-0 flex-col items-center gap-1.5 transition-transform duration-100 active:scale-95">
      <span className={cn('relative flex size-[72px] items-center justify-center rounded-full bg-surface', sailor && 'shadow-[0_0_0_1px_var(--color-card-ring)]')}>
        <svg aria-hidden viewBox="0 0 72 72" className="absolute inset-0 -rotate-90 rtl:scale-y-[-1]">
          <circle cx="36" cy="36" r={r} fill="none" stroke="var(--color-surface-3)" strokeWidth="5" />
          {/* Nothing done yet draws no arc: a round cap with no arc behind it reads as a dot over the ring. */}
          {at > 0 && <circle cx="36" cy="36" r={r} fill="none" stroke={ended ? 'var(--color-live)' : sailor ? 'var(--sailor-progress)' : 'var(--color-accent-fill)'} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${c * at} ${c}`} />}
        </svg>
        {sailor
          ? <SailorIcon name={session.kind === 'quiz' ? 'quiz' : 'cards'} size={34} />
          : <svg aria-hidden width={34} height={34} viewBox="0 0 32 32" className="relative" dangerouslySetInnerHTML={{ __html: practiceIcon(session.kind === 'quiz' ? 'quiz' : 'flashcards', INK) }} />}
        {ended && (
          <span aria-hidden className="absolute -bottom-0.5 -end-0.5 flex size-6 items-center justify-center rounded-full bg-live text-white shadow-[0_0_0_2.5px_var(--color-surface)]">
            <Check className="size-3.5" strokeWidth={3} />
          </span>
        )}
      </span>
      <span dir={textDirection(what)} className="line-clamp-2 text-center text-[12.5px] font-medium leading-4 text-text">{what}</span>
    </Link>
  );
}
