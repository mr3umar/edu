import { useSailorRing } from '../../lib/sailor';
import { SailorIcon } from '../sailor/SailorIcon';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text, TextInput } from '../ui/text';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { FadeIn, runOnJS, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import type { QuizOption, QuizQuestion, QuizQuestionContent } from '@edu-ai/core/api/practice';
import type { AppLang } from '@edu-ai/core/lang';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import {
  fillPlaceholders, moveOption, nextBlank, pairNumbers, partMark, scorePercent, setBlank, solutionFor, tapLeft, tapRight, toggleOption,
  type PartMark, type QuizDraft,
} from '@edu-ai/core/lib/quizDraft';
import { looksLikeHtml, needsHtmlView } from '@edu-ai/core/lib/richText';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { CheckIcon, CloseIcon, GripIcon, LightbulbIcon } from '../companion/icons';
import { plainText } from '../../lib/itemLine';
import { motion } from '../../lib/motion';
import tokens from '@edu-ai/tokens/tokens.json';
import { useAppScheme, useSailorColors, useSailorTheme, useThemeColors, type ThemeColors } from '../../lib/theme';
import { Rich } from './Rich';
import { textDirStyle } from '../../lib/textDir';

const LETTERS: Record<AppLang, string[]> = { ar: ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح'], en: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] };

// A question (the canvas's PracticeQuiz* artboards): what's asked, how to
// answer it by its type, the hint and Skip while unanswered; once checked,
// each option, blank or pair marked (right teal, not right orange, with a
// slight nudge), and why. The draft and its rules are core's (lib/quizDraft).
export function QuestionPane({
  question,
  draft,
  setDraft,
  answered,
  hintOpen,
  onHint,
  onSkip,
  busy,
  scope,
  lang,
  onDragging,
}: {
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
  // An order question's step lifted, or let go (the screen stops scrolling meanwhile).
  onDragging?: (dragging: boolean) => void;
}) {
  const t = PRACTICE_WORDS[lang];
  const colors = useThemeColors();
  const { content } = question;
  const sailorQ = useSailorTheme(), ringQ = useSailorRing(), pairsQ = useSailorColors().pairs;
  const sub = subtitle(content, draft, t);
  return (
    <View className="gap-4">
      <View className={sailorQ ? 'gap-2 rounded-3xl bg-surface p-4' : 'gap-1.5'} style={sailorQ && ringQ ? { boxShadow: ringQ } : undefined}>
        {/* (the kids' theme: the question in a white card, what it's on, then how to answer as a tag) */}
        {sailorQ && (
          <View className="flex-row items-center gap-1.5 self-start rounded-full pe-3 ps-2" style={{ height: 32, backgroundColor: pairsQ['sea-tint'] }}>
            <SailorIcon name="quiz" size={20} />
            <Text className="font-body-semibold text-[13px]" style={{ color: pairsQ['sea-ink'] }}>{t.kinds.quiz.name}</Text>
          </View>
        )}
        {!!scope && <Text className="font-body-medium text-[13px] text-text-muted">{scope}</Text>}
        {content.type === 'trueFalse' ? (
          <Text className="font-body text-[14px] text-text-muted">{t.trueOrFalse}</Text>
        ) : (
          <>
            <Rich text={fillPlaceholders(question.prompt, content, draft)} color={colors.text} size={21} lineHeight={32} weight="semibold" />
            {!answered && !!sub && <Text className="font-body text-[14px] text-text-muted">{sub}</Text>}
          </>
        )}
      </View>

      {draft && <Body question={question} draft={draft} setDraft={setDraft} answered={answered} lang={lang} onDragging={onDragging} />}

      {!answered && (
        <>
          {hintOpen && !!question.hint && (
            <Animated.View entering={FadeIn.duration(motion.standard)} className="flex-row gap-2.5 rounded-[18px] bg-surface-2 p-3.5">
              <LightbulbIcon color={colors['text-muted']} />
              <View className="flex-1">
                <Rich text={fillPlaceholders(question.hint, question.content, draft)} color={colors.text} size={15} lineHeight={24} />
              </View>
            </Animated.View>
          )}
          <View className="flex-row items-center justify-between">
            {!!question.hint && !hintOpen ? (
              <Pressable accessibilityRole="button" onPress={onHint} className="h-11 flex-row items-center gap-1.5 rounded-full bg-surface-2 px-3.5 active:scale-97">
                <LightbulbIcon color={colors.text} />
                <Text className="font-body-semibold text-[14px] text-text">{t.hint}</Text>
              </Pressable>
            ) : <View />}
            <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={onSkip} className="h-11 justify-center px-2 active:opacity-70">
              <Text className="font-body-semibold text-[14px] text-text-muted">{t.skip}</Text>
            </Pressable>
          </View>
        </>
      )}

      {answered && <ResultPanel question={question} lang={lang} />}
    </View>
  );
}

function subtitle(content: QuizQuestionContent, draft: QuizDraft | undefined, t: (typeof PRACTICE_WORDS)['ar']): string {
  switch (content.type) {
    case 'singleChoice': return t.chooseOne;
    case 'multipleChoice': return t.chooseN(content.correctCount, draft?.type === 'multipleChoice' ? draft.optionIds.length : 0);
    case 'fillBlank': return t.fillBlanks;
    case 'order': return t.orderIt;
    case 'match': {
      const done = draft?.type === 'match' ? Object.keys(draft.pairs).length : 0;
      return t.matchIt(done, content.left.length);
    }
    case 'shortAnswer': return t.shortAnswer;
    default: return '';
  }
}

// A mark's colours: right teal, not right orange (calm, never red).
function markStyle(mark: PartMark, colors: ThemeColors) {
  if (mark === 'right') return { box: colors['live-tint'], ink: colors['live-ink'], badge: colors.live };
  if (mark === 'wrong') return { box: colors['warning-tint'], ink: colors['warning-ink'], badge: colors.warning };
  return undefined;
}

function Body({ question, draft, setDraft, answered, lang, onDragging }: { question: QuizQuestion; draft: QuizDraft; setDraft: (d: QuizDraft) => void; answered: boolean; lang: AppLang; onDragging?: (dragging: boolean) => void }) {
  const { content } = question;
  const t = PRACTICE_WORDS[lang];
  if (content.type === 'singleChoice' && draft.type === 'singleChoice') {
    return (
      <View accessibilityRole="radiogroup" className="gap-2.5">
        {content.options.map((option, i) => (
          <ChoiceRow
            key={option.id}
            option={option}
            badge={LETTERS[lang][i] ?? String(i + 1)}
            selected={draft.optionId === option.id}
            mark={answered ? partMark(question, option.id) : undefined}
            answered={answered}
            role="radio"
            onPress={() => setDraft({ ...draft, optionId: option.id })}
          />
        ))}
      </View>
    );
  }
  if (content.type === 'multipleChoice' && draft.type === 'multipleChoice') {
    return (
      <View className="gap-2.5">
        {content.options.map(option => (
          <ChoiceRow
            key={option.id}
            option={option}
            check
            selected={draft.optionIds.includes(option.id)}
            mark={answered ? partMark(question, option.id) : undefined}
            answered={answered}
            role="checkbox"
            onPress={() => setDraft(toggleOption(draft, option.id, content.correctCount))}
          />
        ))}
      </View>
    );
  }
  if (content.type === 'trueFalse' && draft.type === 'trueFalse') {
    return <TrueFalse question={question} draft={draft} setDraft={setDraft} answered={answered} lang={lang} />;
  }
  if (content.type === 'fillBlank' && draft.type === 'fillBlank') {
    return <FillBlank question={question} content={content} draft={draft} setDraft={setDraft} answered={answered} lang={lang} />;
  }
  if (content.type === 'order' && draft.type === 'order') {
    return <Order question={question} content={content} draft={draft} setDraft={setDraft} answered={answered} lang={lang} onDragging={onDragging} />;
  }
  if (content.type === 'match' && draft.type === 'match') {
    return <Match question={question} content={content} draft={draft} setDraft={setDraft} answered={answered} lang={lang} />;
  }
  if (content.type === 'shortAnswer' && draft.type === 'shortAnswer') {
    return <ShortAnswer content={content} draft={draft} setDraft={setDraft} answered={answered} label={t.yourAnswer} />;
  }
  return null;
}

// --- Choices ------------------------------------------------------------------------

function ChoiceRow({ option, badge, check = false, selected, mark, answered, role, onPress }: {
  option: QuizOption;
  badge?: string;
  check?: boolean;
  selected: boolean;
  mark: PartMark;
  answered: boolean;
  role: 'radio' | 'checkbox';
  onPress: () => void;
}) {
  const colors = useThemeColors();
  const marked = markStyle(mark, colors);
  const chosen = selected && !answered;
  // The kids' theme (docs/kids-theme.md, Practice): options white with the hairline, round letter bubbles, the chosen
  // on the sea's tint (never a ring).
  const sailor = useSailorTheme(), ring = useSailorRing(), { pairs, world: { sea } } = useSailorColors();
  const box = marked?.box ?? (chosen && !check ? (sailor ? pairs['sea-tint'] : colors.primary) : colors.surface);
  const ink = marked?.ink ?? (chosen && !check ? (sailor ? pairs['sea-ink'] : colors['primary-foreground']) : answered ? colors['text-muted'] : colors.text);
  // The nudge of a wrong one on a view of its own: the press's scale (a
  // className) and a style transform on one view clash.
  return (
    <View style={mark === 'wrong' ? { transform: [{ translateX: -3 }] } : undefined}>
      <Pressable
        accessibilityRole={role}
        accessibilityState={{ checked: selected, disabled: answered }}
        disabled={answered}
        onPress={onPress}
        className={`min-h-15 flex-row items-center gap-3 px-3.5 py-2 active:scale-[0.98] ${sailor ? 'rounded-[20px]' : 'rounded-[18px]'}`}
        style={[{ backgroundColor: box }, sailor && !marked && !chosen && ring ? { boxShadow: ring } : null]}
      >
        {check ? (
          <View
            className="size-6.5 items-center justify-center rounded-sm"
            style={selected || marked ? { backgroundColor: marked?.badge ?? colors.primary } : { borderWidth: 2, borderColor: colors['border-strong'] }}
          >
            {(selected || mark === 'right') && <CheckIcon color={colors['primary-foreground']} size={15} />}
          </View>
        ) : (
          <View className={sailor ? 'size-9 items-center justify-center rounded-full' : 'size-7.5 items-center justify-center rounded-[10px]'}
            style={{ backgroundColor: marked?.badge ?? (sailor ? (chosen ? sea : pairs['sea-tint']) : chosen ? 'rgba(255,255,255,0.16)' : colors['surface-2']) }}>
            {mark === 'right' ? <CheckIcon color="#FFFFFF" size={15} /> : mark === 'wrong' ? <CloseIcon color="#FFFFFF" size={15} /> : (
              <Text className={sailor ? 'font-title text-[15px]' : 'font-body-semibold text-[13px]'} style={{ color: sailor ? (chosen ? '#FFFFFF' : pairs['sea-ink']) : chosen ? colors['primary-foreground'] : colors['text-muted'] }}>{badge}</Text>
            )}
          </View>
        )}
        <View className="flex-1">
          <Rich text={option.text} color={ink} size={16} lineHeight={25} weight="medium" />
        </View>
      </Pressable>
    </View>
  );
}

function TrueFalse({ question, draft, setDraft, answered, lang }: { question: QuizQuestion; draft: QuizDraft & { type: 'trueFalse' }; setDraft: (d: QuizDraft) => void; answered: boolean; lang: AppLang }) {
  const t = PRACTICE_WORDS[lang];
  const colors = useThemeColors();
  const solution = question.result?.solution;
  const right = solution?.type === 'trueFalse' ? solution.value : undefined;
  const sc = useSailorColors(), tf = { sailor: useSailorTheme(), ring: useSailorRing(), pairs: sc.pairs, sea: sc.world.sea };
  return (
    <View className="gap-3">
      <View className={`bg-surface p-5.5 ${tf.sailor ? 'rounded-3xl' : 'rounded-2xl'}`} style={tf.sailor && tf.ring ? { boxShadow: tf.ring } : undefined}>
        <Rich text={fillPlaceholders(question.prompt, question.content, draft)} color={colors.text} size={20} lineHeight={32} weight="semibold" />
      </View>
      <View accessibilityRole="radiogroup" className="flex-row gap-2.5">
        {[true, false].map(value => {
          const selected = draft.value === value;
          const mark: PartMark = answered ? (value === right ? 'right' : selected ? 'wrong' : undefined) : undefined;
          const marked = markStyle(mark, colors);
          const chosen = selected && !answered;
          const ink = marked?.ink ?? (chosen ? colors['primary-foreground'] : colors.text);
          if (tf.sailor) {
            // The kids' theme: two big tiles, the mark in a round bubble (true on the sea's tint, false on sand); chosen,
            // the sea's tint.
            const tileInk = marked?.ink ?? (chosen ? tf.pairs['sea-ink'] : colors.text);
            const bubble = marked?.badge ?? (chosen ? tf.sea : value ? tf.pairs['sea-tint'] : tf.pairs['sand-tint']);
            const markInk = marked || chosen ? '#FFFFFF' : value ? tf.pairs['sea-ink'] : tf.pairs['sand-ink'];
            return (
              <Pressable key={String(value)} accessibilityRole="radio" accessibilityState={{ checked: selected, disabled: answered }} disabled={answered}
                onPress={() => setDraft({ ...draft, value })} className="h-22 flex-1 items-center justify-center gap-1 rounded-[22px] active:scale-97"
                style={[{ backgroundColor: marked?.box ?? (chosen ? tf.pairs['sea-tint'] : colors.surface) }, !marked && !chosen && tf.ring ? { boxShadow: tf.ring } : null]}>
                <View className="size-9 items-center justify-center rounded-full" style={{ backgroundColor: bubble }}>
                  {value ? <CheckIcon color={markInk} size={20} /> : <CloseIcon color={markInk} size={20} />}
                </View>
                <Text className="font-body-semibold text-[19px]" style={{ color: tileInk }}>{value ? t.isTrue : t.isFalse}</Text>
              </Pressable>
            );
          }
          return (
            <Pressable
              key={String(value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected, disabled: answered }}
              disabled={answered}
              onPress={() => setDraft({ ...draft, value })}
              className="h-28 flex-1 items-center justify-center gap-2 rounded-xl active:scale-97"
              style={{ backgroundColor: marked?.box ?? (chosen ? colors.primary : colors.surface) }}
            >
              {value ? <CheckIcon color={ink} size={26} /> : <CloseIcon color={ink} size={26} />}
              <Text className="font-body-semibold text-[17px]" style={{ color: ink }}>{value ? t.isTrue : t.isFalse}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// --- Fill the blanks -------------------------------------------------------------------

// The template's text and its blanks, in order ({{blankId}} marks one).
function pieces(template: string): ({ text: string } | { blank: string })[] {
  const plain = looksLikeHtml(template) ? plainText(template) : template;
  return plain.split(/(\{\{\s*[\w-]+\s*\}\})/).filter(Boolean).map(part => {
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
  const colors = useThemeColors();
  const blankOf = new Map(content.blanks.map(blank => [blank.id, blank]));
  const choiceText = (blankId: string, value: string) => blankOf.get(blankId)?.choices?.find(choice => choice.id === value)?.text ?? value;
  const target = nextBlank(content, draft);
  // The words to choose from: every blank's choices, once each (a word used
  // in a blank shown as used).
  const choices = content.blanks.flatMap(blank => (blank.choices ?? []).map(choice => ({ blankId: blank.id, choice })));
  const seen = new Set<string>();
  const words = choices.filter(({ choice }) => (seen.has(choice.id) ? false : (seen.add(choice.id), true)));
  const used = new Set(Object.values(draft.blanks));
  const parts = pieces(content.template);
  // Each blank's number, in the order they come (for screen readers).
  const blankIds = parts.flatMap(piece => ('blank' in piece ? [piece.blank] : []));

  return (
    <View className="gap-3.5">
      <View className="flex-row flex-wrap items-center gap-y-2 rounded-2xl bg-surface p-5" style={{ direction: textDirection(plainText(content.template)) === 'ltr' ? 'ltr' : undefined }}>
        {parts.map((piece, i) => {
          if ('text' in piece) {
            return piece.text.split(/(\s+)/).filter(Boolean).map((word, j) => (
              <Text key={`${i}-${j}`} className="font-body-medium text-[18px] leading-9 text-text">{word}</Text>
            ));
          }
          const blank = blankOf.get(piece.blank);
          const value = draft.blanks[piece.blank] ?? '';
          const mark = answered ? partMark(question, piece.blank) : undefined;
          const marked = markStyle(mark, colors);
          const label = t.blank(blankIds.indexOf(piece.blank) + 1);
          if (!blank?.choices?.length) {
            return (
              <TextInput
                key={i}
                accessibilityLabel={label}
                editable={!answered}
                value={value}
                onChangeText={text => setDraft(setBlank(draft, piece.blank, text))}
                placeholder={t.typeHere}
                placeholderTextColor={colors['text-faint']}
                className="mx-0.5 h-10 min-w-24 rounded-md px-3 font-body-medium text-[16px]"
                style={{ backgroundColor: marked?.box ?? colors['surface-2'], color: marked?.ink ?? colors.text, borderBottomWidth: 2, borderBottomColor: marked?.badge ?? colors['border-strong'] }}
              />
            );
          }
          return (
            <Pressable
              key={i}
              accessibilityRole="button"
              accessibilityLabel={value ? `${label}: ${plainText(choiceText(piece.blank, value))}` : label}
              disabled={answered || !value}
              onPress={() => setDraft(setBlank(draft, piece.blank, ''))}
              className="mx-0.5 h-10 min-w-24 items-center justify-center rounded-md px-3"
              style={{
                backgroundColor: marked?.box ?? (value ? colors['accent-tint'] : colors['surface-2']),
                borderBottomWidth: value && !marked ? 0 : 2,
                borderBottomColor: marked?.badge ?? (piece.blank === target && !answered ? colors.text : colors['border-strong']),
              }}
            >
              {!!value && <Rich text={choiceText(piece.blank, value)} color={marked?.ink ?? colors['done-ink']} size={16} lineHeight={24} weight="semibold" />}
            </Pressable>
          );
        })}
      </View>

      {answered && content.blanks.some(blank => partMark(question, blank.id) === 'wrong') && (
        <Text className="font-body text-[14px] leading-6 text-text-muted">
          {t.rightAnswer}: {content.blanks.map(blank => plainText(choiceText(blank.id, solutionFor(question, blank.id) ?? ''))).filter(Boolean).join(lang === 'ar' ? '، ' : ', ')}
        </Text>
      )}

      {!answered && words.length > 0 && (
        <>
          <Text className="font-body text-[14px] text-text-muted">{t.pickForBlank}</Text>
          <View className="flex-row flex-wrap gap-2">
            {words.map(({ choice }) => {
              const isUsed = used.has(choice.id);
              return (
                <Pressable
                  key={choice.id}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isUsed || !target }}
                  disabled={isUsed || !target}
                  onPress={() => target && setDraft(setBlank(draft, target, choice.id))}
                  className={`h-11 justify-center rounded-full px-4 active:scale-97 ${isUsed ? 'bg-surface-3 opacity-60' : 'bg-surface'}`}
                >
                  <Rich text={choice.text} color={isUsed ? colors['text-faint'] : colors.text} size={15} lineHeight={22} weight="semibold" />
                </Pressable>
              );
            })}
          </View>
        </>
      )}
    </View>
  );
}

// --- Order ---------------------------------------------------------------------------

// The room between the steps.
const ORDER_GAP = 10;
// Held this long anywhere on a step, it lifts (its handle drags at once).
const ORDER_HOLD_MS = 220;
const ORDER_SLIDE = { duration: 180, easing: motion.move };
// A step's least height (min-h-15), for the room before they're measured.
const ORDER_MIN_STEP = 60;

// The top of the step at `at` in `order`, by the steps' heights.
function topIn(order: string[], at: number, heights: Record<string, number>) {
  'worklet';
  let top = 0;
  for (let k = 0; k < at; k++) top += (heights[order[k]] ?? 0) + ORDER_GAP;
  return top;
}

// Each step with its place, dragged into order (by its handle at once, or
// held anywhere): it follows the finger lifted; once its middle passes a
// neighbour's middle they trade places, the neighbour sliding over; let go,
// it settles into its slot. The steps are placed by their order (each drawn
// once, in the content's order, moved to its place), so a new order never
// re-lays them out: nothing jumps as a drag ends. Screen readers move a step
// with its actions (up, down). Once checked, each marked where the result says.
function Order({ question, content, draft, setDraft, answered, lang, onDragging }: {
  question: QuizQuestion;
  content: QuizQuestionContent & { type: 'order' };
  draft: QuizDraft & { type: 'order' };
  setDraft: (d: QuizDraft) => void;
  answered: boolean;
  lang: AppLang;
  onDragging?: (dragging: boolean) => void;
}) {
  const t = PRACTICE_WORDS[lang];
  const solution = question.result?.solution;
  const rightIds = solution?.type === 'order' ? solution.optionIds : undefined;
  // The order shown while dragging (the places' numbers follow it).
  const [shown, setShown] = useState(draft.optionIds);
  const order = useSharedValue(draft.optionIds);
  const heights = useSharedValue<Record<string, number>>({});
  // The step lifted ('' none), where it was when lifted, how far it's moved.
  const active = useSharedValue('');
  const startTop = useSharedValue(0);
  const dy = useSharedValue(0);

  // The draft's order, when it changes from outside a drag.
  useEffect(() => {
    if (order.value.join() !== draft.optionIds.join()) order.set(draft.optionIds);
    setShown(draft.optionIds);
  }, [draft.optionIds, order]);

  const commit = (next: string[]) => {
    onDragging?.(false);
    setShown(next);
    if (next.join() !== draft.optionIds.join()) setDraft({ ...draft, optionIds: next });
  };
  const nudge = (id: string, by: -1 | 1) => {
    const next = [...shown];
    const at = next.indexOf(id);
    const to = at + by;
    if (to < 0 || to >= next.length) return;
    [next[at], next[to]] = [next[to], next[at]];
    order.set(next);
    commit(next);
  };

  // As tall as the steps once each is measured; until then, room for them
  // at their least (never hidden: a step not measured still shows).
  const box = useAnimatedStyle(() => {
    const h = heights.value;
    const ids = order.value;
    const measured = ids.length > 0 && ids.every(id => h[id] !== undefined);
    return { height: measured ? topIn(ids, ids.length, h) - ORDER_GAP : Math.max(0, ids.length * (ORDER_MIN_STEP + ORDER_GAP) - ORDER_GAP) };
  });
  useEffect(() => {
    console.log(`[practice] order ${question.uid}: ${content.options.length} options, draft ${draft.optionIds.length}, answered ${answered}`);
  }, [question.uid, content.options.length, draft.optionIds.length, answered]);

  const optionText = new Map(content.options.map(option => [option.id, option.text]));
  const anyWrong = answered && !!rightIds && shown.some((id, i) => rightIds[i] !== id);
  return (
    <View className="gap-3.5">
    <Animated.View style={box}>
      {content.options.map(option => {
        const place = shown.indexOf(option.id);
        const mark: PartMark = answered ? (partMark(question, option.id) ?? (rightIds ? (rightIds[place] === option.id ? 'right' : 'wrong') : undefined)) : undefined;
        return (
          <OrderStep
            key={option.id}
            option={option}
            place={place}
            count={content.options.length}
            mark={mark}
            answered={answered}
            lang={lang}
            order={order}
            heights={heights}
            active={active}
            startTop={startTop}
            dy={dy}
            onStart={() => onDragging?.(true)}
            onReorder={setShown}
            onDrop={commit}
            onNudge={by => nudge(option.id, by)}
          />
        );
      })}
    </Animated.View>
    {anyWrong && rightIds && (
      <RightAnswer title={t.rightAnswer} lines={rightIds.map((id, i) => `${i + 1}. ${plainText(optionText.get(id) ?? '')}`)} />
    )}
    </View>
  );
}

// The right answer under a part not right (an order's steps, a match's pairs).
function RightAnswer({ title, lines }: { title: string; lines: string[] }) {
  return (
    <View className="gap-1.5 rounded-[18px] bg-surface p-3.5">
      <Text className="font-body-semibold text-[13px] text-text-muted">{title}</Text>
      {lines.map((line, i) => (
        <Text key={i} className="font-body text-[15px] leading-6 text-text" style={textDirStyle(textDirection(line))}>{line}</Text>
      ))}
    </View>
  );
}

function OrderStep({ option, place, count, mark, answered, lang, order, heights, active, startTop, dy, onStart, onReorder, onDrop, onNudge }: {
  option: QuizOption;
  place: number;
  count: number;
  mark: PartMark;
  answered: boolean;
  lang: AppLang;
  order: SharedValue<string[]>;
  heights: SharedValue<Record<string, number>>;
  active: SharedValue<string>;
  startTop: SharedValue<number>;
  dy: SharedValue<number>;
  onStart: () => void;
  onReorder: (order: string[]) => void;
  onDrop: (order: string[]) => void;
  onNudge: (by: -1 | 1) => void;
}) {
  const t = PRACTICE_WORDS[lang];
  const colors = useThemeColors();
  const marked = markStyle(mark, colors);
  const text = plainText(option.text);
  const id = option.id;

  // The drag's steps, shared by both gestures (named worklets: the gesture
  // hooks take no spread object).
  const lift = () => {
    'worklet';
    active.set(id);
    startTop.set(topIn(order.value, order.value.indexOf(id), heights.value));
    dy.set(0);
    runOnJS(onStart)();
  };
  const follow = (event: { translationY: number }) => {
    'worklet';
    dy.set(event.translationY);
    const h = heights.value;
    const middle = startTop.value + event.translationY + (h[id] ?? 0) / 2;
    const next = [...order.value];
    let at = next.indexOf(id);
    let moved = false;
    // Past the middle of the one above: trade places (as often as passed).
    while (at > 0 && middle < topIn(next, at - 1, h) + (h[next[at - 1]] ?? 0) / 2) {
      [next[at - 1], next[at]] = [next[at], next[at - 1]];
      at -= 1;
      moved = true;
    }
    // Or below.
    while (at < next.length - 1 && middle > topIn(next, at + 1, h) + (h[next[at + 1]] ?? 0) / 2) {
      [next[at + 1], next[at]] = [next[at], next[at + 1]];
      at += 1;
      moved = true;
    }
    if (moved) {
      order.set(next);
      runOnJS(onReorder)(next);
    }
  };
  const drop = () => {
    'worklet';
    // Settles from where the finger left it (its style slides it home).
    startTop.set(startTop.value + dy.value);
    dy.set(0);
    active.set('');
    runOnJS(onDrop)(order.value);
  };
  const enabled = !answered && count > 1;
  const hold = usePanGesture({ enabled, activateAfterLongPress: ORDER_HOLD_MS, onActivate: lift, onUpdate: follow, onDeactivate: drop });
  const handle = usePanGesture({ enabled, activeOffsetY: [-4, 4], onActivate: lift, onUpdate: follow, onDeactivate: drop });

  // Where it is: under the finger while lifted, else its place in the order
  // (sliding there; at once the first time it's placed).
  const placed = useSharedValue(false);
  const style = useAnimatedStyle(() => {
    const lifted = active.value === id;
    const home = topIn(order.value, order.value.indexOf(id), heights.value);
    const y = lifted ? startTop.value + dy.value : placed.value ? withTiming(home, ORDER_SLIDE) : home;
    return {
      transform: [{ translateY: y }, { scale: withTiming(lifted ? 1.02 : 1, { duration: 120 }) }],
      zIndex: lifted ? 10 : 0,
      elevation: lifted ? 6 : 0,
      shadowOpacity: withTiming(lifted ? 0.16 : 0, { duration: 120 }),
    };
  });

  return (
    <GestureDetector gesture={hold}>
      <Animated.View
        accessible
        accessibilityLabel={`${place + 1}. ${text}`}
        accessibilityActions={enabled ? [{ name: 'up', label: t.moveUp(text) }, { name: 'down', label: t.moveDown(text) }] : undefined}
        onAccessibilityAction={event => {
          if (event.nativeEvent.actionName === 'up') onNudge(-1);
          if (event.nativeEvent.actionName === 'down') onNudge(1);
        }}
        onLayout={event => {
          const h = event.nativeEvent.layout.height;
          // Added on the UI thread, each to what's there: the steps measure in
          // the same moment, and each copying the object read on this thread
          // dropped the others' heights (the steps then lay on each other).
          heights.modify(current => {
            'worklet';
            return current[id] === h ? current : { ...current, [id]: h };
          });
          if (!placed.value) placed.set(true);
        }}
        className="absolute inset-x-0 top-0 min-h-15 flex-row items-center gap-3 rounded-[18px] py-1.5 ps-3.5 pe-1.5"
        style={[{ backgroundColor: marked?.box ?? colors.surface, shadowColor: '#12141C', shadowRadius: 14, shadowOffset: { width: 0, height: 8 } }, style]}
      >
        <View className="size-7.5 items-center justify-center rounded-[10px]" style={{ backgroundColor: marked?.badge ?? colors['surface-2'] }}>
          <Text className="font-title text-[14px]" style={{ color: marked ? '#FFFFFF' : colors['text-muted'], fontVariant: ['tabular-nums'] }}>{place + 1}</Text>
        </View>
        <View className="flex-1">
          <Rich text={option.text} color={marked?.ink ?? colors.text} size={16} lineHeight={25} weight="medium" />
        </View>
        {enabled && (
          <GestureDetector gesture={handle}>
            <View className="size-11 items-center justify-center">
              <GripIcon color={colors['text-faint']} size={20} />
            </View>
          </GestureDetector>
        )}
      </Animated.View>
    </GestureDetector>
  );
}

// --- Match ---------------------------------------------------------------------------

function Match({ question, content, draft, setDraft, answered, lang }: {
  question: QuizQuestion;
  content: QuizQuestionContent & { type: 'match' };
  draft: QuizDraft & { type: 'match' };
  setDraft: (d: QuizDraft) => void;
  answered: boolean;
  lang: AppLang;
}) {
  const t = PRACTICE_WORDS[lang];
  const numbers = pairNumbers(content, draft);
  const solution = question.result?.solution;
  const rightOf = (leftId: string) => (solution?.type === 'match' ? solution.pairs.find(pair => pair.leftId === leftId)?.rightId : undefined);
  const leftMark = (leftId: string): PartMark => (answered ? (partMark(question, leftId) ?? (rightOf(leftId) ? (rightOf(leftId) === draft.pairs[leftId] ? 'right' : 'wrong') : undefined)) : undefined);
  const leftOfRight = new Map(Object.entries(draft.pairs).map(([left, right]) => [right, left]));
  // The pairs not right, as they should be.
  const rightText = new Map(content.right.map(option => [option.id, option.text]));
  const wrongLefts = answered ? content.left.filter(left => leftMark(left.id) === 'wrong' && rightOf(left.id)) : [];
  return (
    <View className="gap-3.5">
    <View className="flex-row gap-2.5">
      <View className="flex-1 gap-2.5">
        {content.left.map(option => (
          <MatchTile
            key={option.id}
            option={option}
            number={numbers[option.id]}
            picked={draft.picked === option.id}
            mark={leftMark(option.id)}
            answered={answered}
            onPress={() => setDraft(tapLeft(draft, option.id))}
          />
        ))}
      </View>
      <View className="flex-1 gap-2.5">
        {content.right.map(option => {
          const left = leftOfRight.get(option.id);
          return (
            <MatchTile
              key={option.id}
              option={option}
              number={numbers[option.id]}
              picked={false}
              mark={left ? leftMark(left) : undefined}
              answered={answered}
              onPress={() => setDraft(tapRight(draft, option.id))}
            />
          );
        })}
      </View>
    </View>
    {wrongLefts.length > 0 && (
      <RightAnswer title={t.rightAnswer} lines={wrongLefts.map(left => `${plainText(left.text)} ${lang === 'ar' ? '←' : '→'} ${plainText(rightText.get(rightOf(left.id)!) ?? '')}`)} />
    )}
    </View>
  );
}

function MatchTile({ option, number, picked, mark, answered, onPress }: { option: QuizOption; number?: number; picked: boolean; mark: PartMark; answered: boolean; onPress: () => void }) {
  const colors = useThemeColors();
  const scheme = useAppScheme();
  const marked = markStyle(mark, colors);
  const paired = number !== undefined;
  // Each pair its own colour (by its number), the same on both sides.
  // (the kids' theme: the pairs in the sea / sand / violet tints, the picked one raised, others white with the hairline)
  const sailor = useSailorTheme(), ring = useSailorRing(), sc = useSailorColors();
  const sailorPairs = [
    { tint: sc.pairs['sea-tint'], ink: sc.pairs['sea-ink'], dot: sc.world.sea },
    { tint: sc.pairs['sand-tint'], ink: sc.pairs['sand-ink'], dot: sc.world.wood },
    { tint: sc.pairs['violet-tint'], ink: sc.pairs['violet-ink'], dot: '#8E78FF' },
  ];
  const pair = paired ? (sailor ? sailorPairs[(number - 1) % 3] : tokens.color.pairs[(number - 1) % tokens.color.pairs.length][scheme]) : undefined;
  const box = marked?.box ?? (picked ? (sailor ? colors['surface-3'] : colors.primary) : pair?.tint ?? colors.surface);
  const ink = marked?.ink ?? (picked ? (sailor ? colors.text : colors['primary-foreground']) : pair?.ink ?? colors.text);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: picked || paired, disabled: answered }}
      disabled={answered}
      onPress={onPress}
      className="min-h-16 flex-row items-center gap-2 rounded-[18px] px-3 py-2.5 active:scale-[0.98]"
      style={[{ backgroundColor: box }, sailor && picked && !marked ? { transform: [{ scale: 1.03 }] } : null, sailor && !marked && !picked && !pair && ring ? { boxShadow: ring } : null]}
    >
      {paired && (
        <View className="size-5.5 items-center justify-center rounded-full" style={{ backgroundColor: marked?.badge ?? pair?.dot }}>
          <Text className="font-title text-11 text-white" style={{ fontVariant: ['tabular-nums'] }}>{number}</Text>
        </View>
      )}
      {/* Its whole text, over as many lines as it takes (plain unless it
          holds maths, which the web view draws at the tile's width). */}
      <View className="min-w-0 flex-1">
        {needsHtmlView(option.text) ? (
          <Rich text={option.text} color={ink} size={15} lineHeight={22} weight="medium" />
        ) : (
          <Text className="font-body-medium text-[15px] leading-[22px]" style={{ color: ink, flexShrink: 1, ...textDirStyle(textDirection(plainText(option.text))) }}>
            {plainText(option.text)}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

// --- Short answer ----------------------------------------------------------------------

function ShortAnswer({ content, draft, setDraft, answered, label }: {
  content: QuizQuestionContent & { type: 'shortAnswer' };
  draft: QuizDraft & { type: 'shortAnswer' };
  setDraft: (d: QuizDraft) => void;
  answered: boolean;
  label: string;
}) {
  const colors = useThemeColors();
  return (
    <View className="gap-1.5">
      <Text className="px-1 font-body-semibold text-[13px] text-text-muted">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        editable={!answered}
        multiline
        maxLength={content.maxLength}
        value={draft.text}
        onChangeText={text => setDraft({ ...draft, text })}
        textAlignVertical="top"
        className="min-h-28 rounded-[18px] border border-border bg-surface-2 p-3.5 font-body text-[16px] leading-6 text-text"
        style={{ ...textDirStyle(textDirection(draft.text)), color: colors.text }}
      />
    </View>
  );
}

// --- The result -------------------------------------------------------------------------

function ResultPanel({ question, lang }: { question: QuizQuestion; lang: AppLang }) {
  const t = PRACTICE_WORDS[lang];
  const colors = useThemeColors();
  const result = question.result;
  if (!result) return null;
  const partly = !result.correct && result.score > 0;
  const mark = markStyle(result.correct ? 'right' : 'wrong', colors)!;
  const model = result.solution?.type === 'shortAnswer' ? result.solution.text : undefined;
  return (
    <Animated.View entering={FadeIn.duration(motion.standard)} className="gap-3">
      <View accessibilityLiveRegion="polite" className="gap-2 rounded-xl p-4" style={{ backgroundColor: mark.box }}>
        <View className="flex-row items-center gap-2.5">
          <View className="size-7 items-center justify-center rounded-full" style={{ backgroundColor: mark.badge }}>
            {result.correct ? <CheckIcon color="#FFFFFF" size={15} /> : <CloseIcon color="#FFFFFF" size={15} />}
          </View>
          <Text className="flex-1 font-title text-[17px]" style={{ color: mark.ink }}>{result.correct ? t.right : partly ? t.partly : t.notQuite}</Text>
          {partly && <Text className="font-title text-[14px]" style={{ color: mark.ink, writingDirection: 'ltr' }}>{scorePercent(result.score)}%</Text>}
        </View>
        {!!result.explanation && <Rich text={fillPlaceholders(result.explanation, question.content, undefined)} color={mark.ink} size={15} lineHeight={25} />}
      </View>
      {!!model && !result.correct && (
        <View className="gap-1 rounded-[18px] bg-surface p-3.5">
          <Text className="font-body-semibold text-[13px] text-text-muted">{t.modelAnswer}</Text>
          <Rich text={model} color={colors.text} size={15} lineHeight={25} />
        </View>
      )}
    </Animated.View>
  );
}
