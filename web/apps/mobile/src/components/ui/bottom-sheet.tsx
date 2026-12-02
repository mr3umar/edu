import { useEffect, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, View } from 'react-native';
import { Text } from './text';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { swipeCloses, swipeOffset } from '@edu-ai/core/lib/swipeToClose';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOutOfReach } from '../../lib/deck';
import tokens from '@edu-ai/tokens/tokens.json';
import { motion } from '../../lib/motion';
import { useRowPress } from './row-press';
import { useThemeColors } from '../../lib/theme';
import { useScreenLayout } from '../../lib/layout';
import { CARD_MAX_SHARE } from '../../lib/sheet';
import { useWindowDimensions } from 'react-native';

// On a tablet, the `small-sheet` is a card centred over the page (docs/overlays.md; the web's SmallSheet from 640): at
// most this wide.
const CARD_WIDTH = 560;

// A small sheet over a scrim (docs/overlays.md `small-sheet`), rising from the bottom on a phone (look H's overlays, as
// the field's attach sheet): its grabber and title, then what it holds. On a tablet a card centred over the page (at most
// CARD_WIDTH wide, the sheet's corners all round, no grabber, rising a little as it fades in; no swipe), as the web's
// (the user, 2026-11-28: the plan stop's sheet ran the tablet's whole width). Leaving (the scrim, Back, a swipe down,
// or `leave` given to its content), it goes first, shorter, then `onClose`.
export function BottomSheet({ title, onClose, dismissible = true, children }: {
  title?: string;
  onClose: () => void;
  // Off while something's being saved: the scrim and Back do nothing.
  dismissible?: boolean;
  children: (leave: (then?: () => void) => void) => ReactNode;
}) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { tablet } = useScreenLayout();
  const window = useWindowDimensions();
  // OUT_OF_REACH: in a window of its own over the whole app, the companion can't act in it; the deck goes while it's
  // open (lib/deck), so it keeps no room for it.
  useOutOfReach();
  const shown = useSharedValue(0);
  useEffect(() => {
    shown.value = withTiming(1, { duration: motion.emphasized, easing: motion.enter });
  }, [shown]);
  const leave = (then?: () => void) => {
    shown.value = withTiming(0, { duration: motion.standard - 40, easing: motion.exit }, done => {
      if (!done) return;
      runOnJS(onClose)();
      if (then) runOnJS(then)();
    });
  };
  const scrim = useAnimatedStyle(() => ({ opacity: shown.value }));
  // Swiped down (core's lib/swipeToClose): it follows the finger; let go past
  // a quarter of its height, or flicked, it leaves; else it settles back.
  const drag = useSharedValue(0);
  const height = useSharedValue(360);
  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - shown.value) * height.value + drag.value }] }));
  const card = useAnimatedStyle(() => ({ opacity: shown.value, transform: [{ translateY: (1 - shown.value) * 16 }, { scale: 0.98 + 0.02 * shown.value }] }));
  const swipe = Gesture.Pan()
    .enabled(dismissible && !tablet)
    .activeOffsetY(8)
    .failOffsetX([-20, 20])
    .onUpdate(e => {
      drag.value = swipeOffset(e.translationY);
    })
    .onEnd(e => {
      if (swipeCloses(e.translationY, height.value, e.velocityY / 1000)) runOnJS(leave)();
      else drag.value = withTiming(0, { duration: motion.standard, easing: motion.enter });
    });

  return (
    <Modal transparent visible statusBarTranslucent animationType="none" onRequestClose={() => { if (dismissible) leave(); }}>
      {/* (A modal's gestures need a root of their own on Android.) */}
      <GestureHandlerRootView style={{ flex: 1 }}>
      <Animated.View style={[{ position: 'absolute', inset: 0, backgroundColor: colors.scrim }, scrim]}>
        <Pressable accessibilityRole="button" onPress={() => { if (dismissible) leave(); }} style={{ flex: 1 }} />
      </Animated.View>
      {tablet ? (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="absolute inset-0 items-center justify-center" pointerEvents="box-none">
          <Animated.View
            className="gap-1 bg-surface px-4 pb-5 pt-5"
            style={[{ width: Math.min(CARD_WIDTH, window.width - 64), maxHeight: CARD_MAX_SHARE * window.height, borderRadius: tokens.radius.sheet, boxShadow: '0 16px 40px -16px rgba(18,20,28,0.45)' }, card]}
          >
            {!!title && (
              <Text accessibilityRole="header" className="px-1 pb-2 font-title text-[17px] text-text">
                {title}
              </Text>
            )}
            {children(leave)}
          </Animated.View>
        </KeyboardAvoidingView>
      ) : (
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="absolute inset-x-0 bottom-0" pointerEvents="box-none">
        <GestureDetector gesture={swipe}>
        <Animated.View
          onLayout={e => {
            height.value = e.nativeEvent.layout.height;
          }}
          className="gap-1 bg-surface px-4 pt-2"
          style={[{ borderTopLeftRadius: tokens.radius.sheet, borderTopRightRadius: tokens.radius.sheet, paddingBottom: Math.max(insets.bottom, 12) + 12 }, sheet]}
        >
          <View className="mb-2 h-1 w-10 self-center rounded-full bg-surface-3" />
          {!!title && (
            <Text accessibilityRole="header" className="px-1 pb-2 font-title text-[17px] text-text">
              {title}
            </Text>
          )}
          {children(leave)}
        </Animated.View>
        </GestureDetector>
      </KeyboardAvoidingView>
      )}
      </GestureHandlerRootView>
    </Modal>
  );
}

// A row in a sheet of choices: its icon, its words (danger: in the danger ink).
export function SheetRow({ icon, label, danger = false, onPress }: { icon: ReactNode; label: string; danger?: boolean; onPress: () => void }) {
  // (a row's press, the platform's standard: components/ui/row-press; a danger row in its own tint)
  const press = useRowPress(danger ? 'danger-tint' : 'surface-2');
  // (the press across the sheet's whole width, the row's content where it was; the user, 2026-11-30, every look)
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} android_ripple={press.android_ripple} style={press.style} className={`-mx-4 min-h-12 flex-row items-center gap-3 px-6 ${press.className}`}>
      {icon}
      <Text className={`font-body-medium text-[15px] ${danger ? 'text-danger-ink' : 'text-text'}`}>{label}</Text>
    </Pressable>
  );
}
