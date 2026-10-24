import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from './ui/button';
import { Field, inputClass } from './ui/field';
import { cn } from '../lib/utils';
import { errorMessage } from '../api/rest/apiError';
import { textDirection } from '../lib/textDirection';
import type { ProfileInfo } from '../api/auth';
import type { Gender } from '../types/auth';

const COPY = {
  ar: {
    email: 'البريد الإلكتروني',
    name: 'الاسم الكامل',
    namePlaceholder: 'الاسم الكامل',
    birthYear: 'سنة الميلاد',
    birthYearPlaceholder: 'مثال: 2015',
    gender: 'الجنس',
    male: 'ذكر',
    female: 'أنثى',
    required: 'الرجاء تعبئة جميع الحقول',
    invalidYear: 'أدخل سنة ميلاد صحيحة من 4 أرقام',
  },
  en: {
    email: 'Email',
    name: 'Full name',
    namePlaceholder: 'Full name',
    birthYear: 'Birth year',
    birthYearPlaceholder: 'e.g. 2015',
    gender: 'Gender',
    male: 'Male',
    female: 'Female',
    required: 'Please fill in all fields',
    invalidYear: 'Enter a valid 4-digit birth year',
  },
} as const;

const MIN_BIRTH_YEAR = 1900;

export type ProfileFormValues = { name: string; birthdYear: string; gender: Gender | null };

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

  const [name, setName] = useState(initial?.name ?? '');
  const [birthdYear, setBirthdYear] = useState(initial?.birthdYear ?? '');
  const [gender, setGender] = useState<Gender | null>(initial?.gender ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const year = birthdYear.trim();
    if (requireAll && (!name.trim() || !year || !gender)) {
      setError(t.required);
      return;
    }
    if (year && (!/^\d{4}$/.test(year) || +year < MIN_BIRTH_YEAR || +year > new Date().getFullYear())) {
      setError(t.invalidYear);
      return;
    }

    const values: ProfileInfo = {};
    if (name.trim()) values.name = name.trim();
    if (year) values.birthdYear = year;
    if (gender) values.gender = gender;

    setError(undefined);
    setLoading(true);
    try {
      await onSubmit(values);
    } catch (err) {
      setError(errorMessage(err, lang));
    } finally {
      setLoading(false);
    }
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
          onChange={(e: ChangeEvent<HTMLInputElement>) => setBirthdYear(e.target.value.replace(/\D/g, ''))}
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
              onClick={() => setGender(gender === g ? null : g)}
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
