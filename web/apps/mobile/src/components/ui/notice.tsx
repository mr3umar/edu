import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Text } from './text';
import { useSailor } from '../../lib/appStyle';
import { useSailorRing } from '../../lib/sailor';
import { Button } from './button';

// A card in place of a section's content: empty, or a failed load with
// Try again. `icon`: a picture beside it (the kids' theme's empty states).
// Under the kids' theme «البحّار» a white box with 24 corners and a hairline
// round it by day (docs/kids-theme.md, Boxes).
export function Notice({ text, action, icon }: { text: string; action?: { label: string; onPress: () => void }; icon?: ReactNode }) {
  const sailor = useSailor(), ring = useSailorRing();
  return (
    <View className={`bg-surface p-4 ${sailor ? 'rounded-3xl' : 'rounded-xl'} ${icon ? 'flex-row items-center gap-4' : 'gap-3'}`} style={sailor && ring ? { boxShadow: ring } : undefined}>
      {icon}
      <View className={icon ? 'flex-1 gap-3' : 'gap-3'}>
        <Text className="font-body text-sm leading-6 text-text-muted">{text}</Text>
        {action && (
          <Button variant="tonal" onPress={action.onPress} className="self-start">
            {action.label}
          </Button>
        )}
      </View>
    </View>
  );
}
