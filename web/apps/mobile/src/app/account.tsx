import type { ReactNode } from 'react';
import { Alert, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { sheetBottom, sheetMaxHeight } from '../lib/sheet';
import { SheetFrame } from '../components/ui/sheet-frame';
import { signOut } from '@edu-ai/core/api/auth';
import { useProfiles } from '@edu-ai/core/api/profiles';
import { useCurrentUser } from '@edu-ai/core/hooks/useCurrentUser';
import { APP_THEMES, useAppThemeChoice } from '@edu-ai/core/lib/appThemeChoice';
import { PROFILE_WORDS } from '@edu-ai/core/lib/profileWords';
import { ARABIC_FONTS, ARABIC_FONT_WORDS, arabicFontFaces, type ArabicFonts } from '@edu-ai/core/lib/arabicFontChoice';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { BatteryIcon, CheckIcon, KeyIcon, PencilIcon, PlusIcon } from '../components/companion/icons';
import { Avatar } from '../components/ProfileAvatar';
import { BALANCE_WORDS } from '@edu-ai/core/lib/balanceWords';
import { Skeleton } from '../components/ui/loaded';
import { useSwitchProfile } from '../hooks/useSwitchProfile';
import { getAppLang, setAppLang } from '../lib/appLanguage';
import { useScreenLayout } from '../lib/layout';
import { setAppTheme } from '../lib/appTheme';
import { getArabicFonts, setArabicFonts } from '../lib/arabicFonts';
import { FACES } from '../lib/appFonts';
import { useThemeColors } from '../lib/theme';

// The account, from home's avatar (docs/profiles.md; the web's ProfileMenu
// and ProfileView in one native sheet, as a phone does): the active profile
// at the top (its initial, name, and for the account its email and whether
// it's verified); the profiles to switch between (the account first, then
// the others; the active one checked) and Add profile; the appearance
// (system, light, dark); the language, and in Arabic the text's fonts (each
// pairing shown in its own); the energy balance (a tap opens its sheet),
// Edit profile, Change password (the account only:
// profiles have none), and Sign out (after a confirmation).
export default function AccountSheet() {
  const lang = getAppLang();
  const t = PROFILE_WORDS[lang];
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { tablet } = useScreenLayout();
  const { height: windowHeight } = useWindowDimensions();
  // Refreshes the account (and its profile list) from the server.
  useCurrentUser();
  const { profiles, active, account } = useProfiles();
  const switchTo = useSwitchProfile();
  const theme = useAppThemeChoice();
  const user = active?.user;
  const isMain = active?.isMain ?? true;
  const go = (path: '/profile-edit' | '/profile-new' | '/change-password' | '/balance') => {
    router.back();
    router.push(path);
  };
  const confirmSignOut = () =>
    Alert.alert(t.signOutConfirm, undefined, [
      { text: t.cancel, style: 'cancel' },
      { text: t.signOut, style: 'destructive', onPress: signOut },
    ]);

  return (
    <SheetFrame>
    <ScrollView className="bg-surface" style={{ maxHeight: sheetMaxHeight(tablet, windowHeight) }} contentContainerClassName="gap-5 px-5 pt-7" contentContainerStyle={{ paddingBottom: sheetBottom(insets.bottom, tablet) }}>
      {/* The active profile. */}
      <View className="flex-row items-center gap-3.5">
        <Avatar entry={active} size={56} />
        <View className="flex-1 gap-1">
          <Text numberOfLines={1} className="font-body-semibold text-[19px] text-text" style={{ writingDirection: textDirection(user?.name ?? '') }}>
            {user?.name || user?.email || (isMain ? t.mainAccount : t.unnamed)}
          </Text>
          {isMain && !!user?.email && (
            <View className="flex-row flex-wrap items-center gap-2">
              <Text className="font-body text-[13px] text-text-muted" style={{ writingDirection: 'ltr' }}>
                {user.email}
              </Text>
              <View className={`rounded-full px-2 py-0.5 ${account?.emailVerified ? 'bg-live-tint' : 'bg-surface-2'}`}>
                <Text className={`font-body-medium text-[11px] ${account?.emailVerified ? 'text-live-ink' : 'text-text-muted'}`}>
                  {account?.emailVerified ? t.verified : t.unverified}
                </Text>
              </View>
            </View>
          )}
        </View>
      </View>

      {/* The profiles: a tap switches (the active one does nothing). */}
      <Section title={t.profiles}>
        {profiles.map((entry, i) => {
          const isActive = entry.uid === active?.uid;
          return (
            <Row
              key={entry.uid}
              first={i === 0}
              selected={isActive}
              disabled={!entry.user}
              onPress={() => !isActive && switchTo(entry.uid)}
              start={<Avatar entry={entry} size={36} />}
              end={isActive ? <CheckIcon color={colors.text} size={18} /> : undefined}
            >
              {entry.user ? (
                <View>
                  <Text numberOfLines={1} className={`text-[15px] text-text ${isActive ? 'font-body-semibold' : 'font-body-medium'}`}>
                    {entry.user.name || (entry.isMain ? t.mainAccount : t.unnamed)}
                  </Text>
                  {entry.isMain && !!entry.user.name && <Text className="font-body text-xs text-text-muted">{t.mainAccount}</Text>}
                </View>
              ) : (
                <Skeleton className="h-3 w-24 rounded-full" />
              )}
            </Row>
          );
        })}
        <Row
          onPress={() => go('/profile-new')}
          start={
            <View className="size-9 items-center justify-center rounded-full border border-dashed border-border-strong">
              <PlusIcon color={colors['text-muted']} size={16} />
            </View>
          }
        >
          <Text className="font-body-medium text-[15px] text-text">{t.addProfile}</Text>
        </Row>
      </Section>

      {/* The appearance: a segmented track, the change showing at once. Its
          corners the section's (24, which clips it), each choice's 4 less
          (20, a pill), so they run round together. */}
      <Section title={t.theme}>
        <View accessibilityRole="radiogroup" className="flex-row gap-1 rounded-xl bg-surface-2 p-1">
          {APP_THEMES.map(value => {
            const selected = value === theme;
            return (
              <Pressable
                key={value}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => setAppTheme(value)}
                className={`h-10 flex-1 items-center justify-center rounded-[20px] active:scale-97 ${selected ? 'bg-surface shadow-sm' : ''}`}
              >
                <Text className={`text-[13.5px] ${selected ? 'font-title text-text' : 'font-title-medium text-text-muted'}`}>{t.themes[value]}</Text>
              </Pressable>
            );
          })}
        </View>
      </Section>

      {/* The language, with the appearance: picking the other one reloads
          the app in it (its direction changes). */}
      <Section title={t.language}>
        <View accessibilityRole="radiogroup" className="flex-row gap-1 rounded-xl bg-surface-2 p-1">
          {(['ar', 'en'] as const).map(value => {
            const selected = value === lang;
            return (
              <Pressable
                key={value}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLanguage={value}
                onPress={() => void setAppLang(value)}
                className={`h-10 flex-1 items-center justify-center rounded-[20px] active:scale-97 ${selected ? 'bg-surface shadow-sm' : ''}`}
              >
                <Text className={`text-[13.5px] ${selected ? 'font-title text-text' : 'font-title-medium text-text-muted'}`}>{t.languages[value]}</Text>
              </Pressable>
            );
          })}
        </View>
      </Section>

      {/* The Arabic fonts (in Arabic only: English is Readex Pro): each
          pairing a row drawn in its own faces; another reloads the app in it. */}
      {lang === 'ar' && <ArabicFontsSection />}

      <View className="overflow-hidden rounded-xl bg-surface-2">
        <Row first plain onPress={() => go('/balance')} start={<BatteryIcon color={colors['text-muted']} />}>
          <Text className="font-body-medium text-[15px] text-text">{BALANCE_WORDS[lang].balance}</Text>
        </Row>
        <Row plain onPress={() => go('/profile-edit')} start={<PencilIcon color={colors['text-muted']} size={17} />}>
          <Text className="font-body-medium text-[15px] text-text">{t.editProfile}</Text>
        </Row>
        {isMain && (
          <Row plain onPress={() => go('/change-password')} start={<KeyIcon color={colors['text-muted']} />}>
            <Text className="font-body-medium text-[15px] text-text">{t.changePassword}</Text>
          </Row>
        )}
        <Row plain onPress={confirmSignOut} start={<View className="w-[17px]" />}>
          <Text className="font-body-medium text-[15px] text-danger-ink">{t.signOut}</Text>
        </Row>
      </View>
    </ScrollView>
    </SheetFrame>
  );
}



function ArabicFontsSection() {
  const words = ARABIC_FONT_WORDS[getAppLang()];
  const colors = useThemeColors();
  const chosen = getArabicFonts();
  return (
    <Section title={words.title}>
      <View accessibilityRole="radiogroup">
        {ARABIC_FONTS.map((fonts: ArabicFonts, i) => {
          const faces = arabicFontFaces(fonts);
          const selected = fonts === chosen;
          return (
            <Row
              key={fonts}
              first={i === 0}
              selected={selected}
              onPress={() => void setArabicFonts(fonts)}
              end={selected ? <CheckIcon color={colors.text} size={18} /> : undefined}
            >
              <View className="gap-1 py-1">
                <Text className="font-body-medium text-xs text-text-muted">{words.names[fonts]}</Text>
                <Text className="text-[16px] text-text" style={{ fontFamily: FACES.titles[faces.titles][0] }}>
                  {words.sampleTitle}
                </Text>
                <Text className="text-[14px] leading-6 text-text" style={{ fontFamily: FACES.text[faces.text][0] }}>
                  {words.sampleText}
                </Text>
              </View>
            </Row>
          );
        })}
      </View>
    </Section>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-2">
      <Text accessibilityRole="header" className="px-1 font-title-medium text-[13px] text-text-muted">
        {title}
      </Text>
      <View className="overflow-hidden rounded-xl bg-surface-2">{children}</View>
    </View>
  );
}

// A row of a list: what starts it, its content, what ends it; a hairline
// above all but the first. `selected`: the active profile's tint.
function Row({ start, end, children, onPress, first, selected, disabled, plain }: {
  start?: ReactNode;
  end?: ReactNode;
  children: ReactNode;
  onPress: () => void;
  first?: boolean;
  selected?: boolean;
  disabled?: boolean;
  plain?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole={plain ? 'button' : 'radio'}
      accessibilityState={plain ? undefined : { selected: !!selected, disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-14 flex-row items-center gap-3 px-3.5 py-2.5 active:bg-surface-3 ${first ? '' : 'border-t border-border'} ${selected ? 'bg-surface-3' : ''}`}
    >
      {start}
      <View className="flex-1">{children}</View>
      {end}
    </Pressable>
  );
}

