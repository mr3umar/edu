import { View } from 'react-native';

// A thin bar on its track; `fill` is the fill's colour class.
export function ProgressBar({ percent, fill = 'bg-live', label }: { percent: number; fill?: string; label?: string }) {
  const value = Math.min(Math.max(percent, 0), 100);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: value }}
      className="h-1.5 overflow-hidden rounded-full bg-surface-3"
    >
      <View className={`h-1.5 rounded-full ${fill}`} style={{ width: `${value}%` }} />
    </View>
  );
}
