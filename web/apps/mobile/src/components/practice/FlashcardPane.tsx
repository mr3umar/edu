import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import type { Flashcard, FlashcardRating } from '@edu-ai/core/api/practice';
import type { AppLang } from '@edu-ai/core/lang';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { RotateBackIcon } from '../companion/icons';
import { Button } from '../ui/button';
import { motion } from '../../lib/motion';
import { useThemeColors } from '../../lib/theme';
import { useScreenLayout } from '../../lib/layout';
import { Actions } from './Actions';
import { Rich } from './Rich';

// A turn over (ms).
const FLIP_MS = 420;
// A swipe this share of the card's width (or flicked this fast) turns it.
const SWIPE_TURN = 0.33;
const SWIPE_FLICK = 600;
const RATINGS: FlashcardRating[] = ['again', 'hard', 'good', 'easy'];
// A rating's tint and ink: didn't know orange, hard neutral, good teal, easy violet.
const RATING_CLASS: Record<FlashcardRating, { box: string; ink: string }> = {
  again: { box: 'bg-warning-tint', ink: 'text-warning-ink' },
  hard: { box: 'bg-surface-2', ink: 'text-text' },
  good: { box: 'bg-live-tint', ink: 'text-live-ink' },
  easy: { box: 'bg-accent-tint', ink: 'text-subject-violet-ink' },
};

// A card (the canvas's PracticeFlashcardFront / Back): its front; a tap (on
// it, or Turn over) turns it over sideways to its back (the front's text
// small above the answer), and another tap back again; a sideways swipe
// turns it as well, following the finger. The ratings stay beside the
// companion once the back was seen (FlashcardActions).
export function FlashcardPane({ card, flipped, onFlip, lang }: { card: Flashcard; flipped: boolean; onFlip: () => void; lang: AppLang }) {
  const t = PRACTICE_WORDS[lang];
  const colors = useThemeColors();
  const reduced = useReducedMotion();
  // How far it's turned, in degrees, on and on the same way (not back and
  // forth): 0 the front, 180 the back, 360 the front again… `goal` where
  // it's going. A tap turns it on forward; a swipe the way it went.
  const angle = useSharedValue(flipped ? 180 : 0);
  const goal = useSharedValue(flipped ? 180 : 0);
  useEffect(() => {
    // Already going there (a swipe set it): nothing more.
    const goingToBack = Math.abs(Math.round(goal.value / 180)) % 2 === 1;
    if (goingToBack !== flipped) goal.set(goal.value + 180);
    angle.set(withTiming(goal.value, { duration: reduced ? 0 : FLIP_MS, easing: motion.move }));
  }, [flipped, reduced, angle, goal]);
  // Each face turned about its upright middle, the one facing away hidden;
  // with reduced motion, a cross-fade instead.
  const frontStyle = useAnimatedStyle(() => {
    const facing = Math.cos((angle.value * Math.PI) / 180);
    return reduced
      ? { opacity: (1 + facing) / 2 }
      : { opacity: facing > 0 ? 1 : 0, transform: [{ perspective: 1200 }, { rotateY: `${angle.value}deg` }] };
  });
  const backStyle = useAnimatedStyle(() => {
    const facing = Math.cos((angle.value * Math.PI) / 180);
    return reduced
      ? { opacity: (1 - facing) / 2 }
      : { opacity: facing > 0 ? 0 : 1, transform: [{ perspective: 1200 }, { rotateY: `${angle.value - 180}deg` }] };
  });

  // A sideways swipe turns it too, following the finger the way it goes (a
  // card's width of swipe a half turn), front or back alike: let go past a
  // third of the way (or flicked), it turns on over that way; else it
  // settles back. Named worklets (the gesture hooks take no spread object).
  const width = useSharedValue(320);
  const from = useSharedValue(0);
  const start = () => {
    'worklet';
    from.set(goal.value);
  };
  const follow = (event: { translationX: number }) => {
    'worklet';
    const part = Math.max(-1, Math.min(1, event.translationX / width.value));
    angle.set(from.value + part * 180);
  };
  const release = (event: { translationX: number; velocityX: number }) => {
    'worklet';
    const part = event.translationX / width.value;
    const flick = Math.abs(event.velocityX) > SWIPE_FLICK;
    if (Math.abs(part) > SWIPE_TURN || flick) {
      const way = (flick ? event.velocityX : part) > 0 ? 1 : -1;
      goal.set(from.value + way * 180);
      angle.set(withTiming(goal.value, { duration: FLIP_MS * 0.7, easing: motion.move }));
      runOnJS(onFlip)();
    } else {
      angle.set(withTiming(from.value, { duration: 180, easing: motion.move }));
    }
  };
  const swipe = usePanGesture({ activeOffsetX: [-12, 12], failOffsetY: [-16, 16], onActivate: start, onUpdate: follow, onDeactivate: release });

  return (
    <GestureDetector gesture={swipe}>
    <Pressable
      onLayout={event => width.set(Math.max(1, event.nativeEvent.layout.width))}
      accessibilityRole="button"
      accessibilityLabel={flipped ? t.turnBack : t.turnOver}
      accessibilityState={{ expanded: flipped }}
      onPress={onFlip}
      className="flex-1 active:scale-[0.99]"
    >
      <Animated.View pointerEvents="none" className="absolute inset-0 rounded-2xl bg-surface p-5.5" style={[{ backfaceVisibility: 'hidden' }, frontStyle]} importantForAccessibility={flipped ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={flipped}>
        <View className="flex-1 gap-3">
          <View className="flex-1 items-center justify-center gap-2.5">
            <Rich text={card.front.text} color={colors.text} size={24} lineHeight={36} weight="semibold" align="center" />
            {!!card.front.note && <Rich text={card.front.note} color={colors['text-muted']} size={14} lineHeight={22} align="center" />}
          </View>
          <View className="flex-row items-center justify-center gap-1.5">
            <RotateBackIcon color={colors['text-faint']} size={16} />
            <Text className="font-body text-[13px] text-text-faint">{t.tapToTurn}</Text>
          </View>
        </View>
      </Animated.View>
      <Animated.View pointerEvents="none" className="absolute inset-0 rounded-2xl bg-surface p-5.5" style={[{ backfaceVisibility: 'hidden' }, backStyle]} importantForAccessibility={flipped ? 'auto' : 'no-hide-descendants'} accessibilityElementsHidden={!flipped}>
        <View className="flex-1 gap-4">
          <Rich text={card.front.text} color={colors['text-muted']} size={14} lineHeight={22} />
          <View className="flex-1 justify-center gap-4">
            <Rich text={card.back.text} color={colors.text} size={19} lineHeight={32} weight="medium" />
            {!!card.back.note && (
              <View className="rounded-lg bg-surface-2 p-3.5">
                <Rich text={card.back.note} color={colors.text} size={16} lineHeight={26} align="center" />
              </View>
            )}
          </View>
          <View className="flex-row items-center justify-center gap-1.5">
            <RotateBackIcon color={colors['text-faint']} size={16} />
            <Text className="font-body text-[13px] text-text-faint">{t.tapToTurnBack}</Text>
          </View>
        </View>
      </Animated.View>
    </Pressable>
    </GestureDetector>
  );
}

// Its buttons, beside the companion (the screen puts them at its bottom):
// Turn over, or once its back was seen (turned back to the front or not),
// "How well did you recall it?" and the ratings.
export function FlashcardActions({ turned, onFlip, onRate, busy, lang }: {
  turned: boolean;
  onFlip: () => void;
  onRate: (rating: FlashcardRating) => void;
  busy: boolean;
  lang: AppLang;
}) {
  const t = PRACTICE_WORDS[lang];
  const colors = useThemeColors();
  // A tablet: the four ratings in one row.
  const { tablet } = useScreenLayout();
  return (
    <Actions>
      {turned ? (
        <>
          <Text className="text-center font-body-semibold text-[14px] text-text">{t.howWell}</Text>
          <View className="flex-row flex-wrap gap-2">
            {RATINGS.map(rating => (
              <Pressable
                key={rating}
                accessibilityRole="button"
                accessibilityLabel={`${t.ratings[rating].name}${lang === 'ar' ? '، ' : ', '}${t.ratings[rating].line}`}
                accessibilityState={{ disabled: busy }}
                disabled={busy}
                onPress={() => onRate(rating)}
                className={`h-15 grow items-center justify-center rounded-button active:scale-97 ${tablet ? 'basis-[22%]' : 'basis-[47%]'} ${RATING_CLASS[rating].box} ${busy ? 'opacity-60' : ''}`}
              >
                <Text className={`font-body-semibold text-[15px] ${RATING_CLASS[rating].ink}`}>{t.ratings[rating].name}</Text>
                <Text className={`font-body text-[11px] opacity-85 ${RATING_CLASS[rating].ink}`}>{t.ratings[rating].line}</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : (
        <Button onPress={onFlip}>
          <RotateBackIcon color={colors['primary-foreground']} size={18} />
          <Text className="font-body-semibold text-[15px] text-primary-foreground">{t.turnOver}</Text>
        </Button>
      )}
    </Actions>
  );
}

// How far up the actions reach, turned or not: the ratings' rows (three on a
// phone, two by two; two on a tablet, in one row) (the card's room kept the
// same; before turning, Turn over sits at the bottom, beside the companion).
export const flashcardActionRows = (tablet: boolean) => (tablet ? 2 : 3);
