import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import tokens from '@edu-ai/tokens/tokens.json';
import { getAppLang } from '../../lib/appLanguage';
import { SIDE_COLUMN, SIDE_GAP, useScreenLayout } from '../../lib/layout';
import { useCompanionPick } from '../../companion/CompanionProvider';
import { motion } from '../../lib/motion';
import { CARD_MAX_SHARE } from '../../lib/sheet';

const COPY = { ar: { close: 'إغلاق' }, en: { close: 'Close' } } as const;

// A sheet's screen (an item, a plan, the plan form, the account, the book's
// index): on a phone, Android's own sheet from the bottom (app/_layout.tsx's
// formSheet); on a tablet, whose sheet Android draws as wide as the screen
// (react-native-screens has no width for it), a card of its own, at most
// CARD_WIDTH wide and CARD_MAX_SHARE of the screen tall, centred over the
// page dimmed by the scrim (a transparent modal); a tap outside or Back
// closes it. It rises a little as it comes. `tall`: always that tall (a
// screen whose list fills it). Centred in the room the companion's panel
// leaves (it's over every screen, overlays too): beside its side column, or
// above its bar in the reader.
const CARD_WIDTH = 560;

export function SheetFrame({ children, tall = false }: { children: ReactNode; tall?: boolean }) {
  const { tablet, width, height } = useScreenLayout();
  const insets = useSafeAreaInsets();
  const side = useCompanionPick(c => c.panel.side);
  const barRoom = useCompanionPick(c => (c.panel.docked && !c.panel.side && !c.panel.collapsed ? c.panelHeight : 0));
  if (!tablet) return <>{children}</>;
  const endRoom = side ? SIDE_COLUMN + SIDE_GAP * 2 : 0;
  const room = height - insets.top - Math.max(insets.bottom, barRoom) - 32;
  return (
    <View className="flex-1 items-center justify-center" style={{ paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, barRoom), paddingEnd: endRoom }}>
      <Pressable accessibilityRole="button" accessibilityLabel={COPY[getAppLang()].close} onPress={() => router.back()} className="absolute inset-0 bg-scrim" />
      <Animated.View
        entering={FadeInDown.duration(motion.emphasized).easing(motion.enter)}
        className="overflow-hidden bg-surface"
        style={{
          width: Math.min(CARD_WIDTH, width - endRoom - 64),
          maxHeight: Math.min(CARD_MAX_SHARE * height, room),
          height: tall ? Math.min(CARD_MAX_SHARE * height, room) : undefined,
          borderRadius: tokens.radius.sheet,
          boxShadow: '0 16px 40px -12px rgba(18,20,28,0.35)',
        }}
      >
        {children}
      </Animated.View>
    </View>
  );
}
