import { router } from 'expo-router';
import { switchProfile } from '@edu-ai/core/api/profiles';
import { useCompanion } from '../companion/CompanionProvider';

// Switches to another profile (the web's useSwitchProfile, docs/profiles.md):
// the companion stops what it was doing for the previous profile (before the
// switch, so the cancel still reaches that profile's conversation), the
// panel starts over (the root layout keys it by profile), and the user lands
// on the new profile's home.
export function useSwitchProfile(): (uid: string | undefined) => void {
  const { resetTutor } = useCompanion();
  return uid => {
    resetTutor();
    switchProfile(uid);
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
  };
}
