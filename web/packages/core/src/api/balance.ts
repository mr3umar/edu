import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { createRestService } from './rest/createRestService';
import { getStoredUser, subscribeStoredUser } from './rest/token';
import { unwrap } from './auth';
import type { GetUserBalance } from '../domain';

// The learner's balance (docs/profiles.md, See my balance): for now how much
// of this week's allowance is used (`weeklyUsagePercent`); more to come.
// One balance shared by the account and its profiles (the user, 2026-10-30):
// asked for the main account's uid, whichever profile is active.

const getUserBalanceService = createRestService<GetUserBalance>('getUserBalance', params => ({
  method: 'POST',
  path: '/api/getUserBalance',
  body: { params },
}));

export type UserBalance = GetUserBalance['Data'];

export async function getUserBalance(userUid: string): Promise<UserBalance> {
  return unwrap(getUserBalanceService({ userUid }, {}));
}

// Asked each time it's wanted (`active`: the popover open), as it changes
// with every use; the last one kept meanwhile.
export function useUserBalance(active: boolean) {
  const account = useSyncExternalStore(subscribeStoredUser, getStoredUser);
  const userUid = account?.uid;
  const [balance, setBalance] = useState<UserBalance>();
  const [error, setError] = useState<unknown>();
  const [loading, setLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!active || !userUid) return;
    let cancelled = false;
    setLoading(true);
    setError(undefined);
    getUserBalance(userUid).then(
      data => {
        if (cancelled) return;
        setBalance(data);
        setLoading(false);
      },
      err => {
        if (cancelled) return;
        console.warn('[balance] load failed', err);
        setError(err);
        setLoading(false);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [active, userUid, attempt]);

  const retry = useCallback(() => setAttempt(n => n + 1), []);
  return { balance, error, loading, retry };
}
