import { useEffect, useRef, useState } from 'react';
import { getCurrentUser, resetPassword, sendEmailOtp, sendResetPassword, signIn, signUp, verifyEmailOtp } from '../api/auth';
import { ApiError, errorMessage } from '../api/rest/apiError';
import type { AppLang } from '../lang';
import type { AuthResult } from '../types/auth';

// The sign-in flows (CLAUDE.md, User Flow), for every platform: what's
// asked, checked and sent, and in what order (the web's and the phone's were
// the same steps written twice). Each platform draws them, words them, and
// says where to go after (`onSignedIn`, `onVerified`).

const EMAIL = /\S+@\S+\.\S+/;
export const MIN_PASSWORD = 8;
export const CODE_LENGTH = 6;
const RESEND_SECONDS = 60;

export type AuthMode = 'signin' | 'signup';

// Email sign-in and sign-up. Sign-up only creates the account (no session
// in its response), so it signs in right after with the same credentials;
// an address already registered goes to signing in instead.
export function useSignInForm({ lang, onSignedIn }: { lang: AppLang; onSignedIn: (result: AuthResult) => unknown }) {
  const [mode, setModeState] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  const trimmed = email.trim();
  const emailValid = EMAIL.test(trimmed);
  const passwordValid = password.length >= MIN_PASSWORD;
  const passwordsMatch = password === confirmPassword;
  const canSubmit = mode === 'signin' ? emailValid && password.length > 0 : emailValid && passwordValid && passwordsMatch;

  const setMode = (next: AuthMode) => {
    setModeState(next);
    setError(undefined);
    setConfirmPassword('');
  };

  const submit = async () => {
    if (!canSubmit || loading) return;
    setError(undefined);
    setLoading(true);
    const credentials = { email: trimmed, password };
    try {
      if (mode === 'signup') await signUp(credentials);
      await onSignedIn(await signIn(credentials));
    } catch (err) {
      // They already have an account: straight to signing in, rather than a
      // form they can't submit.
      if (err instanceof ApiError && err.code === 'ALREADY_REGISTERED') setMode('signin');
      setError(errorMessage(err, lang));
    } finally {
      setLoading(false);
    }
  };

  return {
    mode, setMode, email, setEmail, password, setPassword, confirmPassword, setConfirmPassword,
    emailValid, passwordValid, passwordsMatch, canSubmit, loading, error, setError, submit,
  };
}

// The email code, while the signed-in user's email isn't verified: sent as
// it's asked for (`active`), once (each send makes the last code invalid),
// again from Resend after a minute; the code checked with its send's token.
// A code that isn't right says so (`wrongCode`); verified, the user is
// fetched again (verifyEmailOtp only answers { succeed }; the stored user
// then says verified throughout).
export function useEmailCode({ email, lang, active = true, onVerified }: { email: string; lang: AppLang; active?: boolean; onVerified: () => unknown }) {
  const token = useRef<string | undefined>(undefined);
  const [cooldown, setCooldown] = useState(0);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string>();
  const [wrongCode, setWrongCode] = useState(false);

  const send = async () => {
    setError(undefined);
    setWrongCode(false);
    setSending(true);
    try {
      token.current = (await sendEmailOtp({ email })).token;
      setCooldown(RESEND_SECONDS);
    } catch (err) {
      setError(errorMessage(err, lang));
    } finally {
      setSending(false);
    }
  };

  // Once each time it's asked for (not again when development re-runs effects).
  const sentFor = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!active) {
      sentFor.current = undefined;
      return;
    }
    if (sentFor.current === email) return;
    sentFor.current = email;
    void send();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, email]);

  useEffect(() => {
    if (!active || cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown(s => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(timer);
  }, [active, cooldown]);

  // Says how it went (a wrong code: the platform clears it, to type again).
  const verify = async (code: string): Promise<'verified' | 'wrong' | 'failed'> => {
    if (code.length !== CODE_LENGTH || verifying || !token.current) return 'failed';
    setError(undefined);
    setWrongCode(false);
    setVerifying(true);
    try {
      const { succeed } = await verifyEmailOtp({ email, token: token.current, otp: code });
      if (!succeed) {
        setWrongCode(true);
        return 'wrong';
      }
      await getCurrentUser().catch(() => {});
      await onVerified();
      return 'verified';
    } catch (err) {
      setError(errorMessage(err, lang));
      return 'failed';
    } finally {
      setVerifying(false);
    }
  };

  const resend = () => (cooldown > 0 || sending ? undefined : send());

  return { cooldown, sending, verifying, error, wrongCode, verify, resend };
}

// Resetting a forgotten password: the link asked for by email ('request',
// then 'sent'); the link (its token) opens the platform's screen to choose
// the new one ('confirm', then 'done').
export type ResetPhase = 'request' | 'sent' | 'confirm' | 'done';

export function usePasswordReset({ token, lang }: { token: string | undefined; lang: AppLang }) {
  const [phase, setPhase] = useState<ResetPhase>(token ? 'confirm' : 'request');
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  const trimmed = email.trim();
  const emailValid = EMAIL.test(trimmed);
  const passwordValid = newPassword.length >= MIN_PASSWORD && newPassword === confirmPassword;

  const run = async (action: () => Promise<unknown>, next: ResetPhase) => {
    if (loading) return;
    setError(undefined);
    setLoading(true);
    try {
      await action();
      setPhase(next);
    } catch (err) {
      setError(errorMessage(err, lang));
    } finally {
      setLoading(false);
    }
  };
  const request = () => (emailValid ? run(() => sendResetPassword({ email: trimmed }), 'sent') : undefined);
  const confirm = () => (token && passwordValid ? run(() => resetPassword({ token, newPassword }), 'done') : undefined);

  return { phase, email, setEmail, newPassword, setNewPassword, confirmPassword, setConfirmPassword, emailValid, passwordValid, loading, error, request, confirm };
}
