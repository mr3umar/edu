import { createContext, useContext, type ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import tokens from '@edu-ai/tokens/tokens.json';
import { useScreenLayout } from '../../lib/layout';
import { useDeckRoom } from '../../lib/deck';

// The companion's corner icon (CompanionPanel: 16 in from the end, 16 up;
// 24 on a tablet) and the gap kept beside it.
const CORNER = tokens.ai.iconSize.collapsed;

// Inside a tablet's card (PracticeCard): the buttons are placed in it, from
// its own edges, clear of the companion (the card leaves its corner free).
const InCard = createContext(false);
export const InPracticeCard = InCard.Provider;
const CARD_EDGE = 20;

// How far up from the bottom the actions reach, for the content's padding.
export function useActionsRoom(rows: number): number {
  const insets = useSafeAreaInsets();
  const inCard = useContext(InCard);
  const deck = useDeckRoom();
  return (inCard ? CARD_EDGE : deck || insets.bottom + 16) + rows * 52 + (rows - 1) * 8 + 24;
}

// The screen's buttons at its bottom, beside the companion's corner icon
// (always within reach, never covered): from the start edge to the icon. On
// a tablet, within the page's centred column (its edges, or the icon's room
// where the column reaches it).
export function Actions({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { tablet, inset } = useScreenLayout();
  const inCard = useContext(InCard);
  if (inCard) {
    return (
      <View className="absolute gap-2" style={{ bottom: CARD_EDGE, start: CARD_EDGE, end: CARD_EDGE }}>
        {children}
      </View>
    );
  }
  const edge = tablet ? 24 : 16;
  // The deck collapsed (a pill at the bottom's middle): the buttons end above it, across the width. The panel
  // expanded: as they were, beside the corner (until that's decided).
  const deck = useDeckRoom();
  const start = tablet ? Math.max(edge, inset) : edge;
  const end = deck ? start : tablet ? Math.max(edge + CORNER + 16, inset) : edge + CORNER + 16;
  return (
    <View className="absolute gap-2" style={{ bottom: deck || insets.bottom + edge + 4, start, end }}>
      {children}
    </View>
  );
}

// The companion's corner and the room beside it: a tablet's card keeps clear
// of it on both sides (centred), so nothing in the card is under the icon.
export const CORNER_ROOM = CORNER + 24 + 12;
