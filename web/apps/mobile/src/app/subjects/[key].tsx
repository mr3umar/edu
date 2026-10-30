import { ScrollView, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSubjectTopics } from '@edu-ai/core/hooks/useSubjectTopics';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { TopicGroup } from '../../components/learning/TopicGroup';
import { PracticeButton } from '../../components/learning/PracticeButton';
import { Loaded, Skeleton } from '../../components/ui/loaded';
import { Notice } from '../../components/ui/notice';
import { getAppLang } from '../../lib/appLanguage';
import { useSubjectInfo } from '../../lib/subjects';
import { pageColumn, useScreenLayout } from '../../lib/layout';
import { setOpenedItem } from '../../lib/openedItem';

const COPY = {
  ar: {
    learned: 'تعلّمت',
    topics: (n: number) => (n === 1 ? 'موضوع واحد' : n === 2 ? 'موضوعان' : n <= 10 ? `${n} مواضيع` : `${n} موضوعاً`),
    empty: 'لا يوجد شيء في هذه المادة بعد.',
    retry: 'حاول مرة أخرى',
  },
  en: {
    learned: 'learned',
    topics: (n: number) => (n === 1 ? '1 topic' : `${n} topics`),
    empty: 'Nothing in this subject yet.',
    retry: 'Try again',
  },
} as const;

// A subject (docs/learning.md, Browse a subject's topics; docs/mobile.md):
// the native large title, a tile with what's learned, then every topic of
// the subject as a group of item tiles, learned or not (a tile shows its
// level when assessed). Tapping a tile opens the item's sheet.
export default function Subject() {
  const { key = '' } = useLocalSearchParams<{ key: string }>();
  const lang = getAppLang();
  const t = COPY[lang];
  const info = useSubjectInfo(lang);
  const { tablet, gap } = useScreenLayout();
  const name = info.name(key);
  const tint = info.tint(key);

  // Its topics, each with its first items (core's, the web's).
  const { subject, loading, error, reload, groups } = useSubjectTopics(key);

  return (
    <>
      <Stack.Screen options={{ title: name }} />
      <ScrollView className="flex-1 bg-bg" contentInsetAdjustmentBehavior="automatic" contentContainerClassName="gap-2.5 px-3.5 pb-8 pt-2" contentContainerStyle={[{ gap }, pageColumn(tablet)]}>
        {subject && (
          <View className="flex-row items-end justify-between gap-3 rounded-2xl p-4.5" style={tint.fill}>
            <View>
              <Text className="font-title-medium text-[52px] leading-[56px] tracking-tight" style={[tint.ink, { fontVariant: ['tabular-nums'] }]}>
                {subject.learned}
              </Text>
              <Text className="font-body text-sm" style={tint.ink}>{t.learned}</Text>
            </View>
            <View className="items-end gap-2.5">
              <Text className="font-body-medium text-sm" style={tint.ink}>{t.topics(subject.topics)}</Text>
              <PracticeButton scope={{ subjectKey: key }} what={name} lang={lang} onTint />
            </View>
          </View>
        )}

        <Loaded
          loading={loading}
          placeholder={
            <View className="gap-2.5">
              <Skeleton className="h-56 rounded-xl" />
              <Skeleton className="h-56 rounded-xl" />
            </View>
          }
        >
          {error && groups.length === 0 ? (
            <Notice text={errorMessage(error, lang)} action={{ label: t.retry, onPress: reload }} />
          ) : groups.length === 0 ? (
            <Notice text={t.empty} />
          ) : (
            <View className="gap-2.5">
              {groups.map(group => (
                <TopicGroup
                  key={group.topicUid ?? ''}
                  subjectKey={key}
                  topicUid={group.topicUid}
                  count={group.count}
                  previewItems={group.previewItems}
                  knownTopic={group.knownTopic}
                  lang={lang}
                  onOpen={(item, topic) => {
                    setOpenedItem(item, topic);
                    router.push('/item');
                  }}
                />
              ))}
            </View>
          )}
        </Loaded>
      </ScrollView>
    </>
  );
}
