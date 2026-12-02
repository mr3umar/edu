import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import tokens from '@edu-ai/tokens/tokens.json';
import { useScreenLayout } from '../../lib/layout';
import { useDeckRoom } from '../../lib/deck';
import { motion } from '../../lib/motion';
import { CORNER_ROOM, InPracticeCard } from './Actions';

// At most this wide and this tall (a question, its answers and the result
// fit; longer content scrolls in it); at least this far from the screen's
// top and bottom.
const CARD_WIDTH = 720;
const CARD_HEIGHT = 760;
const CARD_MARGIN = 24;

// A practice session's frame: on a phone, the whole screen; on a tablet, a
// card centred over the page dimmed by the scrim (as a tablet's sheets are,
// sheet-frame), at most 720 wide and 760 tall, clear of the companion's
// corner on both sides. A tap outside asks as × does (`onOutside`). Its
// buttons are placed in it (Actions).
export function PracticeCard({ onOutside, label, children }: { onOutside: () => void; label: string; children: ReactNode }) {
  const { tablet, width, height } = useScreenLayout();
  const insets = useSafeAreaInsets();
  // (the deck collapsed: the card ends above it)
  const deck = useDeckRoom(), bottom = Math.max(insets.bottom + CARD_MARGIN, deck);
  if (!tablet) return <>{children}</>;
  return (
    <View className="flex-1 items-center justify-center" style={{ paddingTop: insets.top + CARD_MARGIN, paddingBottom: bottom }}>
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onOutside} className="absolute inset-0 bg-scrim" />
      <Animated.View
        entering={FadeInDown.duration(motion.emphasized).easing(motion.enter)}
        className="overflow-hidden bg-bg"
        style={{
          width: Math.min(CARD_WIDTH, width - CORNER_ROOM * 2),
          height: Math.min(CARD_HEIGHT, height - insets.top - CARD_MARGIN - bottom),
          borderRadius: tokens.radius.sheet,
          boxShadow: '0 16px 40px -12px rgba(18,20,28,0.35)',
        }}
      >
        <InPracticeCard value>{children}</InPracticeCard>
      </Animated.View>
    </View>
  );
}
