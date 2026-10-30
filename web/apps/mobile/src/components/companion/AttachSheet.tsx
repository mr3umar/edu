import { useEffect } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import tokens from '@edu-ai/tokens/tokens.json';
import { getAppLang } from '../../lib/appLanguage';
import { motion } from '../../lib/motion';
import { useThemeColors } from '../../lib/theme';
import { Button } from '../ui/button';
import { COMPANION_COPY } from './copy';
import { CameraIcon, ImageIcon } from './icons';

// Sending an image (the field's «+»), as look H's sheets (design-system.md,
// Overlays): over a scrim, a sheet rising from the bottom (320ms, the enter
// ease) with its grabber, the two ways as rows (the web's attach menu:
// Take photo, Image), each its icon on a tile and a line saying what it
// does, then Cancel. Leaving (a choice, Cancel, the scrim, back), it goes
// down first, shorter.
export function AttachSheet({ onPick, onClose }: { onPick: (source: 'camera' | 'library') => void; onClose: () => void }) {
  const t = COMPANION_COPY[getAppLang()];
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const shown = useSharedValue(0);
  useEffect(() => {
    shown.value = withTiming(1, { duration: motion.emphasized, easing: motion.enter });
  }, [shown]);
  const leave = (then: () => void) => {
    shown.value = withTiming(0, { duration: motion.standard - 40, easing: motion.exit }, done => {
      if (done) runOnJS(then)();
    });
  };
  const scrim = useAnimatedStyle(() => ({ opacity: shown.value }));
  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - shown.value) * 320 }] }));
  const choose = (source: 'camera' | 'library') =>
    leave(() => {
      onClose();
      onPick(source);
    });

  return (
    <Modal transparent visible statusBarTranslucent animationType="none" onRequestClose={() => leave(onClose)}>
      <Animated.View style={[{ position: 'absolute', inset: 0, backgroundColor: colors.scrim }, scrim]}>
        <Pressable accessibilityLabel={t.cancel} onPress={() => leave(onClose)} style={{ flex: 1 }} />
      </Animated.View>
      <Animated.View
        className="absolute inset-x-0 bottom-0 gap-1 bg-surface px-4 pt-2"
        style={[{ borderTopLeftRadius: tokens.radius.sheet, borderTopRightRadius: tokens.radius.sheet, paddingBottom: Math.max(insets.bottom, 12) + 12 }, sheet]}
      >
        <View className="mb-2 h-1 w-10 self-center rounded-full bg-surface-3" />
        <Text accessibilityRole="header" className="px-1 pb-2 font-title text-[17px] text-text">
          {t.attach}
        </Text>
        <Row icon={<CameraIcon color={colors.text} />} title={t.takePhoto} line={t.takePhotoLine} onPress={() => choose('camera')} />
        <Row icon={<ImageIcon color={colors.text} />} title={t.choosePhoto} line={t.choosePhotoLine} onPress={() => choose('library')} />
        <Button variant="tonal" onPress={() => leave(onClose)} className="mt-3">
          {t.cancel}
        </Button>
      </Animated.View>
    </Modal>
  );
}

function Row({ icon, title, line, onPress }: { icon: React.ReactNode; title: string; line: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} className="min-h-16 flex-row items-center gap-3.5 rounded-lg px-1 py-2 active:bg-surface-2">
      <View className="size-12 items-center justify-center rounded-md bg-surface-2">{icon}</View>
      <View className="flex-1">
        <Text className="font-body-medium text-[15px] text-text">{title}</Text>
        <Text className="font-body text-[13px] text-text-muted">{line}</Text>
      </View>
    </Pressable>
  );
}
