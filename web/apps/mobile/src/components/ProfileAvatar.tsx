import { View } from 'react-native';
import { Text } from './ui/text';
import { profileInitial, type ProfileEntry } from '@edu-ai/core/api/profiles';
import { useSailor } from '../lib/appStyle';
import { useSailorShadows } from '../lib/sailor';
import { useSailorColors } from '../lib/theme';

// A profile's initial on its round (the account's on the accent's tint, the
// others neutral, as the web's). Under the kids' theme «البحّار»
// (docs/kids-theme.md, Profile pictures): the account's initial white and bold
// on a deep sea blue, other profiles' on the flag's violet, a frame of the
// surface colour and the sticker shadow.
export function Avatar({ entry, size }: { entry?: ProfileEntry; size: number }) {
  const main = entry?.isMain ?? true;
  const sailor = useSailor(), avatar = useSailorColors().avatar, shadows = useSailorShadows();
  if (sailor) {
    const c = main ? avatar.main : avatar.other;
    return (
      <View className="items-center justify-center rounded-full border-[3px] border-surface" style={{ width: size, height: size, backgroundColor: c.fill, boxShadow: shadows.sticker }}>
        <Text className={main ? 'font-title' : 'font-body-semibold'} style={{ fontSize: Math.round(size * 0.4), color: c.ink }}>
          {profileInitial(entry?.user)}
        </Text>
      </View>
    );
  }
  return (
    <View className={`items-center justify-center rounded-full ${main ? 'bg-accent-tint' : 'bg-surface-3'}`} style={{ width: size, height: size }}>
      <Text className={`font-body-semibold ${main ? 'text-accent' : 'text-text'}`} style={{ fontSize: Math.round(size * 0.4) }}>
        {profileInitial(entry?.user)}
      </Text>
    </View>
  );
}
