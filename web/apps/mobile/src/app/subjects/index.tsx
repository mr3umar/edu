import { I18nManager, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../../components/ui/text';
import { Link, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLearningProgress } from '@edu-ai/core/api/learning';
import { useSubjects } from '@edu-ai/core/api/subjects';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { COMPANION_WORDS } from '@edu-ai/core/lib/companionWords';
import { LEARNING_WORDS, userSubjects } from '@edu-ai/core/lib/learningWords';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { BackIcon } from '../../components/companion/icons';
import { SubjectIcon } from '../../components/learning/SubjectIcon';
import { Loaded, Skeleton } from '../../components/ui/loaded';
import { Notice } from '../../components/ui/notice';
import { getAppLang } from '../../lib/appLanguage';
import { useSubjectInfo } from '../../lib/subjects';
import { pageColumn, useScreenLayout } from '../../lib/layout';
import { TileGrid } from '../../components/ui/tile-grid';
import { useThemeColors } from '../../lib/theme';
import { textDirStyle } from '../../lib/textDir';

// Every subject (the web's SubjectsView, docs/learning.md): every one of the
// learner's (listSubjects), learned in or not, the most learned first (core's
// userSubjects), each a row: its icon on its tint (the web's), its name and
// topics, what's learned, opening its page. From home's «عرض الكل».
export default function Subjects() {
  const lang = getAppLang();
  const t = LEARNING_WORDS[lang];
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  // A tablet: the centred column, two rows across.
  const { tablet, gap } = useScreenLayout();
  const progress = useLearningProgress();
  const listed = useSubjects();
  const subjects = userSubjects(listed, progress.data?.subjects);
  const info = useSubjectInfo(lang);

  return (
    <ScrollView className="flex-1 bg-bg" contentInsetAdjustmentBehavior="automatic" contentContainerClassName="gap-2.5 px-3.5 pt-2" contentContainerStyle={[{ paddingBottom: insets.bottom + 32 }, pageColumn(tablet)]}>
      <Stack.Screen options={{ title: t.subjectsTitle }} />
      <Loaded
        loading={(progress.loading && !progress.data) || listed.status === 'loading'}
        placeholder={
          <View className="gap-2.5">
            {[0, 1, 2, 3].map(i => (
              <Skeleton key={i} className="h-20 rounded-2xl" />
            ))}
          </View>
        }
      >
        {!progress.data || listed.status === 'loading' ? (
          !!progress.error && <Notice text={errorMessage(progress.error, lang)} action={{ label: t.retry, onPress: progress.reload }} />
        ) : subjects.length === 0 ? (
          <Notice text={COMPANION_WORDS[lang].subjectsEmpty} />
        ) : (
          <TileGrid columns={tablet ? 2 : 1} gap={gap}>
            {subjects.map(subject => {
              const tint = info.tint(subject.subjectKey);
              const name = info.name(subject.subjectKey);
              return (
                <Link key={subject.subjectKey} href={{ pathname: '/subjects/[key]', params: { key: subject.subjectKey } }} asChild>
                  <Pressable accessibilityRole="link" className="flex-row items-center gap-3.5 rounded-2xl bg-surface p-3.5 active:scale-97">
                    <SubjectIcon subjectKey={subject.subjectKey} lang={lang} size={56} />
                    <View className="flex-1 gap-0.5">
                      <Text numberOfLines={1} className="font-body-semibold text-[15px] text-text" style={textDirStyle(textDirection(name))}>
                        {name}
                      </Text>
                      <Text className="font-body text-[13px] text-text-muted">{subject.learned > 0 ? t.topicsCount(subject.topics) : t.notStarted}</Text>
                    </View>
                    <Text className="font-title-medium text-[17px] text-text" style={{ fontVariant: ['tabular-nums'] }}>{subject.learned}</Text>
                    {/* Onward: the way the text goes. */}
                    <BackIcon color={colors['text-faint']} rtl={!I18nManager.isRTL} />
                  </Pressable>
                </Link>
              );
            })}
          </TileGrid>
        )}
      </Loaded>
    </ScrollView>
  );
}
