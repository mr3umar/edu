import { useLayoutEffect, useRef, useState } from 'react';
import { Check, GripVertical, Lightbulb, X } from 'lucide-react';
import tokens from '@edu-ai/tokens/tokens.json';
import type { QuizOption, QuizQuestion, QuizQuestionContent } from '@edu-ai/core/api/practice';
import type { AppLang } from '@edu-ai/core/lang';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import {
  fillPlaceholders, moveOption, nextBlank, pairNumbers, partMark, scorePercent, setBlank, solutionFor, tapLeft, tapRight, toggleOption,
  type PartMark, type QuizDraft,
} from '@edu-ai/core/lib/quizDraft';
import { looksLikeHtml } from '@edu-ai/core/lib/richText';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { cn } from '../../../lib/utils';
import { useScheme } from '../useScheme';
import { Rich } from './Rich';
import { useAppStyle } from '../../../lib/appStyle';
import { SailorIcon } from '../../sailor/SailorIcon';

const LETTERS: Record<AppLang, string[]> = { ar: ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح'], en: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] };
type Words = (typeof PRACTICE_WORDS)['ar'];

// A text's plain form (for labels and the right-answer lines).
const plain = (html: string) => (looksLikeHtml(html) ? new DOMParser().parseFromString(html, 'text/html').body.textContent?.trim() ?? '' : html);

// A mark's colours: right teal, not right orange (calm, never red).
const MARK = {
  right: { box: 'bg-live-tint', ink: 'text-live-ink', badge: 'bg-live' },
  wrong: { box: 'bg-warning-tint', ink: 'text-warning-ink', badge: 'bg-warning' },
} as const;
const markOf = (mark: PartMark) => (mark ? MARK[mark] : undefined);
// The kids' theme «البحّار» (docs/kids-theme.md; the canvas's "Sailor ·
// practice"): cards with the hairline ring, the sea's tint for what's chosen,
// round letter bubbles, the sea / sand / violet pairs for matching.
const useSailor = () => useAppStyle() === 'sailor';
const RING = 'shadow-[0_0_0_1px_var(--color-card-ring)]';
const SAILOR_PAIRS = [
  { tint: 'var(--sailor-sea-tint)', ink: 'var(--sailor-sea-ink)', dot: 'var(--sailor-sea)' },
  { tint: 'var(--sailor-sand-tint)', ink: 'var(--sailor-sand-ink)', dot: 'var(--sailor-wood)' },
  { tint: 'var(--sailor-violet-tint)', ink: 'var(--sailor-violet-ink)', dot: 'var(--sailor-violet)' },
];

// A question (the canvas's PracticeQuiz* artboards; the phone's
// QuestionPane): what's asked (its {{blank}} placeholders filled), how to
// answer it by its type, the hint and Skip while unanswered; once checked,
// each option, blank or pair marked, the right answer where it wasn't, and
// why. The draft and its rules are core's (lib/quizDraft).
export function QuestionPane({ question, draft, setDraft, answered, hintOpen, onHint, onSkip, busy, scope, lang }: {
  question: QuizQuestion;
  draft: QuizDraft | undefined;
  setDraft: (draft: QuizDraft) => void;
  answered: boolean;
  hintOpen: boolean;
  onHint: () => void;
  onSkip: () => void;
  busy: boolean;
  scope: string;
  lang: AppLang;
}) {
  const t = PRACTICE_WORDS[lang];
  const { content } = question;
  const sub = subtitle(content, draft, t);
  const sailor = useSailor();
  const kindLine = content.type === 'trueFalse' ? t.trueOrFalse : sub;
  return (
    <div className="flex flex-col gap-4">
      {sailor ? (
        // The question in a card: what it's on, how to answer it (a tag), what's asked (a true/false statement too).
        <div className={cn('flex flex-col gap-3 rounded-3xl bg-surface px-4.5 pb-5 pt-4', RING)}>
          {!!scope && <span className="text-[13px] font-medium text-text-muted">{scope}</span>}
          {!!kindLine && (
            <span className="sailor-start-quiz inline-flex h-8 items-center gap-1.5 self-start rounded-full pe-3 ps-2 text-[13px] font-semibold">
              <SailorIcon name="quiz" size={20} />
              {kindLine}
            </span>
          )}
          <Rich text={fillPlaceholders(question.prompt, content, draft)} className="font-title text-[20px] font-semibold leading-8 text-text" />
        </div>
      ) : (
      <div className="flex flex-col gap-1.5">
        {!!scope && <span className="text-[13px] font-medium text-text-muted">{scope}</span>}
        {content.type === 'trueFalse' ? (
          <span className="text-[14px] text-text-muted">{t.trueOrFalse}</span>
        ) : (
          <>
            <Rich text={fillPlaceholders(question.prompt, content, draft)} className="font-title text-[21px] font-semibold leading-8 text-text" />
            {!answered && !!sub && <span className="text-[14px] text-text-muted">{sub}</span>}
          </>
        )}
      </div>
      )}

      {draft && <Body question={question} draft={draft} setDraft={setDraft} answered={answered} lang={lang} />}

      {!answered && (
        <>
          {hintOpen && !!question.hint && (
            <div className="flex gap-2.5 rounded-[18px] bg-surface-2 p-3.5 animate-[h-fade-in_240ms_var(--ease-enter)]">
              <Lightbulb className="size-5 shrink-0 text-text-muted" strokeWidth={2} aria-hidden />
              <Rich text={fillPlaceholders(question.hint, content, draft)} className="text-[15px] leading-6 text-text" />
            </div>
          )}
          <div className="flex items-center justify-between">
            {!!question.hint && !hintOpen ? (
              <button type="button" onClick={onHint} className="inline-flex h-11 items-center gap-1.5 rounded-full bg-surface-2 px-3.5 text-[14px] font-semibold text-text transition-transform duration-100 active:scale-97">
                <Lightbulb className="size-[18px]" strokeWidth={2} aria-hidden />
                {t.hint}
              </button>
            ) : <span />}
            <button type="button" disabled={busy} onClick={onSkip} className="h-11 px-2 text-[14px] font-semibold text-text-muted hover:text-text disabled:opacity-50">{t.skip}</button>
          </div>
        </>
      )}

      {answered && <ResultPanel question={question} lang={lang} />}
    </div>
  );
}

function subtitle(content: QuizQuestionContent, draft: QuizDraft | undefined, t: Words): string {
  switch (content.type) {
    case 'singleChoice': return t.chooseOne;
    case 'multipleChoice': return t.chooseN(content.correctCount, draft?.type === 'multipleChoice' ? draft.optionIds.length : 0);
    case 'fillBlank': return t.fillBlanks;
    case 'order': return t.orderIt;
    case 'match': return t.matchIt(draft?.type === 'match' ? Object.keys(draft.pairs).length : 0, content.left.length);
    case 'shortAnswer': return t.shortAnswer;
    default: return '';
  }
}

function Body({ question, draft, setDraft, answered, lang }: { question: QuizQuestion; draft: QuizDraft; setDraft: (d: QuizDraft) => void; answered: boolean; lang: AppLang }) {
  const { content } = question;
  const t = PRACTICE_WORDS[lang];
  const sailor = useSailor();
  if (content.type === 'singleChoice' && draft.type === 'singleChoice') {
    return (
      <div role="radiogroup" className="flex flex-col gap-2.5">
        {content.options.map((option, i) => (
          <ChoiceRow key={option.id} option={option} badge={LETTERS[lang][i] ?? String(i + 1)} selected={draft.optionId === option.id} mark={answered ? partMark(question, option.id) : undefined} answered={answered} role="radio" onClick={() => setDraft({ ...draft, optionId: option.id })} />
        ))}
      </div>
    );
  }
  if (content.type === 'multipleChoice' && draft.type === 'multipleChoice') {
    return (
      <div className="flex flex-col gap-2.5">
        {content.options.map(option => (
          <ChoiceRow key={option.id} option={option} check selected={draft.optionIds.includes(option.id)} mark={answered ? partMark(question, option.id) : undefined} answered={answered} role="checkbox" onClick={() => setDraft(toggleOption(draft, option.id, content.correctCount))} />
        ))}
      </div>
    );
  }
  if (content.type === 'trueFalse' && draft.type === 'trueFalse') {
    const solution = question.result?.solution;
    const right = solution?.type === 'trueFalse' ? solution.value : undefined;
    return (
      <div className="flex flex-col gap-3">
        {/* (The kids' theme has the statement in the question's card.) */}
        {!sailor && (
          <div className="rounded-2xl bg-surface p-5.5">
            <Rich text={fillPlaceholders(question.prompt, content, draft)} className="font-title text-[20px] font-semibold leading-8 text-text" />
          </div>
        )}
        <div role="radiogroup" className="flex gap-2.5">
          {[true, false].map(value => {
            const selected = draft.value === value;
            const mark: PartMark = answered ? (value === right ? 'right' : selected ? 'wrong' : undefined) : undefined;
            const m = markOf(mark);
            const chosen = selected && !answered;
            const Icon = value ? Check : X;
            if (sailor) {
              // Two big tiles, the mark in a round bubble (true on the sea's tint, false on sand); chosen, the sea's tint.
              return (
                <button
                  key={String(value)}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={answered}
                  onClick={() => setDraft({ ...draft, value })}
                  className={cn('flex h-22 flex-1 flex-col items-center justify-center gap-1 rounded-[22px] transition-transform duration-100 active:scale-97', m ? cn(m.box, m.ink) : chosen ? 'sailor-start-quiz' : cn('bg-surface text-text', RING))}
                >
                  <span className={cn('flex size-9 items-center justify-center rounded-full', m ? cn(m.badge, 'text-white') : chosen ? 'bg-[var(--sailor-sea)] text-white' : value ? 'sailor-start-quiz' : 'sailor-start-cards')}>
                    <Icon className="size-5" strokeWidth={3} />
                  </span>
                  <span className="text-[19px] font-semibold">{value ? t.isTrue : t.isFalse}</span>
                </button>
              );
            }
            return (
              <button
                key={String(value)}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={answered}
                onClick={() => setDraft({ ...draft, value })}
                className={cn('flex h-28 flex-1 flex-col items-center justify-center gap-2 rounded-xl transition-transform duration-100 active:scale-97', m ? cn(m.box, m.ink) : chosen ? 'bg-primary text-primary-foreground' : 'bg-surface text-text')}
              >
                <Icon className="size-[26px]" strokeWidth={2.25} />
                <span className="text-[17px] font-semibold">{value ? t.isTrue : t.isFalse}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }
  if (content.type === 'fillBlank' && draft.type === 'fillBlank') return <FillBlank question={question} content={content} draft={draft} setDraft={setDraft} answered={answered} lang={lang} />;
  if (content.type === 'order' && draft.type === 'order') return <Order key={question.uid} question={question} content={content} draft={draft} setDraft={setDraft} answered={answered} lang={lang} />;
  if (content.type === 'match' && draft.type === 'match') return <Match question={question} content={content} draft={draft} setDraft={setDraft} answered={answered} lang={lang} />;
  if (content.type === 'shortAnswer' && draft.type === 'shortAnswer') {
    return (
      <label className="flex flex-col gap-1.5">
        <span className="px-1 text-[13px] font-semibold text-text-muted">{t.yourAnswer}</span>
        <textarea
          disabled={answered}
          maxLength={content.maxLength}
          value={draft.text}
          dir={textDirection(draft.text)}
          onChange={event => setDraft({ ...draft, text: event.target.value })}
          className={cn('min-h-28 rounded-[18px] border border-border p-3.5 text-[16px] leading-6 text-text outline-none transition-colors focus:border-border-strong focus:bg-surface', sailor ? 'bg-surface' : 'bg-surface-2')}
        />
      </label>
    );
  }
  return null;
}

function ChoiceRow({ option, badge, check = false, selected, mark, answered, role, onClick }: {
  option: QuizOption;
  badge?: string;
  check?: boolean;
  selected: boolean;
  mark: PartMark;
  answered: boolean;
  role: 'radio' | 'checkbox';
  onClick: () => void;
}) {
  const m = markOf(mark);
  const chosen = selected && !answered;
  const sailor = useSailor();
  if (sailor) {
    // White with the hairline; chosen, the sea's tint (never a ring), its bubble the sea.
    return (
      <button
        type="button"
        role={role}
        aria-checked={selected}
        disabled={answered}
        onClick={onClick}
        className={cn('flex min-h-15 items-center gap-3 rounded-[20px] px-3 py-2.5 text-start transition-transform duration-100 active:scale-[0.98]', m?.box ?? (chosen ? 'bg-[var(--sailor-sea-tint)]' : cn('bg-surface', RING)), mark === 'wrong' && '-translate-x-[3px] rtl:translate-x-[3px]')}
      >
        {check ? (
          <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-[9px]', selected || m ? (m?.badge ?? 'bg-[var(--sailor-sea)]') : 'border-2 border-border-strong')}>
            {(selected || mark === 'right') && <Check className="size-4 text-white" strokeWidth={3} />}
          </span>
        ) : (
          <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-full text-[15px] font-bold', m ? m.badge : chosen ? 'bg-[var(--sailor-sea)] text-white' : 'sailor-start-quiz')}>
            {mark === 'right' ? <Check className="size-[18px] text-white" strokeWidth={3} /> : mark === 'wrong' ? <X className="size-[18px] text-white" strokeWidth={3} /> : badge}
          </span>
        )}
        <Rich text={option.text} className={cn('flex-1 text-[17px] font-medium leading-[26px]', m?.ink ?? (answered ? 'text-text-muted' : 'text-text'))} />
      </button>
    );
  }
  const box = m?.box ?? (chosen && !check ? 'bg-primary' : 'bg-surface');
  const ink = m?.ink ?? (chosen && !check ? 'text-primary-foreground' : answered ? 'text-text-muted' : 'text-text');
  return (
    <button
      type="button"
      role={role}
      aria-checked={selected}
      disabled={answered}
      onClick={onClick}
      className={cn('flex min-h-15 items-center gap-3 rounded-[18px] px-3.5 py-2 text-start transition-transform duration-100 active:scale-[0.98]', box, mark === 'wrong' && '-translate-x-[3px] rtl:translate-x-[3px]')}
    >
      {check ? (
        <span className={cn('flex size-6.5 shrink-0 items-center justify-center rounded-sm', selected || m ? (m?.badge ?? 'bg-primary') : 'border-2 border-border-strong')}>
          {(selected || mark === 'right') && <Check className="size-[15px] text-primary-foreground" strokeWidth={2.5} />}
        </span>
      ) : (
        <span className={cn('flex size-7.5 shrink-0 items-center justify-center rounded-[10px] text-[13px] font-semibold', m?.badge ?? (chosen ? 'bg-white/15 text-primary-foreground' : 'bg-surface-2 text-text-muted'))}>
          {mark === 'right' ? <Check className="size-[15px] text-white" strokeWidth={2.5} /> : mark === 'wrong' ? <X className="size-[15px] text-white" strokeWidth={2.5} /> : badge}
        </span>
      )}
      <Rich text={option.text} className={cn('flex-1 text-[16px] font-medium leading-[25px]', ink)} />
    </button>
  );
}

// --- Fill the blanks ---

function pieces(template: string): ({ text: string } | { blank: string })[] {
  return plain(template).split(/(\{\{\s*[\w-]+\s*\}\})/).filter(Boolean).map(part => {
    const blank = part.match(/^\{\{\s*([\w-]+)\s*\}\}$/);
    return blank ? { blank: blank[1] } : { text: part };
  });
}

function FillBlank({ question, content, draft, setDraft, answered, lang }: {
  question: QuizQuestion;
  content: QuizQuestionContent & { type: 'fillBlank' };
  draft: QuizDraft & { type: 'fillBlank' };
  setDraft: (d: QuizDraft) => void;
  answered: boolean;
  lang: AppLang;
}) {
  const t = PRACTICE_WORDS[lang];
  const blankOf = new Map(content.blanks.map(blank => [blank.id, blank]));
  const choiceText = (blankId: string, value: string) => blankOf.get(blankId)?.choices?.find(choice => choice.id === value)?.text ?? value;
  const target = nextBlank(content, draft);
  const seen = new Set<string>();
  const words = content.blanks.flatMap(blank => blank.choices ?? []).filter(choice => (seen.has(choice.id) ? false : (seen.add(choice.id), true)));
  const used = new Set(Object.values(draft.blanks));
  const parts = pieces(content.template);
  const blankIds = parts.flatMap(piece => ('blank' in piece ? [piece.blank] : []));
  const sailor = useSailor();
  return (
    <div className="flex flex-col gap-3.5">
      <div dir={textDirection(plain(content.template))} className={cn('flex flex-wrap items-center gap-y-2 bg-surface p-5 text-[18px] font-medium leading-9 text-text', sailor ? cn('rounded-3xl', RING) : 'rounded-2xl')}>
        {parts.map((piece, i) => {
          if ('text' in piece) return <span key={i} className="whitespace-pre-wrap">{piece.text}</span>;
          const blank = blankOf.get(piece.blank);
          const value = draft.blanks[piece.blank] ?? '';
          const m = markOf(answered ? partMark(question, piece.blank) : undefined);
          const label = t.blank(blankIds.indexOf(piece.blank) + 1);
          if (!blank?.choices?.length) {
            return (
              <input
                key={i}
                aria-label={label}
                disabled={answered}
                value={value}
                onChange={event => setDraft(setBlank(draft, piece.blank, event.target.value))}
                placeholder={t.typeHere}
                className={cn('mx-0.5 h-10 w-28 rounded-md border-b-2 px-3 text-[16px] font-medium outline-none placeholder:text-text-faint', m ? cn(m.box, m.ink, 'border-current') : 'border-border-strong bg-surface-2 text-text focus:bg-surface')}
              />
            );
          }
          return (
            <button
              key={i}
              type="button"
              aria-label={value ? `${label}: ${plain(choiceText(piece.blank, value))}` : label}
              disabled={answered || !value}
              onClick={() => setDraft(setBlank(draft, piece.blank, ''))}
              className={cn('mx-0.5 inline-flex h-10 min-w-24 items-center justify-center rounded-md px-3 text-[16px] font-semibold', m ? cn(m.box, m.ink, 'border-b-2 border-current') : value ? (sailor ? 'sailor-start-quiz' : 'bg-accent-tint text-done-ink') : cn('border-b-2 bg-surface-2', piece.blank === target && !answered ? 'border-text' : 'border-border-strong'))}
            >
              {!!value && <Rich text={choiceText(piece.blank, value)} className="inline" />}
            </button>
          );
        })}
      </div>
      {answered && content.blanks.some(blank => partMark(question, blank.id) === 'wrong') && (
        <p className="text-[14px] leading-6 text-text-muted">
          {t.rightAnswer}: {content.blanks.map(blank => plain(choiceText(blank.id, solutionFor(question, blank.id) ?? ''))).filter(Boolean).join(lang === 'ar' ? '، ' : ', ')}
        </p>
      )}
      {!answered && words.length > 0 && (
        <>
          <span className="text-[14px] text-text-muted">{t.pickForBlank}</span>
          <div className="flex flex-wrap gap-2">
            {words.map(choice => {
              const isUsed = used.has(choice.id);
              return (
                <button key={choice.id} type="button" disabled={isUsed || !target} onClick={() => target && setDraft(setBlank(draft, target, choice.id))} className={cn('h-11 px-4 text-[15px] font-semibold transition-transform duration-100 active:scale-97', sailor ? 'rounded-[14px] text-[16px]' : 'rounded-full', isUsed ? 'bg-surface-3 text-text-faint opacity-60' : cn('bg-surface text-text', sailor && 'shadow-[0_0_0_1px_var(--color-card-ring),var(--sailor-shadow-sticker)]'))}>
                  <Rich text={choice.text} className="inline" />
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

// --- Order: dragged into order ---

// Each step with its place, dragged by its handle or anywhere on it (a
// pointer, a finger): it follows, lifted; once its middle passes a
// neighbour's middle they trade places; let go, it's there. From the
// keyboard: focus a step, Alt+↑ / Alt+↓ move it. Once checked, each marked
// where the result says, and the right order under them if it wasn't.
function Order({ question, content, draft, setDraft, answered, lang }: {
  question: QuizQuestion;
  content: QuizQuestionContent & { type: 'order' };
  draft: QuizDraft & { type: 'order' };
  setDraft: (d: QuizDraft) => void;
  answered: boolean;
  lang: AppLang;
}) {
  const t = PRACTICE_WORDS[lang];
  const optionOf = new Map(content.options.map(option => [option.id, option]));
  const solution = question.result?.solution;
  const rightIds = solution?.type === 'order' ? solution.optionIds : undefined;
  const ids = draft.optionIds;
  const rows = useRef(new Map<string, HTMLDivElement>());
  const [lifted, setLifted] = useState<{ id: string; pointerY: number; grabY: number }>();
  const [offset, setOffset] = useState(0);

  // While lifted: its row under the pointer, from where its place puts it.
  useLayoutEffect(() => {
    if (!lifted) return;
    const row = rows.current.get(lifted.id);
    if (!row) return;
    setOffset(lifted.pointerY - lifted.grabY - row.offsetTop);
  }, [lifted, ids]);

  const move = (pointerY: number) => {
    if (!lifted) return;
    setLifted({ ...lifted, pointerY });
    const row = rows.current.get(lifted.id);
    if (!row) return;
    const middle = pointerY - lifted.grabY + row.offsetHeight / 2;
    const at = ids.indexOf(lifted.id);
    const above = ids[at - 1] && rows.current.get(ids[at - 1]);
    const below = ids[at + 1] && rows.current.get(ids[at + 1]);
    if (above && middle < above.offsetTop + above.offsetHeight / 2) setDraft(moveOption(draft, at, at - 1));
    else if (below && middle > below.offsetTop + below.offsetHeight / 2) setDraft(moveOption(draft, at, at + 1));
  };
  const listTop = (element: HTMLElement) => element.parentElement!.getBoundingClientRect().top;
  const sailor = useSailor();

  return (
    <div className="flex flex-col gap-3.5">
      <div className="relative flex flex-col gap-2.5">
        {ids.map((id, i) => {
          const option = optionOf.get(id);
          if (!option) return null;
          const mark: PartMark = answered ? (partMark(question, id) ?? (rightIds ? (rightIds[i] === id ? 'right' : 'wrong') : undefined)) : undefined;
          const m = markOf(mark);
          const isLifted = lifted?.id === id;
          const text = plain(option.text);
          return (
            <div
              key={id}
              ref={element => {
                if (element) rows.current.set(id, element);
                else rows.current.delete(id);
              }}
              tabIndex={answered ? undefined : 0}
              aria-label={`${i + 1}. ${text}`}
              aria-roledescription={answered ? undefined : t.orderIt}
              onKeyDown={event => {
                if (answered || !event.altKey) return;
                if (event.key === 'ArrowUp' && i > 0) { event.preventDefault(); setDraft(moveOption(draft, i, i - 1)); }
                if (event.key === 'ArrowDown' && i < ids.length - 1) { event.preventDefault(); setDraft(moveOption(draft, i, i + 1)); }
              }}
              onPointerDown={event => {
                if (answered || event.button !== 0) return;
                const row = event.currentTarget;
                row.setPointerCapture(event.pointerId);
                const y = event.clientY - listTop(row);
                setLifted({ id, pointerY: y, grabY: y - row.offsetTop });
                setOffset(0);
              }}
              onPointerMove={event => isLifted && move(event.clientY - listTop(event.currentTarget))}
              onPointerUp={() => isLifted && setLifted(undefined)}
              onPointerCancel={() => isLifted && setLifted(undefined)}
              className={cn(
                'relative flex min-h-15 touch-none select-none items-center gap-3 rounded-[18px] py-1.5 ps-3.5 pe-1.5',
                m ? m.box : cn('bg-surface', sailor && !isLifted && RING),
                !answered && 'cursor-grab',
                isLifted ? 'z-10 cursor-grabbing scale-[1.02] shadow-[0_8px_14px_rgba(18,20,28,0.16)]' : 'transition-transform duration-150',
              )}
              style={isLifted ? { transform: `translateY(${offset}px) scale(1.02)` } : undefined}
            >
              <span className={cn('flex size-7.5 shrink-0 items-center justify-center rounded-[10px] font-title text-[14px] tabular-nums', m ? cn(m.badge, 'text-white') : sailor ? 'sailor-start-cards rounded-full font-bold' : 'bg-surface-2 text-text-muted')}>{i + 1}</span>
              <Rich text={option.text} className={cn('flex-1 text-[16px] font-medium leading-[25px]', m?.ink ?? 'text-text')} />
              {!answered && <GripVertical aria-hidden className="me-2.5 size-5 shrink-0 text-text-faint" strokeWidth={2} />}
            </div>
          );
        })}
      </div>
      {answered && rightIds && ids.some((id, i) => rightIds[i] !== id) && (
        <RightAnswer title={t.rightAnswer} lines={rightIds.map((id, i) => `${i + 1}. ${plain(optionOf.get(id)?.text ?? '')}`)} />
      )}
    </div>
  );
}

function RightAnswer({ title, lines }: { title: string; lines: string[] }) {
  const sailor = useSailor();
  return (
    <div className={cn('flex flex-col gap-1.5 rounded-[18px] bg-surface p-3.5', sailor && RING)}>
      <span className="text-[13px] font-semibold text-text-muted">{title}</span>
      {lines.map((line, i) => <span key={i} dir={textDirection(line)} className="text-[15px] leading-6 text-text">{line}</span>)}
    </div>
  );
}

// --- Match: each pair its own colour ---

function Match({ question, content, draft, setDraft, answered, lang }: {
  question: QuizQuestion;
  content: QuizQuestionContent & { type: 'match' };
  draft: QuizDraft & { type: 'match' };
  setDraft: (d: QuizDraft) => void;
  answered: boolean;
  lang: AppLang;
}) {
  const t = PRACTICE_WORDS[lang];
  const scheme = useScheme();
  const sailor = useSailor();
  const numbers = pairNumbers(content, draft);
  const solution = question.result?.solution;
  const rightOf = (leftId: string) => (solution?.type === 'match' ? solution.pairs.find(pair => pair.leftId === leftId)?.rightId : undefined);
  const leftMark = (leftId: string): PartMark => (answered ? (partMark(question, leftId) ?? (rightOf(leftId) ? (rightOf(leftId) === draft.pairs[leftId] ? 'right' : 'wrong') : undefined)) : undefined);
  const leftOfRight = new Map(Object.entries(draft.pairs).map(([left, right]) => [right, left]));
  const rightText = new Map(content.right.map(option => [option.id, option.text]));
  const wrongLefts = answered ? content.left.filter(left => leftMark(left.id) === 'wrong' && rightOf(left.id)) : [];
  const tile = (option: QuizOption, number: number | undefined, picked: boolean, mark: PartMark, onClick: () => void) => {
    const m = markOf(mark);
    const pair = number === undefined ? undefined : sailor ? SAILOR_PAIRS[(number - 1) % SAILOR_PAIRS.length] : tokens.color.pairs[(number - 1) % tokens.color.pairs.length][scheme];
    return (
      <button
        key={option.id}
        type="button"
        aria-pressed={picked || number !== undefined}
        disabled={answered}
        onClick={onClick}
        className={cn('flex min-h-16 items-center gap-2 rounded-[18px] px-3 py-2.5 text-start transition-transform duration-100 active:scale-[0.98]', m ? cn(m.box, m.ink) : picked ? (sailor ? 'scale-[1.03] bg-surface-3 text-text' : 'bg-primary text-primary-foreground') : !pair && cn('bg-surface text-text', sailor && RING))}
        style={!m && !picked && pair ? { backgroundColor: pair.tint, color: pair.ink } : undefined}
      >
        {number !== undefined && (
          <span className={cn('flex size-5.5 shrink-0 items-center justify-center rounded-full font-title text-[11px] tabular-nums text-white', m?.badge)} style={!m && pair ? { backgroundColor: pair.dot } : undefined}>{number}</span>
        )}
        <Rich text={option.text} className="min-w-0 flex-1 text-[15px] font-medium leading-[22px]" />
      </button>
    );
  };
  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex gap-2.5">
        <div className="flex flex-1 flex-col gap-2.5">{content.left.map(option => tile(option, numbers[option.id], draft.picked === option.id, leftMark(option.id), () => setDraft(tapLeft(draft, option.id))))}</div>
        <div className="flex flex-1 flex-col gap-2.5">
          {content.right.map(option => {
            const left = leftOfRight.get(option.id);
            return tile(option, numbers[option.id], false, left ? leftMark(left) : undefined, () => setDraft(tapRight(draft, option.id)));
          })}
        </div>
      </div>
      {wrongLefts.length > 0 && (
        <RightAnswer title={t.rightAnswer} lines={wrongLefts.map(left => `${plain(left.text)} ${lang === 'ar' ? '←' : '→'} ${plain(rightText.get(rightOf(left.id)!) ?? '')}`)} />
      )}
    </div>
  );
}

// --- The result ---

function ResultPanel({ question, lang }: { question: QuizQuestion; lang: AppLang }) {
  const t = PRACTICE_WORDS[lang];
  const sailor = useSailor();
  const result = question.result;
  if (!result) return null;
  const partly = !result.correct && result.score > 0;
  const m = MARK[result.correct ? 'right' : 'wrong'];
  const model = result.solution?.type === 'shortAnswer' ? result.solution.text : undefined;
  if (sailor) {
    // A banner: right, a star; else the mark in a round bubble; then why.
    return (
      <div className="flex flex-col gap-3 animate-[h-fade-in_240ms_var(--ease-enter)]">
        <div aria-live="polite" className={cn('flex flex-col gap-2 rounded-[20px] px-3.5 py-3', m.box, m.ink)}>
          <div className="flex items-center gap-3">
            {result.correct ? <SailorIcon name="star" size={36} className="shrink-0" /> : (
              <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-full', m.badge)}><X className="size-[18px] text-white" strokeWidth={3} /></span>
            )}
            <span className="flex-1 font-title text-[17px] font-semibold">{result.correct ? t.right : partly ? t.partly : t.notQuite}</span>
            {partly && <span dir="ltr" className="font-title text-[15px] font-semibold">{scorePercent(result.score)}%</span>}
          </div>
          {!!result.explanation && <Rich text={fillPlaceholders(result.explanation, question.content, undefined)} className="text-[15px] leading-[25px]" />}
        </div>
        {!!model && !result.correct && (
          <div className={cn('flex flex-col gap-1 rounded-[18px] bg-surface p-3.5', RING)}>
            <span className="text-[13px] font-semibold text-text-muted">{t.modelAnswer}</span>
            <Rich text={model} className="text-[15px] leading-[25px] text-text" />
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3 animate-[h-fade-in_240ms_var(--ease-enter)]">
      <div aria-live="polite" className={cn('flex flex-col gap-2 rounded-xl p-4', m.box, m.ink)}>
        <div className="flex items-center gap-2.5">
          <span className={cn('flex size-7 items-center justify-center rounded-full', m.badge)}>
            {result.correct ? <Check className="size-[15px] text-white" strokeWidth={2.5} /> : <X className="size-[15px] text-white" strokeWidth={2.5} />}
          </span>
          <span className="flex-1 font-title text-[17px] font-semibold">{result.correct ? t.right : partly ? t.partly : t.notQuite}</span>
          {partly && <span dir="ltr" className="font-title text-[14px] font-semibold">{scorePercent(result.score)}%</span>}
        </div>
        {!!result.explanation && <Rich text={fillPlaceholders(result.explanation, question.content, undefined)} className="text-[15px] leading-[25px]" />}
      </div>
      {!!model && !result.correct && (
        <div className="flex flex-col gap-1 rounded-[18px] bg-surface p-3.5">
          <span className="text-[13px] font-semibold text-text-muted">{t.modelAnswer}</span>
          <Rich text={model} className="text-[15px] leading-[25px] text-text" />
        </div>
      )}
    </div>
  );
}
