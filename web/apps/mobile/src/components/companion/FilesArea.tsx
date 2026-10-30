import { useState, memo } from 'react';
import { usePanelListScroll } from './panelScroll';
import { ActivityIndicator, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { useConversationFiles } from '@edu-ai/core/hooks/useConversationFiles';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { useCompanion } from '../../companion/CompanionProvider';
import { getAppLang } from '../../lib/appLanguage';
import { useThemeColors } from '../../lib/theme';
import { Button } from '../ui/button';
import { COMPANION_COPY } from './copy';
import { ImageViewer } from './ImageViewer';

// The conversation's files (HPanelConv's الملفات): the images sent in it,
// oldest first, three across; a tap opens them full screen. Loaded by core's
// useConversationFiles (the web's): shown at once from the last time, then
// refreshed in the background, and again after an upload.
export const FilesArea = memo(function FilesArea() {
  const lang = getAppLang();
  // At its top, a drag down moves the panel (panelScroll).
  const listScroll = usePanelListScroll();
  const t = COMPANION_COPY[lang];
  const colors = useThemeColors();
  const companion = useCompanion();
  // Shown only while it's the tab open (it's made then), so active.
  const { load, retry } = useConversationFiles({
    loadKey: companion.flow.filesLoadKey || 1,
    conversationUid: companion.conversationUid,
    active: true,
    lang,
  });
  const [viewer, setViewer] = useState<number>();
  const placeholder = useLoadingPlaceholder(load.status === 'loading') !== 'hidden';

  if (placeholder) return <View className="flex-1 items-center justify-center"><ActivityIndicator color={colors['text-muted']} /></View>;
  if (load.status === 'loading') return null;
  if (load.status === 'error') {
    return (
      <View className="flex-1 items-center justify-center gap-3 px-4">
        <Text className="text-center font-body text-sm text-text-muted">{load.message}</Text>
        <Button variant="tonal" onPress={retry}>
          {t.tryAgain}
        </Button>
      </View>
    );
  }
  const images = load.images;
  if (images.length === 0) return <Text className="py-6 text-center font-body text-sm text-text-muted">{t.noFiles}</Text>;
  return (
    <>
      <ScrollView
        {...listScroll}
        className="flex-1" contentContainerClassName="flex-row flex-wrap gap-2 py-3">
        {images.map((image, i) => (
          <Pressable key={image.key} accessibilityRole="imagebutton" accessibilityLabel={t.image} onPress={() => setViewer(i)} className="aspect-square w-[31.5%] overflow-hidden rounded-md bg-surface-2 active:scale-97">
            <Image source={{ uri: image.url }} style={{ width: '100%', height: '100%' }} resizeMode="cover" resizeMethod="resize" />
          </Pressable>
        ))}
      </ScrollView>
      {viewer !== undefined && <ImageViewer images={images} start={viewer} onClose={() => setViewer(undefined)} />}
    </>
  );
});
