import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '../components/ui/text';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { KnowledgeItem, KnowledgeTopic } from '@edu-ai/core/api/knowledgeItem';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { useLearningPage, type LearningParams } from '@edu-ai/core/hooks/useLearningPage';
import { formatDay, formatMonthYear, topicLabel, topicSummary } from '@edu-ai/core/lib/learningNames';
import { LEARNING_WORDS } from '@edu-ai/core/lib/learningWords';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { CloseIcon } from '../components/companion/icons';
import { LearningDays } from '../components/home/LearningDays';
import { ItemTile } from '../components/learning/ItemTile';
import { JourneyChart } from '../components/learning/JourneyChart';
import { Button } from '../components/ui/button';
import { Loaded, Skeleton } from '../components/ui/loaded';
import { Notice } from '../components/ui/notice';
import { SectionHeader } from '../components/ui/section-header';
import { getAppLang } from '../lib/appLanguage';
import { setOpenedItem } from '../lib/openedItem';
import { useSubjectInfo } from '../lib/subjects';
import { pageColumn, useScreenLayout } from '../lib/layout';
import { TileGrid } from '../components/ui/tile-grid';
import { useThemeColors } from '../lib/theme';
import { textDirStyle } from '../lib/textDir';

// My learning (the web's LearningView, docs/learning.md; what it shows and
// how its filters move are core's useLearningPage): the week; the journey
// (learned per week or month, a bar narrowing the list to its period); and
// what was learned, by subject and topic, with this week / this month, under
// their topics as tiles (a page at a time), a tile opening the item. Opened
// with a period (`?period=`, home's week tile) it starts there.
export default function Learning() {
  const lang = getAppLang();
  const t = LEARNING_WORDS[lang];
  const colors = useThemeColors();
  const info = useSubjectInfo(lang);
  const insets = useSafeAreaInsets();
  // A tablet: the centred column, two tiles across.
  const { tablet, gap, gutter } = useScreenLayout();
  const initial = useLocalSearchParams<LearningParams>();
  const [params, setParams] = useState<LearningParams>({ period: initial.period, subject: initial.subject, by: initial.by });
  const page = useLearningPage(params, changes => setParams(current => ({ ...current, ...changes })));
  const { progress, history, granularity, subjects, subjectKey, topicUid, topicChips, items, sections, bucket } = page;
  const [listHeight, setListHeight] = useState(0);
  const open = (item: KnowledgeItem, topic?: KnowledgeTopic) => {
    setOpenedItem(item, topic);
    router.push('/item');
  };

  return (
    <ScrollView className="flex-1 bg-bg" contentInsetAdjustmentBehavior="automatic" contentContainerClassName="gap-2.5 px-3.5 pt-2" contentContainerStyle={[{ paddingBottom: insets.bottom + 96, gap }, pageColumn(tablet)]}>
      <Stack.Screen options={{ title: t.title }} />

      <Loaded loading={progress.loading && !progress.data} placeholder={<Skeleton className="h-44" />}>
        {progress.data ? (
          <LearningDays progress={progress.data} lang={lang} />
        ) : (
          !!progress.error && <Notice text={errorMessage(progress.error, lang)} action={{ label: t.retry, onPress: progress.reload }} />
        )}
      </Loaded>

      {/* The journey: its total and since when, weeks or months, the bars. */}
      <View className="gap-4 rounded-2xl bg-surface p-4.5">
        <View className="flex-row items-start justify-between gap-3">
          <View className="shrink gap-0.5">
            <Text accessibilityRole="header" className="font-title text-[15px] text-text">
              {t.journey}
            </Text>
            {history.data && (
              <Text className="font-body text-xs text-text-muted" style={{ fontVariant: ['tabular-nums'] }}>
                {t.total(history.data.total)}
                {history.data.since ? ` · ${t.since(formatMonthYear(history.data.since, lang))}` : ''}
              </Text>
            )}
          </View>
          <View accessibilityRole="radiogroup" accessibilityLabel={t.groupBy} className="flex-row gap-0.5 rounded-xl bg-surface-2 p-[3px]">
            {(['week', 'month'] as const).map(value => {
              const selected = granularity === value;
              return (
                <Pressable
                  key={value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => page.setGranularity(value)}
                  className={`h-8 justify-center rounded-[9px] px-3 active:scale-97 ${selected ? 'bg-surface shadow-sm' : ''}`}
                >
                  <Text className={`text-xs ${selected ? 'font-title text-text' : 'font-title-medium text-text-muted'}`}>{value === 'week' ? t.weeks : t.months}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <Loaded loading={history.loading && !history.data} placeholder={<Skeleton className="h-36 rounded-lg" />}>
          {history.data ? (
            <JourneyChart history={history.data} granularity={granularity} lang={lang} selected={bucket?.start} onSelect={page.chooseBar} />
          ) : (
            !!history.error && <Notice text={errorMessage(history.error, lang)} action={{ label: t.retry, onPress: history.reload }} />
          )}
        </Loaded>
      </View>

      <SectionHeader title={t.learnedTitle} />

      {/* The subjects (the most learned first). */}
      <ChipRow edge={gutter}>
        <Chip on={!subjectKey} onPress={() => page.chooseSubject(undefined)} label={t.all} />
        {subjects.map(subject => (
          <Chip
            key={subject.subjectKey}
            on={subject.subjectKey === subjectKey}
            onPress={() => page.chooseSubject(subject.subjectKey)}
            dot={info.tint(subject.subjectKey).dot}
            label={info.name(subject.subjectKey)}
            count={subject.learned}
          />
        ))}
      </ChipRow>

      {/* The subject's topics, when it has more than one. */}
      {topicChips.length > 1 && (
        <ChipRow edge={gutter}>
          <Chip small on={!topicUid} onPress={() => page.chooseTopic(undefined)} label={t.allTopics} />
          {topicChips.map(chip => (
            <Chip
              key={chip.topicUid}
              small
              on={chip.topicUid === topicUid}
              onPress={() => page.chooseTopic(chip.topicUid)}
              label={topicLabel(chip.topic, lang)}
              count={chip.count}
            />
          ))}
        </ChipRow>
      )}

      {/* This week, this month, and a period chosen on the journey (to clear it). */}
      <View className="flex-row flex-wrap gap-2">
        {page.thisWeekStart && (
          <Chip small on={page.isThisWeek} onPress={page.toggleThisWeek} label={t.thisWeek} />
        )}
        <Chip small on={page.isThisMonth} onPress={page.toggleThisMonth} label={t.thisMonth} />
        {bucket && !page.isThisWeek && !page.isThisMonth && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.clearPeriod}
            onPress={page.clearPeriod}
            className="h-8 flex-row items-center gap-1.5 rounded-full bg-primary pe-2.5 ps-3 active:scale-97"
          >
            <Text className="font-body-semibold text-xs text-primary-foreground">
              {granularity === 'month' ? formatMonthYear(bucket.start, lang) : t.weekOf(formatDay(bucket.start, lang))}
            </Text>
            <CloseIcon color={colors['primary-foreground']} size={14} />
          </Pressable>
        )}
      </View>

      {/* What was learned, under its topics. While a new filter's load, as
          tall as it was: shorter for a moment, the page lost its scroll
          position (to the top). */}
      <View
        style={{ minHeight: items.loading ? listHeight : undefined }}
        onLayout={event => {
          if (!items.loading) setListHeight(event.nativeEvent.layout.height);
        }}
      >
      <Loaded
        loading={items.loading}
        placeholder={
          <View className="gap-2.5">
            <Skeleton className="h-44 rounded-xl" />
            <Skeleton className="h-44 rounded-xl" />
          </View>
        }
      >
        {items.error && items.items.length === 0 ? (
          <Notice text={errorMessage(items.error, lang)} action={{ label: t.retry, onPress: items.reload }} />
        ) : sections.length === 0 ? (
          // None learned among those loaded: more may come in the next pages.
          <View className="items-center gap-3 rounded-xl bg-surface px-5 py-8">
            <Text className="text-center font-body text-sm text-text-muted">{bucket ? t.emptyPeriod : t.empty}</Text>
            {items.hasMore && (
              <Button variant="tonal" loading={items.loadingMore} onPress={items.loadMore}>
                {t.showMore}
              </Button>
            )}
          </View>
        ) : (
          <View className="gap-2.5">
            {sections.map(section => {
              const topic = section.topicUid ? items.topics.get(section.topicUid) : undefined;
              const name = topicLabel(topic, lang, section.topicId);
              const description = topicSummary(topic, lang);
              return (
                <View key={section.key} className="gap-3.5 rounded-xl bg-surface p-4">
                  <View className="flex-row items-start justify-between gap-3">
                    <View className="shrink gap-1">
                      {!subjectKey && <Text className="font-body-medium text-xs text-text-muted">{info.name(section.subjectKey)}</Text>}
                      <Text accessibilityRole="header" className="font-body-semibold text-base text-text" style={textDirStyle(textDirection(name))}>
                        {name}
                      </Text>
                      {!!description && (
                        <Text numberOfLines={2} className="font-body text-[13px] leading-5 text-text-muted" style={textDirStyle(textDirection(description))}>
                          {description}
                        </Text>
                      )}
                    </View>
                    <Text className="pt-0.5 font-body-medium text-xs text-text-faint" style={{ fontVariant: ['tabular-nums'] }}>
                      {t.learnedCount(section.count)}
                    </Text>
                  </View>
                  <TileGrid columns={tablet ? 2 : 1} gap={8}>
                    {section.items.map(item => (
                      <ItemTile key={item.uid} item={item} lang={lang} onOpen={() => open(item, topic)} />
                    ))}
                  </TileGrid>
                </View>
              );
            })}
            {items.hasMore && (
              <Button variant="tonal" className="self-center" loading={items.loadingMore} onPress={items.loadMore}>
                {t.showMore}
              </Button>
            )}
          </View>
        )}
      </Loaded>
      </View>
    </ScrollView>
  );
}

// A row of chips, scrolling sideways edge to edge (`edge`: the page's gutter).
function ChipRow({ edge, children }: { edge: number; children: ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -edge }} contentContainerClassName="gap-2" contentContainerStyle={{ paddingHorizontal: edge }}>
      {children}
    </ScrollView>
  );
}

// A chip (design-system.md: a pill, selected in ink): a subject's dot (its
// tint), its label and count; `small` for topics and periods.
function Chip({ on, small, onPress, dot, label, count }: { on: boolean; small?: boolean; onPress: () => void; dot?: { backgroundColor: string }; label: string; count?: number }) {
  const text = `${small ? 'text-xs' : 'text-[13.5px]'} ${on ? 'font-body-semibold text-primary-foreground' : 'font-body-medium text-text'}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      className={`flex-row items-center gap-1.5 rounded-full active:scale-97 ${small ? 'h-8 px-3' : 'h-10 px-4'} ${on ? 'bg-primary' : small ? 'bg-surface-2' : 'bg-surface'}`}
    >
      {!!dot && <View className="size-2 rounded-full" style={dot} />}
      <Text className={text} style={textDirStyle(textDirection(label))}>
        {label}
      </Text>
      {count !== undefined && (
        <Text className={text} style={{ opacity: 0.7, fontVariant: ['tabular-nums'] }}>
          {count}
        </Text>
      )}
    </Pressable>
  );
}
