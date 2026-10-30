import { memo } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { usePanelListScroll } from './panelScroll';
import { conversationDate, useConversationList } from '@edu-ai/core/hooks/useConversationList';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { getAppLang } from '../../lib/appLanguage';
import { useThemeColors } from '../../lib/theme';
import { Button } from '../ui/button';
import { useCompanion } from '../../companion/CompanionProvider';
import { COMPANION_COPY } from './copy';
import { ChatIcon } from './icons';

const formatDate = conversationDate;

// The user's conversations, newest first (as the web's ConversationList):
// stacked rows with hairlines, the current one marked; opening one goes on
// with it, «محادثة جديدة» (in the head) starts another. A page at a time.
export const ConversationList = memo(function ConversationList({ currentUid, onOpen }: { currentUid?: string; onOpen: (uid: string) => void }) {
  const lang = getAppLang();
  // At its top, a drag down moves the panel (panelScroll).
  const listScroll = usePanelListScroll();
  const t = COMPANION_COPY[lang];
  const colors = useThemeColors();
  // Loaded afresh as the list opens, and paged (core's, the web's).
  const { flow } = useCompanion();
  const { load, loadMore: more, retry } = useConversationList({ loadKey: flow.listLoadKey || 1, lang });
  const placeholder = useLoadingPlaceholder(load.status === 'loading') !== 'hidden';

  if (load.status === 'loading') {
    return <View className="flex-1 items-center justify-center">{placeholder && <ActivityIndicator color={colors['text-muted']} />}</View>;
  }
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
  if (load.items.length === 0) {
    return <Text className="py-6 text-center font-body text-sm text-text-muted">{t.noConversations}</Text>;
  }
  return (
    <ScrollView
      {...listScroll}
      className="flex-1" contentContainerClassName="pb-2 pt-1">
      {load.items.map((conversation, i) => {
        const date = formatDate(conversation.createdAt, lang);
        const title = conversation.title?.trim() || date || t.untitled;
        const current = conversation.uid === currentUid;
        return (
          <Pressable
            key={conversation.uid}
            accessibilityRole="button"
            accessibilityState={{ selected: current }}
            onPress={() => onOpen(conversation.uid)}
            className={`min-h-14 flex-row items-center gap-3 px-1 py-2.5 active:opacity-70 ${i > 0 ? 'border-t border-surface-3' : ''}`}
          >
            <ChatIcon color={colors['text-muted']} size={18} />
            <View className="flex-1">
              <Text numberOfLines={1} className="font-body-medium text-[14.5px] text-text" style={{ writingDirection: textDirection(title) }}>
                {title}
              </Text>
              {!!conversation.title?.trim() && !!date && <Text className="font-body text-xs text-text-faint">{date}</Text>}
            </View>
            {current && (
              <View className="rounded-full bg-surface-2 px-2.5 py-1">
                <Text className="font-body-medium text-[11px] text-text-muted">{t.current}</Text>
              </View>
            )}
          </Pressable>
        );
      })}
      {!!load.next && (
        <View className="items-center pt-2">
          <Button variant="tonal" onPress={more} loading={load.loadingMore}>
            {load.moreError ? t.tryAgain : t.more}
          </Button>
        </View>
      )}
    </ScrollView>
  );
});
