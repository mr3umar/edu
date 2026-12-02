import { useOutOfReach } from '../../lib/deck';
import { useState } from 'react';
import { I18nManager, Image, Modal, Pressable, StatusBar, useWindowDimensions, View } from 'react-native';
import { Text } from '../ui/text';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import { getAppLang } from '../../lib/appLanguage';
import { COMPANION_COPY } from './copy';
import { BackIcon, CloseIcon } from './icons';

// The conversation's images full screen (design-system.md, Overlays: the
// image viewer): one at a time on black, a swipe or ‹ › to the others,
// "2 / 5", close.
export function ImageViewer({ images, start, onClose }: { images: { key: string; url: string }[]; start: number; onClose: () => void }) {
  // OUT_OF_REACH (lib/deck): over the whole app; the deck goes while it's open.
  useOutOfReach();
  const t = COMPANION_COPY[getAppLang()];
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(start);
  const go = (delta: number) => setIndex(i => Math.max(0, Math.min(images.length - 1, i + delta)));
  // The reading direction's "next": in Arabic, the swipe to the right.
  const forward = I18nManager.isRTL ? 1 : -1;
  const swipe = usePanGesture({
    activeOffsetX: [-20, 20],
    onDeactivate: event => {
      'worklet';
      if (Math.abs(event.translationX) > 60) runOnJS(go)(Math.sign(event.translationX) * forward);
    },
  });
  const image = images[index];

  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <StatusBar barStyle="light-content" />
      <GestureDetector gesture={swipe}>
        <View className="flex-1 items-center justify-center bg-black">
          {image && <Image source={{ uri: image.url }} style={{ width, height: height * 0.8 }} resizeMode="contain" accessibilityLabel={t.image} />}
          <View className="absolute inset-x-0 top-0 flex-row items-center justify-between px-3 pt-12">
            <Pressable accessibilityRole="button" accessibilityLabel={t.close} onPress={onClose} className="size-11 items-center justify-center rounded-full bg-white/15 active:scale-97">
              <CloseIcon color="#FFFFFF" />
            </Pressable>
            {images.length > 1 && (
              <Text className="font-body-medium text-sm text-white" style={{ fontVariant: ['tabular-nums'] }}>
                {index + 1} / {images.length}
              </Text>
            )}
            <View className="size-11" />
          </View>
          {images.length > 1 && (
            <View className="absolute inset-x-0 bottom-10 flex-row justify-between px-4">
              <Pressable accessibilityRole="button" accessibilityLabel={t.previous} disabled={index === 0} onPress={() => go(-1)} className={`size-11 items-center justify-center rounded-full bg-white/15 ${index === 0 ? 'opacity-30' : ''}`}>
                <BackIcon color="#FFFFFF" rtl={I18nManager.isRTL} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.next}
                disabled={index >= images.length - 1}
                onPress={() => go(1)}
                className={`size-11 items-center justify-center rounded-full bg-white/15 ${index >= images.length - 1 ? 'opacity-30' : ''}`}
              >
                <View style={{ transform: [{ scaleX: -1 }] }}>
                  <BackIcon color="#FFFFFF" rtl={I18nManager.isRTL} />
                </View>
              </Pressable>
            </View>
          )}
        </View>
      </GestureDetector>
    </Modal>
  );
}
