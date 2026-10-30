import { useRef, useState } from 'react';
import { View, type TextInputInstance } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { usePasswordReset } from '@edu-ai/core/hooks/useAuthForms';
import { AuthScreen, FormError } from '../components/AuthScreen';
import { Button } from '../components/ui/button';
import { Field, Input, RevealButton } from '../components/ui/field';
import { getAppLang } from '../lib/appLanguage';


const COPY = {
  ar: {
    requestTitle: 'إعادة تعيين كلمة المرور',
    requestSubtitle: 'أدخل بريدك الإلكتروني وسنرسل لك رابط إعادة التعيين',
    email: 'البريد الإلكتروني',
    sendLink: 'إرسال الرابط',
    sentTitle: 'تحقق من بريدك',
    sentSubtitle: (email: string) => `أرسلنا رابط إعادة التعيين إلى ${email}. افتحه على هذا الجهاز.`,
    confirmTitle: 'كلمة مرور جديدة',
    confirmSubtitle: 'اختر كلمة مرور جديدة لحسابك',
    newPassword: 'كلمة المرور الجديدة',
    confirmPassword: 'تأكيد كلمة المرور',
    passwordHint: '8 أحرف على الأقل',
    passwordMismatch: 'كلمتا المرور غير متطابقتين',
    resetButton: 'حفظ كلمة المرور',
    doneTitle: 'تم تحديث كلمة المرور',
    doneSubtitle: 'سجّل الدخول الآن بكلمة المرور الجديدة',
    backToSignIn: 'العودة إلى تسجيل الدخول',
    signIn: 'تسجيل الدخول',
    show: 'إظهار',
    hide: 'إخفاء',
  },
  en: {
    requestTitle: 'Reset your password',
    requestSubtitle: 'Enter your email and we’ll send you a reset link',
    email: 'Email',
    sendLink: 'Send link',
    sentTitle: 'Check your email',
    sentSubtitle: (email: string) => `We sent a reset link to ${email}. Open it on this device.`,
    confirmTitle: 'New password',
    confirmSubtitle: 'Choose a new password for your account',
    newPassword: 'New password',
    confirmPassword: 'Confirm password',
    passwordHint: 'At least 8 characters',
    passwordMismatch: 'Passwords do not match',
    resetButton: 'Save password',
    doneTitle: 'Password updated',
    doneSubtitle: 'Sign in now with your new password',
    backToSignIn: 'Back to sign in',
    signIn: 'Sign in',
    show: 'Show',
    hide: 'Hide',
  },
} as const;

// Reset password, signed out (CLAUDE.md, User Flow): ask for the link by
// email; the link opens this screen with its token (eduai://reset-password?
// token=…), to choose the new password.
export default function ResetPassword() {
  const lang = getAppLang();
  const t = COPY[lang];
  const { token } = useLocalSearchParams<{ token?: string }>();

  // What's asked and sent (core's, the web's).
  const reset = usePasswordReset({ token, lang });
  const { phase, email, setEmail, newPassword, setNewPassword, confirmPassword, setConfirmPassword, emailValid, passwordValid, loading, error } = reset;
  const [showPassword, setShowPassword] = useState(false);
  const confirmRef = useRef<TextInputInstance>(null);
  const request = () => void reset.request();
  const confirm = () => void reset.confirm();
  const toSignIn = () => (router.canGoBack() ? router.back() : router.replace('/sign-in'));

  if (phase === 'sent' || phase === 'done') {
    return (
      <AuthScreen title={phase === 'sent' ? t.sentTitle : t.doneTitle} subtitle={phase === 'sent' ? t.sentSubtitle(email.trim()) : t.doneSubtitle}>
        <Button onPress={toSignIn}>{phase === 'sent' ? t.backToSignIn : t.signIn}</Button>
      </AuthScreen>
    );
  }

  if (phase === 'confirm') {
    return (
      <AuthScreen title={t.confirmTitle} subtitle={t.confirmSubtitle}>
        <Field label={t.newPassword} error={newPassword.length > 0 && newPassword.length < 8 ? t.passwordHint : undefined}>
          <Input
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="••••••••"
            secureTextEntry={!showPassword}
            textContentType="newPassword"
            autoComplete="new-password"
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => confirmRef.current?.focus()}
            end={<RevealButton shown={showPassword} onToggle={() => setShowPassword(s => !s)} labels={t} />}
          />
        </Field>
        <Field label={t.confirmPassword} error={confirmPassword.length > 0 && confirmPassword !== newPassword ? t.passwordMismatch : undefined}>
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
            onSubmitEditing={() => void confirm()}
          />
        </Field>
        <FormError message={error} />
        <Button onPress={() => void confirm()} loading={loading} disabled={!passwordValid} className="mt-1">
          {t.resetButton}
        </Button>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      title={t.requestTitle}
      subtitle={t.requestSubtitle}
      footer={
        <View className="items-center">
          <Button variant="link" onPress={toSignIn}>
            {t.backToSignIn}
          </Button>
        </View>
      }
    >
      <Field label={t.email}>
        <Input
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          keyboardType="email-address"
          textContentType="emailAddress"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus
          returnKeyType="send"
          submitBehavior="blurAndSubmit"
          onSubmitEditing={() => void request()}
        />
      </Field>
      <FormError message={error} />
      <Button onPress={() => void request()} loading={loading} disabled={!emailValid} className="mt-1">
        {t.sendLink}
      </Button>
    </AuthScreen>
  );
}
