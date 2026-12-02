import { useState, type ReactNode } from 'react';
import { I18nManager, Pressable, View } from 'react-native';
import { Text } from '../ui/text';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { setAppTheme } from '../../lib/appTheme';
import { useAppScheme, useThemeColors } from '../../lib/theme';
import { BackIcon, MoonIcon, MoreIcon, SunIcon, ZoomIcon } from '../companion/icons';

// The reader's header (docs/reader.md, Header): the web's, in its order:
// back; the title (the open section and page under it; a tap opens the
// sections, as the web's dropdown); the page slider with "n / N"; the
// knowledge's gem; the theme toggle and zoom. Always shown, the pages under
// it. Where there isn't room for all (a phone), theme and zoom go into ⋯
// (with going to a page by number and the sections); `wide` (a tablet) has
// them in the bar, ⋯ still holding the rest. In the book's language and
// direction (the reader's, core's bookUi), else the app's.
export const READER_HEADER_HEIGHT = 58;

export function ReaderHeader({
  title,
  subtitle,
  onBack,
  onMore,
  labels,
  endRoom = 0,
  gem,
  scrubber,
  wide = false,
  zoom,
  dir,
}: {
  title: string;
  subtitle?: string;
  onBack: () => void;
  // ⋯ and a tap on the title: the sections sheet.
  onMore?: () => void;
  labels: { back: string; more: string; light: string; dark: string; zoomIn: string; zoomOut: string };
  // Room kept at its end (the companion's side column beside the page).
  endRoom?: number;
  // The knowledge's gem (KnowledgeGemButton).
  gem?: ReactNode;
  // The page slider (PageScrubber).
  scrubber?: ReactNode;
  // Room for the theme toggle and zoom in the bar.
  wide?: boolean;
  zoom?: { zoomed: boolean; toggle: () => void };
  // Its layout's direction: the book's (core's bookUi), else the app's.
  dir?: 'rtl' | 'ltr';
}) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();

  return (
    <View pointerEvents="box-none" className="absolute start-0 top-0 border-b border-surface-3 bg-bg px-3 pb-2" style={{ paddingTop: insets.top + 6, end: endRoom }}>
      <View className="flex-row items-center gap-2" style={dir ? { direction: dir } : undefined}>
        <Round label={labels.back} onPress={onBack}>
          <BackIcon color={colors.text} rtl={dir ? dir === 'rtl' : I18nManager.isRTL} />
        </Round>
        <Pressable accessibilityRole={onMore ? 'button' : 'header'} disabled={!onMore} onPress={onMore} className="flex-1 items-start active:opacity-70">
          <Text numberOfLines={1} className="font-title text-[15px] text-text">
            {title}
          </Text>
          {!!subtitle && (
            <Text numberOfLines={1} className="font-body text-xs text-text-muted" style={{ fontVariant: ['tabular-nums'] }}>
              {subtitle}
            </Text>
          )}
        </Pressable>
        {scrubber}
        {gem}
        {wide && <ThemeToggle labels={labels} />}
        {wide && zoom && <ZoomButton zoom={zoom} labels={labels} />}
        {onMore ? (
          <Round label={labels.more} onPress={onMore}>
            <MoreIcon color={colors.text} />
          </Round>
        ) : (
          <View className="size-11" />
        )}
      </View>
    </View>
  );
}

// The theme toggle (the web's): shows the one it switches to.
export function ThemeToggle({ labels }: { labels: { light: string; dark: string } }) {
  const colors = useThemeColors();
  const next = useAppScheme() === 'dark' ? 'light' : 'dark';
  return (
    <Round label={next === 'light' ? labels.light : labels.dark} onPress={() => setAppTheme(next)}>
      {next === 'light' ? <SunIcon color={colors.text} /> : <MoonIcon color={colors.text} />}
    </Round>
  );
}

// Zoom in and out (the web's): solid while zoomed.
export function ZoomButton({ zoom, labels }: { zoom: { zoomed: boolean; toggle: () => void }; labels: { zoomIn: string; zoomOut: string } }) {
  const colors = useThemeColors();
  return (
    <Round label={zoom.zoomed ? labels.zoomOut : labels.zoomIn} onPress={zoom.toggle} on={zoom.zoomed}>
      <ZoomIcon color={zoom.zoomed ? colors['primary-foreground'] : colors.text} out={zoom.zoomed} />
    </Round>
  );
}

function Round({ label, onPress, on = false, children }: { label: string; onPress: () => void; on?: boolean; children: ReactNode }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      onPress={onPress}
      className={`size-11 items-center justify-center rounded-full active:scale-97 ${on ? 'bg-primary' : 'bg-surface'}`}
      style={on ? undefined : { borderWidth: 1, borderColor: colors['card-ring'] }}
    >
      {children}
    </Pressable>
  );
}

// The page slider (the web's PageScrubber): a short track, its fill from the
// book's start side and a round thumb, "n / N" under it. Dragged, it shows
// the page it would go to; the reader turns once, as the finger lifts.
export function PageScrubber({ total, index, rtl, label, onGo }: { total: number; index: number; rtl: boolean; label: (current: number, total: number) => string; onGo: (index: number) => void }) {
  const [width, setWidth] = useState(0);
  const [drag, setDrag] = useState<number | null>(null);
  const shown = drag ?? Math.min(total - 1, Math.max(0, index));
  const fraction = total > 1 ? shown / (total - 1) : 1;
  const at = (x: number) => {
    let ratio = width > 0 ? x / width : 0;
    if (rtl) ratio = 1 - ratio;
    return Math.round(Math.min(1, Math.max(0, ratio)) * (total - 1));
  };
  // (The finger's x goes to the JS side and the page is worked out there: `at` is a plain function, and calling it in
  // the gesture (on the UI thread) threw, 2026-11-30.)
  const dragTo = (x: number) => setDrag(at(x));
  const end = (x: number) => {
    const target = at(x);
    setDrag(null);
    if (target !== index) onGo(target);
  };
  const pan = Gesture.Pan()
    .minDistance(0)
    .onBegin(e => {
      runOnJS(dragTo)(e.x);
    })
    .onUpdate(e => {
      runOnJS(dragTo)(e.x);
    })
    .onEnd(e => {
      runOnJS(end)(e.x);
    })
    .onFinalize((_, success) => {
      if (!success) runOnJS(setDrag)(null);
    });
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label(shown + 1, total)}
      accessibilityValue={{ min: 1, max: total, now: shown + 1 }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={e => onGo(Math.min(total - 1, Math.max(0, index + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}
      className="w-16 items-center gap-1"
    >
      <GestureDetector gesture={pan}>
        <View className="h-6 w-full justify-center" onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ direction: rtl ? 'rtl' : 'ltr' }}>
          <View className="h-1.5 w-full rounded-full bg-surface-3">
            <View className="h-full rounded-full bg-accent-fill" style={{ width: `${fraction * 100}%` }} />
          </View>
          <View
            className="absolute size-4 rounded-full border-2 border-accent-fill bg-surface"
            style={{ start: Math.max(0, fraction * (width - 16)), transform: [{ scale: drag !== null ? 1.1 : 1 }] }}
          />
        </View>
      </GestureDetector>
      <Text className="font-body-medium text-xs leading-none text-text-muted" style={{ fontVariant: ['tabular-nums'], writingDirection: 'ltr' }}>
        {shown + 1} / {total}
      </Text>
    </View>
  );
}
