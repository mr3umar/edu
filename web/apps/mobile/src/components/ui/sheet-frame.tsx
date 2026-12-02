import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Platform, Pressable, View } from 'react-native';
import Animated, { FadeInDown, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { router, useNavigation, usePreventRemove } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import tokens from '@edu-ai/tokens/tokens.json';
import type { AppLang } from '@edu-ai/core/lang';
import { askDiscard } from '@edu-ai/core/lib/discard';
import { swipeCloses, swipeOffset } from '@edu-ai/core/lib/swipeToClose';
import { getAppLang } from '../../lib/appLanguage';
import { SIDE_COLUMN, SIDE_GAP, useScreenLayout } from '../../lib/layout';
import { useCompanionPick } from '../../companion/CompanionProvider';
import { motion } from '../../lib/motion';
import { CARD_MAX_SHARE } from '../../lib/sheet';
import { useDeckRoom } from '../../lib/deck';
import { showMessage } from './message-dialog';

const COPY = { ar: { close: 'إغلاق' }, en: { close: 'Close' } } as const;

// A sheet's screen (an item, a plan, the plan form, the account, the book's
// index): on a phone, the platform's own sheet from the bottom (app/_layout.tsx's
// formSheet); on a tablet, whose sheet Android draws as wide as the screen
// (react-native-screens has no width for it), a card of its own, at most
// CARD_WIDTH wide and CARD_MAX_SHARE of the screen tall, centred over the
// page dimmed by the scrim (a transparent modal); a tap outside or Back
// closes it. It rises a little as it comes. `tall`: always that tall (a
// screen whose list fills it). Centred in the room the companion's panel
// leaves (it's over every screen, overlays too): beside its side column, or
// above its bar in the reader.
//
// `form` (the plan wizard, the plan form, practice's start): with changes (core's `dirty`), leaving asks first (core's
// lib/discard; the user, 2026-11-30): a swipe, the scrim, Back, ✕. On an Android phone it's drawn here, a sheet from the
// bottom over the scrim (a transparent modal, app/_layout's formSheet), as Android's own native one can't be held: it
// closed itself on a swipe, a tap above or Back before the question could be asked (react-native-screens 4.30; tried and
// rejected 2026-11-30: usePreventRemove on it, gestureEnabled: false, BackHandler). Later option, not taken (the user,
// 2026-11-30): patch react-native-screens' Android sheet to hold while `dirty` (not hideable; the scrim and Back sent to JS
// to ask) and go back to the native sheet, as the `medium` ones did (docs/overlays.md, Form sheets).
export const FORM_SHEET_DRAWN = Platform.OS === 'android';
// The drawn sheet's drag, for a screen's head to take in whole (`SheetHead`); none elsewhere.
// (Tried and dropped, 2026-11-30: plain text in the body dragging it too, while its scroll part was at its top — much
// machinery for little room, and only some text took it; the head alone for now, to be decided later: the user.)
const SheetHeadDrag = createContext<ReturnType<typeof Gesture.Pan> | null>(null);
export function SheetHead({ children }: { children: ReactElement }) {
  const gesture = useContext(SheetHeadDrag);
  return gesture ? <GestureDetector gesture={gesture}>{children}</GestureDetector> : children;
}

const FORM_SHARE = 0.95;
const CARD_WIDTH = 560;

export function SheetFrame({ children, tall = false, form }: { children: ReactNode; tall?: boolean; form?: { dirty: boolean; lang: AppLang } }) {
  const { tablet, width, height } = useScreenLayout();
  const insets = useSafeAreaInsets();
  const side = useCompanionPick(c => c.panel.side);
  const barRoom = Math.max(useCompanionPick(c => (c.panel.docked && !c.panel.side && !c.panel.collapsed ? c.panelHeight : 0)), useDeckRoom());   // (or the collapsed deck's)
  const drawn = !!form && FORM_SHEET_DRAWN && !tablet;
  // Leaving with changes asks first; discarded, the drawn sheet slides away, then it goes.
  const navigation = useNavigation();
  const exit = useRef<((done: () => void) => void) | undefined>(undefined);
  // (only a form's changes hold it; any other sheet (the account, an item) goes at once)
  const dirty = !!form?.dirty;
  const lang = form?.lang ?? getAppLang();
  // (Discarded: the hold is lifted first, then the leaving is sent again once that's rendered — sent at once, it was
  // held again and asked again, 2026-11-30.)
  const [leaving, setLeaving] = useState<{ action: Parameters<typeof navigation.dispatch>[0] }>();
  useEffect(() => {
    if (leaving) navigation.dispatch(leaving.action);
  }, [leaving, navigation]);
  usePreventRemove(dirty && !leaving, ({ data }) => {
    const go = () => setLeaving({ action: data.action });
    void askDiscard(showMessage, lang).then(discard => {
      if (!discard) return;
      if (exit.current) exit.current(go); else go();
    });
  });
  if (drawn) return <DrawnFormSheet tall={tall} exit={exit} dirty={!!form?.dirty}>{children}</DrawnFormSheet>;
  if (!tablet) return <>{children}</>;
  const endRoom = side ? SIDE_COLUMN + SIDE_GAP * 2 : 0;
  const room = height - insets.top - Math.max(insets.bottom, barRoom) - 32;
  return (
    <View className="flex-1 items-center justify-center" style={{ paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, barRoom), paddingEnd: endRoom }}>
      <Pressable accessibilityRole="button" accessibilityLabel={COPY[getAppLang()].close} onPress={() => router.back()} className="absolute inset-0 bg-scrim" />
      <Animated.View
        entering={FadeInDown.duration(motion.emphasized).easing(motion.enter)}
        className="overflow-hidden bg-surface"
        style={{
          width: Math.min(CARD_WIDTH, width - endRoom - 64),
          maxHeight: Math.min(CARD_MAX_SHARE * height, room),
          height: tall ? Math.min(CARD_MAX_SHARE * height, room) : undefined,
          borderRadius: tokens.radius.sheet,
          boxShadow: '0 16px 40px -12px rgba(18,20,28,0.35)',
        }}
      >
        {children}
      </Animated.View>
    </View>
  );
}

// An Android phone's form sheet (see SheetFrame's `form`): from the bottom, its top corners the sheet radius, a grabber;
// up from below as it comes; dragged down by its top (core's lib/swipeToClose: past a quarter or flicked, it closes;
// else it settles back), the scrim tapped, or Back: untouched it slides away and goes; with changes it stays and asks.
function DrawnFormSheet({ children, tall, dirty, exit }: { children: ReactNode; tall: boolean; dirty: boolean; exit: React.MutableRefObject<((done: () => void) => void) | undefined> }) {
  const { height } = useScreenLayout();
  const room = Math.round(height * FORM_SHARE);
  const sheetHeight = useSharedValue(room);
  const drag = useSharedValue(room);   // (how far down it's moved: its whole height before it rises)
  useEffect(() => {
    drag.value = withTiming(0, { duration: motion.emphasized, easing: motion.enter });
  }, [drag]);
  const slideAway = useCallback((done: () => void) => {
    drag.value = withTiming(sheetHeight.value, { duration: 200, easing: motion.exit }, finished => {
      if (finished) runOnJS(done)();
    });
  }, [drag, sheetHeight]);
  useEffect(() => {
    exit.current = slideAway;
    return () => { exit.current = undefined; };
  }, [exit, slideAway]);
  // A close asked for here: untouched, it slides away and goes (nothing held); with changes, back in place and Back's
  // way (held by SheetFrame, which asks).
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const requestClose = useCallback(() => {
    if (dirtyRef.current) {
      drag.value = withTiming(0, { duration: motion.standard, easing: motion.enter });
      if (router.canGoBack()) router.back();
    } else slideAway(() => router.canGoBack() && router.back());
  }, [drag, slideAway]);
  // (Dragged down from its head, not only the 24 strip, which was hard to hit (the user, 2026-11-30; not the whole sheet:
  // a form's own small drags would close it or ask): its top 72, and the whole of a head that hands itself in
  // (SheetHeadDrag: the wizards' — its step line and bar reached below 72, and that part didn't drag). Over the head, not
  // on top of it: a tap still reaches its Back and ×; a drag up fails.)
  const pan = useCallback((top72: boolean) => (top72 ? Gesture.Pan().hitSlop({ top: 0, height: 72 }) : Gesture.Pan())
    .activeOffsetY(6)
    .failOffsetY(-6)
    .failOffsetX([-20, 20])
    .onUpdate(e => {
      'worklet';
      drag.value = swipeOffset(e.translationY);
    })
    .onEnd(e => {
      'worklet';
      if (swipeCloses(e.translationY, sheetHeight.value, e.velocityY / 1000)) runOnJS(requestClose)();
      else drag.value = withTiming(0, { duration: motion.standard, easing: motion.enter });
    }), [drag, sheetHeight, requestClose]);
  const swipe = useMemo(() => pan(true), [pan]);
  const headSwipe = useMemo(() => pan(false), [pan]);
  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: drag.value }] }));
  const scrimStyle = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, drag.value / Math.max(1, sheetHeight.value)) }));
  return (
    <View className="flex-1 justify-end">
      <Animated.View className="absolute inset-0 bg-scrim" style={scrimStyle}>
        <Pressable accessibilityRole="button" accessibilityLabel={COPY[getAppLang()].close} onPress={requestClose} className="flex-1" />
      </Animated.View>
      <GestureDetector gesture={swipe}>
      <Animated.View
        onLayout={e => { sheetHeight.value = e.nativeEvent.layout.height; }}
        className="overflow-hidden bg-surface"
        style={[{ height: tall ? room : undefined, maxHeight: room, borderTopLeftRadius: tokens.radius.sheet, borderTopRightRadius: tokens.radius.sheet }, sheetStyle]}
      >
        <SheetHeadDrag.Provider value={headSwipe}>{children}</SheetHeadDrag.Provider>
        {/* Its grabber over the top (drawn only; the drag is the sheet's own, above). */}
        <View pointerEvents="none" className="absolute inset-x-0 top-0 h-6 items-center pt-2">
          <View className="h-1 w-9 rounded-full bg-border-strong" />
        </View>
      </Animated.View>
      </GestureDetector>
    </View>
  );
}
