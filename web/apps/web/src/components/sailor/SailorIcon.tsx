import { nightColors } from '@edu-ai/core/lib/sailorNight';
import { SAILOR_ICONS, type SailorIconName } from '@edu-ai/core/lib/sailorIcons';
import { useScheme } from '../h/useScheme';

export type { SailorIconName };

// The kids' theme «البحّار»'s icons (docs/kids-theme.md): flat, 2–3 tones of
// the world's colours, light from the top-left, no outlines. Only where a
// child chooses or wins something: practice types, rewards, empty states,
// celebrations; never on section headers, the deck or controls. By night,
// the night's colours (core's lib/sailorNight). The drawings are core's (lib/sailorIcons).
export function SailorIcon({ name, size = 36, className }: { name: SailorIconName; size?: number; className?: string }) {
  const dark = useScheme() === 'dark';
  return <svg aria-hidden width={size} height={size} viewBox="0 0 32 32" className={className} dangerouslySetInnerHTML={{ __html: dark ? nightColors(SAILOR_ICONS[name], 0.3) : SAILOR_ICONS[name] }} />;
}
