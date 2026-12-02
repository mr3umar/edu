import { useContext, useState, memo } from 'react';
import { PanelHiddenBelow, listEdge, listEdgeContent, usePanelListScroll } from './panelScroll';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../ui/text';
import { useConversationFiles } from '@edu-ai/core/hooks/useConversationFiles';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { useCompanion } from '../../companion/CompanionProvider';
import { getAppLang } from '../../lib/appLanguage';
import { useSailorColors, useSailorTheme, useThemeColors } from '../../lib/theme';
import { useSailorShadows } from '../../lib/sailor';
import { Button } from '../ui/button';
import { COMPANION_COPY } from './copy';
import { ImageViewer } from './ImageViewer';
import { ImageIcon, PlusIcon } from './icons';
import { CONVERSATION_FILES_WORDS } from '@edu-ai/core/lib/companionWords';
import { requireConnection } from '../../lib/connection';

// The conversation's files (HPanelConv's الملفات): the images sent in it,
// oldest first, three across; a tap opens them full screen. Loaded by core's
// useConversationFiles (the web's): shown at once from the last time, then
// refreshed in the background, and again after an upload.
// The stickers' tilts in turn (the web's).
const STICKER_TILTS = [-2, 1.5, -1, 2, -1.5, 1];

export const FilesArea = memo(function FilesArea() {
  // (room at its end for what's behind the panel's bar: panelScroll's PanelHiddenBelow)
  const hiddenBelow = useContext(PanelHiddenBelow);
  const lang = getAppLang();
  // At its top, a drag down moves the panel (panelScroll).
  const listScroll = usePanelListScroll();
  const t = COMPANION_COPY[lang];
  const colors = useThemeColors();
  // The kids' theme (docs/kids-theme.md, The panel): the images as tilted white-edged stickers; the empty state's
  // picture and Add an image on sand.
  const sailor = useSailorTheme(), pairs = useSailorColors().pairs, shadows = useSailorShadows();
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
  // None yet: what goes here, and Add an image (the + menu's Image; tutor-panel.md, 2026-11-16).
  if (images.length === 0) {
    const add = async () => {
      if (!requireConnection()) return;
      companion.openPanel('chat');
      const result = await companion.attachImage('library');
      if (result === 'denied') Alert.alert(t.photoDenied);
      else if (result === 'unavailable') Alert.alert(t.photoUnavailable);
    };
    return (
      <View className="items-center gap-3 px-6 py-8">
        <View className={`size-14 items-center justify-center rounded-[18px] ${sailor ? '' : 'bg-surface-2'}`} style={sailor ? { backgroundColor: pairs['sand-tint'], transform: [{ rotate: '-6deg' }], boxShadow: shadows.sticker } : undefined}><ImageIcon color={sailor ? pairs['sand-ink'] : colors['text-muted']} size={26} /></View>
        <Text className="text-center font-body text-sm text-text-muted">{CONVERSATION_FILES_WORDS[lang].empty}</Text>
        <Pressable accessibilityRole="button" disabled={companion.uploadProgress !== undefined} onPress={() => void add()}
          className={`h-11 flex-row items-center gap-1.5 rounded-full px-4 active:scale-[0.97] ${sailor ? '' : 'bg-surface-2'}`} style={sailor ? { backgroundColor: pairs['sand-tint'] } : undefined}>
          <PlusIcon color={sailor ? pairs['sand-ink'] : colors.text} size={18} />
          <Text className={`font-body-semibold text-[15px] ${sailor ? '' : 'text-text'}`} style={sailor ? { color: pairs['sand-ink'] } : undefined}>{CONVERSATION_FILES_WORDS[lang].add}</Text>
        </Pressable>
      </View>
    );
  }
  return (
    <>
      <ScrollView
        {...listScroll}
        className="flex-1" style={listEdge} contentContainerClassName="flex-row flex-wrap gap-2 pt-3" contentContainerStyle={[listEdgeContent, { paddingBottom: 12 + hiddenBelow }]}>
        {images.map((image, i) => (
          <Pressable key={image.key} accessibilityRole="imagebutton" accessibilityLabel={t.image} onPress={() => setViewer(i)} className={`aspect-square w-[31.5%] overflow-hidden bg-surface-2 active:scale-97 ${sailor ? 'rounded-[18px]' : 'rounded-md'}`}
            style={sailor ? { borderWidth: 3, borderColor: colors.surface, boxShadow: shadows.sticker, transform: [{ rotate: `${STICKER_TILTS[i % 6]}deg` }] } : undefined}>
            <Image source={{ uri: image.url }} style={{ width: '100%', height: '100%' }} resizeMode="cover" resizeMethod="resize" />
          </Pressable>
        ))}
      </ScrollView>
      {viewer !== undefined && <ImageViewer images={images} start={viewer} onClose={() => setViewer(undefined)} />}
    </>
  );
});
