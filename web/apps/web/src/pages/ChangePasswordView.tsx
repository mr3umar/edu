import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/h/Button';
import { Field, fieldClass as inputClass } from '../components/h/Field';
import { cn } from '../lib/utils';
import { useChangePassword } from '@edu-ai/core/hooks/useChangePassword';
import { PROFILE_WORDS } from '@edu-ai/core/lib/profileWords';

// Its words and what it asks and sends: core's (shared with the mobile app).
const COPY = {
  ar: { ...PROFILE_WORDS.ar, title: PROFILE_WORDS.ar.passwordTitle, doneTitle: PROFILE_WORDS.ar.passwordDoneTitle, doneSubtitle: PROFILE_WORDS.ar.passwordDoneSubtitle },
  en: { ...PROFILE_WORDS.en, title: PROFILE_WORDS.en.passwordTitle, doneTitle: PROFILE_WORDS.en.passwordDoneTitle, doneSubtitle: PROFILE_WORDS.en.passwordDoneSubtitle },
} as const;

export default function ChangePasswordView() {
  const navigate = useNavigate();
  const lang = document.documentElement.lang === 'en' ? 'en' : 'ar';
  const t = COPY[lang];

  const change = useChangePassword(lang);
  const { currentPassword, setCurrentPassword, newPassword, setNewPassword, confirmPassword, setConfirmPassword, canSubmit, loading, error, done } = change;
  const [showPassword, setShowPassword] = useState(false);
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void change.submit();
  };

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <PageHeader title={t.title} onBack={() => navigate('/')} />

      <main className="mx-auto w-full max-w-[440px] flex-1 px-6 pb-16 pt-2">
        {done ? (
          <div className="flex flex-col items-center gap-4 rounded-lg bg-surface p-7 text-center shadow-card">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-live-tint text-live-ink">
              <CheckCircle2 className="h-6 w-6" strokeWidth={2} />
            </div>
            <div>
              <p className="text-[16px] font-semibold text-text">{t.doneTitle}</p>
              <p className="mt-1.5 text-[13.5px] text-text-muted">{t.doneSubtitle}</p>
            </div>
            <Button onClick={() => navigate('/')} className="w-full">
              {t.backToProfile}
            </Button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-4 rounded-2xl bg-surface p-5 sm:p-6"
          >
            <Field label={t.currentPassword}>
              <input
                type={showPassword ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className={inputClass}
                required
              />
            </Field>

            <Field label={t.newPassword}>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className={cn(inputClass, 'pe-10')}
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(s => !s)}
                  className="absolute inset-y-0 end-0 flex w-10 items-center justify-center text-text-faint hover:text-text"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>

            <Field label={t.confirmPassword}>
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className={inputClass}
                required
              />
              {confirmPassword.length > 0 && confirmPassword !== newPassword && (
                <p className="text-xs text-danger-ink">{t.passwordMismatch}</p>
              )}
            </Field>

            {error && <p className="text-[13px] text-danger-ink">{error}</p>}

            <Button type="submit" disabled={!canSubmit} loading={loading} className="mt-1 w-full">
              {t.save}
            </Button>
          </form>
        )}
      </main>
    </div>
  );
}
