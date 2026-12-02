import { useRef, useState } from 'react';
import { Pressable, View, type TextInputInstance } from 'react-native';
import { Text } from '../components/ui/text';
import { Link } from 'expo-router';
import { useSignInForm, type AuthMode as Mode } from '@edu-ai/core/hooks/useAuthForms';
import { AuthScreen, FormError } from '../components/AuthScreen';
import { Button } from '../components/ui/button';
import { Field, Input, RevealButton } from '../components/ui/field';
import { getAppLang } from '../lib/appLanguage';


const COPY = {
  ar: {
    signInTitle: 'أهلاً بعودتك',
    signInSubtitle: 'سجّل الدخول لتكمل من حيث توقفت',
    signUpTitle: 'إنشاء حساب',
    signUpSubtitle: 'أنشئ حسابك وابدأ التعلّم',
    signIn: 'تسجيل الدخول',
    signUp: 'إنشاء حساب',
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    confirmPassword: 'تأكيد كلمة المرور',
    passwordHint: '8 أحرف على الأقل',
    passwordMismatch: 'كلمتا المرور غير متطابقتين',
    forgotPassword: 'نسيت كلمة المرور؟',
    createAccount: 'إنشاء الحساب',
    show: 'إظهار',
    hide: 'إخفاء',
  },
  en: {
    signInTitle: 'Welcome back',
    signInSubtitle: 'Sign in to pick up where you left off',
    signUpTitle: 'Create an account',
    signUpSubtitle: 'Create your account and start learning',
    signIn: 'Sign in',
    signUp: 'Sign up',
    email: 'Email',
    password: 'Password',
    confirmPassword: 'Confirm password',
    passwordHint: 'At least 8 characters',
    passwordMismatch: 'Passwords do not match',
    forgotPassword: 'Forgot password?',
    createAccount: 'Create account',
    show: 'Show',
    hide: 'Hide',
  },
} as const;

// Email sign-in and sign-up (docs/mobile.md, Sign-in). A successful sign-in
// saves the session, and the root layout's guards take over: an unverified
// email goes to the code screen, otherwise home. Google and Apple come with
// the development build.
export default function SignIn() {
  const lang = getAppLang();
  const t = COPY[lang];

  // What's asked, checked and sent (core's, the web's): on success the
  // session is saved, and the guards take over (this unmounts).
  const form = useSignInForm({ lang, onSignedIn: () => {} });
  const { mode, email, setEmail, password, setPassword, confirmPassword, setConfirmPassword, loading, error, canSubmit } = form;
  const switchMode = form.setMode;
  const submit = form.submit;
  const [showPassword, setShowPassword] = useState(false);
  const passwordRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);

  return (
    <AuthScreen
      title={mode === 'signin' ? t.signInTitle : t.signUpTitle}
      subtitle={mode === 'signin' ? t.signInSubtitle : t.signUpSubtitle}
    >
      <Segmented
        value={mode}
        onChange={switchMode}
        options={[
          { value: 'signin', label: t.signIn },
          { value: 'signup', label: t.signUp },
        ]}
      />

      <Field label={t.email}>
        <Input
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          keyboardType="email-address"
          textContentType={mode === 'signin' ? 'username' : 'emailAddress'}
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
      </Field>

      <View className="gap-1">
        <Field label={t.password} error={mode === 'signup' && password.length > 0 && password.length < 8 ? t.passwordHint : undefined}>
          <Input
            ref={passwordRef}
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            secureTextEntry={!showPassword}
            textContentType={mode === 'signin' ? 'password' : 'newPassword'}
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType={mode === 'signin' ? 'go' : 'next'}
            submitBehavior={mode === 'signin' ? 'blurAndSubmit' : 'submit'}
            onSubmitEditing={() => (mode === 'signin' ? void submit() : confirmRef.current?.focus())}
            end={<RevealButton shown={showPassword} onToggle={() => setShowPassword(s => !s)} labels={t} />}
          />
        </Field>
        {mode === 'signin' && (
          <Link href="/reset-password" asChild>
            <Pressable accessibilityRole="link" hitSlop={4} className="min-h-11 justify-center self-end px-1 active:opacity-60">
              <Text className="font-body-medium text-[13px] text-accent">{t.forgotPassword}</Text>
            </Pressable>
          </Link>
        )}
      </View>

      {mode === 'signup' && (
        <Field label={t.confirmPassword} error={confirmPassword.length > 0 && confirmPassword !== password ? t.passwordMismatch : undefined}>
          <Input
            ref={confirmRef}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="••••••••"
            secureTextEntry={!showPassword}
            textContentType="newPassword"
            autoComplete="new-password"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="go"
            submitBehavior="blurAndSubmit"
            onSubmitEditing={() => void submit()}
          />
        </Field>
      )}

      <FormError message={error} />

      <Button onPress={submit} loading={loading} disabled={!canSubmit} className="mt-1">
        {mode === 'signin' ? t.signIn : t.createAccount}
      </Button>
    </AuthScreen>
  );
}

// Look H's segmented control: a surface-2 track, the selected one on surface.
function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (value: T) => void; options: { value: T; label: string }[] }) {
  return (
    <View accessibilityRole="tablist" className="flex-row rounded-full bg-surface-2 p-1">
      {options.map(option => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            className={`h-10 flex-1 items-center justify-center rounded-full active:scale-97 ${selected ? 'bg-surface shadow-sm' : ''}`}
          >
            <Text className={`text-[13.5px] ${selected ? 'font-title text-text' : 'font-title-medium text-text-muted'}`}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
