import { useState } from 'react';
import { View } from 'react-native';
import { Text } from '../components/ui/text';
import { signOut } from '@edu-ai/core/api/auth';
import { CODE_LENGTH, useEmailCode } from '@edu-ai/core/hooks/useAuthForms';
import { getStoredUser } from '@edu-ai/core/api/rest/token';
import { AuthScreen, FormError } from '../components/AuthScreen';
import { Button } from '../components/ui/button';
import { CodeInput } from '../components/ui/code-input';
import { getAppLang } from '../lib/appLanguage';


const COPY = {
  ar: {
    title: 'تحقق من بريدك',
    subtitle: (email: string) => `أرسلنا رمزاً من 6 أرقام إلى ${email}`,
    code: 'رمز التحقق',
    verify: 'تأكيد',
    wrongCode: 'الرمز غير صحيح، تحقق منه وحاول مرة أخرى',
    resend: 'إعادة إرسال الرمز',
    resendIn: (s: number) => `إعادة الإرسال خلال ${s} ثانية`,
    otherEmail: 'استخدام بريد آخر',
  },
  en: {
    title: 'Check your email',
    subtitle: (email: string) => `We sent a 6-digit code to ${email}`,
    code: 'Verification code',
    verify: 'Verify',
    wrongCode: 'That code isn’t right. Check it and try again.',
    resend: 'Resend code',
    resendIn: (s: number) => `Resend in ${s}s`,
    otherEmail: 'Use another email',
  },
} as const;

// The email code (CLAUDE.md, User Flow): shown by the root layout's guards
// while the signed-in user's email isn't verified, right after sign-in or
// sign-up and on any later launch. It sends the code on arrival; once
// verified, the stored user says so and the guards move on to home.
export default function VerifyEmail() {
  const lang = getAppLang();
  const t = COPY[lang];
  const email = getStoredUser()?.email ?? '';

  const [code, setCode] = useState('');
  // Sent on arrival, checked, sent again (core's, the web's); verified, the
  // stored user says so and the guards move on to home.
  const otp = useEmailCode({ email, lang, onVerified: () => {} });
  const { cooldown, sending, verifying } = otp;
  const error = otp.wrongCode ? t.wrongCode : otp.error;
  const verify = async (value = code) => {
    if ((await otp.verify(value)) === 'wrong') setCode('');
  };

  return (
    <AuthScreen
      title={t.title}
      subtitle={t.subtitle(email)}
      footer={
        <Button variant="link" onPress={signOut} className="self-center">
          {t.otherEmail}
        </Button>
      }
    >
      <CodeInput length={CODE_LENGTH} value={code} onChange={setCode} onComplete={value => void verify(value)} accessibilityLabel={t.code} />

      <FormError message={error} />

      <Button onPress={() => void verify()} loading={verifying} disabled={code.length !== CODE_LENGTH}>
        {t.verify}
      </Button>

      <View className="items-center">
        {cooldown > 0 ? (
          <Text className="min-h-11 py-3 font-body text-[13px] text-text-faint" style={{ fontVariant: ['tabular-nums'] }}>
            {t.resendIn(cooldown)}
          </Text>
        ) : (
          <Button variant="link" onPress={() => void otp.resend()} loading={sending}>
            {t.resend}
          </Button>
        )}
      </View>
    </AuthScreen>
  );
}
