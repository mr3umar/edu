import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Text } from '../components/ui/text';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useChangePassword } from '@edu-ai/core/hooks/useChangePassword';
import { PROFILE_WORDS } from '@edu-ai/core/lib/profileWords';
import { FormError } from '../components/AuthScreen';
import { CheckIcon } from '../components/companion/icons';
import { Button } from '../components/ui/button';
import { Field, Input, RevealButton } from '../components/ui/field';
import { getAppLang } from '../lib/appLanguage';
import { pageColumn, useScreenLayout } from '../lib/layout';

// A form's column on a tablet.
const FORM_MAX = 560;
import { useThemeColors } from '../lib/theme';

// Changing the account's password (the web's ChangePasswordView; what it
// asks and sends is core's useChangePassword): the current one, the new one
// twice; done, it says so, with the way back.
export default function ChangePassword() {
  const lang = getAppLang();
  const t = PROFILE_WORDS[lang];
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { tablet } = useScreenLayout();
  const change = useChangePassword(lang);
  const [shown, setShown] = useState(false);
  const back = () => router.canGoBack() && router.back();
  const secret = {
    secureTextEntry: !shown,
    placeholder: '••••••••',
    autoCapitalize: 'none' as const,
    autoCorrect: false,
  };
  return (
    <ScrollView className="flex-1 bg-bg" contentInsetAdjustmentBehavior="automatic" contentContainerClassName="px-4 pt-3" contentContainerStyle={[{ paddingBottom: insets.bottom + 24 }, pageColumn(tablet, FORM_MAX)]} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: t.passwordTitle }} />
      {change.done ? (
        <View className="items-center gap-4 rounded-2xl bg-surface p-6">
          <View className="size-12 items-center justify-center rounded-full bg-live-tint">
            <CheckIcon color={colors['live-ink']} size={22} />
          </View>
          <View className="items-center gap-1.5">
            <Text className="font-title text-base text-text">{t.passwordDoneTitle}</Text>
            <Text className="text-center font-body text-[13.5px] text-text-muted">{t.passwordDoneSubtitle}</Text>
          </View>
          <Button className="self-stretch" onPress={back}>
            {t.backToProfile}
          </Button>
        </View>
      ) : (
        <View className="gap-4 rounded-2xl bg-surface p-5">
          <Field label={t.currentPassword}>
            <Input value={change.currentPassword} onChangeText={change.setCurrentPassword} textContentType="password" autoComplete="current-password" {...secret} />
          </Field>
          <Field label={t.newPassword} error={change.newPassword.length > 0 && !change.passwordValid ? t.passwordHint : undefined}>
            <Input
              value={change.newPassword}
              onChangeText={change.setNewPassword}
              textContentType="newPassword"
              autoComplete="new-password"
              end={<RevealButton shown={shown} onToggle={() => setShown(s => !s)} labels={t} />}
              {...secret}
            />
          </Field>
          <Field label={t.confirmPassword} error={change.confirmPassword.length > 0 && !change.passwordsMatch ? t.passwordMismatch : undefined}>
            <Input
              value={change.confirmPassword}
              onChangeText={change.setConfirmPassword}
              textContentType="newPassword"
              autoComplete="new-password"
              returnKeyType="go"
              onSubmitEditing={() => void change.submit()}
              {...secret}
            />
          </Field>
          <FormError message={change.error} />
          <Button className="mt-1" loading={change.loading} disabled={!change.canSubmit} onPress={() => void change.submit()}>
            {t.save}
          </Button>
        </View>
      )}
    </ScrollView>
  );
}
