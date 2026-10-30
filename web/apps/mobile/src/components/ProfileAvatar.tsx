import { Text, View } from 'react-native';
import { profileInitial, type ProfileEntry } from '@edu-ai/core/api/profiles';

// A profile's initial on its round (the account's on the accent's tint, the
// others neutral, as the web's).
export function Avatar({ entry, size }: { entry?: ProfileEntry; size: number }) {
  const main = entry?.isMain ?? true;
  return (
    <View className={`items-center justify-center rounded-full ${main ? 'bg-accent-tint' : 'bg-surface-3'}`} style={{ width: size, height: size }}>
      <Text className={`font-body-semibold ${main ? 'text-accent' : 'text-text'}`} style={{ fontSize: Math.round(size * 0.4) }}>
        {profileInitial(entry?.user)}
      </Text>
    </View>
  );
}
