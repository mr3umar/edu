import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';

// A section that loads without flicker (CLAUDE.md, docs/design-system.md,
// Waiting and status): nothing for the first 150ms (a quick load goes
// straight to the content), then the placeholder, kept up at least 300ms and
// faded out; content after a placeholder fades in once.
// `fill`: it takes its parent's room (a tablet's row of equal cards).
export function Loaded({ loading, placeholder, children, fill = false }: { loading: boolean; placeholder: ReactNode; children: ReactNode; fill?: boolean }) {
  const phase = useLoadingPlaceholder(loading);
  const [afterPlaceholder, setAfterPlaceholder] = useState(false);
  const opacity = useSharedValue(1);
  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));

  useEffect(() => {
    if (phase === 'shown') {
      setAfterPlaceholder(true);
      opacity.value = 1;
    } else if (phase === 'leaving') {
      opacity.value = withTiming(0, { duration: 180 });
    }
  }, [phase, opacity]);

  // Keyed apart: the content must get a view of its own, or it would keep
  // the placeholder's faded-out opacity.
  if (phase !== 'hidden') {
    return (
      <Animated.View key="placeholder" style={[fade, fill && { flex: 1 }]}>
        {placeholder}
      </Animated.View>
    );
  }
  if (loading) return null;
  return afterPlaceholder ? (
    <Animated.View key="content" entering={FadeIn.duration(220)} style={fill && { flex: 1 }}>
      {children}
    </Animated.View>
  ) : (
    <>{children}</>
  );
}

// A placeholder block: the shape of the card that's coming, empty.
export function Skeleton({ className = '' }: { className?: string }) {
  return <View className={`rounded-2xl bg-surface ${className}`} />;
}
