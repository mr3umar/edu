import type { ChangeEvent, FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from './ui/button';
import { Field, inputClass } from './ui/field';
import { cn } from '../lib/utils';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import type { ProfileInfo } from '@edu-ai/core/api/auth';
import { PROFILE_WORDS } from '@edu-ai/core/lib/profileWords';
import { useProfileForm, type ProfileFormValues } from '@edu-ai/core/hooks/useProfileForm';

// Its words and checks: core's (shared with the mobile app).
const COPY = PROFILE_WORDS;

export type { ProfileFormValues };

// The profile fields shared by editing the account, editing an additional
// profile, and creating one. `onSubmit` gets only the fields that were filled
// in; throwing shows the error under the form.
export function ProfileForm({
  initial,
  email,
  requireAll = false,
  submitLabel,
  onSubmit,
}: {
  initial?: Partial<ProfileFormValues>;
  // Shown read-only — only the main account has one.
  email?: string;
  // Creating a profile needs every field; editing accepts any subset.
  requireAll?: boolean;
  submitLabel: string;
  onSubmit: (values: ProfileInfo) => Promise<void>;
}) {
  const lang = document.documentElement.lang === 'en' ? 'en' : 'ar';
  const t = COPY[lang];

  const form = useProfileForm({ initial, requireAll, lang, onSubmit });
  const { name, setName, birthdYear, setBirthdYear, gender, loading, error } = form;
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void form.submit();
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-4 rounded-lg bg-surface p-7 shadow-card"
    >
      {email !== undefined && (
        <Field label={t.email}>
          <input value={email} dir={textDirection(email)} disabled className={inputClass} />
        </Field>
      )}

      <Field label={t.name}>
        <input
          dir={textDirection(name)}
          value={name}
          onChange={(e: ChangeEvent<HTMLInputElement>) => setName(e.target.value)}
          placeholder={t.namePlaceholder}
          autoComplete="off"
          className={inputClass}
        />
      </Field>

      <Field label={t.birthYear}>
        <input
          dir="ltr"
          inputMode="numeric"
          maxLength={4}
          value={birthdYear}
          onChange={(e: ChangeEvent<HTMLInputElement>) => setBirthdYear(e.target.value)}
          placeholder={t.birthYearPlaceholder}
          className={cn(inputClass, 'rtl:text-right')}
        />
      </Field>

      <Field label={t.gender}>
        <div className="grid grid-cols-2 gap-2.5">
          {(['m', 'f'] as const).map(g => (
            <button
              key={g}
              type="button"
              aria-pressed={gender === g}
              onClick={() => form.toggleGender(g)}
              className={cn(
                'rounded-lg border px-4 py-2.5 text-[13.5px] font-medium transition-colors',
                gender === g
                  ? 'border-accent-600 bg-accent-50 text-accent-700'
                  : 'border-border text-text-muted hover:bg-surface-2'
              )}
            >
              {g === 'm' ? t.male : t.female}
            </button>
          ))}
        </div>
      </Field>

      {error && <p role="alert" className="text-[13px] text-danger">{error}</p>}

      <Button type="submit" disabled={loading} className="mt-1 w-full">
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        {submitLabel}
      </Button>
    </form>
  );
}
