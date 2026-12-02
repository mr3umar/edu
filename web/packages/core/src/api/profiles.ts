import { useEffect, useSyncExternalStore } from 'react';
import { createRestService } from './rest/createRestService';
import { getActiveProfileUid, getStoredUser, setActiveProfileUid, setStoredUser, subscribeActiveProfile, subscribeStoredUser } from './rest/token';
import { getCurrentUser, unwrap, type ProfileInfo } from './auth';
import { resetConversation } from './conversation';
import type { CreateProfile, GetUser, UpdateUser, UserM } from '../domain';
import type { AuthUser } from '../types/auth';

// A user (the signed-in account) can hold additional profiles — same shape as
// a user, but they can't sign in; they only hold their own data. The account
// lists them in `additionalProfileUids`, and every API call made while one is
// active carries its uid in the g-profile-uid header (see rest/http.ts).

// Same generator typo as UpdateMyInfo (see auth.ts): `name` is typed as the
// gender enum.
type UpdateUserFixed = Omit<UpdateUser, 'Params'> & { Params: ProfileInfo & { uid: string } };
type CreateProfileFixed = Omit<CreateProfile, 'Params'> & {
  Params: { userUid: string; name: string; birthdYear: string; gender: NonNullable<ProfileInfo['gender']> };
};

// Managing profiles is the account's business, whichever profile is active.
const getUserService = createRestService<GetUser>('getUser', params => ({
  method: 'POST',
  path: '/api/getUser',
  body: { params },
  asAccount: true,
}));
const updateUserService = createRestService<UpdateUserFixed>('updateUser', params => ({
  method: 'POST',
  path: '/api/updateUser',
  body: { params },
  asAccount: true,
}));
const createProfileService = createRestService<CreateProfileFixed>('createProfile', params => ({
  method: 'POST',
  path: '/api/createProfile',
  body: { params },
  asAccount: true,
}));

// --- Loaded profiles ----------------------------------------------------------

let _profiles: Readonly<Record<string, UserM>> = {};
const _loading = new Map<string, Promise<UserM>>();
const _listeners = new Set<() => void>();
const notify = () => _listeners.forEach(listener => listener());

function subscribeProfiles(listener: () => void): () => void {
  _listeners.add(listener);
  return () => {
    _listeners.delete(listener);
  };
}

// An additional profile as last loaded (none until loaded).
export function getLoadedProfile(uid: string): UserM | undefined {
  return _profiles[uid];
}

// Concurrent callers for the same uid share one request.
export function fetchProfile(uid: string): Promise<UserM> {
  let loading = _loading.get(uid);
  if (!loading) {
    loading = unwrap(getUserService({ uid }, {}))
      .then(data => {
        _profiles = { ..._profiles, [uid]: data.user };
        notify();
        return data.user;
      })
      .finally(() => _loading.delete(uid));
    _loading.set(uid, loading);
  }
  return loading;
}

export async function updateProfile(uid: string, params: ProfileInfo): Promise<void> {
  await unwrap(updateUserService({ uid, ...params }, {}));
  // Data only reports { success } — refetch so the list shows what was saved.
  await fetchProfile(uid).catch(() => {});
}

export async function createProfile(params: Omit<CreateProfileFixed['Params'], 'userUid'>): Promise<string> {
  const account = getStoredUser();
  if (!account) throw new Error('Not signed in');

  const { uid } = await unwrap(createProfileService({ userUid: account.uid, ...params }, {}));

  // Refetch the account for its new additionalProfileUids; if that fails
  // (or lags behind), list the new profile anyway.
  const fresh = await getCurrentUser().catch(() => getStoredUser());
  if (fresh && !fresh.additionalProfileUids?.includes(uid)) {
    setStoredUser({ ...fresh, additionalProfileUids: [...(fresh.additionalProfileUids ?? []), uid] });
  }
  await fetchProfile(uid).catch(() => {});
  return uid;
}

// Acts as `uid` from now on — the main account when it's the account's own
// uid (or undefined). The tutor conversation belongs to the profile that
// started it, so the next message starts a new one.
export function switchProfile(uid: string | undefined): void {
  const account = getStoredUser();
  const next = uid && uid !== account?.uid ? uid : undefined;
  if (next === getActiveProfileUid()) return;
  setActiveProfileUid(next);
  resetConversation();
}

// --- Hooks --------------------------------------------------------------------

export type ProfileEntry = {
  uid: string;
  // Undefined while it's still loading (or failed to).
  user: UserM | undefined;
  isMain: boolean;
};

export type ProfilesState = {
  account: AuthUser | undefined;
  // The main account first, then its additional profiles in their order.
  profiles: ProfileEntry[];
  active: ProfileEntry | undefined;
};

export function useActiveProfileUid(): string | undefined {
  return useSyncExternalStore(subscribeActiveProfile, getActiveProfileUid);
}

// The uid of the profile in use: the active one, or the account itself
// when no other profile is active (the stored active uid is then unset).
export function useCurrentProfileUid(): string | undefined {
  const account = useSyncExternalStore(subscribeStoredUser, getStoredUser);
  return useActiveProfileUid() ?? account?.uid;
}

// The account, its profiles, and which one is active. Loads any additional
// profile not loaded yet.
export function useProfiles(): ProfilesState {
  const account = useSyncExternalStore(subscribeStoredUser, getStoredUser);
  const profiles = useSyncExternalStore(subscribeProfiles, () => _profiles);
  const activeUid = useActiveProfileUid();

  const additionalUids: string[] = account?.additionalProfileUids ?? [];
  const missing = additionalUids.filter(uid => !profiles[uid]).join(',');

  useEffect(() => {
    if (!missing) return;
    missing.split(',').forEach(uid => {
      fetchProfile(uid).catch(err => console.warn('[profiles] could not load', uid, err));
    });
  }, [missing]);

  if (!account) return { account, profiles: [], active: undefined };

  const entries: ProfileEntry[] = [
    { uid: account.uid, user: account, isMain: true },
    ...additionalUids.map(uid => ({ uid, user: profiles[uid], isMain: false })),
  ];
  const active = entries.find(entry => entry.uid === (activeUid ?? account.uid)) ?? entries[0];
  return { account, profiles: entries, active };
}

export function profileInitial(user: UserM | undefined): string {
  return (user?.name || user?.email || '?').charAt(0).toUpperCase();
}
