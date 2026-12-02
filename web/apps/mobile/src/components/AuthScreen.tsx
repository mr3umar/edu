import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Text } from './ui/text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { pageColumn, useScreenLayout } from '../lib/layout';

// The signed-out screens' frame: a title and subtitle, then the form on a
// surface card; scrolls and stays above the keyboard.
export function AuthScreen({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { tablet } = useScreenLayout();

  return (
    <KeyboardAvoidingView className="flex-1 bg-bg" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="grow justify-center gap-5 px-4"
        contentContainerStyle={[{ paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }, pageColumn(tablet, 480)]}
      >
        <View className="gap-1.5 px-1">
          <Text className="font-title text-[28px] text-text">{title}</Text>
          {!!subtitle && <Text className="font-body text-[15px] leading-6 text-text-muted">{subtitle}</Text>}
        </View>
        <View className="gap-4 rounded-2xl bg-surface p-4.5">{children}</View>
        {footer}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <View className="rounded-md bg-danger-tint px-3.5 py-2.5" accessibilityLiveRegion="polite">
      <Text className="font-body text-[13px] leading-5 text-danger-ink">{message}</Text>
    </View>
  );
}
