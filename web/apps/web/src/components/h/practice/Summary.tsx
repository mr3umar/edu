import type { FlashcardRating, FlashcardsExtra, PracticeSession, QuizExtra } from '@edu-ai/core/api/practice';
import type { KnowledgeItem } from '@edu-ai/core/api/knowledgeItem';
import type { AppLang } from '@edu-ai/core/lang';
import { LEVEL_NAMES, itemText } from '@edu-ai/core/lib/learningNames';
import { itemGemFill } from '@edu-ai/core/api/bookDetails';
import { practiceItemChanges, practiceLearned, practiceLearnedUids, practiceTime } from '@edu-ai/core/lib/practiceList';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { cn } from '../../../lib/utils';
import { Fraction } from '../Fraction';
import { GemIcon } from '../GemIcon';
import { useAppStyle } from '../../../lib/appStyle';

const RATINGS: FlashcardRating[] = ['again', 'hard', 'good', 'easy'];
const RATING_COLOR: Record<FlashcardRating, string> = { again: 'var(--color-warning)', hard: 'var(--color-border-strong)', good: 'var(--color-live)', easy: 'var(--color-accent-fill)' };
const LEVEL_RANK = { low: 1, medium: 2, high: 3 } as const;

// A session's last screen (the canvas's PracticeFlashcardsDone /
// PracticeQuizDone; the phone's PracticeSummary): the big number (cards
// reviewed, or the score), how the cards were rated, newly learned and the
// time, each item's level before → after.
export function PracticeSummary({ session, what, itemsByUid, lang }: { session: PracticeSession; what: string; itemsByUid: ReadonlyMap<string, KnowledgeItem>; lang: AppLang }) {
  const t = PRACTICE_WORDS[lang];
  const quiz = session.kind === 'quiz';
  const extra = session.extra as (FlashcardsExtra & QuizExtra) | undefined;
  const total = extra?.total ?? session.count;
  const done = extra?.done ?? 0;
  const score = extra?.score ?? 0;
  const shownScore = Number.isInteger(score) ? String(score) : score.toFixed(1);
  const ratings = extra?.ratings;
  const rated = ratings ? RATINGS.reduce((sum, r) => sum + (ratings[r] ?? 0), 0) : 0;
  // Its items' levels before → after (its knowledgeItemsStates), and which
  // it made learned (its learnedItemUids).
  const changes = practiceItemChanges(session);
  const learnedUids = new Set(practiceLearnedUids(session));
  const newlyLearned = practiceLearned(session);
  // The kids' theme «البحّار» (docs/kids-theme.md): its cards with the
  // hairline, newly learned on violet, the time on sand. No picture over the
  // result (the user, 2026-11-25): the sea scene read as noise at this size,
  // and the painted kit may not stay — the number carries the screen in both
  // looks, over the sheet's own sky.
  const sailor = useAppStyle() === 'sailor';
  const card = sailor ? 'rounded-3xl bg-surface shadow-[0_0_0_1px_var(--color-card-ring)]' : 'rounded-xl bg-surface';
  return (
    <div className="flex flex-col gap-3 pt-2 animate-[h-fade-in_240ms_var(--ease-enter)]">
      <div className="flex flex-col items-center gap-1 pb-1 pt-2 text-center">
        <span dir={textDirection(what)} className="text-[15px] text-text-muted">{quiz ? t.quizDone(what) : t.cardsDone(what)}</span>
        <span className="font-title text-[72px] font-medium leading-[76px] tracking-tighter tabular-nums text-text">{quiz ? <Fraction value={shownScore} total={total} spaced /> : String(done)}</span>
        <span className={cn('text-text', sailor ? 'text-[17px] font-semibold' : 'text-[16px] font-medium')}>{quiz ? t.scoreLine(score, total) : t.cardsReviewed}</span>
      </div>
      {!quiz && ratings && rated > 0 && (
        <div className={cn('flex flex-col gap-3 p-4.5', card)}>
          <span className="text-[15px] font-semibold text-text">{t.howRecalled}</span>
          <div role="img" aria-label={RATINGS.map(r => `${t.ratings[r].name} ${ratings[r] ?? 0}`).join(lang === 'ar' ? '، ' : ', ')} className="flex h-3 gap-0.5 overflow-hidden rounded-full">
            {RATINGS.filter(r => (ratings[r] ?? 0) > 0).map(r => <span key={r} style={{ flex: ratings[r], backgroundColor: sailor && r === 'easy' ? 'var(--sailor-violet)' : RATING_COLOR[r] }} />)}
          </div>
          <div className="flex flex-wrap gap-x-3.5 gap-y-2">
            {RATINGS.map(r => (
              <span key={r} className="flex items-center gap-1.5 text-[13px] text-text">
                <span className="size-2.5 rounded-full" style={{ backgroundColor: sailor && r === 'easy' ? 'var(--sailor-violet)' : RATING_COLOR[r] }} />
                {t.ratings[r].name} <span className="tabular-nums">{ratings[r] ?? 0}</span>
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="flex gap-2.5">
        <Stat label={t.newlyLearned} value={`+${newlyLearned}`} icon={<GemIcon size={24} dim={!newlyLearned} />} line={t.items(newlyLearned)} tinted={newlyLearned > 0} sailor={sailor ? 'violet' : undefined} />
        <Stat label={t.time} value={practiceTime(session.durationSeconds, lang)} line={t.fromStart} sailor={sailor ? 'sand' : undefined} />
      </div>
      {changes.length > 0 && (
        <div className={cn('px-4.5 pb-1.5 pt-4', card)}>
          <span className="block pb-1.5 text-[15px] font-semibold text-text">{t.itemsInIt}</span>
          {changes.map(change => {
            const item = itemsByUid.get(change.knowledgeItemUid);
            const name = item ? itemText(item, lang).name : '';
            const learned = learnedUids.has(change.knowledgeItemUid) || (!!change.to && LEVEL_RANK[change.to] >= 2 && (!change.from || LEVEL_RANK[change.from] < 2));
            return (
              <div key={change.knowledgeItemUid} className="flex min-h-12 items-center gap-2.5 border-t border-surface-3">
                <span dir={textDirection(name)} className="line-clamp-2 flex-1 text-[14px] font-medium text-text">{name}</span>
                {/* Its knowledge before and after, as the gem shows it everywhere
                    (core's itemGemFill: outline, half, full); the levels' names
                    for screen readers. */}
                <span className="flex shrink-0 items-center gap-1.5">
                  <GemIcon size={20} fill={itemGemFill(change.from)} level={item?.difficulty} />
                  <span aria-hidden="true" className="text-[12px] text-text-faint">{lang === 'ar' ? '←' : '→'}</span>
                  <GemIcon size={20} fill={itemGemFill(change.to)} level={item?.difficulty} />
                  <span className="sr-only">{`${LEVEL_NAMES[change.from ?? 'none'][lang]} ${lang === 'ar' ? '←' : '→'} ${LEVEL_NAMES[change.to ?? 'none'][lang]}`}</span>
                </span>
                {learned && <span className={cn('rounded-full bg-live-tint py-0.5 font-semibold text-live-ink', sailor ? 'px-2.5 text-[13px]' : 'px-2 text-[11px]')}>{t.learnedIt}</span>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// `icon`: beside the value (the knowledge gem by what's newly learned).
// `sailor`: the kids' theme's tint for it (violet, sand), always tinted.
function Stat({ label, value, icon, line, tinted = false, sailor }: { label: string; value: string; icon?: React.ReactNode; line: string; tinted?: boolean; sailor?: 'violet' | 'sand' }) {
  if (sailor) {
    return (
      <div className={cn('flex flex-1 flex-col gap-0.5 rounded-[22px] px-4 py-3.5', sailor === 'violet' ? 'bg-[var(--sailor-violet-tint)] text-[var(--sailor-violet-ink)]' : 'sailor-start-cards')}>
        <span className="text-[13px]">{label}</span>
        <span className="flex items-center gap-2">
          <span className="font-title text-[30px] font-semibold leading-[38px] tabular-nums">{value}</span>
          {icon}
        </span>
        <span className="text-[13px]">{line}</span>
      </div>
    );
  }
  return (
    <div className={cn('flex flex-1 flex-col gap-0.5 rounded-xl p-4', tinted ? 'bg-live-tint text-live-ink' : 'bg-surface')}>
      <span className={cn('text-[13px]', !tinted && 'text-text-muted')}>{label}</span>
      <span className="flex items-center gap-2">
        <span className={cn('font-title text-[30px] font-medium leading-9 tabular-nums', !tinted && 'text-text')}>{value}</span>
        {icon}
      </span>
      <span className={cn('text-[12px]', !tinted && 'text-text-muted')}>{line}</span>
    </div>
  );
}

