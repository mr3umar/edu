import { ActivityIndicator, ScrollView, View } from 'react-native';
import { Text } from '../components/ui/text';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEditProfile } from '@edu-ai/core/hooks/useEditProfile';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { PROFILE_WORDS } from '@edu-ai/core/lib/profileWords';
import { ProfileFields } from '../components/ProfileFields';
import { getAppLang } from '../lib/appLanguage';
import { pageColumn, useScreenLayout } from '../lib/layout';

// A form's column on a tablet.
const FORM_MAX = 560;
import { useThemeColors } from '../lib/theme';

// Editing the active profile (the web's ProfileEditView; loading and saving
// it are core's useEditProfile): the account's own info, or one of its
// profiles'. Saved, back where it came from.
export default function ProfileEdit() {
  const lang = getAppLang();
  const t = PROFILE_WORDS[lang];
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { tablet } = useScreenLayout();
  const edit = useEditProfile({ lang, onDone: () => router.canGoBack() && router.back() });
  const spinner = useLoadingPlaceholder(edit.waiting) !== 'hidden';
  return (
    <ScrollView className="flex-1 bg-bg" contentInsetAdjustmentBehavior="automatic" contentContainerClassName="px-4 pt-3" contentContainerStyle={[{ paddingBottom: insets.bottom + 24 }, pageColumn(tablet, FORM_MAX)]} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: t.editTitle }} />
      {edit.loadError ? (
        <Text className="py-10 text-center font-body text-sm text-danger-ink">{edit.loadError}</Text>
      ) : edit.waiting || spinner ? (
        <View className="items-center py-10">{spinner && <ActivityIndicator color={colors['text-muted']} />}</View>
      ) : (
        <View className="rounded-2xl bg-surface p-5">
          <ProfileFields
            // Seeded afresh for each profile.
            key={edit.formKey}
            initial={{ name: edit.user?.name, birthdYear: edit.user?.birthdYear, gender: edit.user?.gender }}
            email={edit.email}
            submitLabel={t.save}
            onSubmit={edit.save}
          />
        </View>
      )}
    </ScrollView>
  );
}
