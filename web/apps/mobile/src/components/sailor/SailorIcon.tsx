import { SvgXml } from 'react-native-svg';
import { SAILOR_ICONS, type SailorIconName } from '@edu-ai/core/lib/sailorIcons';
import { nightColors } from '@edu-ai/core/lib/sailorNight';
import { useAppScheme } from '../../lib/theme';

// The kids' theme «البحّار»'s icons (core's lib/sailorIcons; the web's components/sailor/SailorIcon): flat, 2–3 tones of
// the world's colours; by night in the night's colours. Only where a child chooses or wins something.
export function SailorIcon({ name, size = 36 }: { name: SailorIconName; size?: number }) {
  const dark = useAppScheme() === 'dark';
  const inner = dark ? nightColors(SAILOR_ICONS[name], 0.3) : SAILOR_ICONS[name];
  return <SvgXml xml={`<svg viewBox="0 0 32 32" width="${size}" height="${size}">${inner}</svg>`} width={size} height={size} />;
}
