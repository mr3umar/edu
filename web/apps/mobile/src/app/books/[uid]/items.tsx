import { useMemo } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '../../../components/ui/text';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ITEM_FILTER_LEVELS, bookItemGroups, bookItemTypes, levelCounts, useBookDetails, type BookItemFilter } from '@edu-ai/core/api/bookDetails';
import { explainTopicFor } from '@edu-ai/core/api/knowledgeItem';
import { topicsScope } from '@edu-ai/core/api/practice';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import type { KnowledgeLevel } from '@edu-ai/core/api/knowledgeItem';
import type { AppLang } from '@edu-ai/core/lang';
import { bookUi } from '@edu-ai/core/lib/bookDirection';
import { BOOK_WORDS } from '@edu-ai/core/lib/bookWords';
import { bookSubjects } from '@edu-ai/core/lib/planScope';
import { explainToCompanion } from '@edu-ai/core/lib/explainToCompanion';
import { LEVEL_NAMES, itemTypeName } from '@edu-ai/core/lib/learningNames';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { LearnedPanel } from '../../../components/book/LearnedPanel';
import { BackIcon, NetworkIcon, SparkleIcon } from '../../../components/companion/icons';
import { ItemTile } from '../../../components/learning/ItemTile';
import { PracticeButton } from '../../../components/learning/PracticeButton';
import { Notice } from '../../../components/ui/notice';
import { TileGrid } from '../../../components/ui/tile-grid';
import { getAppLang } from '../../../lib/appLanguage';
import { requireConnection } from '../../../lib/connection';
import { pageColumn, useScreenLayout } from '../../../lib/layout';
import { setOpenedItem } from '../../../lib/openedItem';
import { useThemeColors } from '../../../lib/theme';
import { textDirStyle } from '../../../lib/textDir';

// The bar's options, the same object every render (made anew, the navigator
// re-rendered the screen each time).
const SCREEN_OPTIONS = { title: '', headerLargeTitle: false } as const;

const isLevel = (value: string | undefined): value is KnowledgeLevel | 'none' => !!value && (ITEM_FILTER_LEVELS as string[]).includes(value);

// Everything in a book (docs/book-details.md; the web's BookItemsView),
// opened from the book page's learned card: the book's title small above,
// the title, what's learned by level, chips by type and level (kept in the
// screen's params, so they're there coming back), and the items in a card
// per topic (its name opens the reader at it; Practise and Explain), every
// one shown, in the book's order. A tile opens the item's sheet. What it
// shows is core's (useBookDetails, bookItemGroups).
export default function BookItems() {
  const params = useLocalSearchParams<{ uid: string; type?: string; level?: string }>();
  const uid = params.uid ?? '';
  const details = useBookDetails(uid);
  const data = details.data;
  const mapSubject = useMemo(() => (data ? bookSubjects(data)[0] : undefined), [data]);
  const colors = useThemeColors();
  // Its words in the book's language, its layout in its page direction,
  // each else the app's (core's bookUi; the web's).
  const ui = bookUi(data?.book, getAppLang());
  const lang = ui.lang;
  const t = BOOK_WORDS[lang];
  const insets = useSafeAreaInsets();
  const { tablet, gap } = useScreenLayout();
  const phase = useLoadingPlaceholder(details.loading && !data);
  const bookTitle = data?.book.title ?? '';

  const filter: BookItemFilter = { type: params.type || undefined, level: isLevel(params.level) ? params.level : undefined };
  const setFilter = (key: 'type' | 'level', value: string | undefined) => router.setParams({ [key]: value ?? '' });
  const types = useMemo(() => (data ? bookItemTypes(data.items) : []), [data]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the filter's two parts
  const groups = useMemo(() => (data ? bookItemGroups(data, filter) : []), [data, filter.type, filter.level]);

  return (
    <>
      <Stack.Screen options={SCREEN_OPTIONS} />
      <ScrollView
        className="flex-1 bg-bg"
        // (The app's direction is set app-wide; this screen's, the book's.)
        style={{ direction: ui.dir }}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="px-3.5 pt-2"
        contentContainerStyle={[{ paddingBottom: insets.bottom + 112 }, pageColumn(tablet)]}
      >
        {data ? (
          <View>
            {/* The header card (the web's ItemsHeader): the path small, the title, what's learned. */}
            <View className="gap-3 rounded-[28px] bg-surface p-4.5">
              <View className="gap-1.5">
                <Text className="font-body text-sm text-text-faint" style={textDirStyle(textDirection(bookTitle))}>{bookTitle}</Text>
                <Text accessibilityRole="header" className="font-title text-[26px] leading-9 text-text">{t.itemsTitle}</Text>
              </View>
              <LearnedPanel counts={levelCounts(data.items)} lang={lang} />
            </View>

            {/* The book's knowledge map: its main subject's (core's bookSubjects; maps are by subject), the user 2026-11-30,
                the web's. */}
            {!!mapSubject && (
              <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/map/[key]', params: { key: mapSubject } })}
                className="mt-3.5 min-h-12 flex-row items-center gap-2.5 rounded-[18px] bg-surface px-4 active:scale-[0.98]">
                <NetworkIcon color={colors['text-muted']} size={20} />
                <Text numberOfLines={1} className="flex-1 font-body-semibold text-[15px] text-text">{t.knowledgeMap}</Text>
                <BackIcon color={colors['text-muted']} size={16} rtl={lang !== 'ar'} />
              </Pressable>
            )}

            <View className="mt-6">
              <Filters types={types} filter={filter} onChange={setFilter} lang={lang} />
            </View>

            <View className="mt-3" style={{ gap }}>
              {groups.length > 0 ? (
                groups.map(group => (
                  <TopicCard
                    key={group.topic.uid}
                    bookUid={data.book.uid}
                    topicUid={group.topic.uid}
                    subjectKey={group.topic.subjectKey}
                    name={group.topic.translated?.[lang]?.name || group.topic.name}
                    count={group.items.length}
                    lang={lang}
                  >
                    <TileGrid columns={tablet ? 2 : 1} gap={8}>
                      {group.items.map(item => (
                        <ItemTile
                          key={item.uid}
                          item={item}
                          lang={lang}
                          onOpen={() => {
                            setOpenedItem(item, group.topic);
                            router.push('/item');
                          }}
                        />
                      ))}
                    </TileGrid>
                  </TopicCard>
                ))
              ) : (
                <Notice text={data.total ? t.noMatch : t.noTopics} />
              )}
            </View>
          </View>
        ) : phase !== 'hidden' ? (
          <View accessibilityState={{ busy: true }} className="gap-3.5" style={{ opacity: phase === 'leaving' ? 0 : 1 }}>
            <View className="h-24 rounded-3xl bg-surface" />
            <View className="h-64 rounded-xl bg-surface" />
            <View className="h-64 rounded-xl bg-surface" />
          </View>
        ) : (
          !!details.error && <Notice text={errorMessage(details.error, lang)} action={{ label: t.retry, onPress: details.reload }} />
        )}
      </ScrollView>
    </>
  );
}

// The type chips (the types there are, shown when two or more) and the level
// chips, one of each or all; a chip tapped again clears it (the web's ItemFilters).
function Filters({ types, filter, onChange, lang }: { types: string[]; filter: BookItemFilter; onChange: (key: 'type' | 'level', value: string | undefined) => void; lang: AppLang }) {
  const t = BOOK_WORDS[lang];
  const row = (label: string, chips: { key: string; label: string; on: boolean; onPress: () => void }[]) => (
    <View accessibilityLabel={label} className="flex-row flex-wrap items-center gap-2">
      <Text className="min-w-14 font-body text-[13px] text-text-faint">{label}</Text>
      {chips.map(chip => (
        <Pressable
          key={chip.key}
          accessibilityRole="button"
          accessibilityState={{ selected: chip.on }}
          onPress={chip.onPress}
          className={`h-9 justify-center rounded-full px-3.5 active:scale-97 ${chip.on ? 'bg-primary' : 'bg-surface'}`}
        >
          <Text className={`font-body-medium text-[13.5px] ${chip.on ? 'text-primary-foreground' : 'text-text'}`}>{chip.label}</Text>
        </Pressable>
      ))}
    </View>
  );
  return (
    <View className="gap-2.5 py-1">
      {types.length > 1 &&
        row(t.typeFilter, [
          { key: 'all', label: t.all, on: !filter.type, onPress: () => onChange('type', undefined) },
          ...types.map(value => ({ key: value, label: itemTypeName(value, lang), on: filter.type === value, onPress: () => onChange('type', filter.type === value ? undefined : value) })),
        ])}
      {row(t.levelFilter, [
        { key: 'all', label: t.all, on: !filter.level, onPress: () => onChange('level', undefined) },
        ...ITEM_FILTER_LEVELS.map(value => ({ key: value, label: LEVEL_NAMES[value][lang], on: filter.level === value, onPress: () => onChange('level', filter.level === value ? undefined : value) })),
      ])}
    </View>
  );
}

// A topic's card (the web's TopicCard): its name (opening the reader at the
// topic, its knowledge open) with its count under it, Practise and Explain
// (the companion explains the topic) beside them; then its items. On a phone
// the two under the name instead (beside it, they left the name a narrow
// column: the user's call, 2026-11-14).
function TopicCard({ bookUid, topicUid, subjectKey, name, count, lang, children }: {
  bookUid: string;
  topicUid: string;
  subjectKey: string;
  name: string;
  count: number;
  lang: AppLang;
  children: React.ReactNode;
}) {
  const t = BOOK_WORDS[lang];
  const colors = useThemeColors();
  const { tablet } = useScreenLayout();
  return (
    <View accessibilityLabel={name} className="gap-3.5 rounded-xl bg-surface p-4">
      {/* Its name with its count under it, Practise and Explain beside them (the web's; a phone's under it). */}
      <View className={tablet ? 'flex-row items-center justify-between gap-3' : 'items-start gap-3'}>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push({ pathname: '/book/[uid]', params: { uid: bookUid, topic: topicUid } })}
          className="shrink active:opacity-70"
        >
          <View className="flex-row items-center gap-1">
            <Text accessibilityRole="header" className="shrink font-body-semibold text-base text-text" style={textDirStyle(textDirection(name))}>{name}</Text>
            <BackIcon color={colors['text-faint']} size={16} rtl={lang !== 'ar'} />
          </View>
          <Text className="mt-0.5 font-body-medium text-xs text-text-faint" style={{ fontVariant: ['tabular-nums'] }}>{t.items(count)}</Text>
        </Pressable>
        <View className="shrink-0 flex-row gap-2">
          <PracticeButton entry={{ from: 'scope', scope: topicsScope([topicUid], subjectKey), what: name }} what={name} lang={lang} />
          <Pressable
            accessibilityRole="button"
            onPress={() => explainToCompanion(explainTopicFor(topicUid), requireConnection)}
            className="h-10 flex-row items-center gap-1.5 rounded-full bg-accent-tint px-3.5 active:scale-97"
          >
            <SparkleIcon color={colors.accent} size={17} />
            <Text className="font-body-semibold text-[14px] text-accent">{t.explainTopic}</Text>
          </Pressable>
        </View>
      </View>
      {children}
    </View>
  );
}
