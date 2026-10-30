import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

// A home section's title (Title, 19/600), 14 above it; `action` at its end
// (HomeV2's pill: «خطة جديدة»).
export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View className="flex-row items-center justify-between gap-3 px-1 pt-3.5">
      <Text accessibilityRole="header" className="font-title text-[19px] text-text">
        {title}
      </Text>
      {action}
    </View>
  );
}
