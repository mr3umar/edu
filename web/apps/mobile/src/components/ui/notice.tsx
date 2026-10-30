import { Text, View } from 'react-native';
import { Button } from './button';

// A card in place of a section's content: empty, or a failed load with
// Try again.
export function Notice({ text, action }: { text: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View className="gap-3 rounded-xl bg-surface p-4">
      <Text className="font-body text-sm leading-6 text-text-muted">{text}</Text>
      {action && (
        <Button variant="tonal" onPress={action.onPress} className="self-start">
          {action.label}
        </Button>
      )}
    </View>
  );
}
