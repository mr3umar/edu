import { useSailor } from '../lib/appStyle';
import { useSailorRing, useSailorShadows } from '../lib/sailor';
import { SkyTop, useSkyHeader } from '../components/sailor/SkyTop';
import { useState, useMemo } from 'react';
import { I18nManager, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../components/ui/text';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PracticeKind } from '@edu-ai/core/api/practice';
import { usePracticeList } from '@edu-ai/core/hooks/usePracticeList';
import { usePracticeName } from '@edu-ai/core/hooks/usePracticeName';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { BackIcon, PlusIcon } from '../components/companion/icons';
import { CarryOnCard, RecentRow } from '../components/home/PracticeSection';
import { Button } from '../components/ui/button';
import { Loaded, Skeleton } from '../components/ui/loaded';
import { Notice } from '../components/ui/notice';
import { SectionHeader } from '../components/ui/section-header';
import { Segmented } from '../components/scope/ScopeSteps';
import { TileGrid } from '../components/ui/tile-grid';
import { useRowPress } from '../components/ui/row-press';
import { getAppLang } from '../lib/appLanguage';
import { pageColumn, useScreenLayout } from '../lib/layout';
import { openPracticeStart } from '../lib/openedPractice';
import { useThemeColors } from '../lib/theme';

const KINDS: (PracticeKind | undefined)[] = [undefined, 'quiz', 'flashcards'];
// The kinds' switch (All, quizzes, cards): hidden for now (the user, 2026-11-30, the web's), every session shown; kept in code.
const SHOW_KINDS = false;

// Every practice session (docs/practice.md, See all my practice), from
// home's «عرض كل التمارين»: all, quizzes or cards; those not finished as
// home's cards (Carry on), then the completed as rows (a tap shows the
// summary), newest first, a page at a time (Show more). What and when are
// core's (usePracticeList, lib/practiceList); this draws it.
// `?archive=1`: the sessions older than a month (the user, 2026-11-30, the web's /practices/archive), the page's own list
// being the month's (core's usePracticeList), a row at its end to the archive.
export default function Practices() {
  const archive = useLocalSearchParams<{ archive?: string }>().archive === '1';
  const lang = getAppLang();
  const t = PRACTICE_WORDS[lang];
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { tablet, gap } = useScreenLayout();
  const [kind, setKind] = useState<PracticeKind>();
  const list = usePracticeList({ kind, lang, archive });
  const whatOf = usePracticeName(lang);
  const { load } = list;
  const empty = load.status === 'ready' && !list.unfinished.length && !list.completed.length;

  // The bar's options, the same unless what they show changes (made anew at
  // each render, the navigator re-rendered the screen again and again).
  const screenOptions = useMemo(
    () => ({
      title: archive ? t.archive : t.myPractice,
      headerRight: archive ? undefined : () => (
        <Pressable accessibilityRole="button" accessibilityLabel={t.practiceLabel(t.everything)} onPress={() => openPracticeStart({ from: 'home' })} hitSlop={8} className="size-10 items-center justify-center rounded-full active:scale-97">
          <PlusIcon color={colors.text} size={20} />
        </Pressable>
      ),
    }),
    [t, colors, archive],
  );

  const sailor = useSailor(), shadows = useSailorShadows(), ring = useSailorRing();
  const skyHeader = useSkyHeader();
  const press = useRowPress();
  return (
    <ScrollView className="flex-1 bg-bg" contentInsetAdjustmentBehavior="automatic" contentContainerClassName="px-3.5 pt-2" contentContainerStyle={[{ gap, paddingBottom: insets.bottom + 96 }, pageColumn(tablet)]}>
      <Stack.Screen options={skyHeader ? { ...screenOptions, ...skyHeader } : screenOptions} />
      <SkyTop />

      {/* The kind: all, quizzes, cards (the kids' theme: one switch, the chosen a raised white pill; H the same layout
          in its own segmented track — the user, 2026-11-26, the web's). */}
      {!SHOW_KINDS ? null : !sailor ? (
        <Segmented<PracticeKind | 'all'> onPage label={t.myPractice} value={kind ?? 'all'} onChange={value => setKind(value === 'all' ? undefined : value)} options={KINDS.map(value => ({ value: value ?? 'all', label: value ? t.kinds[value].name : t.allKinds }))} />
      ) : (
      <View accessibilityRole="radiogroup" className="h-12 flex-row gap-1 rounded-full bg-surface-3 p-1">
        {KINDS.map(value => {
          const on = value === kind;
          return (
            <Pressable
              key={value ?? 'all'}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => setKind(value)}
              className={`flex-1 items-center justify-center rounded-full px-4 active:scale-97 ${on ? 'bg-surface' : ''}`}
              style={on ? { boxShadow: shadows.sticker } : undefined}
            >
              <Text className={`text-[15px] ${on ? 'font-body-semibold text-text' : 'font-body-medium text-text-muted'}`}>
                {value ? t.kinds[value].name : t.allKinds}
              </Text>
            </Pressable>
          );
        })}
      </View>
      )}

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
        ) : empty && archive ? (
          <Notice text={t.archiveEmpty} />
        ) : empty ? (
          kind ? (
            <Notice text={t.noneOfKind} />
          ) : (
            <View className="gap-3 rounded-2xl bg-surface p-4.5">
              <Text className="font-body-semibold text-base text-text">{t.emptyTitle}</Text>
              <Text className="font-body text-[13px] leading-5 text-text-muted">{t.emptyText}</Text>
              <Button className="mt-1 self-start" onPress={() => openPracticeStart({ from: 'home' })}>{t.practice}</Button>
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
                <View className="overflow-hidden rounded-3xl bg-surface" style={sailor && ring ? { boxShadow: ring } : undefined}>
                  {list.completed.map((session, i) => (
                    <RecentRow key={session.uid} session={session} what={whatOf(session)} lang={lang} first={i === 0} />
                  ))}
                </View>
              </View>
            )}
            {load.status === 'ready' && !!load.next && (
              // (white, round, centred; the kids' theme with the hairline — H the same, without it: the user, 2026-11-26)
              <Button variant="secondary" loading={load.loadingMore} onPress={list.loadMore} className="h-11 self-center rounded-full border-0" style={sailor && ring ? { boxShadow: ring } : undefined}>{t.showMore}</Button>
            )}
            {load.status === 'ready' && !!load.moreError && <Notice text={load.moreError} action={{ label: t.tryAgain, onPress: list.loadMore }} />}
          </View>
        )}
        {/* the archive: the sessions older than a month, at the list's end */}
        {list.hasArchive && (
          <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/practices', params: { archive: '1' } })}
            android_ripple={press.android_ripple}
            className={`mt-2.5 min-h-12 flex-row items-center justify-between gap-2 rounded-3xl bg-surface px-4.5 ${press.className}`}
            style={[press.style, sailor && ring ? { boxShadow: ring } : undefined]}>
            <Text className={`font-body-semibold text-text ${sailor ? 'text-[15px]' : 'text-[14px]'}`}>{t.archiveLink}</Text>
            <BackIcon color={colors['text-muted']} size={18} rtl={!I18nManager.isRTL} />
          </Pressable>
        )}
      </Loaded>
    </ScrollView>
  );
}
