import { Pressable, View } from 'react-native';
import { Text } from './ui/text';
import type { ProfileInfo } from '@edu-ai/core/api/auth';
import { useProfileForm, type ProfileFormValues } from '@edu-ai/core/hooks/useProfileForm';
import { PROFILE_WORDS } from '@edu-ai/core/lib/profileWords';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { getAppLang } from '../lib/appLanguage';
import { FormError } from './AuthScreen';
import { Button } from './ui/button';
import { Field, Input } from './ui/field';
import { textDirStyle } from '../lib/textDir';

// A profile's fields (the web's ProfileForm; what's asked and checked is
// core's useProfileForm): the email read-only (the account's only), the
// name, the birth year (4 digits), and the gender (a tap on the chosen one
// clears it). Editing sends what's filled in; adding needs all of them.
export function ProfileFields({ initial, email, requireAll, submitLabel, onSubmit }: {
  initial?: Partial<ProfileFormValues>;
  email?: string;
  requireAll?: boolean;
  submitLabel: string;
  onSubmit: (values: ProfileInfo) => Promise<void>;
}) {
  const lang = getAppLang();
  const t = PROFILE_WORDS[lang];
  const form = useProfileForm({ initial, requireAll, lang, onSubmit });
  return (
    <View className="gap-4">
      {email !== undefined && (
        <Field label={t.email}>
          <Input value={email} editable={false} style={textDirStyle(textDirection(email))} />
        </Field>
      )}
      <Field label={t.name}>
        <Input value={form.name} onChangeText={form.setName} placeholder={t.namePlaceholder} autoComplete="off" style={textDirStyle(textDirection(form.name))} />
      </Field>
      <Field label={t.birthYear}>
        <Input value={form.birthdYear} onChangeText={form.setBirthdYear} placeholder={t.birthYearPlaceholder} keyboardType="number-pad" maxLength={4} />
      </Field>
      <Field label={t.gender}>
        <View className="flex-row gap-2.5">
          {(['m', 'f'] as const).map(g => {
            const selected = form.gender === g;
            return (
              <Pressable
                key={g}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => form.toggleGender(g)}
                className={`h-12 flex-1 items-center justify-center rounded-field active:scale-97 ${selected ? 'bg-primary' : 'border border-border bg-surface'}`}
              >
                <Text className={`text-[14.5px] ${selected ? 'font-body-semibold text-primary-foreground' : 'font-body-medium text-text'}`}>{g === 'm' ? t.male : t.female}</Text>
              </Pressable>
            );
          })}
        </View>
      </Field>
      <FormError message={form.error} />
      <Button className="mt-1" loading={form.loading} onPress={() => void form.submit()}>
        {submitLabel}
      </Button>
    </View>
  );
}
