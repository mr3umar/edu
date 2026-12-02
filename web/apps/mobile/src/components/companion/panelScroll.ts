import { createContext, useContext, useEffect, useRef } from 'react';
import { Platform, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

// The panel's lists (the conversation, the list of them, the files, the
// knowledge) tell the panel whether they're scrolled to their top: there, a
// drag down moves the panel (and closes it, as a sheet), not the list.
export const PanelListTop = createContext<SharedValue<boolean> | undefined>(undefined);
// And whether there's more of it below (the list of conversations: in H, the
// line over the tools shows only then, as the web's 'scroll' dividers).
export const PanelListMore = createContext<SharedValue<boolean> | undefined>(undefined);

// The panel's width (a tablet's sheet is narrower than the screen, and its
// side column narrower still), for what its content sizes by it (the chat's
// boards and bubbles). Outside the panel: the window's.
export const PanelWidth = createContext<number | undefined>(undefined);
// How much of a tab's list is behind the panel's bar (on a phone it's laid out at full screen's height while at its
// open height: CompanionPanel's `laid`): each list's room at its end, so its last item scrolls into view.
export const PanelHiddenBelow = createContext(0);

// The panel's lists run to 4 from its edges (the area pads 16), so their scrollbar sits near the panel's edge, and pad
// their content back to the 16 (a gap between the bar and it): the web's ("History scrollbars", Panel.css; CLAUDE.md:
// scrollbars near their container's edge, nothing touching them). `listEdge` on the list, `listEdgeContent` on its
// content.
export const LIST_EDGE = 12;
export const listEdge = { marginHorizontal: -LIST_EDGE } as const;
export const listEdgeContent = { paddingHorizontal: LIST_EDGE } as const;
// An inverted list on Android is flipped both ways (React Native's), its scrollbar moved to the other side: flipped
// back across here (the list and each of its items), it's on the same side as the others'.
export const FLIP_INVERTED_BAR = Platform.OS === 'android';

// For a list's ScrollView: its onScroll (and the throttle it needs), its
// onLayout and onContentSizeChange: whether it's at its top (nothing more to
// scroll that way, or nothing to scroll at all), from where it's scrolled
// and how tall it and its content are, so it's right from the start (the
// chat opens at its newest, the bottom: taken for at its top until scrolled,
// a drag there closed the panel with all of it still to scroll).
// `inverted` (newest at the bottom): its top is its scroll's end.
export function usePanelListScroll({ inverted = false }: { inverted?: boolean } = {}) {
  const atTop = useContext(PanelListTop);
  const more = useContext(PanelListMore);
  const at = useRef({ offset: 0, view: 0, content: 0 });
  const update = () => {
    const { offset, view, content } = at.current;
    if (atTop) atTop.value = inverted ? offset >= content - view - 1 : offset <= 1;
    if (more) more.value = inverted ? offset > 1 : offset < content - view - 1;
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
