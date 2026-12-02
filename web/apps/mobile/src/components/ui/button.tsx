import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, View, type PressableProps } from 'react-native';
import { Text } from './text';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { useThemeColors } from '../../lib/theme';

// Look H's buttons (docs/design-system.md, Components): primary (ink),
// secondary (surface with a 1px edge), tonal (surface-2), link (accent text);
// danger for a destructive choice (a dialog's Remove).
// Press feedback is a 0.97 scale and a slight tint, never a ring.
type Variant = 'primary' | 'secondary' | 'tonal' | 'link' | 'danger';

const BOX: Record<Variant, string> = {
  primary: 'h-13 rounded-button bg-primary px-5',
  secondary: 'h-13 rounded-button border border-border bg-surface px-5',
  tonal: 'h-13 rounded-button bg-surface-2 px-5',
  link: 'min-h-11 px-2',
  danger: 'h-13 rounded-button bg-danger px-5',
};
const LABEL: Record<Variant, string> = {
  primary: 'font-body-semibold text-[15px] text-primary-foreground',
  secondary: 'font-body-medium text-[15px] text-text',
  tonal: 'font-body-medium text-[15px] text-text',
  link: 'font-body-medium text-[14px] text-accent',
  danger: 'font-body-semibold text-[15px] text-white',
};

export function Button({
  variant = 'primary',
  loading = false,
  disabled,
  className = '',
  big = false,
  children,
  ...props
}: Omit<PressableProps, 'children'> & {
  variant?: Variant;
  // The kids' theme's practice buttons (the web's `big`): 56 tall, 18 corners, 17 semibold.
  big?: boolean;
  // Busy: the button can't be pressed again, and a spinner shows if it takes
  // a while (the no-flicker rule: not straight away, then kept up a moment).
  loading?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const colors = useThemeColors();
  const spinner = useLoadingPlaceholder(loading) !== 'hidden';
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: loading }}
      disabled={inactive}
      className={`flex-row items-center justify-center gap-2 active:scale-97 active:opacity-90 ${BOX[variant]} ${big ? 'h-14 rounded-[18px]' : ''} ${disabled ? 'opacity-45' : ''} ${className}`}
      {...props}
    >
      {spinner && (
        <View className="size-4 items-center justify-center">
          <ActivityIndicator size="small" color={variant === 'primary' ? colors['primary-foreground'] : variant === 'danger' ? '#FFFFFF' : colors['text-muted']} />
        </View>
      )}
      {typeof children === 'string' ? <Text className={`${LABEL[variant]} ${big ? 'font-body-semibold text-[17px]' : ''}`}>{children}</Text> : children}
    </Pressable>
  );
}
