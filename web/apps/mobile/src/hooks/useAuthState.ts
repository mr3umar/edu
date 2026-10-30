import { useSyncExternalStore } from 'react';
import { getStoredUser, hasSession, subscribeSession, subscribeStoredUser } from '@edu-ai/core/api/rest/token';

// Which part of the app the user may see (the root layout's guards): signed
// out → sign in; signed in with an unverified email → the email code; else
// the app. A user without the flag counts as verified, as on the web.
export type AuthState = 'signedOut' | 'unverified' | 'signedIn';

function snapshot(): AuthState {
  if (!hasSession()) return 'signedOut';
  return getStoredUser()?.emailVerified === false ? 'unverified' : 'signedIn';
}

// Both stores tell us: the session (sign-in, sign-out, an expired session
// that couldn't be renewed) and the user (verifyEmailOtp sets the flag).
function subscribe(listener: () => void): () => void {
  const offSession = subscribeSession(listener);
  const offUser = subscribeStoredUser(listener);
  return () => {
    offSession();
    offUser();
  };
}

export function useAuthState(): AuthState {
  return useSyncExternalStore(subscribe, snapshot);
}
