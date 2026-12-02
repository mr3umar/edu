import { memo, useContext } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../ui/text';
import { PanelHiddenBelow, usePanelListScroll } from './panelScroll';

// The panel's content inset (CompanionPanel's area: 16 each side).
const PANEL_PAD = 16;
import { CONVERSATION_DAY_WORDS, LIST_REFRESH_WORDS, conversationDate, conversationDays, conversationWhen, useConversationList } from '@edu-ai/core/hooks/useConversationList';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { getAppLang } from '../../lib/appLanguage';
import { useSailorColors, useSailorTheme, useThemeColors } from '../../lib/theme';
import { useSailorRing } from '../../lib/sailor';
import { Button } from '../ui/button';
import { useCompanion } from '../../companion/CompanionProvider';
import { COMPANION_COPY } from './copy';
import { ChatIcon } from './icons';
import { useRowPress } from '../ui/row-press';
import { textDirStyle } from '../../lib/textDir';

const formatDate = conversationDate;


export const ConversationList = memo(function ConversationList({ currentUid, onOpen }: { currentUid?: string; onOpen: (uid: string) => void }) {
  const lang = getAppLang();
  // At its top, a drag down moves the panel (panelScroll).
  const listScroll = usePanelListScroll();
  const t = COMPANION_COPY[lang];
  const colors = useThemeColors();
  const press = useRowPress();
  // (room at its end for what's behind the panel's bar: panelScroll's PanelHiddenBelow)
  const hiddenBelow = useContext(PanelHiddenBelow);
  const sailor = useSailorTheme(), ring = useSailorRing(), pairs = useSailorColors().pairs, colorsC = useThemeColors();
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
      // (out to the panel's edges, its 16 (not the lists' 12, which left 4 each side of the rows: the user, 2026-11-30),
      // so the rows run edge to edge; its content kept in place)
      className="flex-1" style={{ marginHorizontal: -PANEL_PAD }} contentContainerClassName="pt-1" contentContainerStyle={[{ paddingHorizontal: PANEL_PAD }, { paddingBottom: 8 + hiddenBelow }]}>
      {/* A list showing whose refresh failed: kept, with Try again (core's refreshError, the web's). */}
      {load.refreshError && (
        <View accessibilityRole="alert" className={`flex-row items-center justify-between gap-3 pb-2 ${sailor ? 'px-3' : 'px-2.5'}`}>
          <Text className="flex-1 font-body text-[13px] leading-[18px] text-text-muted">{LIST_REFRESH_WORDS[lang]}</Text>
          <Pressable accessibilityRole="button" onPress={retry} className="h-9 items-center justify-center rounded-full bg-surface-2 px-3.5 active:scale-97">
            <Text className="font-body-semibold text-[13px] text-text">{t.tryAgain}</Text>
          </Pressable>
        </View>
      )}
      {conversationDays(load.items).map((group, g) => (
        <View key={group.day} accessibilityRole="header" accessibilityLabel={CONVERSATION_DAY_WORDS[lang][group.day]} className={g > 0 ? (sailor ? 'pt-2.5' : 'pt-1') : ''}>
          {/* (its title in the middle of the room between the days: 4 above, 4 below; it sat low, 12 and 4: 2026-11-26) */}
          <Text className={`${sailor ? 'px-3' : 'px-2.5'} pb-1 font-body-semibold text-[13px] leading-[18px] text-text-muted`}>{CONVERSATION_DAY_WORDS[lang][group.day]}</Text>
          {/* (the kids' theme: the rows straight on the panel, no card round a day and no line between them, a little
              room parting them, the current one on the sea's tint: the user, 2026-11-30, the web's) */}
          <View className={sailor ? 'gap-1' : 'gap-0.5'}>
          {group.items.map((conversation, i) => {
            const date = formatDate(conversation.createdAt, lang);
            const title = conversation.title?.trim() || date || t.untitled;
            const when = conversationWhen(conversation, group.day, lang);
            const current = conversation.uid === currentUid;
            return (
              <Pressable
                key={conversation.uid}
                accessibilityRole="button"
                accessibilityState={{ selected: current }}
                onPress={() => onOpen(conversation.uid)}
                // (the press: each platform's standard for a row, both looks — components/ui/row-press)
                android_ripple={press.android_ripple}
                // (H: the web's row, 8 above and below, at least 48 tall for the thumb; it was 56 and 10, roomier than the
                // web's: 2026-11-26, the user's call. Sailor's rows, in their cards, as they were.)
                // (edge to edge, every look (the user, 2026-11-30, the web's: the day cards gone, the day titles kept): out over
                // the list's room, square, its content where it was, lined up with the day's title)
                className={`flex-row items-center gap-3 ${press.className} ${sailor ? 'min-h-14 py-2.5' : 'min-h-12 py-2'}`}
                style={[press.style, { marginHorizontal: -PANEL_PAD, paddingHorizontal: PANEL_PAD + (sailor ? 12 : 10) }, sailor && current ? { backgroundColor: pairs['sea-tint'] } : undefined]}
              >
                {/* H: the current one in the accent (its icon, title and «الحالية», the web's); Sailor: on the sea's tint. */}
                <ChatIcon color={current && !sailor ? colors.accent : colors['text-muted']} size={18} />
                {/* (lines as tall as the web's, 1.4 of their size: left to the font, Arabic faces' own made each line much
                    taller, and the rows with them; 2026-11-26) */}
                <View className="flex-1">
                  <Text numberOfLines={1} className={`text-[14.5px] leading-5 ${current && !sailor ? 'font-body-semibold text-accent' : 'font-body-medium text-text'}`} style={textDirStyle(textDirection(title))}>
                    {title}
                  </Text>
                  {/* When it was last active, under a real title (an untitled one is named by its date already). */}
                  {!!conversation.title?.trim() && !!when && <Text className="font-body text-xs leading-[17px] text-text-faint">{when}</Text>}
                </View>
                {current && (
                  <View className={`rounded-full px-2.5 py-1 ${sailor ? 'bg-surface-2' : 'bg-accent-tint'}`}>
                    <Text className={`text-11 ${sailor ? 'font-body-medium text-text-muted' : 'font-body-semibold text-accent'}`}>{t.current}</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
          </View>
        </View>
      ))}
      {!!load.next && (
        <View className="items-center pt-2">
          {sailor ? (
            // (the kids' theme: Show more white with the hairline, 15 semibold)
            <Pressable accessibilityRole="button" disabled={load.loadingMore} onPress={more} className={`h-9 justify-center rounded-full bg-surface px-3.5 active:scale-97 ${load.loadingMore ? 'opacity-60' : ''}`} style={ring ? { boxShadow: ring } : undefined}>
              <Text className="font-body-semibold text-[15px] text-text">{load.moreError ? t.tryAgain : t.more}</Text>
            </Pressable>
          ) : (
          <Button variant="tonal" onPress={more} loading={load.loadingMore}>
            {load.moreError ? t.tryAgain : t.more}
          </Button>
          )}
        </View>
      )}
    </ScrollView>
  );
});
