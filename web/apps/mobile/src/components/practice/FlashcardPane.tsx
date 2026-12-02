import { SvgLayer } from '../ui/svg-layer';
import Svg, { Path } from 'react-native-svg';
import { useSailorRing } from '../../lib/sailor';
import { SailorIcon } from '../sailor/SailorIcon';
import { getAppLang } from '../../lib/appLanguage';
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../ui/text';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import type { Flashcard, FlashcardRating } from '@edu-ai/core/api/practice';
import type { AppLang } from '@edu-ai/core/lang';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { RotateBackIcon } from '../companion/icons';
import { Button } from '../ui/button';
import { motion } from '../../lib/motion';
import { useSailorColors, useSailorTheme, useThemeColors } from '../../lib/theme';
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

  // The kids' theme (docs/kids-theme.md, Practice): the card white with the hairline, softer corners, its type as a tag.
  const sailorCard = useSailorTheme(), ringC = useSailorRing(), cardPairs = useSailorColors().pairs;
  const cardRing = sailorCard && ringC ? { boxShadow: ringC } : null;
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
      {/* The kids' theme: a deck, sand and sea cards peeking out behind (docs/kids-theme.md, Practice). */}
      {sailorCard && (
        <>
          <View pointerEvents="none" className="absolute inset-x-3.5 -bottom-2.5 top-2.5 rounded-[28px]" style={{ backgroundColor: cardPairs['sand-tint'], transform: [{ rotate: '3deg' }] }} />
          <View pointerEvents="none" className="absolute inset-x-2 -bottom-1.5 top-1.5 rounded-[28px]" style={{ backgroundColor: cardPairs['sea-tint'], transform: [{ rotate: '-2.5deg' }] }} />
        </>
      )}
      <Animated.View pointerEvents="none" className={`absolute inset-0 overflow-hidden bg-surface p-5.5 ${sailorCard ? 'rounded-[28px]' : 'rounded-2xl'}`} style={[{ backfaceVisibility: 'hidden' }, frontStyle, cardRing]} importantForAccessibility={flipped ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={flipped}>
        <View className="flex-1 gap-3">
          {/* (the kids' theme: its type as a tag, on sand) */}
          {sailorCard && (
            <View className="flex-row items-center gap-1.5 self-start rounded-full pe-3 ps-2" style={{ height: 32, backgroundColor: cardPairs['sand-tint'] }}>
              <SailorIcon name="cards" size={20} />
              <Text className="font-body-semibold text-[13px]" style={{ color: cardPairs['sand-ink'] }}>{PRACTICE_WORDS[getAppLang()].kinds.flashcards.name}</Text>
            </View>
          )}
          <View className="flex-1 items-center justify-center gap-2.5">
            <Rich text={card.front.text} color={colors.text} size={24} lineHeight={36} weight="semibold" align="center" />
            {!!card.front.note && <Rich text={card.front.note} color={colors['text-muted']} size={14} lineHeight={22} align="center" />}
          </View>
          <View className={`flex-row items-center justify-center gap-1.5 ${sailorCard ? 'mb-6' : ''}`} style={sailorCard ? { zIndex: 1 } : undefined}>
            <RotateBackIcon color={sailorCard ? cardPairs['sea-ink'] : colors['text-faint']} size={16} />
            <Text className="font-body text-[13px]" style={{ color: sailorCard ? cardPairs['sea-ink'] : colors['text-faint'] }}>{t.tapToTurn}</Text>
          </View>
        </View>
          {sailorCard && <CardWave />}
      </Animated.View>
      <Animated.View pointerEvents="none" className={`absolute inset-0 overflow-hidden bg-surface p-5.5 ${sailorCard ? 'rounded-[28px]' : 'rounded-2xl'}`} style={[{ backfaceVisibility: 'hidden' }, backStyle, cardRing]} importantForAccessibility={flipped ? 'auto' : 'no-hide-descendants'} accessibilityElementsHidden={!flipped}>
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
  const sailorRate = useSailorTheme(), rateRing = useSailorRing(), ratePairs = useSailorColors().pairs;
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
                className={`grow items-center justify-center active:scale-97 ${sailorRate ? 'h-16 gap-0.5 rounded-[18px]' : 'h-15 rounded-button'} ${tablet ? 'basis-[22%]' : 'basis-[47%]'} ${sailorRate && (rating === 'hard' || rating === 'easy') ? (rating === 'hard' ? 'bg-surface' : '') : RATING_CLASS[rating].box} ${busy ? 'opacity-60' : ''}`}
                // (the kids' theme: Hard white with the hairline, Easy on violet)
                style={sailorRate ? (rating === 'hard' ? (rateRing ? { boxShadow: rateRing } : undefined) : rating === 'easy' ? { backgroundColor: ratePairs['violet-tint'] } : undefined) : undefined}
              >
                <Text className={`font-body-semibold ${sailorRate ? 'text-[16px]' : 'text-[15px]'} ${sailorRate && rating === 'hard' ? 'text-text' : sailorRate && rating === 'easy' ? '' : RATING_CLASS[rating].ink}`} style={sailorRate && rating === 'easy' ? { color: ratePairs['violet-ink'] } : undefined}>{t.ratings[rating].name}</Text>
                <Text className={`font-body opacity-85 ${sailorRate ? 'text-[13px]' : 'text-11'} ${sailorRate && rating === 'hard' ? 'text-text' : sailorRate && rating === 'easy' ? '' : RATING_CLASS[rating].ink}`} style={sailorRate && rating === 'easy' ? { color: ratePairs['violet-ink'] } : undefined}>{t.ratings[rating].line}</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : (
        <Button big={sailorRate} onPress={onFlip}>
          <RotateBackIcon color={colors['primary-foreground']} size={18} />
          <Text className={`font-body-semibold text-primary-foreground ${sailorRate ? 'text-[17px]' : 'text-[15px]'}`}>{t.turnOver}</Text>
        </Button>
      )}
    </Actions>
  );
}

// How far up the actions reach, turned or not: the ratings' rows (three on a
// phone, two by two; two on a tablet, in one row) (the card's room kept the
// same; before turning, Turn over sits at the bottom, beside the companion).
export const flashcardActionRows = (tablet: boolean) => (tablet ? 2 : 3);

// The kids' theme's card foot: a wave of the sea's tint (the web's CardWave).
function CardWave() {
  const c = useSailorColors();
  return (
    <SvgLayer viewBox="0 0 340 56" preserveAspectRatio="none" place={{ top: undefined, height: 56 }}>
      <Path d="M0 22 C40 8 80 34 120 22 S200 8 240 22 S310 34 340 20 V56 H0Z" fill={c.pairs['sea-tint']} />
      <Path d="M0 36 C50 26 90 46 140 36 S230 26 270 38 S320 42 340 34 V56 H0Z" fill={c.levels.low} opacity={0.6} />
    </SvgLayer>
  );
}
