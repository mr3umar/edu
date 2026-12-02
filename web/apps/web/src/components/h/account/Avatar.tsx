import { profileInitial, type ProfileEntry } from '@edu-ai/core/api/profiles';
import { cn } from '../../../lib/utils';
import { useAppStyle } from '../../../lib/appStyle';

// A profile's initial on its round (the account's on the accent's tint, the
// others neutral; the phone's ProfileAvatar). In the kids' theme (the
// boards): the account's a white initial, bold, on the deep sea (not the sun's gold, which is
// the sun's and the companion's: the user's call), the others on the flag's violet, a frame
// of the surface colour and the sticker shadow (docs/kids-theme.md).
export function Avatar({ entry, size, className }: { entry?: ProfileEntry; size: number; className?: string }) {
  const main = entry?.isMain ?? true;
  const sailor = useAppStyle() === 'sailor';
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full font-semibold',
        sailor
          ? cn('box-border border-[3px] border-surface shadow-[var(--sailor-shadow-sticker)]', main ? 'bg-[var(--sailor-avatar-main-fill)] font-bold text-[var(--sailor-avatar-main-ink)]' : 'bg-[var(--sailor-avatar-other-fill)] text-[var(--sailor-avatar-other-ink)]')
          : main ? 'bg-accent-tint text-accent' : 'bg-surface-3 text-text',
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
    >
      {profileInitial(entry?.user)}
    </span>
  );
}
