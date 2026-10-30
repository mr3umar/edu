import { useEffect, useLayoutEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { setSteadyInsets } from '../lib/steadyInsets';

// Android's navigation bar (back, home, recents, or the gesture line) hidden
// while the screen is open (the reader: the page and the companion get the
// whole height; docs/mobile.md, Reader), overlays opened over it too (the
// book's index, an item: tied to its focus, the bar came back with them). A
// swipe up from the bottom edge brings it back for a moment; Back still
// works. Shown again on leaving, and
// hidden again as the app comes back from the background, and as its window
// has the focus back from a dialog (a message, an alert, a permission's: each
// its own window, which shows the bars while it's up, and they stayed).
// The insets are held steady meanwhile (lib/steadyInsets: a dialog's bars
// shrank the page). Loaded only when used: an app built before
// expo-navigation-bar was added would crash on importing it (rebuild the app).

// The package, if this build has it.
function navigationBar(): typeof import('expo-navigation-bar').NavigationBar | undefined {
  if (Platform.OS !== 'android') return undefined;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-navigation-bar').NavigationBar;
  } catch {
    return undefined;
  }
}

// The screens open that keep it hidden (a book opened from another's
// reader: two readers): shown again as the last one goes.
let open = 0;

export function useHiddenNavigationBar() {
  // The insets as with the bar hidden from the screen's first frame, before
  // it paints (lib/steadyInsets): the bar goes a moment later.
  useLayoutEffect(() => {
    if (!navigationBar()) return;
    open += 1;
    setSteadyInsets(true);
    return () => {
      open -= 1;
      if (open === 0) setSteadyInsets(false);
    };
  }, []);
  useEffect(() => {
    const bar = navigationBar();
    if (!bar) return;
    const hide = () => bar.setHidden(true);
    hide();
    const back = AppState.addEventListener('change', state => state === 'active' && hide());
    // Android only: the app's window focused again (a dialog closed).
    const focused = AppState.addEventListener('focus', hide);
    return () => {
      back.remove();
      focused.remove();
      // (Its layout effect's cleanup has counted it out already.)
      if (open === 0) bar.setHidden(false);
    };
  }, []);
}
