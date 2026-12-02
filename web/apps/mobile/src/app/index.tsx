import { useAppStylePicked } from '../lib/appStyle';
import { SAILOR_V2_ARCHIVE } from '../lib/sailorV2Archive';
import { N_HOME_HEIGHT } from '@edu-ai/core/lib/sailorNScene';
import { GemIcon } from '../components/learning/GemIcon';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Animated, { runOnJS, useAnimatedReaction, useAnimatedRef, useAnimatedScrollHandler, scrollTo, useAnimatedStyle, useDerivedValue, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { HomeHero } from '../components/home/HomeHero';
import { router } from 'expo-router';
import { useHomeWords } from '@edu-ai/core/lib/homeWords';
import { useSailor } from '../lib/appStyle';
import { WelcomeScene } from '../components/sailor/WelcomeScene';
import { SailorIcon } from '../components/sailor/SailorIcon';
import { useSailorRing } from '../lib/sailor';
import { planNatures, planSeas } from '@edu-ai/core/lib/sailorPlanLayers';
import { useCompanionPick } from '../companion/CompanionProvider';
import { fadeUp, takeHomeEntrance } from '../lib/entrance';
import { Pressable, RefreshControl, ScrollView, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { PULL, PULL_RELOAD_NATIVE, PULL_RESIST, PULL_ROOM, PullReloadSpinner } from '../components/ui/pull-reload';
import { Text } from '../components/ui/text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLearningProgress, useMyBooks, useTargets } from '@edu-ai/core/api/learning';
import { UploadStatus } from '../components/home/UploadStatus';
import { useBookUpload } from '@edu-ai/core/hooks/useLibraryActions';
import { LIBRARY_WORDS } from '@edu-ai/core/lib/libraryWords';
import { pickPdf } from '../lib/documents';
import { useProfiles } from '@edu-ai/core/api/profiles';
import { Avatar } from '../components/ProfileAvatar';
import { COMPACT_HEADER, CompactHeader, type HomeSection } from '../components/home/CompactHeader';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { useCurrentUser } from '@edu-ai/core/hooks/useCurrentUser';
import { BookCard } from '../components/home/BookCard';
import { CompanionBanner } from '../components/home/CompanionBanner';
import { HOME_COMPANION_BANNER } from '@edu-ai/core/lib/homeBlocks';
import { PlanCard, PlanRow } from '../components/home/PlanCard';
import { SubjectCard } from '../components/learning/SubjectCard';
import { userSubjects } from '@edu-ai/core/lib/learningWords';
import { useSubjects } from '@edu-ai/core/api/subjects';
import { PlanCreateCards, PlanCreateList } from '../components/home/PlanCreate';
import { PlusIcon } from '../components/companion/icons';
import { openPlanWizard } from '../lib/openedPlan';
import { PLAN_WORDS } from '@edu-ai/core/lib/planWords';
import { LearningDays } from '../components/home/LearningDays';
import { Loaded, Skeleton } from '../components/ui/loaded';
import { Notice } from '../components/ui/notice';
import { SectionHeader } from '../components/ui/section-header';
import { getAppLang } from '../lib/appLanguage';
import { useAppScheme, useThemeColors } from '../lib/theme';
import { showMessage } from '../components/ui/message-dialog';
import { rows, useScreenLayout } from '../lib/layout';

// Home's words: core's (the web's home too); the phone's own only here.
const REBUILD = {
  ar: 'أعد بناء التطبيق لإضافة الكتب (حزمة جديدة).',
  en: 'Rebuild the app to add books (a new package).',
} as const;

// Home (docs/design-system.md, Layout; docs/mobile.md, Home), five blocks
// (the user's call, 2026-10-30, the web's too): greeting, the companion's
// banner and this week, my plans, my library, my practice (only a session to
// carry on, else the row to every session), the subjects (at the end, with
// See all), from the shared learning API;
// the journey and the subjects are the learning page's. Each section loads
// on its own, without flicker; pull down to load everything again. On a
// tablet (TabletHome), in a centred column, its cards side by side: this
// week beside the banner, the plans three across, the library four across.
// Home's resting scroll on Android, past the pull's band (components/ui/pull-reload).
// The slim header off, every look (the user, 2026-11-30, the web's: home is short now); kept in code.
const SHOW_SLIM_HEADER = false;
const REST_OFFSET = PULL_ROOM ? { x: 0, y: PULL_ROOM } : undefined;

// The knowledge map section is hidden on home in all looks (the user, 2026-11-30, the web's); kept in code.
const SHOW_MAP = false;

export default function Home() {
  const lang = getAppLang();
  const t = useHomeWords(lang);   // (in the learner's gender in Arabic: core's lib/gender)
  const sailor = useSailor(), sailorRing = useSailorRing();
  const { width, height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors(), dark = useAppScheme() === 'dark';
  // Sailor 2 by day with the N hero: the scene as tall as look H's hero (core N_HOME_HEIGHT), the weekly card up with it.
  const picked = useAppStylePicked();
  const nHero = sailor && picked === 'sailorV2' && !dark && SAILOR_V2_ARCHIVE.hero === 'n';
  const nCards = sailor && picked === 'sailorV2' && SAILOR_V2_ARCHIVE.cards === 'n';   // Sailor 2's N plan cards (narrower row)
  const layout = useScreenLayout();
  const { tablet, gap } = layout;
  // A tablet's library grid: four across the column.
  const bookWidth = Math.floor((layout.column - (sailor ? gap : 20) * 3) / 4);
  // On a phone a grid, three across, every look (the user, 2026-11-30, the web's; one row to swipe before).
  const sailorBookWidth = Math.floor((layout.column - 14 * 2) / 3);

  // The account refetched on arrival (a fresh name, profiles); the greeting
  // is the active profile's.
  useCurrentUser();
  const { active } = useProfiles();
  const name = active?.user?.name;

  // Its tiles fade up one after another on the session's first view only.
  const [entrance] = useState(takeHomeEntrance);
  const progress = useLearningProgress();
  const targets = useTargets();
  // The journey (the last weeks), for its tile.
  // Loaded again quietly while one is still being processed (core's, the web's).
  const books = useMyBooks(true, { whileProcessing: true });

  // Pull to refresh: the native spinner until all three are back.
  const [pulled, setPulled] = useState(false);
  const anyLoading = progress.loading || targets.loading || books.loading;
  useEffect(() => {
    if (pulled && !anyLoading) setPulled(false);
  }, [pulled, anyLoading]);
  // Adding a book (a PDF from the device): core's, the web's (removing one
  // is on its page).
  const lib = LIBRARY_WORDS[lang];
  const upload = useBookUpload({ lang, onChanged: books.refresh });
  const addBook = async () => {
    const picked = await pickPdf();
    if (picked === 'unavailable') return void showMessage({ tone: 'info', title: lib.addBook, description: REBUILD[lang] });
    if (!picked) return;
    try {
      upload.upload(await (await fetch(picked.uri)).blob(), picked.name);
    } catch (err) {
      void showMessage({ tone: 'danger', title: lib.uploadError, description: errorMessage(err, lang) });
    }
  };


  const refresh = () => {
    setPulled(true);
    progress.reload();
    targets.reload();
    books.reload();
  };

  // The avatar opens the account (its profiles, appearance, sign out).
  const openAccount = () => router.push('/account');

  // Scrolled past the greeting, the slim header slides in (HomeV2Scrolled),
  // its pills on the section in view (plans, library), a tap scrolling to it.
  const scroll = useAnimatedRef<Animated.ScrollView>();
  const scrollY = useSharedValue(0);
  // Pull to reload (components/ui/pull-reload): iOS its native control; Android the band of room above the page
  // (PULL_ROOM) it rests scrolled past. The page's scroll is kept less that band: 0 at rest, negative when pulled, as
  // iOS's bounce. Let go (or a fling settled) inside the band, it glides back to rest; let go past PULL, it reloads.
  // Only a pull opens the band: a fast scroll arriving at the top stops at the rest with a stretch as Android's own,
  // every look (the user, 2026-11-28, again 2026-11-30).
  // Tried and rejected (the user's checks on Android, 2026-11-28 → 30; don't retry without asking):
  // - overScrollMode="never" at the band's end: no help with the weekly card's bounce.
  // - stretching from the weekly card's top (not the page's): the sea's flash stayed.
  // - sticky / slim header off or changed: not the cause of the flash near the top.
  // - holding a fling at rest by snapping from its momentum's start: looped, the page hung.
  // - a separate pan gesture with no band: offered, not taken (no scroll-then-pull in one swipe, two stretches at the top).
  // Open: a fling's stretch at the top is ours, not Android's native one; the flash near the top after a fling (deferred).
  const dragging = useSharedValue(false);
  // (Whether the learner has touched the page yet: until then it's kept at its rest as it loads, restPastRoom below.)
  const touched = useSharedValue(false);
  const edge = useSharedValue(0);
  const lastY = useSharedValue({ y: PULL_ROOM, t: 0 });
  // (A finger's drag is the scroll's own begin / end (on the UI thread). The touch's start (from the JS thread) only
  // stands for the moment before a pull's drag is known, and never once a fling runs: it came late, after the finger had
  // lifted, and held "dragging" on for good — a fast swipe's fling then ran into the band and stayed there, the ring full
  // (seen in the user's logs, 2026-11-30). A pull's glide back to rest is its own state, cleared at the rest.)
  const touchAt = useSharedValue(0);
  const momentum = useSharedValue(false);
  const gliding = useSharedValue(false);
  const pulling = useSharedValue(false);
  // (the pull's own travel, for the spinner: 0 for a fling's bounce)
  const pullY = useSharedValue(0);
  // (The pull's resistance: the scroll goes into the band by the finger's travel; the page is held back by the rest, so it
  // moves PULL_RESIST of it.)
  // (A fling's frame inside the band, before its snap back lands (a frame later): the page moved up by as much, so it's
  // drawn at its rest — it had shown a frame lower, the sea behind the weekly card; the user's log, 2026-11-30.)
  const slipped = useSharedValue(0);
  const edgeStretch = useAnimatedStyle(() => ({ transformOrigin: 'top', transform: [{ translateY: PULL_ROOM ? Math.min(0, scrollY.value) * (1 - PULL_RESIST) + slipped.value : 0 }, { scaleY: 1 + edge.value }] }));
  const onScroll = useAnimatedScrollHandler({
    onScroll: event => {
      const now = Date.now();
      const y = event.contentOffset.y;
      // (a finger on the page: its drag, or the moment before a pull's drag is known — never once a fling runs)
      const finger = dragging.value || (!momentum.value && now - touchAt.value < 150);
      if (gliding.value && y >= PULL_ROOM - 0.5) {
        gliding.value = false;
        pulling.value = false;
      }
      // A fling arriving at the top stops there with the stretch, every look (the user, 2026-11-30: as the standard look):
      // held at the rest for as long as it runs (one snap wasn't enough: the fling carried on past it).
      const arriving = lastY.value.y > PULL_ROOM + 0.5;
      if (PULL_ROOM && !finger && !gliding.value && (arriving || momentum.value)) {
        const speed = now - lastY.value.t < 80 ? (lastY.value.y - y) / Math.max(1, now - lastY.value.t) : 0;   // px per ms, upward
        if (arriving && speed > 0.3 && y - speed * 16 <= PULL_ROOM && edge.value === 0) {
          edge.value = withSequence(withTiming(Math.min(0.05, speed * 0.012), { duration: 40 }), withTiming(0, { duration: 380 }));
        }
        if (y < PULL_ROOM) {
          slipped.value = y - PULL_ROOM;
          scrollTo(scroll, 0, PULL_ROOM, false);
          // (an instant scroll reports no scroll of its own: the page is at rest)
          lastY.value = { y: PULL_ROOM, t: now };
          scrollY.value = 0;
          pullY.value = 0;
          return;
        }
      }
      slipped.value = 0;
      lastY.value = { y, t: now };
      // (the band open to a pull and its glide back; anything left in it is brought back to rest: onEndDrag, onMomentumEnd)
      scrollY.value = Math.max(finger || gliding.value || (!arriving && !momentum.value) ? -PULL_ROOM : 0, y - PULL_ROOM);
      // The spinner (and the reload) only for a pull: a finger in the band, or its glide back.
      pullY.value = finger || pulling.value ? scrollY.value : 0;
    },
    onMomentumBegin: () => { momentum.value = true; },
    onMomentumEnd: event => {
      momentum.value = false;
      // (a fling that ended in the band — one that took over a pull's glide back — glides back)
      if (PULL_ROOM && !dragging.value && event.contentOffset.y < PULL_ROOM - 0.5) {
        gliding.value = true;
        scrollTo(scroll, 0, PULL_ROOM, true);
      }
    },
    onBeginDrag: () => { dragging.value = true; momentum.value = false; touched.value = true; },
    onEndDrag: event => {
      dragging.value = false;
      if (PULL_ROOM && event.contentOffset.y < PULL_ROOM) {
        if ((PULL_ROOM - event.contentOffset.y) * PULL_RESIST > PULL) runOnJS(refresh)();
        gliding.value = true;   // (gliding back to rest)
        pulling.value = true;   // (its spinner shown on the way)
        scrollTo(scroll, 0, PULL_ROOM, true);
      }
    },

  });
  // Rest past the band (Android): each time the page's content grows (it loads in parts, and while it's shorter than the
  // band and the screen Android holds it at the top), until the learner first touches it — never over their scrolling.
  const restPastRoom = () => {
    if (!PULL_ROOM || touched.value) return;
    scroll.current?.scrollTo({ y: PULL_ROOM, animated: false });
  };
  // Pulled past the top, in every look (the user, 2026-11-28): the cards move down (the scroll itself), the hero
  // (Sailor's scene, H's hero) stays at the top growing a little, the greeting stays put.
  // (Each reads the scroll itself in its own style, never a derived value: that came a frame late, the hero first moving
  // with the cards and back, 2026-11-28.)
  const pullResist = PULL_ROOM ? PULL_RESIST : 1;
  const [sectionY, setSectionY] = useState<Partial<Record<HomeSection, number>>>({});
  const [compact, setCompact] = useState(false);
  // No pill until its section is reached: the header comes in on the week card, before خططي (the user, 2026-11-25).
  const [current, setCurrent] = useState<HomeSection>();
  const headerBottom = insets.top + COMPACT_HEADER;
  // The greeting stays pinned: the slim header comes in as the week card reaches it, before the card passes over it
  // (the user, 2026-11-25). Everything in the page's own measure (the greeting doesn't move on the screen).
  // The greeting's foot is the total's, not the block's: the block is stretched down to the hero's edge, so measuring
  // that brought the header in almost at once (the user, 2026-11-25).
  const [greetingTop, setGreetingTop] = useState<number>();
  const [greetingFoot, setGreetingFoot] = useState<number>();
  const [weekTop, setWeekTop] = useState<number>();
  const greetingEnd = greetingTop !== undefined && greetingFoot !== undefined ? greetingTop + greetingFoot : undefined;
  // On the phone it waits for the later of the two (the user, 2026-11-25, twice: it still came in too soon): the card
  // reaching the greeting's foot, and the card reaching the slim header's own foot — so the header only comes in as the
  // card is about to slide under it. (The web comes in on the greeting's foot alone: HomeView.)
  const pinEnd = weekTop === undefined ? Infinity
    : Math.max(greetingEnd !== undefined ? weekTop - greetingEnd - 8 : 0, weekTop - headerBottom - 8);
  useEffect(() => {
    if (__DEV__) console.log(`[home] slim header at ${pinEnd === Infinity ? '—' : Math.round(pinEnd)}px of scroll (greeting's foot ${greetingEnd ?? '—'}, week card ${weekTop ?? '—'}, bar ${headerBottom})`);
  }, [pinEnd, greetingEnd, weekTop, headerBottom]);
  useAnimatedReaction(
    () => scrollY.value > pinEnd,
    (now, before) => {
      if (now !== before) runOnJS(setCompact)(now);
    },
    [pinEnd],
  );
  const shown = useSharedValue(1);
  useEffect(() => {
    shown.value = withTiming(compact ? 0 : 1, { duration: 200 });
  }, [compact, shown]);
  // Pulled down, it stays put too (the user, 2026-11-28: only the hero and what's below move): less by how far the page
  // moved (iOS: its bounce; Android under Sailor: the pull).
  const heroBehind = useAnimatedStyle(() => ({ transform: [{ translateY: -Math.max(0, scrollY.value) }] }));
  const greetingBehind = useAnimatedStyle(() => ({ opacity: shown.value }));
  const statusStrip = useAnimatedStyle(() => ({ opacity: 1 - shown.value }));
  const pinned = useAnimatedStyle(() => ({ opacity: shown.value, transform: [{ translateY: Math.max(0, scrollY.value) - Math.max(0, -scrollY.value) * pullResist }] }));
  const libraryY = sectionY.library;
  const mapY = sectionY.map;
  const plansY = sectionY.plans;
  useAnimatedReaction(
    (): HomeSection | undefined => {
      const at = scrollY.value + headerBottom + 24;
      if (mapY !== undefined && at >= mapY) return 'map';
      if (plansY !== undefined && at >= plansY) return 'plans';
      if (libraryY !== undefined && at >= libraryY) return 'library';
      return undefined;
    },
    (now, before) => {
      if (now !== before) runOnJS(setCurrent)(now);
    },
    [plansY, libraryY, mapY, headerBottom],
  );


  const toSection = (key: HomeSection) => {
    const y = sectionY[key];
    if (y !== undefined) scroll.current?.scrollTo({ y: PULL_ROOM + Math.max(0, y - headerBottom + 4), animated: true });
  };
  const placed = (key: HomeSection) => (event: LayoutChangeEvent) => {
    const y = event.nativeEvent.layout.y;
    setSectionY(current => (current[key] === y ? current : { ...current, [key]: y }));
  };

  const learnedByBook = new Map((progress.data?.resources ?? []).map(r => [r.resourceUid, r.learned]));
  const continueAt = progress.data?.continue;
  const continueBook = continueAt && books.data?.find(book => book.uid === continueAt.resourceUid);
  const continuePage = continueAt && (continueBook?.pages?.[continueAt.pageIndex]?.index ?? continueAt.pageIndex + 1);
  // What the sections are given, kept the same while it is (they're
  // memoised: each renders again only for its own change).
  const continueTitle = continueBook?.title || continueAt?.resourceTitle;
  const bannerContinue = useMemo(
    () => continueAt && { title: continueTitle ?? '', page: String(continuePage), bookUid: continueAt.resourceUid, position: continueAt.pageIndex },
    [continueAt, continueTitle, continuePage],
  );
  const weekStart = progress.data?.week.start;
  const openWeek = useCallback(() => weekStart && router.push({ pathname: '/learning', params: { period: weekStart } }), [weekStart]);
  const retry = (load: { reload: () => void }) => ({ label: t.retry, onPress: load.reload });
  const p = PLAN_WORDS[lang];
  // Every subject of the learner (core's userSubjects), learned in or not.
  const listedSubjects = useSubjects();
  const subjects = useMemo(() => userSubjects(listedSubjects, progress.data?.subjects), [listedSubjects, progress.data?.subjects]);
  // Each with its books (core joins them from the library).
  const plans = targets.data;
  const sailorSeas = useMemo(() => planSeas((plans ?? []).map(target => target.uid)), [plans]);
  const sailorNatures = useMemo(() => planNatures((plans ?? []).map(target => target.uid)), [plans]);

  // The greeting, the total and the profile picture: drawn behind the page, fixed to the screen (`front` false: what's
  // seen), and in the page where they always were, invisible (`front`: their place, their measures and the profile
  // picture's taps) — 2026-11-28: held in place by a transform, they moved with a pull's first frame and back.
  const greetingRow = (front: boolean) => (
  <View className="flex-row items-start justify-between px-1 pb-2"
    style={{ minHeight: sailor ? Math.max(64, (nHero ? N_HOME_HEIGHT : Math.min(width * 300 / 362, 323)) - 86 - insets.top - (tablet ? 28 : 12) - gap) : H_HERO - 86 - (tablet ? 28 : 12) - gap, paddingTop: 8 }}>
    {/* (its foot — the name's — is where the slim header takes over) */}
    <View className="shrink" onLayout={front ? event => setGreetingFoot(event.nativeEvent.layout.y + event.nativeEvent.layout.height) : undefined}>
      {/* (One greeting at every hour, both looks: the scene follows light / dark, not the clock.) */}
      <Text className="font-body text-[15px] text-text-muted">{t.welcome}</Text>
      <Text numberOfLines={1} className="font-title text-[28px] text-text">
        {name || t.welcome}
      </Text>
      {/* (No total of what's learned under the name any more: the user, 2026-11-29, every look; the web's.) */}
    </View>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.profile}
      onPress={openAccount}
      className="rounded-full active:scale-97"
    >
      <Avatar entry={active} size={tablet ? 48 : 44} />
    </Pressable>
  </View>
  );

  return (
    <View className="flex-1 bg-bg">
    {/* Behind the page (2026-11-28): the hero (Sailor's scene, H's hero) and the greeting, fixed to the screen; the page's
        cards scroll over them. Pulled, nothing has to hold them in place (that came a frame late on Android: a jump at a
        pull's start); scrolled, the hero goes up with the page. */}
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0 }, heroBehind]}>
      {sailor ? <WelcomeScene scroll={scrollY} pullResist={1} /> : <HomeHero scroll={scrollY} pullResist={1} height={insets.top + H_HERO} />}
    </Animated.View>
    <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" entering={entrance ? fadeUp(0) : undefined}
      style={[{ position: 'absolute', top: insets.top + (tablet ? 28 : 12), left: layout.inset, right: layout.inset }, greetingBehind]}>
      {greetingRow(false)}
    </Animated.View>
    {!PULL_RELOAD_NATIVE && <PullReloadSpinner scroll={pullY} reloading={pulled} top={insets.top} />}
    <Animated.ScrollView
      ref={scroll}
      onScroll={onScroll}
      scrollEventThrottle={16}
      // (Android: at rest past the band from the first frame where it can; then as its content grows (restPastRoom). One
      // fixed object: a new one at each render was applied again on Android, snapping the page back to the top as it
      // re-rendered while scrolling — the weekly card jumped.)
      contentOffset={REST_OFFSET}
      // (At least the screen and the band tall from the first frame, so that resting place is valid before the page's
      // parts have loaded: no hop down to it as they arrive.)
      contentContainerStyle={PULL_ROOM ? { minHeight: windowHeight + PULL_ROOM } : undefined}
      onLayout={restPastRoom}
      onContentSizeChange={restPastRoom}
      // (The finger's down from its first touch: Android's first scroll of a pull can come before it reports the drag's
      // start, and that scroll was taken for one arriving at the top — snapped to rest with the top's stretch, a little
      // jump before the pull, 2026-11-28.)
      onTouchStart={PULL_ROOM ? () => { touchAt.value = Date.now(); touched.value = true; } : undefined}
      overScrollMode="auto"
      className="flex-1"
      // Android's spinner on the surface colour (its own disc is white, and the
      // light arrow on it in dark mode read as a white blob).
      refreshControl={PULL_RELOAD_NATIVE ? <RefreshControl refreshing={pulled} onRefresh={refresh} tintColor={colors['text-muted']} colors={[colors.text]} progressBackgroundColor={colors.surface} progressViewOffset={insets.top} /> : undefined}
    >
      {/* The page's content in one view (its padding and gap were the scroll view's), moved down with an Android pull
          under Sailor so the scene opens behind it; offsets measured in it are the same as before. */}
      {/* (Android: the band of room above the page, scrolled past at rest: pulling scrolls into it.) */}
      {PULL_ROOM > 0 && <View style={{ height: PULL_ROOM }} />}
      <Animated.View style={[{ paddingTop: insets.top + (tablet ? 28 : 12), paddingBottom: insets.bottom + 96, paddingHorizontal: layout.inset, gap }, edgeStretch]}>
      {/* The kids' theme «البحّار» (docs/kids-theme.md): the welcome scene behind the top, scrolling with the page;
          the greeting over it, beside the profile picture; the weekly card over its bottom edge (86 up). */}
      {/* H: its hero (the web's, option O), the light lagging behind as Sailor's scene. */}
      <Tile i={0} entrance={entrance} onLayout={event => setGreetingTop(event.nativeEvent.layout.y)}>
      {/* The greeting, the total and the profile picture stay put while the page slides over them (the user,
          2026-11-25, both looks, the web's): held at the top by the scroll, the cards (later) drawn over them, until the
          slim header comes in; then they fade out. */}
      <Animated.View style={pinned} pointerEvents={compact ? 'none' : 'auto'}>
      <View style={{ opacity: 0 }}>{greetingRow(true)}</View>
      </Animated.View>
      </Tile>

      {tablet ? (
        // Side by side, as tall as each other; the journey under them.
        <>
          {/* (This week's room always kept, as the phone's — the card is drawn a moment after its data, as its placeholder
              fades out, and the row was 0 tall between: the sections below slid under it, 2026-11-28. The card is taller.) */}
          <View className="flex-row" style={{ gap, minHeight: progress.error ? undefined : 176 }} onLayout={event => setWeekTop(event.nativeEvent.layout.y)}>
            <Tile i={1} entrance={entrance} grow>
              <Loaded fill loading={progress.loading && !progress.data} placeholder={<Skeleton className="flex-1 rounded-3xl" />}>
                {progress.data ? (
                  <LearningDays progress={progress.data} lang={lang} onPress={openWeek} fill />
                ) : (
                  !!progress.error && <Notice text={errorMessage(progress.error, lang)} action={retry(progress)} />
                )}
              </Loaded>
            </Tile>
            {/* (The banner hidden for now: core's HOME_COMPANION_BANNER.) */}
            {HOME_COMPANION_BANNER ? (
              <Tile i={2} entrance={entrance} grow>
                <CompanionBanner lang={lang} continueAt={bannerContinue} fill />
              </Tile>
            ) : (
              // No banner: this week half the width, at the start, upright or lying down (the user, 2026-11-19)
              <View className="flex-1" />
            )}
          </View>
        </>
      ) : (
        <>
          {/* On a phone the banner first, then this week (the user's order,
              2026-10-30; a tablet's: this week beside it, first). */}
          {HOME_COMPANION_BANNER && (
            <Tile i={1} entrance={entrance}>
            <CompanionBanner lang={lang} continueAt={bannerContinue} />
            </Tile>
          )}

          <Tile i={2} entrance={entrance} onLayout={event => setWeekTop(event.nativeEvent.layout.y)}>
          {/* Its room always kept (the placeholder waits a moment before showing, by the loading rule, and the card is drawn
              a moment after its data as the placeholder fades out: between, it was 0 tall and the sections below slid
              under the card as it came, 2026-11-28). The card is taller. */}
          <View style={progress.error ? undefined : { minHeight: 176 }}>
          <Loaded loading={progress.loading && !progress.data} placeholder={<Skeleton className="h-[176px] rounded-3xl" />}>
            {progress.data ? (
              <LearningDays progress={progress.data} lang={lang} onPress={openWeek} />
            ) : (
              !!progress.error && <Notice text={errorMessage(progress.error, lang)} action={retry(progress)} />
            )}
          </Loaded>
          </View>
          </Tile>

        </>
      )}

      <Tile i={3} entrance={entrance} onLayout={placed('library')}>
      <SectionHeader
        title={t.library}
        action={
          <Pressable
            accessibilityRole="button"
            disabled={upload.state === 'uploading'}
            onPress={() => void addBook()}
            style={sailor && sailorRing ? { boxShadow: sailorRing } : undefined}
            className={`${sailor ? 'h-11' : 'h-10'} flex-row items-center gap-1.5 rounded-full bg-surface px-3.5 active:scale-97 ${upload.state === 'uploading' ? 'opacity-45' : ''}`}
          >
            <PlusIcon color={colors.text} size={16} />
            <Text className={sailor ? 'font-body-semibold text-[15px] text-text' : 'font-body-medium text-sm text-text'}>{lib.addBook}</Text>
          </Pressable>
        }
      />
      <UploadStatus state={upload.state} fileName={upload.fileName} progress={upload.progress} error={upload.error} lang={lang} />
      <Loaded
        loading={books.loading && !books.data}
        placeholder={
          sailor ? (
            // The kids' theme: its upright covers, in its grid.
            <View className="flex-row gap-3.5 pt-3">
              {[0, 1, 2].map(i => <View key={i} style={{ width: sailorBookWidth, height: Math.round(sailorBookWidth * 4 / 3) }}><Skeleton className="h-full w-full rounded-[16px]" /></View>)}
            </View>
          ) : (
          <View className="flex-row gap-3.5">
            {[0, 1, 2].map(i => <View key={i} style={{ width: sailorBookWidth, height: Math.round(sailorBookWidth * 4 / 3) }}><Skeleton className="h-full w-full rounded-xl" /></View>)}
          </View>
          )
        }
      >
        {books.data ? (
          books.data.length > 0 ? (
            tablet ? (
              // TabletHome: a grid, four across (H: more room between the cards, the user, 2026-11-25, the web's).
              <View style={{ gap: sailor ? gap : 24 }}>
                {rows(books.data, 4).map(row => (
                  <View key={row[0].uid} className="flex-row" style={{ gap: sailor ? gap : 20 }}>
                    {row.map(book => (
                      <BookCard
                        key={book.uid}
                        book={book}
                        learned={learnedByBook.get(book.uid)}
                        at={continueAt && continueAt.resourceUid === book.uid ? continueAt.pageIndex : undefined}
                        lang={lang}
                        width={sailor ? Math.min(bookWidth, 150) : bookWidth}
                        index={books.data!.indexOf(book)}
                      />
                    ))}
                  </View>
                ))}
              </View>
            ) : (
              <View className={sailor ? 'pt-3' : undefined} style={{ rowGap: 20 }}>
                {rows(books.data, 3).map(row => (
                  <View key={row[0].uid} className="flex-row gap-3.5">
                    {row.map(book => (
                      <BookCard
                        key={book.uid}
                        book={book}
                        learned={learnedByBook.get(book.uid)}
                        at={continueAt && continueAt.resourceUid === book.uid ? continueAt.pageIndex : undefined}
                        lang={lang}
                        width={sailorBookWidth}
                        index={books.data!.indexOf(book)}
                      />
                    ))}
                  </View>
                ))}
              </View>
            )
          ) : (
            <Notice text={t.libraryEmpty} icon={sailor ? <SailorIcon name="library" size={64} /> : undefined} />
          )
        ) : (
          !!books.error && <Notice text={errorMessage(books.error, lang)} action={retry(books)} />
        )}
      </Loaded>

      </Tile>

      {/* the plans under the library (the user, 2026-11-30, the web's) */}
      <Tile i={4} entrance={entrance} onLayout={placed('plans')}>
      <SectionHeader
        title={p.title}
        subtitle={p.subtitle}
        // (no New plan in the header: the kinds to start are in the section; the user, 2026-11-30, the web's)
      />
      <Loaded loading={targets.loading && !targets.data} placeholder={
        // The cards' shape in their row, the next one peeking.
        <PlanRow single={false} narrow={nCards}><Skeleton className={`${nCards ? 'h-[133px]' : 'h-[132px]'} rounded-3xl`} /><Skeleton className={`${nCards ? 'h-[133px]' : 'h-[132px]'} rounded-3xl`} /></PlanRow>
      }>
        {plans ? (
          plans.length > 0 ? (
            // One row to swipe, both looks (the user, 2026-11-25; the web's): each card's sea and nature (Sailor's)
            // differ from its neighbour's (core's planSeas, planNatures).
            <>
              <PlanRow single={plans.length === 1} narrow={nCards}>
                {plans.map((target, i) => <PlanCard key={target.uid} target={target} lang={lang} tile seaAt={sailor ? sailorSeas[i] : undefined} nature={sailor ? sailorNatures[i] : undefined} index={i} />)}
              </PlanRow>
              {/* the kinds to start as one list under them (PlanCreate; the user, 2026-11-30, the web's) */}
              <PlanCreateList lang={lang} tablet={tablet} onCreate={() => openPlanWizard({ from: 'home' })} />
            </>
          ) : (
            // None yet: the kinds to start as cards, in place of the invitation (the user, 2026-11-30, the web's).
            <PlanCreateCards lang={lang} onCreate={() => openPlanWizard({ from: 'home' })} />
          )
        ) : (
          !!targets.error && <Notice text={errorMessage(targets.error, lang)} action={retry(targets)} />
        )}
      </Loaded>

      </Tile>

      {/* (the practice section moved to the book page, the user 2026-11-30, the web's) */}

      {/* The knowledge map, at the end (the user's call, 2026-10-31, the
          web's too): every subject of the learner, learned in or not (core's
          userSubjects); the whole map (the subjects page). */}
      {SHOW_MAP && progress.data && listedSubjects.status !== 'loading' && (
        <Tile i={6} entrance={entrance} onLayout={placed('map')}>
          <SectionHeader
            title={t.subjects}
            subtitle={t.mapLine}
            action={
              subjects.length > 0 && (
                <Pressable
                  accessibilityRole="link"
                  onPress={() => router.push('/subjects')}
                  className={`justify-center rounded-full bg-surface px-3.5 active:scale-97 ${sailor ? 'h-11' : 'h-10'}`} style={sailor && sailorRing ? { boxShadow: sailorRing } : undefined}
                >
                  <Text className={sailor ? 'font-body-semibold text-[15px] text-text' : 'font-body-medium text-sm text-text'}>{t.seeMap}</Text>
                </Pressable>
              )
            }
          />
          {subjects.length > 0 ? (
            // The plan and practice wizards' subject cards (the user's call, 2026-11-18, the web's too): two across,
            // four on a tablet. Each opens its subject's map in 3D (app/map/[key]).
            <View style={{ gap }}>
              {rows(subjects, tablet ? 4 : 2).map(row => (
                <View key={row[0].subjectKey} className="flex-row" style={{ gap }}>
                  {row.map(subject => (
                    <SubjectCard key={subject.subjectKey} subjectKey={subject.subjectKey} learned={subject.learned} lang={lang} index={subjects.indexOf(subject)} link style={{ flex: 1 }}
                      onPress={() => router.push({ pathname: '/map/[key]', params: { key: subject.subjectKey } })} />
                  ))}
                  {Array.from({ length: (tablet ? 4 : 2) - row.length }, (_, i) => <View key={i} className="flex-1" />)}
                </View>
              ))}
            </View>
          ) : (
            <Notice text={t.nothingYet} />
          )}
        </Tile>
      )}
      </Animated.View>
    </Animated.ScrollView>
    {/* (No slim header: the user, 2026-11-30, every look, the web's — home is short now. In its place, once the greeting
        has faded, a strip of the page's colour behind the status bar, so the cards don't run under its icons.) */}
    {!SHOW_SLIM_HEADER && <Animated.View pointerEvents="none" className="absolute inset-x-0 top-0 bg-bg" style={[{ height: insets.top }, statusStrip]} />}
    {SHOW_SLIM_HEADER && <CompactHeader
      shown={compact}
      top={insets.top}
      sections={[
        { key: 'library', label: t.library },
        { key: 'plans', label: p.title },
        ...(SHOW_MAP && progress.data ? [{ key: 'map' as const, label: t.mapPill }] : []),
      ]}
      current={current}
      onSection={toSection}
      profile={active}
      onProfile={openAccount}
      profileLabel={t.profile}
      inset={layout.inset}
    />}
    </View>
  );
}

// H's hero below the status bar (the web's 268 less its bar's top room); the week card overlaps its foot by 86.
const H_HERO = 256;

// A home section, fading up in its turn on the session's first view.
// `grow`: a share of its row (a tablet's).
function Tile({ i, entrance, children, onLayout, grow = false }: { i: number; entrance: boolean; children: ReactNode; onLayout?: (event: LayoutChangeEvent) => void; grow?: boolean }) {
  const { gap } = useScreenLayout();
  return (
    <Animated.View entering={entrance ? fadeUp(i) : undefined} onLayout={onLayout} className={grow ? 'flex-1' : undefined} style={{ gap }}>
      {children}
    </Animated.View>
  );
}
