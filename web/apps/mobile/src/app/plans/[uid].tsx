import { useMemo, useState } from 'react';
import { I18nManager, Pressable, View, useWindowDimensions } from 'react-native';
import { Text } from '../../components/ui/text';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDeckRoom } from '../../lib/deck';
import { gemFill } from '@edu-ai/core/api/bookDetails';
import { deleteTarget, usePlan, type TargetMilestone } from '@edu-ai/core/api/learning';
import { lastReadPageIndex } from '@edu-ai/core/api/readingPosition';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { PLAN_PAGE_WORDS } from '@edu-ai/core/lib/planPageWords';
import { milestonePracticeScope, milestonesDone, planContinueAt, trailLayout } from '@edu-ai/core/lib/planTrail';
import { PLAN_WORDS, planOutlook, planPlace, planTitle, planWhenLong } from '@edu-ai/core/lib/planWords';
import { STATUS_TONE, pageLabel } from '@edu-ai/core/lib/targetLabels';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { BackIcon, BookOpenIcon, CloseIcon, EditIcon, MoreIcon, QuestionIcon, ShapesIcon, TrashIcon } from '../../components/companion/icons';
import { Fraction } from '../../components/book/LearnedPanel';
import { GemIcon } from '../../components/learning/GemIcon';
import { PlanTrail } from '../../components/plan/PlanTrail';
import { TrailCanvas } from '../../components/plan/TrailCanvas';
import Animated, { runOnJS, useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { BottomSheet, SheetRow } from '../../components/ui/bottom-sheet';
import { Button } from '../../components/ui/button';
import { showMessage } from '../../components/ui/message-dialog';
import { Notice } from '../../components/ui/notice';
import { ProgressBar } from '../../components/ui/progress-bar';
import { getAppLang } from '../../lib/appLanguage';
import { pageColumn, useScreenLayout } from '../../lib/layout';
import { openPlanForm } from '../../lib/openedPlan';
import { openPracticeStart } from '../../lib/openedPractice';
import { useThemeColors } from '../../lib/theme';
import { textDirStyle } from '../../lib/textDir';
import { useAppStylePicked } from '../../lib/appStyle';
import { MilestonePath } from '../../components/plan/MilestonePath';
import { IslandsVoyage } from '../../components/sailor/v2/IslandsVoyage';
import { NVoyage } from '../../components/sailor/v2/NVoyage';
import { SAILOR_V2_ARCHIVE } from '../../lib/sailorV2Archive';
import { useAppScheme } from '../../lib/theme';
import { N_PLAN_HORIZON, nSkyTop } from '@edu-ai/core/lib/sailorNScene';

// From this wide, the trail as wide as the header's column (the web's lg).
const WIDE_TRAIL = 1024;

// A plan's page (docs/plan-trail.md; the web's PlanView, the canvas's
// PlanTrailSimple): its header (what it covers, its name, its status and
// when it's due; tiles for the stops done and what's learned, with the gem;
// Continue reading and Practise; ⋯ for Edit and Delete), then its trail
// across the page's width (PlanTrail): an island per milestone, any opened
// in any order (its sheet). Scrolled past its header, the plan's name shows
// in the bar. What it shows is core's (usePlan, trailLayout); this draws it.
export default function PlanPage() {
  const { uid = '' } = useLocalSearchParams<{ uid: string }>();
  const lang = getAppLang();
  const t = PLAN_PAGE_WORDS[lang];
  const p = PLAN_WORDS[lang];
  const colors = useThemeColors(), dark = useAppScheme() === 'dark';   // (by night the N page keeps the page's colour: its words are light)
  const insets = useSafeAreaInsets();
  const deckRoom = useDeckRoom();   // (the page ends above the collapsed deck)
  const { tablet, column } = useScreenLayout();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const plan = usePlan(uid);
  const data = plan.data;
  const target = data?.target;
  const phase = useLoadingPlaceholder(plan.loading && !data);
  const title = target ? planTitle(target, lang) : '';
  const [opened, setOpened] = useState<TargetMilestone>();
  const [menu, setMenu] = useState(false);
  // The new plan page (2026-11-28; the web's PlanView): the standard look's milestone path, «البحّار ٢»'s islands;
  // «البحّار» keeps the trail below. Both new ones show core's sample plan (lib/planDemo) until the backend sends stops'
  // tasks; ⋯ (Edit, Delete) still acts on this plan.
  const picked = useAppStylePicked();
  const path = picked === 'standard' ? 'milestones' : picked === 'sailorV2' ? 'islands' : undefined;

  // (only for Sailor 1's trail: the new pages don't draw it, and working it out as the plan arrived held the N page's
  // opening; 2026-11-29)
  const layout = useMemo(() => {
    if (!data || path) return undefined;
    const byUid = new Map(data.books.map(book => [book.uid, book]));
    return trailLayout(data.milestones, {
      section: (bookUid, index) => byUid.get(bookUid)?.sections?.find((section: { index: number; title?: string }) => section.index === index)?.title?.trim() || undefined,
      book: bookUid => byUid.get(bookUid)?.title || undefined,
    });
  }, [data, path]);

  // The trail's view as the page scrolls (where its top is in the page,
  // measured), and the header's (its name in the bar once it's scrolled away).
  // The scroll, followed on the UI thread (the trail's camera, the lifted
  // island, what drifts on the sea, the slim bar): no JavaScript per scroll
  // frame. `trailTop`: where the trail starts in the page (measured).
  const scrollY = useSharedValue(0);
  // Sailor 2's N plan page (SAILOR_V2_ARCHIVE.plan; the painted islands archived): the content's y at the view's top.
  const nVoyage = path === 'islands' && SAILOR_V2_ARCHIVE.plan === 'n';
  const voyageTop = useSharedValue(0);
  const onVoyageScroll = useAnimatedScrollHandler({ onScroll: e => { voyageTop.value = e.contentOffset.y + (e.contentInset?.top ?? 0); } });
  const trailTop = useSharedValue(0);
  const headerBottom = useSharedValue(0);
  const progress = useSharedValue(0);
  // The lifted island: the one under a finger (`pointer`), else the one in
  // the middle of the view (`middle`, core's trailMiddleIsland rule).
  const lifted = useSharedValue(-1);
  const pointer = useSharedValue(-1);
  const middle = useSharedValue(-1);
  const [compact, setCompact] = useState(false);
  // (The slim bar's state on the UI thread too, so it's told only as it changes.)
  const compactShared = useSharedValue(0);
  const [viewHeight, setViewHeight] = useState(windowHeight);
  // Edge to edge on a phone and a tablet upright; on a very wide screen (from
  // 1024: a tablet sideways) as wide as the header's column (the user's
  // call, 2026-11-14; the web's too).
  const trailWidth = tablet && windowWidth >= WIDE_TRAIL ? column : windowWidth;
  const trailScale = layout ? trailWidth / layout.width : 1;
  const islandYs = useMemo(() => (layout ? layout.islands.map(island => island.y) : []), [layout]);
  const onScroll = useAnimatedScrollHandler(
    {
      onScroll: e => {
        const y = e.contentOffset.y;
        const height = e.layoutMeasurement.height;
        scrollY.value = y;
        const range = e.contentSize.height - height;
        progress.value = range > 0 ? Math.min(1, Math.max(0, y / range)) : 0;
        // The island nearest the view's middle, within 14% of its height (core's trailMiddleIsland).
        const top = y - trailTop.value;
        let next = -1;
        let best = height * 0.14;
        for (let i = 0; i < islandYs.length; i++) {
          const away = Math.abs(islandYs[i] * trailScale - top - height / 2);
          if (away < best) {
            best = away;
            next = i;
          }
        }
        middle.value = next;
        if (pointer.value < 0 && lifted.value !== next) lifted.value = next;
        const past = y > headerBottom.value;
        if (past !== (compactShared.value === 1)) {
          compactShared.value = past ? 1 : 0;
          runOnJS(setCompact)(past);
        }
      },
    },
  );

  const remove = async () => {
    if (!target) return;
    const choice = await showMessage({
      tone: 'danger',
      icon: TrashIcon,
      title: p.removeTitle,
      description: p.removeText(title),
      actions: [
        { id: 'cancel', label: p.cancel, variant: 'secondary' },
        { id: 'remove', label: p.remove, variant: 'danger' },
      ],
    });
    if (choice !== 'remove') return;
    try {
      await deleteTarget(target.uid);
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (err) {
      void showMessage({ tone: 'danger', title: p.removeError, description: errorMessage(err, lang) });
    }
  };

  // Where Continue reading goes (core's: the last page read in its pages, else its first).
  const continueAt = target && planOutlook(target).status !== 'done' ? planContinueAt(target, target.bookUid ? lastReadPageIndex(target.bookUid) : undefined) : undefined;

  // The bar's options, kept the same unless what they show changes: made
  // anew at each render (new header functions), the navigator took them as
  // changed, re-rendered the screen, which made them anew again: a loop that
  // kept the JS thread busy while the page was open.
  const continueBook = target?.bookUid;
  const screenOptions = useMemo(
    () => ({
      title: '',
      headerLargeTitle: false,
      // Sailor 2's N page by day: the bar in the scene's top colour, so the bar, the page and the sky are one (the user,
      // 2026-11-29); no line under it.
      ...(nVoyage && !dark ? { headerStyle: { backgroundColor: nSkyTop(windowWidth, N_PLAN_HORIZON) }, headerShadowVisible: false } : null),
      // Scrolled past the plan's header (the web's slim bar): its name, a
      // small progress line, and Continue.
      headerTitle: compact && data ? () => <CompactTitle data={data} lang={lang} /> : '',
      headerRight: () =>
        target ? (
          <View className="flex-row items-center gap-1.5">
            {compact && continueAt !== undefined && !!continueBook && (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push({ pathname: '/book/[uid]', params: { uid: continueBook, at: String(continueAt) } })}
                className="h-9 flex-row items-center gap-1.5 rounded-full bg-primary px-3 active:scale-97"
              >
                <BookOpenIcon color={colors['primary-foreground']} size={15} />
                <Text className="font-body-semibold text-[13px] text-primary-foreground">{t.continueReading}</Text>
              </Pressable>
            )}
            <Pressable accessibilityRole="button" accessibilityLabel={t.options} onPress={() => setMenu(true)} hitSlop={8} className="size-10 items-center justify-center rounded-full active:scale-97">
              <MoreIcon color={colors.text} />
            </Pressable>
          </View>
        ) : null,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `target` by whether it's there; the rest as shown
    [compact, data, !!target, continueAt, continueBook, colors, lang, nVoyage, dark, windowWidth],
  );

  const menuSheet = menu && (
    <BottomSheet onClose={() => setMenu(false)}>
      {leave => (
        <>
          <SheetRow icon={<EditIcon color={colors.text} />} label={p.edit} onPress={() => leave(() => openPlanForm(uid))} />
          <SheetRow icon={<TrashIcon color={colors['danger-ink']} />} label={p.remove} danger onPress={() => leave(() => void remove())} />
        </>
      )}
    </BottomSheet>
  );

  if (path) {
    return (
      <>
        <Stack.Screen options={screenOptions} />
        {nVoyage ? (
          // Sailor 2's N page (the web's): on the sky's top colour by day, the sea to the page's foot (its own room under
          // the badges), the scroll followed on the UI thread for the pinned scene and the islands sailing off.
          <Animated.ScrollView className="flex-1" style={{ backgroundColor: dark ? colors.bg : nSkyTop(windowWidth, N_PLAN_HORIZON) }} contentInsetAdjustmentBehavior="automatic"
            onScroll={onVoyageScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingTop: 8 }}>
            <NVoyage lang={lang} viewTop={voyageTop} bottomRoom={Math.max(insets.bottom + 24, deckRoom)} />
          </Animated.ScrollView>
        ) : (
          <Animated.ScrollView className="flex-1 bg-bg" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingTop: 8, paddingBottom: Math.max(insets.bottom + 24, deckRoom) }}>
            {path === 'milestones' ? <View style={pageColumn(tablet)}><MilestonePath lang={lang} /></View> : <IslandsVoyage lang={lang} />}
          </Animated.ScrollView>
        )}
        {menuSheet}
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={screenOptions} />
      <View className="flex-1 bg-bg" onLayout={e => setViewHeight(e.nativeEvent.layout.height)}>
      {/* The trail's paper world (Skia), behind the page's scroll, its camera following it. */}
      {layout && !!data?.milestones.length && (
        <TrailCanvas
          layout={layout}
          width={trailWidth}
          left={(windowWidth - trailWidth) / 2}
          viewHeight={viewHeight}
          lang={lang}
          scrollY={scrollY}
          trailTop={trailTop}
          lifted={lifted}
          progress={progress}
        />
      )}
      <Animated.ScrollView
        className="flex-1"
        contentInsetAdjustmentBehavior="automatic"
        onScroll={onScroll}
        scrollEventThrottle={16}
        // No room under the trail: its ending beach runs to the page's end.
        contentContainerStyle={{ paddingTop: 8, paddingBottom: data?.milestones.length ? deckRoom : Math.max(insets.bottom + 112, deckRoom) }}
      >
        {data && target && layout ? (
          <View className="gap-3.5">
            {/* On the page's colour (the trail's canvas is behind the scroll). */}
            <View className="bg-bg px-3.5" style={pageColumn(tablet)} onLayout={e => (headerBottom.value = e.nativeEvent.layout.y + e.nativeEvent.layout.height)}>
              <Header data={data} lang={lang} />
            </View>
            {data.milestones.length ? (
              <View
                className="items-center"
                // Where the trail starts in the page (its column's 8 above it).
                onLayout={e => {
                  trailTop.value = 8 + e.nativeEvent.layout.y;
                }}
              >
                <PlanTrail layout={layout} lang={lang} width={trailWidth} onOpen={setOpened} lifted={lifted} pointer={pointer} middle={middle} />
              </View>
            ) : (
              <View className="px-3.5" style={pageColumn(tablet)}>
                <Notice text={t.noStops} />
              </View>
            )}
          </View>
        ) : phase !== 'hidden' ? (
          <View className="gap-3.5 px-3.5" style={{ opacity: phase === 'leaving' ? 0 : 1 }}>
            <View className="h-44 rounded-[28px] bg-surface" />
            <View className="h-96 rounded-[28px] bg-surface" />
          </View>
        ) : plan.error ? (
          <View className="px-3.5">
            <Notice text={`${t.loadError}: ${errorMessage(plan.error, lang)}`} action={{ label: t.retry, onPress: plan.reload }} />
          </View>
        ) : null}
      </Animated.ScrollView>
      </View>

      {menuSheet}
      {opened && target && data && <IslandSheet milestone={opened} scope={target.scope} books={data.books} lang={lang} onClose={() => setOpened(undefined)} />}
    </>
  );
}

type PlanData = NonNullable<ReturnType<typeof usePlan>['data']>;

// The slim bar's title: the plan's name and a small progress line with its percentage.
function CompactTitle({ data, lang }: { data: PlanData; lang: 'ar' | 'en' }) {
  const p = PLAN_WORDS[lang];
  const { target } = data;
  const title = planTitle(target, lang);
  const { status, percent, learned, total } = planOutlook(target);
  const tone = status ? STATUS_TONE[status] : undefined;
  return (
    <View className="max-w-56 gap-1">
      <Text numberOfLines={1} className="font-body-semibold text-[15px] text-text" style={textDirStyle(textDirection(title))}>{title}</Text>
      {total > 0 && (
        <View className="flex-row items-center gap-2">
          <View accessibilityRole="progressbar" accessibilityLabel={p.itemsLearned(learned, total)} className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-3">
            <View className={`h-full rounded-full ${tone?.bar ?? 'bg-live'}`} style={{ width: `${percent}%` }} />
          </View>
          <Text className="font-body text-xs text-text-muted" style={{ fontVariant: ['tabular-nums'] }}>{percent}%</Text>
        </View>
      )}
    </View>
  );
}

// The header: what it covers, its name, its status and when it's due, then
// the tiles (stops done of all; learned of all, with the gem), Continue
// reading (the book where the learner last read in the plan's pages, else
// its first page) and Practise (the whole plan).
function Header({ data, lang }: { data: PlanData; lang: 'ar' | 'en' }) {
  const t = PLAN_PAGE_WORDS[lang];
  const p = PLAN_WORDS[lang];
  const colors = useThemeColors();
  const { target, milestones } = data;
  const title = planTitle(target, lang);
  const place = planPlace(target, lang);
  const { status, learned, total } = planOutlook(target);
  const tone = status ? STATUS_TONE[status] : undefined;
  const stops = milestonesDone(milestones);
  const at = status === 'done' ? undefined : planContinueAt(target, target.bookUid ? lastReadPageIndex(target.bookUid) : undefined);
  const atLabel = at !== undefined ? pageLabel(target.book, at) : '';
  return (
    <View className="gap-3.5">
      <View className="gap-2.5 px-1">
        {!!place && <Text className="font-body text-sm text-text-faint" style={{ fontVariant: ['tabular-nums'] }}>{place}</Text>}
        <Text accessibilityRole="header" className="font-title text-[28px] leading-10 text-text" style={textDirStyle(textDirection(title))}>{title}</Text>
        <View className="flex-row flex-wrap items-center gap-2.5">
          {status && tone && (
            <View className={`rounded-full px-2.5 py-0.5 ${tone.chip}`}>
              <Text className={`font-body-medium text-[13px] ${tone.ink}`}>{p.status[status]}</Text>
            </View>
          )}
          <Text className="font-body text-sm text-text-muted" style={{ fontVariant: ['tabular-nums'] }}>{planWhenLong(target, lang)}</Text>
        </View>
      </View>
      <View className="flex-row gap-3">
        <Tile label={t.stops} value={stops.done} total={stops.total} lang={lang} />
        <Tile label={t.learned} value={learned} total={total} lang={lang} gem />
      </View>
      <View className="flex-row flex-wrap gap-2.5">
        {at !== undefined && !!target.bookUid && (
          <Button className="flex-1" onPress={() => router.push({ pathname: '/book/[uid]', params: { uid: target.bookUid!, at: String(at) } })}>
            <View className="flex-row items-center gap-2">
              <BookOpenIcon color={colors['primary-foreground']} size={18} />
              <Text className="font-body-semibold text-[15px] text-primary-foreground">{atLabel ? t.continueAt(atLabel) : t.continueReading}</Text>
            </View>
          </Button>
        )}
        <Button variant="secondary" className="flex-1" onPress={() => openPracticeStart({ from: 'scope', scope: { targetUid: target.uid }, what: title })}>
          <View className="flex-row items-center gap-2">
            <QuestionIcon color={colors.text} size={18} />
            <Text className="font-body-semibold text-[15px] text-text">{t.practise}</Text>
          </View>
        </Button>
      </View>
    </View>
  );
}

function Tile({ label, value, total, lang, gem = false }: { label: string; value: number; total: number; lang: 'ar' | 'en'; gem?: boolean }) {
  const t = PLAN_PAGE_WORDS[lang];
  return (
    <View className="flex-1 gap-1 rounded-[20px] bg-surface px-4 py-3.5">
      <Text className="font-body text-[13px] text-text-muted">{label}</Text>
      <View className="flex-row items-center gap-1.5">
        {gem && <GemIcon size={22} />}
        <Text className="font-title-medium text-[28px] leading-8 text-text" style={{ fontVariant: ['tabular-nums'] }}>{value}</Text>
        <Text className="font-body text-sm text-text-muted">{t.ofTotal(total)}</Text>
      </View>
    </View>
  );
}

// An island opened (the web's IslandSheet, the canvas's PlanIslandSheet):
// its name, the gem with learned of all and a bar, then what to do there:
// read its pages (the book at its first page) or, a topic island, open the
// topic (the reader at it, its knowledge open), and practise it (its
// section or topic within the plan).
function IslandSheet({ milestone: m, scope, books, lang, onClose }: {
  milestone: TargetMilestone;
  scope: PlanData['target']['scope'];
  books: PlanData['books'];
  lang: 'ar' | 'en';
  onClose: () => void;
}) {
  const t = PLAN_PAGE_WORDS[lang];
  const colors = useThemeColors();
  const book = books.find(b => b.uid === m.bookUid);
  const from = m.fromPageIndex !== undefined ? pageLabel(book, m.fromPageIndex) : '';
  const to = m.toPageIndex !== undefined ? pageLabel(book, m.toPageIndex) : from;
  return (
    <BottomSheet onClose={onClose}>
      {leave => (
        <View className="gap-4 px-1 pb-1">
          <View className="flex-row items-start justify-between gap-3">
          <View className="shrink gap-1.5">
            <Text accessibilityRole="header" className="font-title text-2xl text-text" style={textDirStyle(textDirection(m.title))}>{m.title}</Text>
            <View accessible accessibilityLabel={t.islandLabel(m.title, m.learnedCount, m.itemsCount, m.done)} className="flex-row items-center gap-1.5">
              <GemIcon size={18} fill={gemFill(m.learnedCount, m.itemsCount)} />
              <Fraction value={m.learnedCount} total={m.itemsCount} />
              {m.done && (
                <View className="ms-1 rounded-full bg-done-tint px-2 py-0.5">
                  <Text className="font-body-medium text-xs text-done-ink">{t.doneTag}</Text>
                </View>
              )}
            </View>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={PLAN_WORDS[lang].close} onPress={() => leave()} className="size-10 items-center justify-center rounded-full bg-surface-2 active:scale-97">
            <CloseIcon color={colors.text} />
          </Pressable>
          </View>
          <ProgressBar percent={m.itemsCount ? (m.learnedCount / m.itemsCount) * 100 : 0} fill="bg-done" label={t.islandLabel(m.title, m.learnedCount, m.itemsCount, m.done)} />
          <View className="gap-2.5">
            {m.fromPageIndex !== undefined && (
              <Action
                icon={<BookOpenIcon color={colors.text} size={22} />}
                title={m.kind === 'section' ? t.readSection : t.readTopic}
                line={from ? t.pages(from, to || from) : undefined}
                onPress={() => leave(() => router.push({ pathname: '/book/[uid]', params: { uid: m.bookUid, at: String(m.fromPageIndex) } }))}
              />
            )}
            {m.kind === 'topic' && !!m.topicUid && (
              <Action
                icon={<ShapesIcon color={colors.text} size={22} />}
                title={t.openTopic}
                line={t.openTopicLine}
                onPress={() => leave(() => router.push({ pathname: '/book/[uid]', params: { uid: m.bookUid, topic: m.topicUid! } }))}
              />
            )}
            <Action
              icon={<QuestionIcon color={colors.text} size={22} />}
              title={t.practise}
              line={t.practiseLine}
              onPress={() => leave(() => openPracticeStart({ from: 'scope', scope: milestonePracticeScope(scope, m), what: m.title }))}
            />
          </View>
        </View>
      )}
    </BottomSheet>
  );
}

function Action({ icon, title, line, onPress }: { icon: React.ReactNode; title: string; line?: string; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} className="min-h-19 flex-row items-center gap-3.5 rounded-[20px] bg-surface-2 px-4 py-3.5 active:scale-[0.99]">
      <View className="size-12 items-center justify-center rounded-[15px] bg-surface">{icon}</View>
      <View className="flex-1 gap-0.5">
        <Text className="font-body-semibold text-base text-text">{title}</Text>
        {!!line && <Text className="font-body text-[13px] text-text-muted" style={{ fontVariant: ['tabular-nums'] }}>{line}</Text>}
      </View>
      <BackIcon color={colors['text-faint']} size={18} rtl={!I18nManager.isRTL} />
    </Pressable>
  );
}
