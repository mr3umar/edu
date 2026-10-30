import { createContext, useContext, useEffect, useRef } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

// The panel's lists (the conversation, the list of them, the files, the
// knowledge) tell the panel whether they're scrolled to their top: there, a
// drag down moves the panel (and closes it, as a sheet), not the list.
export const PanelListTop = createContext<SharedValue<boolean> | undefined>(undefined);

// The panel's width (a tablet's sheet is narrower than the screen, and its
// side column narrower still), for what its content sizes by it (the chat's
// boards and bubbles). Outside the panel: the window's.
export const PanelWidth = createContext<number | undefined>(undefined);

// For a list's ScrollView: its onScroll (and the throttle it needs), its
// onLayout and onContentSizeChange: whether it's at its top (nothing more to
// scroll that way, or nothing to scroll at all), from where it's scrolled
// and how tall it and its content are, so it's right from the start (the
// chat opens at its newest, the bottom: taken for at its top until scrolled,
// a drag there closed the panel with all of it still to scroll).
// `inverted` (newest at the bottom): its top is its scroll's end.
export function usePanelListScroll({ inverted = false }: { inverted?: boolean } = {}) {
  const atTop = useContext(PanelListTop);
  const at = useRef({ offset: 0, view: 0, content: 0 });
  const update = () => {
    if (!atTop) return;
    const { offset, view, content } = at.current;
    atTop.value = inverted ? offset >= content - view - 1 : offset <= 1;
  };
  useEffect(update);
  return {
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      at.current.offset = event.nativeEvent.contentOffset.y;
      update();
    },
    onLayout: (event: LayoutChangeEvent) => {
      at.current.view = event.nativeEvent.layout.height;
      update();
    },
    onContentSizeChange: (_width: number, height: number) => {
      at.current.content = height;
      update();
    },
    scrollEventThrottle: 32,
  };
}
