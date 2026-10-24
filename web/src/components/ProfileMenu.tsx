import { useNavigate } from 'react-router-dom';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Check, LogOut, Monitor, Moon, Pencil, Sun, UserPlus, UserRound } from 'lucide-react';
import { cn } from '../lib/utils';
import { signOut } from '../api/auth';
import { profileInitial, useProfiles, type ProfileEntry } from '../api/profiles';
import { useSwitchProfile } from '../hooks/useSwitchProfile';
import type { AppLang } from '../lib/appLanguage';
import { setAppTheme, useAppTheme, type AppTheme } from '../lib/appTheme';

const COPY = {
  ar: {
    menuLabel: 'الملفات الشخصية',
    profiles: 'الملفات الشخصية',
    active: 'نشط',
    unnamed: 'بدون اسم',
    mainAccount: 'الحساب الرئيسي',
    addProfile: 'إضافة ملف شخصي',
    editProfile: 'تعديل الملف الشخصي',
    signOut: 'تسجيل الخروج',
    theme: 'المظهر',
    themes: { system: 'تلقائي', light: 'فاتح', dark: 'داكن' },
    back: 'رجوع',
  },
  en: {
    menuLabel: 'Profiles',
    profiles: 'Profiles',
    active: 'Active',
    unnamed: 'Unnamed',
    mainAccount: 'Main account',
    addProfile: 'Add profile',
    editProfile: 'Edit profile',
    signOut: 'Sign out',
    theme: 'Appearance',
    themes: { system: 'System', light: 'Light', dark: 'Dark' },
    back: 'Back',
  },
} as const;

const THEMES: { value: AppTheme; Icon: typeof Sun }[] = [
  { value: 'system', Icon: Monitor },
  { value: 'light', Icon: Sun },
  { value: 'dark', Icon: Moon },
];


const segmentClass =
  'flex min-h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md text-[12.5px] font-medium text-text-muted outline-none transition-colors data-[highlighted]:text-text data-[state=checked]:bg-surface data-[state=checked]:text-text data-[state=checked]:shadow-e1 data-[highlighted]:bg-surface/70';

const itemClass =
  'flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] text-text outline-none transition-colors data-[highlighted]:bg-surface-2';

// The active profile's avatar. Opens the account's profiles to switch between,
// plus editing the active one, adding a new one, and signing out.
export function ProfileMenu({ lang }: { lang: AppLang }) {
  const navigate = useNavigate();
  const t = COPY[lang];
  const { profiles, active } = useProfiles();
  const switchTo = useSwitchProfile();
  const theme = useAppTheme();

  const handleSignOut = () => {
    signOut();
    navigate('/auth');
  };

  return (
    <DropdownMenu.Root dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <DropdownMenu.Trigger asChild>
        <button
          aria-label={t.menuLabel}
          className="rounded-full outline-none transition-opacity hover:opacity-85"
        >
          <Avatar entry={active} size="md" icon />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={10}
          collisionPadding={16}
          // As tall as the screen leaves it at most, scrolling within that.
          className="profile-menu z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] w-[288px] max-w-[calc(100vw-32px)] overflow-y-auto overscroll-contain rounded-xl border border-border bg-surface p-1.5 shadow-e2"
        >
          <DropdownMenu.Label className="px-3 pb-1.5 pt-2 text-[12px] font-medium text-text-faint">
            {t.profiles}
          </DropdownMenu.Label>

          <DropdownMenu.RadioGroup value={active?.uid} onValueChange={uid => uid !== active?.uid && switchTo(uid)}>
            {profiles.map(entry => {
              const isActive = entry.uid === active?.uid;
              return (
                <DropdownMenu.RadioItem
                  key={entry.uid}
                  value={entry.uid}
                  disabled={!entry.user}
                  className={cn(itemClass, 'data-[disabled]:cursor-default', isActive && 'bg-accent-50 data-[highlighted]:bg-accent-50')}
                >
                  <Avatar entry={entry} size="sm" />
                  <span className="min-w-0 flex-1">
                    {entry.user ? (
                      <>
                        <span className={cn('block truncate', isActive ? 'font-semibold text-accent-700' : 'font-medium')}>
                          {entry.user.name || (entry.isMain ? t.mainAccount : t.unnamed)}
                        </span>
                        {/* Unnamed, the main account's title already says it. */}
                        {entry.isMain && entry.user.name && (
                          <span className="block truncate text-[12px] text-text-muted">{t.mainAccount}</span>
                        )}
                      </>
                    ) : (
                      <span className="block h-3 w-24 animate-pulse rounded-full bg-surface-3" />
                    )}
                  </span>
                  <DropdownMenu.ItemIndicator className="flex items-center gap-1 text-[11.5px] font-semibold text-accent-700">
                    <Check className="h-4 w-4" strokeWidth={2.5} />
                    <span className="sr-only">{t.active}</span>
                  </DropdownMenu.ItemIndicator>
                </DropdownMenu.RadioItem>
              );
            })}
          </DropdownMenu.RadioGroup>

          <DropdownMenu.Item onSelect={() => navigate('/profiles/new')} className={itemClass}>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-dashed border-border-strong text-text-muted">
              <UserPlus className="h-4 w-4" strokeWidth={2} />
            </span>
            {t.addProfile}
          </DropdownMenu.Item>

          <DropdownMenu.Separator className="mx-1.5 my-1.5 h-px bg-border" />

          {/* Theme: a segmented row; picking one keeps the menu open, so the
              change shows right away. */}
          <DropdownMenu.Label className="px-3 pb-1.5 pt-1 text-[12px] font-medium text-text-faint">
            {t.theme}
          </DropdownMenu.Label>
          <DropdownMenu.RadioGroup
            value={theme}
            onValueChange={value => setAppTheme(value as AppTheme)}
            className="mx-1.5 mb-1 flex gap-1 rounded-lg bg-surface-2 p-1"
          >
            {THEMES.map(({ value, Icon }) => (
              <DropdownMenu.RadioItem
                key={value}
                value={value}
                onSelect={event => event.preventDefault()}
                className={segmentClass}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                {t.themes[value]}
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>


          <DropdownMenu.Separator className="mx-1.5 my-1.5 h-px bg-border" />

          <DropdownMenu.Item onSelect={() => navigate('/profile/edit')} className={itemClass}>
            <Pencil className="mx-2 h-4 w-4 text-text-muted" strokeWidth={1.9} />
            {t.editProfile}
          </DropdownMenu.Item>
          <DropdownMenu.Item
            onSelect={handleSignOut}
            className={cn(itemClass, 'text-danger data-[highlighted]:bg-danger-bg')}
          >
            <LogOut className="mx-2 h-4 w-4 rtl:-scale-x-100" strokeWidth={1.9} />
            {t.signOut}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

// With `icon`, an account icon in place of the initial (the header's
// trigger); the profiles in the menu keep their initials, to tell apart.
function Avatar({ entry, size, icon = false }: { entry: ProfileEntry | undefined; size: 'sm' | 'md'; icon?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full font-semibold',
        size === 'md' ? 'h-9 w-9 text-[13px]' : 'h-8 w-8 text-[12.5px]',
        // The main account in the accent color; additional profiles neutral,
        // so the header shows at a glance whose data is on screen.
        entry && !entry.isMain ? 'bg-surface-3 text-text' : 'bg-accent-100 text-accent-700'
      )}
    >
      {icon
        ? <UserRound className={size === 'md' ? 'h-[18px] w-[18px]' : 'h-4 w-4'} strokeWidth={2} />
        : profileInitial(entry?.user)}
    </span>
  );
}
