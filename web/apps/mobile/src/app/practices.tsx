import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PracticeKind } from '@edu-ai/core/api/practice';
import { usePracticeList } from '@edu-ai/core/hooks/usePracticeList';
import { usePracticeName } from '@edu-ai/core/hooks/usePracticeName';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { PlusIcon } from '../components/companion/icons';
import { CarryOnCard, RecentRow } from '../components/home/PracticeSection';
import { Button } from '../components/ui/button';
import { Loaded, Skeleton } from '../components/ui/loaded';
import { Notice } from '../components/ui/notice';
import { SectionHeader } from '../components/ui/section-header';
import { TileGrid } from '../components/ui/tile-grid';
import { getAppLang } from '../lib/appLanguage';
import { pageColumn, useScreenLayout } from '../lib/layout';
import { openPracticeStart } from '../lib/openedPractice';
import { useThemeColors } from '../lib/theme';

const KINDS: (PracticeKind | undefined)[] = [undefined, 'quiz', 'flashcards'];

// Every practice session (docs/practice.md, See all my practice), from
// home's «عرض كل التمارين»: all, quizzes or cards; those not finished as
// home's cards (Carry on), then the completed as rows (a tap shows the
// summary), newest first, a page at a time (Show more). What and when are
// core's (usePracticeList, lib/practiceList); this draws it.
export default function Practices() {
  const lang = getAppLang();
  const t = PRACTICE_WORDS[lang];
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { tablet, gap } = useScreenLayout();
  const [kind, setKind] = useState<PracticeKind>();
  const list = usePracticeList({ kind, lang });
  const whatOf = usePracticeName(lang);
  const { load } = list;
  const empty = load.status === 'ready' && !list.unfinished.length && !list.completed.length;

  return (
    <ScrollView className="flex-1 bg-bg" contentInsetAdjustmentBehavior="automatic" contentContainerClassName="px-3.5 pt-2" contentContainerStyle={[{ gap, paddingBottom: insets.bottom + 96 }, pageColumn(tablet)]}>
      <Stack.Screen
        options={{
          title: t.myPractice,
          headerRight: () => (
            <Pressable accessibilityRole="button" accessibilityLabel={t.practiceLabel(t.everything)} onPress={() => openPracticeStart({}, t.everything)} hitSlop={8} className="size-10 items-center justify-center rounded-full active:scale-97">
              <PlusIcon color={colors.text} size={20} />
            </Pressable>
          ),
        }}
      />

      {/* The kind: all, quizzes, cards. */}
      <View accessibilityRole="radiogroup" className="flex-row gap-2">
        {KINDS.map(value => {
          const on = value === kind;
          return (
            <Pressable
              key={value ?? 'all'}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => setKind(value)}
              className={`h-10 justify-center rounded-full px-4 active:scale-97 ${on ? 'bg-primary' : 'bg-surface'}`}
            >
              <Text className={`text-[13.5px] ${on ? 'font-body-semibold text-primary-foreground' : 'font-body-medium text-text'}`}>
                {value ? t.kinds[value].name : t.allKinds}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Loaded
        loading={load.status === 'loading'}
        placeholder={
          <View style={{ gap }}>
            <Skeleton className="h-24 rounded-2xl" />
            <Skeleton className="h-60 rounded-2xl" />
          </View>
        }
      >
        {load.status === 'error' ? (
          <Notice text={load.message} action={{ label: t.tryAgain, onPress: list.retry }} />
        ) : empty ? (
          kind ? (
            <Notice text={t.noneOfKind} />
          ) : (
            <View className="gap-3 rounded-2xl bg-surface p-4.5">
              <Text className="font-body-semibold text-base text-text">{t.emptyTitle}</Text>
              <Text className="font-body text-[13px] leading-5 text-text-muted">{t.emptyText}</Text>
              <Button className="mt-1 self-start" onPress={() => openPracticeStart({}, t.everything)}>{t.practice}</Button>
            </View>
          )
        ) : (
          <View style={{ gap }}>
            {list.unfinished.length > 0 && (
              <View className="gap-2.5">
                <SectionHeader title={t.notFinished} />
                <TileGrid columns={tablet ? 2 : 1} gap={gap}>
                  {list.unfinished.map(session => (
                    <CarryOnCard key={session.uid} session={session} what={whatOf(session)} lang={lang} />
                  ))}
                </TileGrid>
              </View>
            )}
            {list.completed.length > 0 && (
              <View className="gap-2.5">
                <SectionHeader title={t.completed} />
                <View className="rounded-2xl bg-surface px-4.5 pb-1.5 pt-1.5">
                  {list.completed.map((session, i) => (
                    <RecentRow key={session.uid} session={session} what={whatOf(session)} lang={lang} first={i === 0} />
                  ))}
                </View>
              </View>
            )}
            {load.status === 'ready' && !!load.next && (
              <Button variant="secondary" loading={load.loadingMore} onPress={list.loadMore}>{t.showMore}</Button>
            )}
            {load.status === 'ready' && !!load.moreError && <Notice text={load.moreError} action={{ label: t.tryAgain, onPress: list.loadMore }} />}
          </View>
        )}
      </Loaded>
    </ScrollView>
  );
}
