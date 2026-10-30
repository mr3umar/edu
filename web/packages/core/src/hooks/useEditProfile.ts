import { useEffect, useState } from 'react';
import { updateMyInfo, type ProfileInfo } from '../api/auth';
import { fetchProfile, updateProfile, useActiveProfileUid } from '../api/profiles';
import { ApiError, errorMessage } from '../api/rest/apiError';
import type { UserM } from '../domain';
import type { AppLang } from '../lang';
import { useCurrentUser } from './useCurrentUser';

// Editing the active profile, for every platform (moved from the web's
// ProfileEditView): the account itself (updateMyInfo), or one of its
// additional profiles (updateUser). The form seeds its fields once, so it
// waits for a fresh copy of the active profile (by its uid: a switch waits
// again). Saving nothing, or what's already saved (`NoChanges`), isn't a
// failure. `onDone` after.
export function useEditProfile({ lang, onDone }: { lang: AppLang; onDone: () => void }) {
  const { user: account, refreshing } = useCurrentUser();
  const activeUid = useActiveProfileUid();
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

  const save = async (values: ProfileInfo) => {
    if (Object.keys(values).length === 0) return onDone();
    try {
      if (activeUid) await updateProfile(activeUid, values);
      else await updateMyInfo(values);
    } catch (err) {
      if (!(err instanceof ApiError && err.code === 'NoChanges')) throw err;
    }
    onDone();
  };

  const user = activeUid ? current?.profile : account;
  return {
    // The profile edited; its email only for the account (profiles have none).
    user,
    email: activeUid ? undefined : (account?.email ?? ''),
    // A key that changes with the profile, to seed the form afresh.
    formKey: activeUid ?? 'main',
    waiting: activeUid ? !current : refreshing,
    loadError: current?.error,
    save,
  };
}
