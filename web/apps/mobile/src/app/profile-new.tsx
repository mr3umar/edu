import { ScrollView, View } from 'react-native';
import { Text } from '../components/ui/text';
import { Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createProfile } from '@edu-ai/core/api/profiles';
import { PROFILE_WORDS } from '@edu-ai/core/lib/profileWords';
import { ProfileFields } from '../components/ProfileFields';
import { useSwitchProfile } from '../hooks/useSwitchProfile';
import { getAppLang } from '../lib/appLanguage';
import { pageColumn, useScreenLayout } from '../lib/layout';

// A form's column on a tablet.
const FORM_MAX = 560;

// Adding a profile (the web's ProfileCreateView, docs/profiles.md): every
// field needed; made, it becomes the active one (home, afresh).
export default function ProfileNew() {
  const lang = getAppLang();
  const t = PROFILE_WORDS[lang];
  const insets = useSafeAreaInsets();
  const { tablet } = useScreenLayout();
  const switchTo = useSwitchProfile();
  return (
    <ScrollView className="flex-1 bg-bg" contentInsetAdjustmentBehavior="automatic" contentContainerClassName="gap-4 px-4 pt-3" contentContainerStyle={[{ paddingBottom: insets.bottom + 24 }, pageColumn(tablet, FORM_MAX)]} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: t.addTitle }} />
      <Text className="px-1 font-body text-[13.5px] leading-6 text-text-muted">{t.addSubtitle}</Text>
      <View className="rounded-2xl bg-surface p-5">
        <ProfileFields
          requireAll
          submitLabel={t.create}
          onSubmit={async values => {
            // requireAll: every field is set.
            const uid = await createProfile({ name: values.name!, birthdYear: values.birthdYear!, gender: values.gender! });
            switchTo(uid);
          }}
        />
      </View>
    </ScrollView>
  );
}
