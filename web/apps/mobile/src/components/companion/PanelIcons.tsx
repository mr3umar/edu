import { useEffect, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { characterShapePath } from '@edu-ai/core/lib/characterShape';
import { motion } from '../../lib/motion';
import { useAppScheme, useSailorColors, useSailorTheme, useThemeColors } from '../../lib/theme';
import { ChevronDownIcon, NotesIcon, SearchIcon } from './icons';

// The companion's icon and search above the panel (the web's panel-icons,
// docs/design-system.md, The companion): on the panel's top edge at its
// trailing side, search beside the companion towards the start, the one in
// use the larger (52, the other 40), switching with a short ease; each with
// a contact shadow under it, as resting on the panel. The collapse arrow at
// the panel's trailing edge.
export const ICON_LARGE = 52;
export const ICON_SMALL = 40;
const EASE = { duration: 180, easing: motion.enter };

// A box growing and shrinking between 40 and 52, its content drawn at 52 and
// scaled (by a transform: the companion's icon is a web view, not redrawn at
// each size), resting on its bottom edge.
export function GrowBox({ large, shadow = true, children }: { large: boolean; shadow?: boolean; children: ReactNode }) {
  const size = useSharedValue(large ? ICON_LARGE : ICON_SMALL);
  useEffect(() => {
    size.value = withTiming(large ? ICON_LARGE : ICON_SMALL, EASE);
  }, [large, size]);
  const box = useAnimatedStyle(() => ({ width: size.value, height: size.value }));
  const inner = useAnimatedStyle(() => ({
    left: (size.value - ICON_LARGE) / 2,
    top: (size.value - ICON_LARGE) / 2,
    transform: [{ scale: size.value / ICON_LARGE }],
  }));
  return (
    <Animated.View style={box}>
      {shadow && <ContactShadow />}
      <Animated.View style={[{ position: 'absolute', width: ICON_LARGE, height: ICON_LARGE }, inner]}>{children}</Animated.View>
    </Animated.View>
  );
}

// A flat oval just under its bottom edge, a little narrower than it.
export function ContactShadow() {
  const dark = useAppScheme() === 'dark';
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: '14%', right: '14%', bottom: -3, height: 7, borderRadius: 999, backgroundColor: dark ? 'rgba(0,0,0,0.6)' : 'rgba(18,20,28,0.26)' }}
    />
  );
}

// Search's soft squircle: teal (the companion face's), a white symbol.
// Drawn at `size` (above the panel: at 52, scaled by GrowBox).
// The kids' theme «البحّار» (docs/kids-theme.md, The companion and the deck): notes coral and search the sea, round,
// white symbols (tokens' sailor.deck).
// In the companion's face's shape too (core's characterShape; the user, 2026-11-20: they were round).
function SailorRound({ color, size, children }: { color: string; size: number; children: ReactNode }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Path d={characterShapePath(size)} fill={color} />
      </Svg>
      {children}
    </View>
  );
}

export function SearchTile({ size = ICON_LARGE }: { size?: number }) {
  const sailor = useSailorTheme(), deck = useSailorColors().deck;
  if (sailor) return <SailorRound color={deck.search} size={size}><SearchIcon color="#fff" size={Math.round(size * 0.46)} /></SailorRound>;
  return (
    <Tile id="search-tile" from="#2CC7B4" to="#0F8F82" size={size}>
      <SearchIcon color="#fff" size={Math.round(size * 0.46)} />
    </Tile>
  );
}

// Notes' (after search): the same squircle, amber (the web's notes-control).
export function NotesTile({ size = ICON_LARGE }: { size?: number }) {
  const sailor = useSailorTheme(), deck = useSailorColors().deck;
  if (sailor) return <SailorRound color={deck.notes} size={size}><NotesIcon color="#fff" size={Math.round(size * 0.46)} /></SailorRound>;
  return (
    <Tile id="notes-tile" from="#F7B955" to="#E0881C" size={size}>
      <NotesIcon color="#fff" size={Math.round(size * 0.46)} />
    </Tile>
  );
}

// In the companion's face's shape (core's characterShape, the web's tiles
// too; the user, 2026-11-20: it was a rounded square, 38%).
function Tile({ id, from, to, size, children }: { id: string; from: string; to: string; size: number; children: ReactNode }) {
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={from} />
            <Stop offset="1" stopColor={to} />
          </LinearGradient>
        </Defs>
        <Path d={characterShapePath(size)} fill={`url(#${id})`} />
      </Svg>
      <View className="flex-1 items-center justify-center">{children}</View>
    </View>
  );
}

// Collapse to the corner icon: a small round arrow, quiet (the surface, a
// hairline); its tap area 44.
export function CollapseButton({ label, onPress }: { label: string; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={9}
      className="size-[26px] items-center justify-center rounded-full bg-surface active:scale-94"
      // A hairline, no shadow (it sits on the panel; the web's).
      style={{ borderWidth: 1, borderColor: colors.border }}
    >
      <ChevronDownIcon color={colors['text-muted']} size={15} />
    </Pressable>
  );
}
