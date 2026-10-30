import { I18nManager, Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeColors } from '../../lib/theme';
import { BackIcon, MoreIcon } from '../companion/icons';

// The reader's header (docs/reader.md, Header; look H's inner pages: round
// back and ⋯ buttons, the title between them): over the top of the page,
// which takes the whole screen. It hides itself (useAutoHide): shown on
// opening, gone after a few seconds; a tap on the page brings it back, and
// hides it again. Hidden, it can't be reached.
export function ReaderHeader({
  shown,
  title,
  subtitle,
  onBack,
  onMore,
  labels,
  endRoom = 0,
}: {
  shown: boolean;
  title: string;
  subtitle?: string;
  onBack: () => void;
  onMore?: () => void;
  labels: { back: string; more: string };
  // Room kept at its end (the companion's side column beside the page).
  endRoom?: number;
}) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const style = useAnimatedStyle(() => ({
    opacity: withTiming(shown ? 1 : 0, { duration: shown ? 200 : 160 }),
    transform: [{ translateY: withTiming(shown ? 0 : -12, { duration: shown ? 200 : 160 }) }],
  }));

  return (
    <Animated.View
      pointerEvents={shown ? 'box-none' : 'none'}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      className="absolute start-0 top-0 border-b border-surface-3 bg-bg px-3 pb-2"
      style={[{ paddingTop: insets.top + 6, end: endRoom }, style]}
    >
      <View className="flex-row items-center gap-2">
        <Round label={labels.back} onPress={onBack}>
          <BackIcon color={colors.text} rtl={I18nManager.isRTL} />
        </Round>
        <View className="flex-1 items-center">
          <Text numberOfLines={1} className="font-title text-[15px] text-text">
            {title}
          </Text>
          {!!subtitle && (
            <Text numberOfLines={1} className="font-body text-xs text-text-muted" style={{ fontVariant: ['tabular-nums'] }}>
              {subtitle}
            </Text>
          )}
        </View>
        {onMore ? (
          <Round label={labels.more} onPress={onMore}>
            <MoreIcon color={colors.text} />
          </Round>
        ) : (
          <View className="size-11" />
        )}
      </View>
    </Animated.View>
  );
}

function Round({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="size-11 items-center justify-center rounded-full bg-surface active:scale-97"
    >
      {children}
    </Pressable>
  );
}
