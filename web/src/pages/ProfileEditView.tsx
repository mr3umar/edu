import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { ProfileForm } from '../components/ProfileForm';
import { updateMyInfo, type ProfileInfo } from '../api/auth';
import { fetchProfile, updateProfile, useActiveProfileUid } from '../api/profiles';
import { useCurrentUser } from '../hooks/useCurrentUser';
import { ApiError, errorMessage } from '../api/rest/apiError';
import type { UserM } from '../domain';

const COPY = {
  ar: {
    title: 'تعديل الملف الشخصي',
    save: 'حفظ التغييرات',
  },
  en: {
    title: 'Edit profile',
    save: 'Save changes',
  },
} as const;

// Edits the active profile: the account itself (updateMyInfo), or one of its
// additional profiles (updateUser).
export default function ProfileEditView() {
  const navigate = useNavigate();
  const lang = document.documentElement.lang === 'en' ? 'en' : 'ar';
  const t = COPY[lang];
  const { user: account, refreshing } = useCurrentUser();
  const activeUid = useActiveProfileUid();

  // The form seeds its fields once, so it waits for a fresh copy of the
  // active profile (tagged with its uid, so a switch shows the spinner again).
  const [loaded, setLoaded] = useState<{ uid: string; profile?: UserM; error?: string }>();

  useEffect(() => {
    if (!activeUid) return;
    let cancelled = false;
    fetchProfile(activeUid)
      .then(profile => !cancelled && setLoaded({ uid: activeUid, profile }))
      .catch(err => !cancelled && setLoaded({ uid: activeUid, error: errorMessage(err, lang) }));
    return () => {
      cancelled = true;
    };
  }, [activeUid, lang]);
  const current = activeUid && loaded?.uid === activeUid ? loaded : undefined;
  const profile = current?.profile;
  const loadError = current?.error;

  const done = () => navigate('/profile');

  const save = async (values: ProfileInfo) => {
    if (Object.keys(values).length === 0) return done();
    try {
      if (activeUid) await updateProfile(activeUid, values);
      else await updateMyInfo(values);
    } catch (err) {
      // Not really a failure — nothing to persist — so don't block navigation.
      if (!(err instanceof ApiError && err.code === 'NoChanges')) throw err;
    }
    done();
  };

  const user = activeUid ? profile : account;
  const waiting = activeUid ? !current : refreshing;

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <PageHeader title={t.title} onBack={done} />

      {loadError ? (
        <main className="flex flex-1 items-center justify-center px-6 text-center text-[13.5px] text-danger">{loadError}</main>
      ) : waiting ? (
        <main className="flex flex-1 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-text-faint" />
        </main>
      ) : (
        <main className="mx-auto w-full max-w-[440px] flex-1 px-6 py-10">
          <ProfileForm
            // Re-seed when switching between profiles.
            key={activeUid ?? 'main'}
            initial={{ name: user?.name, birthdYear: user?.birthdYear, gender: user?.gender }}
            email={activeUid ? undefined : (account?.email ?? '')}
            submitLabel={t.save}
            onSubmit={save}
          />
        </main>
      )}
    </div>
  );
}
