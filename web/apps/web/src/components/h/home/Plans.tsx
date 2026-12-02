import { Children, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTargets, type LearningTarget } from '@edu-ai/core/api/learning';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import type { AppLang } from '@edu-ai/core/lang';
import { planCardDate, planOutlook, planPlace, planTitle, planWhen, usePlanWords } from '@edu-ai/core/lib/planWords';
import { planDemoTotals } from '@edu-ai/core/lib/planDemo';
import { PLAN_PATH_WORDS } from '@edu-ai/core/lib/planPathWords';
import { STATUS_TONE } from '@edu-ai/core/lib/targetLabels';
import { N_CARD, nCardIsle, nCardTilt } from '@edu-ai/core/lib/sailorNVoyage';
import { sailorV2Cards } from '../../../lib/sailorV2Archive';
import { cn } from '../../../lib/utils';
import { PlanWizard } from '../plan/PlanWizard';
import { PlanCreateCards, PlanCreateList } from './PlanCreate';
import { PlanCardStrip } from '../plan/PlanCardStrip';
import { planNatures, planSeas, type Nature } from '@edu-ai/core/lib/sailorPlanLayers';
import { useAppStyle, useAppStylePicked } from '../../../lib/appStyle';
import { Star } from '../plan/StopDetails';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { GemIcon } from '../GemIcon';
import { Loaded, Skeleton } from '../Loaded';
import { Notice } from '../Notice';
import { SectionHeader } from '../SectionHeader';
import { Fraction } from '../Fraction';
import tokens from '@edu-ai/tokens/tokens.json';

// Look H's status colours: core's (the phone's too).
const TONE = STATUS_TONE;

// A plan's card (home's «خططي», the book page's plans; the canvas's
// PlanCardA2): a strip of the trail's sea on top, its route the plan's
// progress toward the plan's island at the trailing edge (PlanCardStrip);
// under it the plan's name with what it covers and its status, then what's
// learned (the gem, "27/53") and when it's due. A tap opens the plan's page.
// `title`: what heads it in place of the plan's name (the book page: what it
// covers in the book, so no second line for it).
// `index`: its place in the row (Sailor 2's N cards take the theme's colours in turn by it).
export function PlanCard({ target, lang, onOpen, title: heading, seaAt, nature, index = 0 }: { target: LearningTarget; lang: AppLang; onOpen: () => void; title?: string; seaAt?: number; nature?: Nature; index?: number }) {
  const t = usePlanWords(lang);
  const { status, percent, learned, total } = planOutlook(target);
  const tone = status ? TONE[status] : undefined;
  const title = heading ?? planTitle(target, lang);
  // (no page range on the cards: the user, 2026-11-25)
  const place = heading ? undefined : planPlace(target, lang, { pages: false });
  const when = planWhen(target, lang);
  const sailor = useAppStyle() === 'sailor';
  const painted = useAppStylePicked() === 'sailorV2';
  const v2Cards = sailorV2Cards.use() ?? 'n';
  if (painted) return v2Cards === 'painted'
    ? <PaintedPlanCard target={target} lang={lang} onOpen={onOpen} title={title} nature={nature} />
    : <NPlanCard target={target} lang={lang} onOpen={onOpen} title={title} index={index} />;
  const strip = <PlanCardStrip uid={target.uid} percent={total > 0 ? percent : 0} color={`var(--color-${tone?.stroke ?? 'live'})`} label={t.itemsLearned(learned, total)} seaAt={seaAt} nature={nature} />;
  if (sailor) {
    // The kids' theme (the user's choice, 2026-11-16, option 3 of the lighter
    // cards, over a white card with a strip and over chips on the picture):
    // the pale nature picture fills the card (the route near its foot), the
    // name with its status, then what it covers, what's learned and when,
    // straight on the picture with a faint halo to keep them readable.
    const details = [place, total > 0 ? t.itemsOf(learned, total) : undefined, when].filter(Boolean).join(' · ');
    return (
      <div className="sailor-plan-card relative flex h-full min-h-[132px] flex-col overflow-hidden rounded-3xl transition-transform duration-100 has-[>button.plan-open:active]:scale-[0.99]">
        <PlanCardStrip fill uid={target.uid} percent={total > 0 ? percent : 0} color={`var(--color-${tone?.stroke ?? 'live'})`} label={t.itemsLearned(learned, total)} seaAt={seaAt} nature={nature} />
        <button type="button" aria-label={t.open(title)} onClick={onOpen} className="plan-open absolute inset-0 z-10 rounded-3xl" />
        <div className="sailor-plan-words pointer-events-none relative flex flex-col gap-1 px-4 pb-13 pt-2.5">
          <span className="flex items-start gap-2">
            <span dir={textDirection(title)} className="line-clamp-2 text-[17px] font-semibold leading-6">{title}</span>
            {status && tone && <span className={cn('mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[13px] font-semibold [text-shadow:none]', tone.chip, tone.ink)}>{t.status[status]}</span>}
          </span>
          {details && (
            <span className="sailor-plan-details flex items-start gap-1.5 text-[13px] font-medium leading-5 tabular-nums">
              {total > 0 && <span className="mt-0.5 shrink-0"><GemIcon size={14} /></span>}
              <span>{details}</span>
            </span>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="relative flex h-full flex-col overflow-hidden rounded-3xl bg-surface transition-transform duration-100 has-[>button.plan-open:active]:scale-[0.99]">
      {/* The card is the button, stretched over it. */}
      <button type="button" aria-label={t.open(title)} onClick={onOpen} className="plan-open absolute inset-0 z-10 rounded-3xl" />
      {strip}
      <div className="pointer-events-none flex flex-1 flex-col gap-2 px-4 pb-3.5 pt-3 sm:px-4.5">
        <span className="flex items-start justify-between gap-2">
          <span className="flex min-w-0 flex-col gap-0.5">
            <span dir={textDirection(title)} className="line-clamp-2 text-base font-semibold leading-6 text-text">{title}</span>
            {place && <span className="truncate text-xs text-text-faint tabular-nums">{place}</span>}
          </span>
          {status && tone && <span className={cn('shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium', tone.chip, tone.ink)}>{t.status[status]}</span>}
        </span>
        <span className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          {total > 0 && (
            // Learned of all with the knowledge icon (the words for screen readers).
            <span className="flex items-center gap-1 text-[13px] tabular-nums">
              <GemIcon size={16} />
              <span aria-hidden="true"><Fraction value={learned} total={total} valueClass="font-semibold text-text" totalClass="text-text-faint" /></span>
              <span className="sr-only">{t.itemsLearned(learned, total)}</span>
            </span>
          )}
          {when && <span className="text-xs text-text-muted tabular-nums">{when}</span>}
        </span>
      </div>
    </div>
  );
}

// «البحّار ٢»'s plan card (the user, 2026-11-29: the canvas's "Sailor v2 · home's plan cards", idea 1b): a slim picture
// card (24 corners, Sailor's sticker shadow, no hairline) on a painting of the plan's island alone at sea (forest /
// desert in turn, home's painting style: external/art-requests/10-plan-card-bg), the island at the trailing end
// (mirrored for left-to-right). On it, no boxes: the name and its date at the top (no status words, no tasks line);
// at the foot's leading side two chips alike, white with the sticker shadow (on a picture: no hairline): the stars collected (Sailor's star and the
// count, no words: tasks done, from core's sample plan like the islands page until the backend sends tasks) and how
// far (the percent). No bar, no flag, no ring. A soft light wash from the top keeps the words readable over the sky.
// The painting is daylight in both themes for now (night versions open), so its words and chips take the day's
// values in both (tokens sailor.painted).
function PaintedPlanCard({ target, lang, onOpen, title, nature }: { target: LearningTarget; lang: AppLang; onOpen: () => void; title: string; nature?: Nature }) {
  const t = usePlanWords(lang);
  const { percent, learned, total } = planOutlook(target);
  const stars = planDemoTotals();
  const rtl = lang === 'ar';
  const shown = total > 0 ? percent : 0;
  return (
    <div className="sailor-plan-card relative h-[92px] overflow-hidden rounded-3xl transition-transform duration-100 has-[>button.plan-open:active]:scale-[0.99]">
      <img src={`${import.meta.env.BASE_URL}sailor-v2/plan-card/${nature ?? 'forest'}.jpg`} alt="" draggable={false} className={cn('absolute inset-0 size-full object-cover', !rtl && '-scale-x-100')} />
      <span aria-hidden="true" className="painted-wash absolute inset-0" />
      <button type="button" aria-label={t.open(title)} onClick={onOpen} className="plan-open absolute inset-0 z-10 rounded-3xl" />
      <div className="pointer-events-none relative flex h-full flex-col justify-between px-3.5 pb-[9px] pt-2.5 text-(color:--sailor-painted-ink)">
        <span className="flex min-w-0 flex-col gap-px">
          <span dir={textDirection(title)} className="truncate text-[15px] font-semibold leading-5">{title}</span>
          <span className="text-[13px] leading-5 text-(color:--sailor-painted-muted) tabular-nums">{planCardDate(target, lang)}</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="painted-chip">
            <Star on size={16} />
            <span aria-hidden="true">{stars.tasksDone}</span>
            <span className="sr-only">{PLAN_PATH_WORDS[lang].tasksOf(stars.tasksDone, stars.tasks)}</span>
          </span>
          <span className="painted-chip">
            <span aria-hidden="true">{shown}%</span>
            <span className="sr-only">{t.itemsLearned(learned, total)}</span>
          </span>
        </span>
      </div>
    </div>
  );
}

// «البحّار ٢»'s plan card in N (the user, 2026-11-29: the canvas's "Sailor v2 · home's plan cards", idea 1c; the
// painted 1b above kept as an archived option, lib/sailorV2Archive), simplified step by step by the user: as Sailor's
// book card (a white-edged sticker, 16 corners, tilted a touch), one solid colour each in turn (tokens sailor.plan-cards), still, a small island from
// the N set in the bottom trailing corner (in turn along the row), 1b's light wash for the words; the name and date at
// the top, the stars as the book card's gem sticker over the top trailing corner, how far as a ring at the foot. Where it all goes is core's
// (lib/sailorNVoyage N_CARD, nCardIsle, nCardTilt).
// Day in both themes until N has night art (tokens sailor.painted).
const CARD_FILLS = tokens.sailor['plan-cards'].fill;

function NPlanCard({ target, lang, onOpen, title, index }: { target: LearningTarget; lang: AppLang; onOpen: () => void; title: string; index: number }) {
  const t = usePlanWords(lang);
  const { percent, learned, total } = planOutlook(target);
  const stars = planDemoTotals();
  const rtl = lang === 'ar';
  const shown = total > 0 ? percent : 0;
  const isle = nCardIsle(index);
  return (
    // As Sailor's book card (the user, 2026-11-29): a sticker, white-edged (3), 16 corners, the sticker shadow, tilted a
    // touch by the plan (core nCardTilt).
    <div className="relative">
    <div className="sailor-plan-card relative overflow-hidden rounded-[16px] border-[3px] border-surface transition-transform duration-100 has-[>button.plan-open:active]:scale-[0.99]" style={{ height: N_CARD.height, rotate: `${nCardTilt(target.uid)}deg` }}>
      {/* One solid colour per card, in turn along the row (the user, 2026-11-29: pale aqua, warm cream, pale gold and white
          all fine, "each card one"; tokens sailor.plan-cards). */}
      <span aria-hidden="true" className="absolute inset-0" style={{ background: CARD_FILLS[index % CARD_FILLS.length] }} />
      <span aria-hidden="true" className="painted-wash absolute inset-0" />
      {/* A small island in the bottom trailing corner (the user, 2026-11-29), the islands in turn along the row. */}
      <img src={import.meta.env.BASE_URL + isle.src} alt="" draggable={false} className="absolute select-none" style={{ ...(rtl ? { left: isle.inset } : { right: isle.inset }), bottom: isle.bottom, width: isle.w, height: isle.h }} />
      <button type="button" aria-label={t.open(title)} onClick={onOpen} className="plan-open absolute inset-0 z-10 rounded-[13px]" />
      <div className="pointer-events-none relative flex h-full flex-col justify-between pb-[9px] pe-16 ps-3.5 pt-2.5 text-(color:--sailor-painted-ink)">
        <span className="flex min-w-0 flex-col gap-px">
          <span dir={textDirection(title)} className="truncate text-[15px] font-semibold leading-5">{title}</span>
          <span className="text-[13px] leading-5 text-(color:--sailor-painted-muted) tabular-nums">{planCardDate(target, lang)}</span>
        </span>
        {/* How far, as a ring at the foot on the leading side (the user, 2026-11-29: switched with the stars): a white
            disc on the picture (the sticker shadow, no hairline), the track and Sailor's progress, the percent in it. */}
        <span className="relative flex size-11 items-center justify-center rounded-full bg-(--sailor-painted-chip) shadow-(--sailor-painted-chip-shadow)">
          <svg aria-hidden="true" width="44" height="44" viewBox="0 0 44 44" className="absolute inset-0 -rotate-90">
            <circle cx="22" cy="22" r="18" fill="none" stroke="var(--color-surface-2)" strokeWidth="3.5" />
            <circle cx="22" cy="22" r="18" fill="none" stroke="var(--sailor-progress)" strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${(2 * Math.PI * 18 * shown) / 100} ${2 * Math.PI * 18}`} />
          </svg>
          <span aria-hidden="true" className="relative text-[13px] font-bold tabular-nums text-(color:--sailor-painted-ink)">{shown}%</span>
          <span className="sr-only">{t.itemsLearned(learned, total)}</span>
        </span>
      </div>
    </div>
      {/* The stars collected, as the book card's gem sticker (the user, 2026-11-29): on the top trailing corner, over its
          edge, white-edged, the sand's tint, the sticker shadow (outside the card, so it isn't cut). */}
      <span className="sailor-star-chip pointer-events-none absolute -end-2 -top-2.5 inline-flex h-7.5 items-center gap-1 rounded-full border-[3px] border-surface px-2.5 text-[13px] font-semibold tabular-nums shadow-[var(--sailor-shadow-sticker)]">
        <Star on size={14} />
        <span aria-hidden="true">{stars.tasksDone}</span>
        <span className="sr-only">{PLAN_PATH_WORDS[lang].tasksOf(stars.tasksDone, stars.tasks)}</span>
      </span>
    </div>
  );
}

// خططي on home (the web's: a card per plan, then the kinds to start as a list; none, the kinds as cards (PlanCreate);
// a plan opens its page, /plans/:uid, its trail).
export function HomePlans({ lang }: { lang: AppLang }) {
  const t = usePlanWords(lang);
  const targets = useTargets();
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();
  const plans = targets.data;
  const painted = useAppStylePicked() === 'sailorV2';
  const v2Cards = sailorV2Cards.use() ?? 'n';
  // the skeleton as tall as the card it stands for: N's (core N_CARD), the painted 1b's 92, the others' 132
  const nCards = painted && v2Cards !== 'painted';
  const cardHeight = painted ? (nCards ? 'h-[133px]' : 'h-[92px]') : 'h-[132px]';
  // The kids' theme: each card's sea away from the card before's (core).
  const seas = useMemo(() => planSeas((plans ?? []).map(plan => plan.uid)), [plans]);
  const natures = useMemo(() => planNatures((plans ?? []).map(plan => plan.uid)), [plans]);

  return (
    <section aria-label={t.title} className="flex flex-col gap-2.5 sm:gap-3.5">
      <SectionHeader
        title={t.title}
        subtitle={t.subtitle}
        // (no New plan in the header: the kinds to start are in the section; the user, 2026-11-30)
      />
      <Loaded loading={targets.loading && !targets.data} placeholder={
        // The cards' shape in their row, the next one peeking.
        <PlanRow single={false} narrow={nCards}><Skeleton className={cn('rounded-3xl', cardHeight)} /><Skeleton className={cn('rounded-3xl', cardHeight)} /></PlanRow>
      }>
        {plans ? (
          plans.length > 0 ? (
            // One row to swipe, both looks (PlanRow); under it the kinds to start as one list (PlanCreate).
            <>
              <PlanRow single={plans.length === 1} narrow={nCards}>
                {plans.map((plan, i) => <PlanCard key={plan.uid} target={plan} lang={lang} seaAt={seas[i]} nature={natures[i]} onOpen={() => navigate(`/plans/${encodeURIComponent(plan.uid)}`)} index={i} />)}
              </PlanRow>
              <PlanCreateList lang={lang} onCreate={() => setCreating(true)} />
            </>
          ) : (
            // None yet: the kinds to start as cards, in place of the invitation (the user, 2026-11-30).
            <PlanCreateCards lang={lang} onCreate={() => setCreating(true)} />
          )
        ) : (
          !!targets.error && <Notice text={errorMessage(targets.error, lang)} action={{ label: t.retry, onClick: targets.reload }} />
        )}
      </Loaded>

      <PlanWizard open={creating} entry={{ from: 'home' }} lang={lang} onClose={() => setCreating(false)} />
    </section>
  );
}

// The plan cards in one row to swipe, both looks (home's, the book page's; the user, 2026-11-25: Sailor's over stacking
// them, then H's the same over its grid of two / three across):
// edge to edge, each card snapping to the start; on a phone a card takes most of the width with the next one peeking,
// wider two and a peek. A single plan takes the whole width on a phone, wider the same width as in a row.
// `narrow`: Sailor 2's N cards, 20% narrower (the user, 2026-11-29).
export function PlanRow({ single, narrow = false, children }: { single: boolean; narrow?: boolean; children: React.ReactNode }) {
  const widths = narrow ? (single ? '*:w-[80%] sm:*:w-[34%]' : '*:w-[62%] sm:*:w-[34%]') : single ? '*:w-full sm:*:w-[43%]' : '*:w-[78%] sm:*:w-[43%]';
  return (
    // (narrow: room above and below inside the scrolling row, so the tilted stickers' corners and shadows aren't cut, the
    // row's place kept with negative margins; 12 more above for the star stickers, as the library's books, 2026-11-30)
    <div className={cn('sailor-book-row -mx-3.5 flex snap-x snap-mandatory scroll-px-3.5 gap-3 overflow-x-auto px-3.5 sm:-mx-8 sm:scroll-px-8 sm:gap-3.5 sm:px-8', narrow ? '-mb-3 -mt-0.5 pb-4 pt-3.5' : 'pb-1', widths)}>
      {Children.map(children, child => <div className="shrink-0 snap-start">{child}</div>)}
    </div>
  );
}
