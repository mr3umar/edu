import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { Flashcard as Card, FlashcardRating } from '@edu-ai/core/api/practice';
import type { AppLang } from '@edu-ai/core/lang';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { cn } from '../../../lib/utils';
import { Button } from '../Button';
import { useReducedMotion } from '../useScheme';
import { Rich } from './Rich';
import { useAppStyle } from '../../../lib/appStyle';
import { SailorIcon } from '../../sailor/SailorIcon';

const FLIP_MS = 420;
// A swipe this share of the card's width (or flicked this fast, px/ms) turns it.
const SWIPE_TURN = 0.33;
const SWIPE_FLICK = 0.6;
const RATINGS: FlashcardRating[] = ['again', 'hard', 'good', 'easy'];
const RATING_CLASS: Record<FlashcardRating, string> = {
  again: 'bg-warning-tint text-warning-ink',
  hard: 'bg-surface-2 text-text',
  good: 'bg-live-tint text-live-ink',
  easy: 'bg-accent-tint text-subject-violet-ink',
};
// The kids' theme's: Hard white with the hairline, Easy on violet (the boards).
const SAILOR_RATING_CLASS: Record<FlashcardRating, string> = {
  again: 'bg-warning-tint text-warning-ink',
  hard: 'bg-surface text-text shadow-[0_0_0_1px_var(--color-card-ring)]',
  good: 'bg-live-tint text-live-ink',
  easy: 'bg-[var(--sailor-violet-tint)] text-[var(--sailor-violet-ink)]',
};

// A card (the canvas's PracticeFlashcardFront / Back; the phone's
// FlashcardPane): its front; a tap, Space or Enter turns it over sideways to
// its back (the front's text small above the answer), and on, round to the
// front again: always onward, never back (the angle goes 0 → 180 → 360). A
// sideways drag turns it too, following the pointer the way it goes; let go
// past a third (or flicked), it turns on that way, else it settles back.
// Reduced motion: the faces cross-fade.
export function FlashcardFace({ card, flipped, onFlip, lang }: { card: Card; flipped: boolean; onFlip: () => void; lang: AppLang }) {
  const t = PRACTICE_WORDS[lang];
  const reduced = useReducedMotion();
  const box = useRef<HTMLButtonElement>(null);
  // Where it's going, and where it is while dragged.
  const [goal, setGoal] = useState(flipped ? 180 : 0);
  const [drag, setDrag] = useState<number>();
  const start = useRef<{ x: number; at: number; moved: boolean }>(undefined);

  // Turned by state (a tap, a key, Turn over): on forward, unless a swipe
  // already set the way.
  const goingToBack = Math.abs(Math.round(goal / 180)) % 2 === 1;
  if (goingToBack !== flipped) setGoal(goal + 180);

  const angle = drag ?? goal;
  const facing = Math.cos((angle * Math.PI) / 180);
  const transition = drag === undefined && !reduced ? `transform ${FLIP_MS}ms var(--ease-move), opacity 0ms linear ${FLIP_MS / 2}ms` : 'none';

  const onPointerDown = (event: React.PointerEvent) => {
    start.current = { x: event.clientX, at: performance.now(), moved: false };
  };
  const onPointerMove = (event: React.PointerEvent) => {
    const from = start.current;
    if (!from) return;
    const dx = event.clientX - from.x;
    if (!from.moved && Math.abs(dx) < 12) return;
    if (!from.moved) {
      from.moved = true;
      box.current?.setPointerCapture(event.pointerId);
    }
    const width = box.current?.offsetWidth || 320;
    setDrag(goal + Math.max(-1, Math.min(1, dx / width)) * 180);
  };
  const onPointerUp = (event: React.PointerEvent) => {
    const from = start.current;
    start.current = undefined;
    if (!from?.moved) return;
    const width = box.current?.offsetWidth || 320;
    const dx = event.clientX - from.x;
    const speed = dx / Math.max(1, performance.now() - from.at);
    setDrag(undefined);
    if (Math.abs(dx / width) > SWIPE_TURN || Math.abs(speed) > SWIPE_FLICK) {
      setGoal(goal + ((Math.abs(speed) > SWIPE_FLICK ? speed : dx) > 0 ? 180 : -180));
      onFlip();
    }
  };
  // A drag isn't also a click.
  const swallowClick = useRef(false);
  useEffect(() => {
    if (drag !== undefined) swallowClick.current = true;
  }, [drag]);

  // The kids' theme «البحّار» (docs/kids-theme.md; the canvas's "Sailor ·
  // practice"): a deck (two tinted cards peek out behind), the card's foot a
  // wave of the sea's tints, its type as a tag on the front.
  const sailor = useAppStyle() === 'sailor';
  const face = cn('absolute inset-0 flex flex-col bg-surface p-5.5 [backface-visibility:hidden]', sailor ? 'overflow-hidden rounded-[28px] shadow-[0_0_0_1px_var(--color-card-ring),var(--sailor-shadow-float)]' : 'rounded-2xl');
  const hint = cn('flex items-center justify-center gap-1.5 text-[13px]', sailor ? 'relative z-[1] mb-6 text-[var(--sailor-sea-ink)]' : 'text-text-faint');
  return (
    <button
      ref={box}
      type="button"
      aria-label={flipped ? t.turnBack : t.turnOver}
      aria-expanded={flipped}
      onClick={() => {
        if (swallowClick.current) {
          swallowClick.current = false;
          return;
        }
        onFlip();
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        start.current = undefined;
        setDrag(undefined);
      }}
      className="relative size-full touch-pan-y select-none text-start [perspective:1200px] active:scale-[0.99]"
    >
      {sailor && (
        <>
          <span aria-hidden className="absolute inset-x-3.5 -bottom-2.5 top-2.5 rotate-3 rounded-[28px] bg-[var(--sailor-sand-tint)]" />
          <span aria-hidden className="absolute inset-x-2 -bottom-1.5 top-1.5 -rotate-[2.5deg] rounded-[28px] bg-[var(--sailor-sea-tint)]" />
        </>
      )}
      <span
        aria-hidden={flipped}
        className={face}
        style={reduced
          ? { opacity: (1 + facing) / 2, transition: drag === undefined ? 'opacity 200ms' : 'none' }
          : { transform: `rotateY(${angle}deg)`, opacity: facing > 0 ? 1 : 0, transition }}
      >
        {sailor && (
          <span className="sailor-start-cards inline-flex h-8 items-center gap-1.5 self-center rounded-full pe-3 ps-2 text-[13px] font-semibold">
            <SailorIcon name="cards" size={20} />
            {t.kinds.flashcards.name}
          </span>
        )}
        {sailor && <CardWave />}
        <span className="flex flex-1 flex-col items-center justify-center gap-2.5 text-center">
          <Rich text={card.front.text} className={cn('font-semibold text-text', sailor ? 'text-[26px] leading-[38px]' : 'text-[24px] leading-9')} />
          {!!card.front.note && <Rich text={card.front.note} className="text-[14px] leading-[22px] text-text-muted" />}
        </span>
        <span className={hint}>
          <RotateCcw className="size-4" strokeWidth={2} aria-hidden />
          {t.tapToTurn}
        </span>
      </span>
      <span
        aria-hidden={!flipped}
        className={face}
        style={reduced
          ? { opacity: (1 - facing) / 2, transition: drag === undefined ? 'opacity 200ms' : 'none' }
          : { transform: `rotateY(${angle - 180}deg)`, opacity: facing > 0 ? 0 : 1, transition }}
      >
        {sailor && <CardWave />}
        <Rich text={card.front.text} className={cn('text-text-muted', sailor ? 'text-[15px] leading-6' : 'text-[14px] leading-[22px]')} />
        <span className="flex flex-1 flex-col justify-center gap-4">
          <Rich text={card.back.text} className="text-[19px] font-medium leading-8 text-text" />
          {!!card.back.note && (
            <span className={cn('p-3.5 text-center', sailor ? 'rounded-[18px] bg-[var(--sailor-sand-tint)] text-[var(--sailor-sand-ink)] [&_*]:text-inherit' : 'rounded-lg bg-surface-2')}>
              <Rich text={card.back.note} className="text-[16px] leading-[26px] text-text" />
            </span>
          )}
        </span>
        <span className={hint}>
          <RotateCcw className="size-4" strokeWidth={2} aria-hidden />
          {t.tapToTurnBack}
        </span>
      </span>
    </button>
  );
}

// The kids' theme card's foot: two waves of the sea's tints.
function CardWave() {
  return (
    <svg aria-hidden viewBox="0 0 340 56" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-14 w-full">
      <path d="M0 22 C40 8 80 34 120 22 S200 8 240 22 S310 34 340 20 V56 H0Z" fill="var(--sailor-sea-tint)" />
      <path d="M0 36 C50 26 90 46 140 36 S230 26 270 38 S320 42 340 34 V56 H0Z" fill="var(--sailor-level-low)" opacity="0.6" />
    </svg>
  );
}

// Its buttons: Turn over, or once its back was seen (turned back or not),
// "How well did you recall it?" and the four ratings (in one row from 640).
export function FlashcardActions({ turned, onFlip, onRate, busy, lang, big }: {
  // The kids' theme's bigger main button (PracticeView's).
  big?: string;
  turned: boolean;
  onFlip: () => void;
  onRate: (rating: FlashcardRating) => void;
  busy: boolean;
  lang: AppLang;
}) {
  const t = PRACTICE_WORDS[lang];
  const sailor = useAppStyle() === 'sailor';
  if (!turned) {
    return (
      <Button className={big} onClick={onFlip}>
        <RotateCcw className="size-[18px]" strokeWidth={2} aria-hidden />
        {t.turnOver}
      </Button>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <p className={cn('text-center font-semibold text-text', sailor ? 'text-[15px]' : 'text-[14px]')}>{t.howWell}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {RATINGS.map(rating => (
          <button
            key={rating}
            type="button"
            aria-label={`${t.ratings[rating].name}${lang === 'ar' ? '، ' : ', '}${t.ratings[rating].line}`}
            disabled={busy}
            onClick={() => onRate(rating)}
            className={cn('flex flex-col items-center justify-center transition-transform duration-100 active:scale-97', sailor ? cn('h-16 gap-0.5 rounded-[18px]', SAILOR_RATING_CLASS[rating]) : cn('h-15 rounded-button', RATING_CLASS[rating]), busy && 'opacity-60')}
          >
            <span className={cn('font-semibold', sailor ? 'text-[16px]' : 'text-[15px]')}>{t.ratings[rating].name}</span>
            <span className={cn('opacity-85', sailor ? 'text-[13px]' : 'text-[11px]')}>{t.ratings[rating].line}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
