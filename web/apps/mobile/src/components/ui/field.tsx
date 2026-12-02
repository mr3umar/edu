import { forwardRef, useState, type ReactNode } from 'react';
import { Pressable, View, type TextInputInstance, type TextInputProps } from 'react-native';
import { Text, TextInput } from './text';
import { useThemeColors } from '../../lib/theme';

// A labelled field: label, the control, then an optional hint or error.
export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <View className="gap-1.5">
      <Text className="px-1 font-body-medium text-[13px] text-text-muted">{label}</Text>
      {children}
      {!!error && <Text className="px-1 font-body text-xs text-danger-ink">{error}</Text>}
    </View>
  );
}

// A text input in look H. Focus is a neutral cue (CLAUDE.md): the edge a step
// stronger and the fill a touch lighter, never the accent. `end` is an
// optional control inside the field's end edge (e.g. show password).
export const Input = forwardRef<TextInputInstance, TextInputProps & { end?: ReactNode }>(function Input(
  { end, onFocus, onBlur, ...props },
  ref,
) {
  const colors = useThemeColors();
  const [focused, setFocused] = useState(false);

  return (
    <View
      className={`h-13 flex-row items-center rounded-field border ${focused ? 'border-border-strong bg-surface' : 'border-border bg-surface-2'}`}
    >
      <TextInput
        ref={ref}
        className="h-full flex-1 px-4 font-body text-[15px] text-text"
        placeholderTextColor={colors['text-faint']}
        cursorColor={colors.text}
        selectionColor={colors['text-muted']}
        onFocus={e => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={e => {
          setFocused(false);
          onBlur?.(e);
        }}
        {...props}
      />
      {end}
    </View>
  );
});

// The show/hide toggle at a password field's end.
export function RevealButton({ shown, onToggle, labels }: { shown: boolean; onToggle: () => void; labels: { show: string; hide: string } }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onToggle}
      hitSlop={6}
      className="h-full min-w-11 items-center justify-center pe-4 ps-2 active:opacity-60"
    >
      <Text className="font-body-medium text-[13px] text-text-muted">{shown ? labels.hide : labels.show}</Text>
    </Pressable>
  );
}
