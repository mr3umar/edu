// First: the shared code's settings (API host, storage).
import '../coreSetup';
import '../global.css';
import { Profiler, useEffect } from 'react';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFonts } from 'expo-font';
import { appFaces, appFontFiles, applyAppFonts } from '../lib/appFonts';
import tokens from '@edu-ai/tokens/tokens.json';
import { CompanionProvider } from '../companion/CompanionProvider';
import { CompanionPanel } from '../components/companion/CompanionPanel';
import { MessageDialogHost } from '../components/ui/message-dialog';
import { useAuthState } from '../hooks/useAuthState';
import { useActiveProfileUid } from '@edu-ai/core/api/profiles';
import { applyLayoutDirection, getAppLang } from '../lib/appLanguage';
import { applyAppTheme, keepAppTheme } from '../lib/appTheme';
import { logSinceTouch, logSlowRender, markJs, markTouch, watchJsStalls } from '../lib/jsStalls';
import { useAppScheme } from '../lib/theme';
import { SteadyInsets } from '../lib/steadyInsets';
import { setNavigationBarStyle } from '../lib/navigationBarStyle';
import { useScreenLayout } from '../lib/layout';

applyLayoutDirection();
// The theme chosen (core's, the web's key), before anything paints.
applyAppTheme();
keepAppTheme();
// The fonts' families for the classes (the language's, the Arabic pairing's).
applyAppFonts();
const FONT_FILES = appFontFiles();
const TITLE_FACE = appFaces().title;
// Development only: JavaScript stalls in the Metro log ([perf]).
watchJsStalls();
// Held until the fonts are in, so text doesn't paint in a fallback first.
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // The app's faces (lib/appFonts: by the language and the Arabic pairing,
  // each under its own name; the classes' families set before the first
  // render).
  const [fontsLoaded] = useFonts(FONT_FILES);
  const scheme = useAppScheme();
  const color = tokens.color[scheme];
  // The sheets (an item, a plan, the plan form, the account, the book's
  // index): on a phone Android's own, from the bottom, as tall as what they
  // hold (or the given heights); on a tablet a card the screen draws itself
  // (components/ui/sheet-frame: Android's is as wide as the screen), over the
  // page, fading in.
  const { tablet } = useScreenLayout();
  const sheet = (detents: number[] | 'fitToContents' = 'fitToContents') =>
    tablet
      ? ({ presentation: 'transparentModal', animation: 'fade', headerShown: false, contentStyle: { backgroundColor: 'transparent' } } as const)
      : ({
          presentation: 'formSheet',
          headerShown: false,
          sheetAllowedDetents: detents,
          sheetGrabberVisible: true,
          sheetCornerRadius: tokens.radius.sheet,
          contentStyle: { backgroundColor: color.surface },
        } as const);
  const auth = useAuthState();
  // The navigation's own colours are ours, and so is the window's behind
  // every screen: their default white showed between screens as they slid.
  const navTheme = {
    ...(scheme === 'dark' ? DarkTheme : DefaultTheme),
    dark: scheme === 'dark',
    colors: {
      ...(scheme === 'dark' ? DarkTheme : DefaultTheme).colors,
      background: color.bg,
      card: color.bg,
      text: color.text,
      border: color.border,
      primary: color.text,
    },
  };

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(color.bg);
  }, [color.bg]);
  // Android's navigation bar's buttons in the app's appearance.
  useEffect(() => setNavigationBarStyle(scheme), [scheme]);

  useEffect(() => {
    if (fontsLoaded) void SplashScreen.hideAsync();
  }, [fontsLoaded]);
  if (!fontsLoaded) return null;

  return (
    <ThemeProvider value={navTheme}>
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: color.bg }} onTouchStart={__DEV__ ? markTouch : undefined}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      {/* The native stack: native headers (iOS large titles shrinking to the
          compact bar, the inner-page pattern in docs/design-system.md), swipe
          back, native transitions. */}
      {/* The insets held steady while the reader hides the navigation bar
          (lib/steadyInsets), for the screens and the panel. */}
      <SteadyInsets>
      <MaybeCompanion on={auth === 'signedIn'}>
      <Stack
        screenOptions={{
          headerTintColor: color.text,
          headerStyle: { backgroundColor: color.bg },
          headerShadowVisible: false,
          headerLargeTitle: true,
          headerLargeTitleShadowVisible: false,
          headerTitleStyle: { fontFamily: TITLE_FACE },
          headerLargeTitleStyle: { fontFamily: TITLE_FACE },
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: color.bg },
        }}
      >
        {/* The auth guard: each group exists only in its state, so signing in,
            verifying the email or the session ending moves the user to the
            right place from wherever they are (hooks/useAuthState). */}
        <Stack.Protected guard={auth === 'signedIn'}>
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="subjects/index" />
          <Stack.Screen name="subjects/[key]" />
          <Stack.Screen name="learning" />
          <Stack.Screen name="book/[uid]" options={{ headerShown: false }} />
          <Stack.Screen name="book/sections" options={sheet([0.6, 0.95])} />
          {/* An item, as a native sheet over the page (design-system.md: content
              overlays rise from the bottom). */}
          <Stack.Screen name="item" options={sheet()} />
          {/* A plan, and the new or edit plan form, as the item's sheet; these
              (and the account) as tall as what they hold, no empty space under
              it. */}
          <Stack.Screen name="plan" options={sheet()} />
          {/* The account (from home's avatar), and its pages. */}
          <Stack.Screen name="account" options={sheet()} />
          <Stack.Screen name="balance" options={sheet()} />
          <Stack.Screen name="profile-edit" options={{ headerLargeTitle: false }} />
          <Stack.Screen name="profile-new" options={{ headerLargeTitle: false }} />
          <Stack.Screen name="change-password" options={{ headerLargeTitle: false }} />
          <Stack.Screen name="plan-form" options={sheet()} />
          {/* Practice (docs/practice.md): its start sheet, then the session's
              own screen, full screen, the companion in its corner. */}
          <Stack.Screen name="practices" />
          <Stack.Screen name="practice-start" options={sheet()} />
          <Stack.Screen
            name="practice/[uid]"
            options={tablet ? { presentation: 'transparentModal', animation: 'fade', headerShown: false, contentStyle: { backgroundColor: 'transparent' } } : { headerShown: false }}
          />
        </Stack.Protected>
        <Stack.Protected guard={auth === 'unverified'}>
          <Stack.Screen name="verify-email" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={auth === 'signedOut'}>
          <Stack.Screen name="sign-in" options={{ headerShown: false }} />
          <Stack.Screen name="reset-password" options={{ title: '', headerLargeTitle: false, headerTransparent: true }} />
        </Stack.Protected>
      </Stack>
      </MaybeCompanion>
      </SteadyInsets>
      {/* Blocking dialogs, over everything (the panel too). */}
      <MessageDialogHost />
      {__DEV__ && <ScreenMarks />}
    </GestureHandlerRootView>
    </ThemeProvider>
  );
}

// The companion lives for the signed-in app: its connection opens once
// signed in; its panel is over every screen (always within reach).
// The panel starts over with each profile (the web's, keyed the same).
function MaybeCompanion({ on, children }: { on: boolean; children: React.ReactNode }) {
  const profileUid = useActiveProfileUid();
  return on ? (
    <CompanionProvider>
      <Profiler id="screens" onRender={logSlowRender}>
        {children}
      </Profiler>
      <Profiler id="panel" onRender={logSlowRender}>
        <CompanionPanel key={profileUid ?? 'main'} />
      </Profiler>
    </CompanionProvider>
  ) : (
    <>{children}</>
  );
}

// Development only: each screen gone to named for the stall log (lib/jsStalls).
function ScreenMarks() {
  const pathname = usePathname();
  useEffect(() => {
    markJs(`screen ${pathname}`);
    // Its first frame drawn.
    const frame = requestAnimationFrame(() => logSinceTouch(`screen ${pathname} drawn`));
    return () => cancelAnimationFrame(frame);
  }, [pathname]);
  return null;
}
