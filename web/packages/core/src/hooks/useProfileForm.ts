import { useState } from 'react';
import type { ProfileInfo } from '../api/auth';
import { errorMessage } from '../api/rest/apiError';
import type { AppLang } from '../lang';
import { PROFILE_WORDS } from '../lib/profileWords';
import type { Gender } from '../types/auth';

// A profile's fields, for every platform (moved from the web's ProfileForm):
// editing the account, editing an additional profile, and adding one. Only
// the fields filled in are sent; adding needs all of them (`requireAll`); a
// birth year is 4 digits from 1900 to this year. `onSubmit` throwing shows
// its error.

const MIN_BIRTH_YEAR = 1900;

export type ProfileFormValues = { name: string; birthdYear: string; gender: Gender | null };

export function useProfileForm({ initial, requireAll = false, lang, onSubmit }: {
  initial?: Partial<ProfileFormValues>;
  requireAll?: boolean;
  lang: AppLang;
  onSubmit: (values: ProfileInfo) => Promise<void>;
}) {
  const t = PROFILE_WORDS[lang];
  const [name, setName] = useState(initial?.name ?? '');
  const [birthdYear, setBirthdYearState] = useState(initial?.birthdYear ?? '');
  const [gender, setGender] = useState<Gender | null>(initial?.gender ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  // Digits only.
  const setBirthdYear = (value: string) => setBirthdYearState(value.replace(/\D/g, '').slice(0, 4));
  // Tapping the chosen one again clears it.
  const toggleGender = (value: Gender) => setGender((current: Gender | null) => (current === value ? null : value));

  const submit = async () => {
    if (loading) return;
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

  return { name, setName, birthdYear, setBirthdYear, gender, toggleGender, loading, error, submit };
}
