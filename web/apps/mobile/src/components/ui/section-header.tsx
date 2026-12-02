import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Text } from './text';
import { useScreenLayout } from '../../lib/layout';
import { useSailor } from '../../lib/appStyle';

// A home section's title (Title, 19/600), 32 above it (36 on a tablet:
// sections apart, each title near its own cards), a line under it if
// given (`subtitle`, 13 muted); `action` at its end (HomeV2's pill: «خطة
// جديدة»). The web's components/h/SectionHeader.
export function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  const { tablet } = useScreenLayout();
  const sailor = useSailor();   // (the kids' theme: titles a step larger, 20)
  return (
    <View className={`flex-row items-center justify-between gap-3 px-1 ${tablet ? 'pt-9' : 'pt-8'}`}>
      <View className="shrink gap-0.5">
        <Text accessibilityRole="header" className={`font-title text-text ${sailor ? 'text-[20px]' : 'text-[19px]'}`}>
          {title}
        </Text>
        {!!subtitle && <Text className="font-body text-[13px] leading-5 text-text-muted">{subtitle}</Text>}
      </View>
      {action}
    </View>
  );
}
