import type { ReactNode } from 'react';
import { Alert, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { Text } from '../components/ui/text';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSheetBottom, sheetMaxHeight } from '../lib/sheet';
import { SheetFrame } from '../components/ui/sheet-frame';
import { signOut } from '@edu-ai/core/api/auth';
import { useProfiles } from '@edu-ai/core/api/profiles';
import { useCurrentUser } from '@edu-ai/core/hooks/useCurrentUser';
import { APP_THEMES, useAppThemeChoice } from '@edu-ai/core/lib/appThemeChoice';
import { PROFILE_WORDS } from '@edu-ai/core/lib/profileWords';
import { TASHKEEL_WORDS, setHideTashkeel, useHideTashkeel } from '@edu-ai/core/lib/tashkeel';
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
import { useAppScheme, useThemeColors } from '../lib/theme';
import { APP_STYLE_CHOICES, type AppStyleChoice } from '@edu-ai/core/lib/appStyleChoice';
import type { AppLang } from '@edu-ai/core/lang';
import { useAppStylePicked, useSetAppStyle } from '../lib/appStyle';
import { WelcomeScene } from '../components/sailor/WelcomeScene';
import { useRowPress } from '../components/ui/row-press';
import { textDirStyle } from '../lib/textDir';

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
  const sheetEnd = useSheetBottom(tablet);   // (above the collapsed deck)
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
    // (a `medium` sheet on a phone (lib/sheet): it fills the sheet's height, scrolling inside it; a tablet's card as
    // tall as its content)
    <SheetFrame tall={!tablet}>
    {/* (nested: Android's sheet lets the list scroll back up before a drag down closes it; without it, a drag down on the
        list stood still mid-way closed the sheet. Its crash with one height ("Invalid state 4 for detentCount 1") is
        fixed in react-native-screens by our patch (patches/, 2026-11-30). Tried and rejected: the app drawing this sheet
        (2026-11-30, the user: the native one is better); overScrollMode="never" to close from 60% — no better.) */}
    <ScrollView nestedScrollEnabled className={tablet ? 'bg-surface' : 'flex-1 bg-surface'} style={tablet ? { maxHeight: sheetMaxHeight(tablet, windowHeight) } : undefined} contentContainerClassName="gap-5 px-5 pt-7" contentContainerStyle={{ paddingBottom: sheetEnd }}>
      {/* The active profile. */}
      <View className="flex-row items-center gap-3.5">
        <Avatar entry={active} size={56} />
        <View className="flex-1 gap-1">
          <Text numberOfLines={1} className="font-body-semibold text-[19px] text-text" style={textDirStyle(textDirection(user?.name ?? ''))}>
            {user?.name || user?.email || (isMain ? t.mainAccount : t.unnamed)}
          </Text>
          {isMain && !!user?.email && (
            <View className="flex-row flex-wrap items-center gap-2">
              <Text className="font-body text-[13px] text-text-muted" style={{ writingDirection: 'ltr' }}>
                {user.email}
              </Text>
              <View className={`rounded-full px-2 py-0.5 ${account?.emailVerified ? 'bg-live-tint' : 'bg-surface-2'}`}>
                <Text className={`font-body-medium text-11 ${account?.emailVerified ? 'text-live-ink' : 'text-text-muted'}`}>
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

      {/* The look (core's appStyleChoice, per profile; docs/kids-theme.md): the standard one or the kids' «البحّار»,
          right after the appearance, each a card with a small preview (in the theme shown now). */}
      <Section title={t.style} plain>
        <StyleChoice lang={lang} />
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
      <TashkeelRow />
    </Section>
  );
}

// Hide Arabic's marks in the conversation list and history (core lib/tashkeel; the user, 2026-11-30, the web's): a
// switch under the font.
function TashkeelRow() {
  const words = TASHKEEL_WORDS[getAppLang()];
  const on = useHideTashkeel();
  return (
    <Row onPress={() => setHideTashkeel(!on)} end={
      <View accessibilityRole="switch" accessibilityState={{ checked: on }} className={`h-6.5 w-11 justify-center rounded-full px-[3px] ${on ? 'items-end bg-primary' : 'items-start bg-border-strong'}`}>
        <View className="size-5 rounded-full bg-surface" />
      </View>
    }>
      <View className="gap-px py-1">
        <Text className="font-body-medium text-[15px] text-text">{words.title}</Text>
        <Text className="font-body text-xs text-text-muted">{words.line}</Text>
      </View>
    </Row>
  );
}

function Section({ title, children, plain = false }: { title: string; children: ReactNode; plain?: boolean }) {
  return (
    <View className="gap-2">
      <Text accessibilityRole="header" className="px-1 font-title-medium text-[13px] text-text-muted">
        {title}
      </Text>
      {plain ? children : <View className="overflow-hidden rounded-xl bg-surface-2">{children}</View>}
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
  // (the platform's press for a row: on its surface-2 card, a step up)
  const press = useRowPress('surface-3');
  return (
    <Pressable
      accessibilityRole={plain ? 'button' : 'radio'}
      accessibilityState={plain ? undefined : { selected: !!selected, disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      android_ripple={press.android_ripple}
      className={`min-h-14 flex-row items-center gap-3 px-3.5 py-2.5 ${press.className} ${first ? '' : 'border-t border-border'} ${selected ? 'bg-surface-3' : ''}`}
      style={press.style}
    >
      {start}
      <View className="flex-1">{children}</View>
      {end}
    </Pressable>
  );
}


// The look: the standard one, the kids' theme «البحّار» or its painted «البحّار ٢», each a card with a small preview of it (in the theme shown
// now); the chosen one checked, on a tint (never a ring: CLAUDE.md). The web's StyleChoice.
function StyleChoice({ lang }: { lang: AppLang }) {
  const t = PROFILE_WORDS[lang];
  const style = useAppStylePicked(), choose = useSetAppStyle();
  const dark = useAppScheme() === 'dark';
  const colors = useThemeColors();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t.style} className="flex-row gap-3">
      {APP_STYLE_CHOICES.map(value => {
        const on = value === style;
        return (
          <Pressable key={value} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => choose(value)}
            className={`flex-1 overflow-hidden rounded-[16px] active:scale-[0.98] ${on ? 'bg-surface-3' : 'bg-surface-2'}`}>
            {/* (the Sailor preview as wide as its card: it measures itself; a fixed 160 stopped short on wider phones) */}
            <View className="h-26 overflow-hidden">{value === 'standard' ? <StandardPreview dark={dark} /> : <WelcomeScene still painted={value === 'sailorV2'} style={{ marginTop: -14 }} />}</View>
            {on && (
              <View className="absolute start-2 top-2 size-6.5 items-center justify-center rounded-full bg-primary">
                <CheckIcon color={colors['primary-foreground']} size={16} />
              </View>
            )}
            <Text className={`px-3 py-2.5 text-[15px] text-text ${on ? 'font-body-semibold' : 'font-body'}`}>{t.styles[value as AppStyleChoice]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// The standard look in small: a title, a card and two tiles, in its own colours.
function StandardPreview({ dark }: { dark: boolean }) {
  const [bg, card, ink, line] = dark ? ['#0F1012', '#1A1B1F', '#ECEDF0', '#2A2C31'] : ['#F3F4F8', '#FFFFFF', '#12141C', '#E3E5EC'];
  return (
    <View className="h-full gap-1.5 p-2.5" style={{ backgroundColor: bg }}>
      <View className="h-2 w-[45%] rounded-full" style={{ backgroundColor: ink }} />
      <View className="gap-1.5 rounded-[10px] p-2" style={{ backgroundColor: card }}>
        <View className="h-1.5 w-[60%] rounded-full" style={{ backgroundColor: line }} />
        <View className="h-1.5 w-[85%] rounded-full" style={{ backgroundColor: line }} />
      </View>
      <View className="flex-row gap-1.5"><View className="h-7 flex-1 rounded-[10px]" style={{ backgroundColor: card }} /><View className="h-7 flex-1 rounded-[10px]" style={{ backgroundColor: card }} /></View>
    </View>
  );
}
