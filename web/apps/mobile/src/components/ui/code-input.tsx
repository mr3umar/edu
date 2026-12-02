import { forwardRef, useState } from 'react';
import { Platform, View, type TextInputInstance } from 'react-native';
import { Text, TextInput } from './text';

// A one-time code as separate boxes, backed by one hidden input: typing,
// deleting, pasting and the keyboard's code suggestion all just work, as one
// text field would. Digits run left to right in Arabic too.
export const CodeInput = forwardRef<
  TextInputInstance,
  { length: number; value: string; onChange: (value: string) => void; onComplete?: (value: string) => void; accessibilityLabel: string }
>(function CodeInput({ length, value, onChange, onComplete, accessibilityLabel }, ref) {
  const [focused, setFocused] = useState(false);

  return (
    <View className="relative flex-row justify-center gap-2" style={{ direction: 'ltr' }}>
      {Array.from({ length }, (_, i) => {
        // The box the next digit goes into shows the focus cue (neutral).
        const current = focused && i === Math.min(value.length, length - 1);
        return (
          <View
            key={i}
            className={`h-14 w-12 items-center justify-center rounded-field border ${current ? 'border-border-strong bg-surface' : 'border-border bg-surface-2'}`}
          >
            <Text className="font-body-semibold text-[22px] text-text" style={{ fontVariant: ['tabular-nums'] }}>
              {value[i] ?? ''}
            </Text>
          </View>
        );
      })}
      <TextInput
        ref={ref}
        accessibilityLabel={accessibilityLabel}
        value={value}
        onChangeText={text => {
          const digits = text.replace(/\D/g, '').slice(0, length);
          onChange(digits);
          if (digits.length === length && value.length !== length) onComplete?.(digits);
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        maxLength={length}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
        caretHidden
        autoFocus
        className="absolute inset-0"
        style={{ color: 'transparent', backgroundColor: 'transparent' }}
      />
    </View>
  );
});
