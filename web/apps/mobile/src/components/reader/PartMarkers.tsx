import { memo, useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../ui/text';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import type { PartAction } from '@edu-ai/core/api/books';
import { partMenu } from '@edu-ai/core/lib/partActions';
import type { AnalyzePageOutput } from '@edu-ai/core/domain';
import { useThemeColors } from '../../lib/theme';
import { SparkleIcon } from '../companion/icons';
import { takeTap } from '../../lib/tapGuard';
import { useRowPress } from '../ui/row-press';
import { useCounterZoom } from './PageStrip';

type PagePart = AnalyzePageOutput['parts'][number];

// What each part's menu offers, and its name: core's (the web's PagePartMarker's).

// The marker's size on screen, and its tap area (at least a finger).
const MARK = 24;
const HIT = 44;
const MENU_WIDTH = 168;
// Markers made a frame (see PartMarkers).
const MARKERS_A_FRAME = 6;

// The open page's parts (docs/reader.md, Part markers): a sparkle at each
// part's top starting corner (the book's start: the right in Arabic); a tap
// opens a small menu of what to ask, which goes to the companion (`onAsk`).
// `scale`: screen points per page unit; `box`: the page's size on screen.
// The page zoomed, they keep their size on screen (the web's), each round
// its own point: the marker its centre, the menu the corner by its marker.
export function PartMarkers({
  parts,
  scale,
  rtl,
  box,
  lang,
  onAsk,
}: {
  parts: PagePart[];
  scale: number;
  rtl: boolean;
  box: { width: number; height: number };
  lang: 'ar' | 'en';
  onAsk: (partId: string, action: PartAction) => void;
}) {
  // (a row's press, the platform's standard: components/ui/row-press)
  const rowPress = useRowPress();
  const colors = useThemeColors();
  const [open, setOpen] = useState<string>();
  // One style undoing the zoom, shared by every marker (a hook each, a page
  // of parts set up many as it became the open page: a hitch as it settled).
  const counter = useCounterZoom('center');
  // A tap on a marker opens its menu, or closes it (stable: markers are
  // memoised, rendering again only for their own change).
  const toggle = useCallback((id: string) => setOpen(current => (current === id ? undefined : id)), []);
  // Made a few at a time (MARKERS_A_FRAME a frame): a page of parts made at
  // once blocked the JavaScript thread as it became the open page.
  const [made, setMade] = useState(MARKERS_A_FRAME);
  useEffect(() => {
    if (made >= parts.length) return;
    const frame = requestAnimationFrame(() => setMade(n => n + MARKERS_A_FRAME));
    return () => cancelAnimationFrame(frame);
  }, [made, parts.length]);
  const placed = parts
    .filter(part => part.coordinates)
    .map(part => ({
      part,
      x: (rtl ? part.coordinates.x + part.coordinates.width : part.coordinates.x) * scale,
      y: part.coordinates.y * scale,
    }));
  const menuFor = placed.find(p => String(p.part.id) === open);

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', inset: 0 }}>
      {menuFor && <Pressable accessibilityLabel="close" onPressIn={takeTap} onPress={() => setOpen(undefined)} style={{ position: 'absolute', inset: 0 }} />}
      {placed.slice(0, made).map(({ part, x, y }) => (
        <Marker
          key={part.id}
          id={String(part.id)}
          label={partMenu(part.type, lang).name}
          onToggle={toggle}
          left={Math.max(0, Math.min(box.width - MARK, x - MARK / 2))}
          top={Math.max(0, Math.min(box.height - MARK, y - MARK / 2))}
          color={colors.accent}
          counter={counter}
        />
      ))}
      {menuFor && (
        <Menu
          rtl={rtl}
          left={Math.max(4, Math.min(box.width - MENU_WIDTH - 4, rtl ? menuFor.x - MENU_WIDTH : menuFor.x))}
          top={Math.min(box.height - 150, menuFor.y)}
        >
          {partMenu(menuFor.part.type, lang).actions.map(item => (
            <Pressable
              key={item.action}
              accessibilityRole="button"
              onPressIn={takeTap}
              onPress={() => {
                setOpen(undefined);
                onAsk(String(menuFor.part.id), item.action);
              }}
              android_ripple={rowPress.android_ripple}
              className={`min-h-11 flex-row items-center gap-2.5 rounded-md px-3 ${rowPress.className}`}
              style={rowPress.style}
            >
              <SparkleIcon color={colors.accent} size={16} />
              <Text className="font-body-medium text-[14px] text-text">{item[lang]}</Text>
            </Pressable>
          ))}
        </Menu>
      )}
    </View>
  );
}

// A part's sparkle alone, in the accent (the web's sparkle colour), at its
// size whatever the zoom.
const Marker = memo(function Marker({ id, label, onToggle, left, top, color, counter }: {
  id: string;
  label: string;
  onToggle: (id: string) => void;
  left: number;
  top: number;
  color: string;
  counter: ReturnType<typeof useCounterZoom>;
}) {
  return (
    <Animated.View style={[{ position: 'absolute', left, top, width: MARK, height: MARK }, counter]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPressIn={takeTap}
        onPress={() => onToggle(id)}
        hitSlop={(HIT - MARK) / 2}
        className="size-full items-center justify-center active:scale-90"
      >
        <SparkleIcon color={color} size={20} />
      </Pressable>
    </Animated.View>
  );
});

// The menu, at its size whatever the zoom: from the marker's middle (`top`),
// its gap under the marker inside what's counter-zoomed, so that keeps its
// size too; round its corner by the marker.
function Menu({ rtl, left, top, children }: { rtl: boolean; left: number; top: number; children: React.ReactNode }) {
  const counter = useCounterZoom(rtl ? 'top right' : 'top left');
  return (
    <Animated.View
      entering={FadeIn.duration(120)}
      exiting={FadeOut.duration(100)}
      pointerEvents="box-none"
      style={[{ position: 'absolute', width: MENU_WIDTH, left, top, paddingTop: MARK / 2 + 4 }, counter]}
    >
      {/* Its shadow drawn with the view (boxShadow), not Android's elevation:
          that one is the system's, apart from the view, and stayed behind a
          moment as the menu faded out. */}
      <View className="rounded-lg bg-surface p-1" style={{ boxShadow: '0 8px 16px rgba(18, 20, 28, 0.18)' }}>
        {children}
      </View>
    </Animated.View>
  );
}
