import { Pressable, Text, View } from 'react-native';
import type { QuizQuestion } from '@edu-ai/core/api/practice';
import type { AppLang } from '@edu-ai/core/lang';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { CloseIcon } from '../companion/icons';
import { useThemeColors } from '../../lib/theme';

// More questions than this: a bar, as cards have (dots no longer fit).
const MAX_DOTS = 12;

// The practice screen's top (the canvas's Practice* artboards): close, then
// where it is: cards as a bar (centred, the count in the slot across from
// close) and "4/20", a quiz as a dot per question
// (right teal, not right or partly orange, skipped grey, the current one a
// longer ink dot).
export function PracticeTop({
  lang,
  onClose,
  index,
  total,
  questions,
}: {
  lang: AppLang;
  onClose: () => void;
  index?: number;
  total?: number;
  questions?: QuizQuestion[];
}) {
  const t = PRACTICE_WORDS[lang];
  const colors = useThemeColors();
  const showing = index !== undefined && !!total;
  const dots = !!questions && questions.length <= MAX_DOTS;
  return (
    <View className="h-12 flex-row items-center gap-3">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.close}
        onPress={onClose}
        className="size-11 items-center justify-center rounded-full bg-surface active:scale-97"
        style={{ boxShadow: `0 0 0 1px ${colors['card-ring']}` }}
      >
        <CloseIcon color={colors.text} size={20} />
      </Pressable>
      {showing && dots && (
        <View accessible accessibilityLabel={t.progress(index + 1, total)} className="flex-1 flex-row items-center justify-center gap-1.5">
          {questions.map((question, i) => {
            const current = i === index && !question.result && !question.skipped;
            const color = question.result
              ? question.result.correct ? colors.live : colors.warning
              : question.skipped ? colors['border-strong'] : current ? colors.text : colors['surface-3'];
            return <View key={question.uid} style={{ width: current ? 20 : 8, height: 8, borderRadius: 4, backgroundColor: color }} />;
          })}
        </View>
      )}
      {showing && !dots && (
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={t.progress(index + 1, total)}
          accessibilityValue={{ min: 0, max: total, now: index }}
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3"
        >
          <View className="h-full rounded-full bg-live" style={{ width: `${Math.round((index / total) * 100)}%` }} />
        </View>
      )}
      {!showing && <View className="flex-1" />}
      {/* The count in the slot matching close's, so the bar between them is
          centred and as wide as the row lets it be. */}
      {showing && !dots ? (
        <Text className="w-11 text-center font-title-medium text-[14px] text-text-muted" style={{ fontVariant: ['tabular-nums'], writingDirection: 'ltr' }}>
          {index + 1}/{total}
        </Text>
      ) : (
        <View className="w-11" />
      )}
    </View>
  );
}
