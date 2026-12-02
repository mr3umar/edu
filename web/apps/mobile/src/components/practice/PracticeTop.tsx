import { useState } from 'react';
import { I18nManager, Pressable, View } from 'react-native';
import { Text } from '../ui/text';
import { useSailor } from '../../lib/appStyle';
import { useSailorRing } from '../../lib/sailor';
import { Boat, Flag } from '../sailor/SeaMarks';
import type { QuizQuestion } from '@edu-ai/core/api/practice';
import type { AppLang } from '@edu-ai/core/lang';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { CloseIcon } from '../companion/icons';
import { useSailorColors, useThemeColors } from '../../lib/theme';

// More questions than this: a bar, as cards have (dots no longer fit).
const MAX_DOTS = 12;

// The practice screen's top (the canvas's Practice* artboards; its × at the
// end, as the web's, the user's call 2026-10-30): where it is, then close:
// cards as a bar (centred, the count "4/20" in the slot across from close), a quiz as a dot per question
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
  const sailor = useSailor(), route = useSailorColors().practice.route, ring = useSailorRing();
  const [width, setWidth] = useState(0);
  if (sailor) {
    // The kids' theme «البحّار» (docs/kids-theme.md, Practice; the web's): the session as a route, as the plan cards': a
    // stop per question (right teal, not right orange, skipped grey, ahead a white ring), the boat at the one being
    // answered, the flag at the end; cards (or many questions) the count, then the boat along the route.
    const at = showing ? (dots ? (index + 0.5) / total : index / total) : 0;
    const rtl = I18nManager.isRTL, x = (f: number) => f * width;   // from the start side (laid out right to left in Arabic)
    return (
      <View className="h-12 flex-row items-center gap-3">
        {showing && !dots && (
          <Text className="min-w-10 text-center font-title text-[15px] text-text-muted" style={{ fontVariant: ['tabular-nums'], writingDirection: 'ltr' }}>{index + 1}/{total}</Text>
        )}
        {showing ? (
          <View accessible accessibilityLabel={t.progress(index + 1, total)} className="me-1.5 h-6 flex-1" onLayout={e => setWidth(e.nativeEvent.layout.width)}>
            <View className="absolute start-0 end-1.5 top-[11px]" style={{ borderTopWidth: 3, borderStyle: 'dotted', borderColor: route }} />
            <View className="absolute start-0 top-[11px]" style={{ width: x(at), borderTopWidth: 3, borderColor: route }} />
            {dots && questions.map((question, i) => {
              if (i === index && !question.result && !question.skipped) return null;
              const color = question.result ? (question.result.correct ? colors.live : colors.warning) : question.skipped ? colors['border-strong'] : undefined;
              const c = x((i + 0.5) / total);
              return color
                ? <View key={question.uid} className="absolute top-1.5 size-3 rounded-full" style={{ start: c - 6, backgroundColor: color, borderWidth: 2.5, borderColor: colors.surface }} />
                : <View key={question.uid} className="absolute top-2 size-2 rounded-full bg-surface" style={{ start: c - 4, borderWidth: 2, borderColor: route }} />;
            })}
            <View className="absolute -top-3" style={{ start: x(at) - 15, transform: [{ scaleX: rtl ? 1 : -1 }] }}><Boat /></View>
            <View className="absolute -end-3.5 -top-0.5" style={{ transform: [{ scaleX: rtl ? 1 : -1 }] }}><Flag /></View>
          </View>
        ) : (
          <View className="flex-1" />
        )}
        <Pressable accessibilityRole="button" accessibilityLabel={t.close} onPress={onClose}
          className="-me-1 size-11 items-center justify-center rounded-full bg-surface active:scale-97" style={ring ? { boxShadow: ring } : undefined}>
          <CloseIcon color={colors['text-muted']} size={20} />
        </Pressable>
      </View>
    );
  }
  return (
    <View className="h-10 flex-row items-center gap-3">
      {/* The count in the slot matching close's, so the bar between them is
          centred and as wide as the row lets it be. */}
      {showing && !dots ? (
        <Text className="-ms-1.5 w-10 text-center font-title-medium text-[14px] text-text-muted" style={{ fontVariant: ['tabular-nums'], writingDirection: 'ltr' }}>
          {index + 1}/{total}
        </Text>
      ) : (
        <View className="-ms-1.5 w-10" />
      )}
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
      {/* As the web's (its sheets' ×): at the end, on surface-2. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.close}
        onPress={onClose}
        hitSlop={4}
        className="-me-1.5 size-10 items-center justify-center rounded-full bg-surface-2 active:scale-97"
      >
        <CloseIcon color={colors['text-muted']} size={20} />
      </Pressable>
    </View>
  );
}
