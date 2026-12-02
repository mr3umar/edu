import { memo } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../ui/text';
import tokens from '@edu-ai/tokens/tokens.json';
import { COMPANION_WORDS } from '@edu-ai/core/lib/companionWords';
import { useCompanionPick } from '../../companion/CompanionProvider';
import { AiIcon } from '../companion/AiIcon';
import { Aurora } from '../ui/aurora';
import { router } from 'expo-router';
import { Button } from '../ui/button';
import type { AppLang } from '@edu-ai/core/lang';
import { useHomeWords } from '@edu-ai/core/lib/homeWords';


// The companion's banner (look H's HomeV2): its aurora behind it, the
// companion's live icon (the panel's own: its status, its voice) at the end,
// after what it suggests, where to go on (from the progress's `continue`, opening the
// book at that page). Tapping the icon opens the conversation, as the corner
// icon does. (The corner icon stays beside it: the web's, 2026-11-09.)
// Memoised (home re-rendered every section with any change, a book list
// refresh every 4s while one processes included).
export const CompanionBanner = memo(function CompanionBanner({
  lang,
  continueAt,
  fill = false,
}: {
  // `fill`: as tall as its row (a tablet's, beside this week).
  fill?: boolean;
  lang: AppLang;
  continueAt?: { title: string; page?: string; bookUid: string; position: number };
}) {
  const t = useHomeWords(lang);   // (in the learner's gender in Arabic: core's lib/gender)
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
        <View className="flex-1 gap-0.5">
          <Text className="font-body text-xs text-text-muted">{t.suggests}</Text>
          <Text className="font-body-semibold text-base leading-6 text-text">
            {continueAt ? t.continueBook(continueAt.title, continueAt.page) : t.startBook}
          </Text>
        </View>
        {/* The icon at the end (the user's call, 2026-10-30). */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={COMPANION_WORDS[lang].open}
          onPress={() => openPanel('chat')}
          className="active:scale-97"
        >
          <AiIcon status={status} alone size={tokens.ai.iconSize.banner} levels={getLevels} />
        </Pressable>
      </View>
      {continueAt && (
        <Button onPress={() => router.push({ pathname: '/book/[uid]', params: { uid: continueAt.bookUid, at: String(continueAt.position) } })}>
          {t.continueReading}
        </Button>
      )}
    </View>
  );
});
