import { memo } from 'react';
import { Pressable, Text, View, type LayoutChangeEvent } from 'react-native';
import tokens from '@edu-ai/tokens/tokens.json';
import { COMPANION_WORDS } from '@edu-ai/core/lib/companionWords';
import { useCompanionPick } from '../../companion/CompanionProvider';
import { AiIcon } from '../companion/AiIcon';
import { Aurora } from '../ui/aurora';
import { router } from 'expo-router';
import { Button } from '../ui/button';
import type { AppLang } from '@edu-ai/core/lang';

const COPY = {
  ar: {
    label: 'رفيقك يقترح',
    continue: (title: string, page?: string) => (page ? `نكمل «${title}» من الصفحة ${page}؟` : `نكمل «${title}»؟`),
    start: 'افتح كتاباً لنبدأ معاً',
    go: 'تابع القراءة',
  },
  en: {
    label: 'Your companion suggests',
    continue: (title: string, page?: string) => (page ? `Shall we go on with “${title}” from page ${page}?` : `Shall we go on with “${title}”?`),
    start: 'Open a book and we’ll start together',
    go: 'Continue reading',
  },
} as const;

// The companion's banner (look H's HomeV2): its aurora behind it, the
// companion's live icon (the panel's own: its status, its voice) beside what
// it suggests, where to go on (from the progress's `continue`, opening the
// book at that page). Tapping the icon opens the conversation, as the corner
// icon does. Home hides the corner icon while this one is in view (one icon
// at a time, `onIconLayout` says where it is).
// Memoised (home re-rendered every section with any change, a book list
// refresh every 4s while one processes included).
export const CompanionBanner = memo(function CompanionBanner({
  lang,
  continueAt,
  onIconLayout,
  fill = false,
}: {
  // `fill`: as tall as its row (a tablet's, beside this week).
  fill?: boolean;
  lang: AppLang;
  continueAt?: { title: string; page?: string; bookUid: string; position: number };
  onIconLayout?: (event: LayoutChangeEvent) => void;
}) {
  const t = COPY[lang];
  // Only what it shows (useCompanionPick), not every change in the companion.
  const connected = useCompanionPick(c => c.connected);
  const live = useCompanionPick(c => c.status);
  const openPanel = useCompanionPick(c => c.openPanel);
  const getLevels = useCompanionPick(c => c.getLevels);
  const status = connected ? live : 'offline';
  return (
    <View className={`gap-3.5 overflow-hidden rounded-2xl bg-surface p-4.5 ${fill ? 'flex-1 justify-between' : ''}`}>
      <Aurora />
      <View className="flex-row items-center gap-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={COMPANION_WORDS[lang].open}
          onPress={() => openPanel('chat')}
          onLayout={onIconLayout}
          className="active:scale-97"
        >
          <AiIcon status={status} alone size={tokens.ai.iconSize.banner} levels={getLevels} />
        </Pressable>
        <View className="flex-1 gap-0.5">
          <Text className="font-body text-xs text-text-muted">{t.label}</Text>
          <Text className="font-body-semibold text-base leading-6 text-text">
            {continueAt ? t.continue(continueAt.title, continueAt.page) : t.start}
          </Text>
        </View>
      </View>
      {continueAt && (
        <Button onPress={() => router.push({ pathname: '/book/[uid]', params: { uid: continueAt.bookUid, at: String(continueAt.position) } })}>
          {t.go}
        </Button>
      )}
    </View>
  );
});
