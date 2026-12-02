import { forwardRef, type ComponentProps, type ElementRef } from 'react';
import { Text as RNText, TextInput as RNTextInput } from 'react-native';
import { TEXT_FONT_PADDING } from '../../config/textPadding';

// The app's Text and TextInput: React Native's, with Android's font padding as config/textPadding sets it (off: the
// lines only their line height, as on the web and iOS). Use these, not react-native's, for every text (2026-11-28).
// A style's own includeFontPadding still wins.
const PADDING = { includeFontPadding: TEXT_FONT_PADDING } as const;

export const Text = forwardRef<ElementRef<typeof RNText>, ComponentProps<typeof RNText>>(function Text({ style, ...props }, ref) {
  return <RNText ref={ref} {...props} style={[PADDING, style]} />;
});

export const TextInput = forwardRef<ElementRef<typeof RNTextInput>, ComponentProps<typeof RNTextInput>>(function TextInput({ style, ...props }, ref) {
  return <RNTextInput ref={ref} {...props} style={[PADDING, style]} />;
});
