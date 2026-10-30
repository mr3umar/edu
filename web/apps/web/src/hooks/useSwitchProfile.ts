import { useNavigate } from 'react-router-dom';
import { switchProfile } from '@edu-ai/core/api/profiles';
import { useTutor } from '../api/tutor/hook';

// Switches to another profile from the UI: the tutor stops what it was doing
// for the previous profile (before the switch, so the cancel still reaches
// that profile's conversation), the panel starts over (App remounts it per
// profile), and the user lands on the new profile's home page.
export function useSwitchProfile(): (uid: string | undefined) => void {
  const navigate = useNavigate();
  const { resetTutor } = useTutor();

  return uid => {
    resetTutor();
    switchProfile(uid);
    navigate('/', { replace: true });
  };
}
