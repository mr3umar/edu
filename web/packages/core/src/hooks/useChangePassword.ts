import { useState } from 'react';
import { changeMyPassword } from '../api/auth';
import { errorMessage } from '../api/rest/apiError';
import type { AppLang } from '../lang';
import { MIN_PASSWORD } from './useAuthForms';

// Changing the account's password, for every platform (moved from the web's
// ChangePasswordView): the current one, and the new one twice (8 or more,
// the same both times); done, the platform says so.
export function useChangePassword(lang: AppLang) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);
  const passwordValid = newPassword.length >= MIN_PASSWORD;
  const passwordsMatch = newPassword === confirmPassword;
  const canSubmit = currentPassword.length > 0 && passwordValid && passwordsMatch;

  const submit = async () => {
    if (!canSubmit || loading) return;
    setError(undefined);
    setLoading(true);
    try {
      await changeMyPassword({ oldPassword: currentPassword, newPassword });
      setDone(true);
    } catch (err) {
      setError(errorMessage(err, lang));
    } finally {
      setLoading(false);
    }
  };

  return {
    currentPassword, setCurrentPassword, newPassword, setNewPassword, confirmPassword, setConfirmPassword,
    passwordValid, passwordsMatch, canSubmit, loading, error, done, submit,
  };
}
