import { useEffect } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '../ui/text';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { ProfileEntry } from '@edu-ai/core/api/profiles';
import { Avatar } from '../ProfileAvatar';
import { motion } from '../../lib/motion';
import { useThemeColors } from '../../lib/theme';

export type HomeSection = 'plans' | 'library' | 'map';

// Home's slim header once scrolled (look H's HomeV2Scrolled, design-system.md
// "Home, scrolled"): 64 under the status bar, on the page colour (96%) with
// a hairline under it; «خططي», «تماريني» and «مكتبتي» as pills (the one in view in
// ink, a tap scrolling to it) and the profile's avatar at the end (the
// account). It slides down as the greeting goes, and back up as it returns.
export const COMPACT_HEADER = 64;

// `inset`: its content's room at the sides, lined up with the page's
// column (the phone's gutter, a tablet's centred column).
export function CompactHeader({ shown, top, sections, current, onSection, profile, onProfile, profileLabel, inset = 14 }: {
  shown: boolean;
  top: number;
  sections: { key: HomeSection; label: string }[];
  // None until its section is reached (the header can come in before the first one).
  current: HomeSection | undefined;
  onSection: (key: HomeSection) => void;
  profile?: ProfileEntry;
  onProfile: () => void;
  profileLabel: string;
  inset?: number;
}) {
  const colors = useThemeColors();
  const height = top + COMPACT_HEADER;
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = shown
      ? withTiming(1, { duration: motion.standard, easing: motion.enter })
      : withTiming(0, { duration: motion.standard - 40, easing: motion.exit });
  }, [shown, progress]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: (progress.value - 1) * height }], opacity: progress.value }));

  return (
    <Animated.View
      pointerEvents={shown ? 'auto' : 'none'}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      className="absolute inset-x-0 top-0 border-b border-border"
      style={[{ height, paddingTop: top, backgroundColor: `${colors.bg}F5` }, style]}
    >
      <View className="flex-1 flex-row items-center gap-2" style={{ paddingHorizontal: inset }}>
        {/* The pills scroll when they don't fit (four of them), so they never push the profile off the bar. */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-1" contentContainerClassName="flex-row gap-1">
          <View accessibilityRole="tablist" className="flex-row gap-1">
          {sections.map(section => {
            const selected = section.key === current;
            return (
              <Pressable
                key={section.key}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => onSection(section.key)}
                className={`h-10 justify-center rounded-full px-4 active:scale-97 ${selected ? 'bg-primary' : ''}`}
              >
                <Text className={`text-sm ${selected ? 'font-title text-primary-foreground' : 'font-title-medium text-text'}`}>{section.label}</Text>
              </Pressable>
            );
          })}
          </View>
        </ScrollView>
        <Pressable accessibilityRole="button" accessibilityLabel={profileLabel} onPress={onProfile} className="shrink-0 rounded-full active:scale-97">
          <Avatar entry={profile} size={44} />
        </Pressable>
      </View>
    </Animated.View>
  );
}
