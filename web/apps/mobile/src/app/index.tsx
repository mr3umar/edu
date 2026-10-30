import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Animated, { runOnJS, useAnimatedReaction, useAnimatedRef, useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { router, useFocusEffect } from 'expo-router';
import { LEARNING_WORDS, userSubjects } from '@edu-ai/core/lib/learningWords';
import { useSubjects } from '@edu-ai/core/api/subjects';
import { useCompanionPick } from '../companion/CompanionProvider';
import { fadeUp, takeHomeEntrance } from '../lib/entrance';
import { Pressable, RefreshControl, ScrollView, Text, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLearningHistory, useLearningProgress, useMyBooks, useRecentPractices, useTargets } from '@edu-ai/core/api/learning';
import { usePracticeName } from '@edu-ai/core/hooks/usePracticeName';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { JourneyTile } from '../components/home/JourneyTile';
import { UploadStatus } from '../components/home/UploadStatus';
import { useBookRemoval, useBookUpload } from '@edu-ai/core/hooks/useLibraryActions';
import { LIBRARY_WORDS } from '@edu-ai/core/lib/libraryWords';
import { pickPdf } from '../lib/documents';
import { useProfiles } from '@edu-ai/core/api/profiles';
import { Avatar } from '../components/ProfileAvatar';
import { COMPACT_HEADER, CompactHeader, type HomeSection } from '../components/home/CompactHeader';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { useCurrentUser } from '@edu-ai/core/hooks/useCurrentUser';
import { BookCard } from '../components/home/BookCard';
import { CompanionBanner } from '../components/home/CompanionBanner';
import { PlanCard, PlanTile } from '../components/home/PlanCard';
import { PracticeSection } from '../components/home/PracticeSection';
import { openPracticeStart } from '../lib/openedPractice';
import { PlusIcon, TrashIcon } from '../components/companion/icons';
import { Button } from '../components/ui/button';
import { openPlanForm } from '../lib/openedPlan';
import { PLAN_WORDS } from '@edu-ai/core/lib/planWords';
import { SubjectTile } from '../components/home/SubjectTile';
import { WeekTile } from '../components/home/WeekTile';
import { Loaded, Skeleton } from '../components/ui/loaded';
import { Notice } from '../components/ui/notice';
import { SectionHeader } from '../components/ui/section-header';
import { getAppLang } from '../lib/appLanguage';
import { useThemeColors } from '../lib/theme';
import { showMessage } from '../components/ui/message-dialog';
import { rows, useScreenLayout } from '../lib/layout';

const COPY = {
  ar: {
    morning: 'صباح الخير',
    evening: 'مساء الخير',
    welcome: 'أهلاً بك',
    profile: 'الملف الشخصي',
    library: 'مكتبتي',
    libraryEmpty: 'لا توجد كتب في مكتبتك بعد.',
    rebuild: 'أعد بناء التطبيق لإضافة الكتب (حزمة جديدة).',
    subjects: 'حسب المادة',
    nothingYet: 'ما تتعلّمه يظهر هنا: افتح كتاباً وابدأ.',
    retry: 'حاول مرة أخرى',
  },
  en: {
    morning: 'Good morning',
    evening: 'Good evening',
    welcome: 'Welcome',
    profile: 'Profile',
    library: 'My library',
    libraryEmpty: 'No books in your library yet.',
    rebuild: 'Rebuild the app to add books (a new package).',
    subjects: 'By subject',
    nothingYet: 'What you learn shows here: open a book to start.',
    retry: 'Try again',
  },
} as const;

// Home (docs/design-system.md, Layout; docs/mobile.md, Home): greeting, the
// companion's banner, this week, my plans, my practice, my library, by subject, from the
// shared learning API. Each section loads on its own, without flicker; pull
// down to load everything again. On a tablet (TabletHome), in a centred
// column, its cards side by side: the banner beside this week, the plans
// three across, the library four across, the subjects as a bento (the most
// learned wide, then four across).
export default function Home() {
  const lang = getAppLang();
  const t = COPY[lang];
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const layout = useScreenLayout();
  const { tablet, gap } = layout;
  // A tablet's library grid: four across the column.
  const bookWidth = Math.floor((layout.column - gap * 3) / 4);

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
  const history = useLearningHistory('week');
  // Loaded again quietly while one is still being processed (core's, the web's).
  const books = useMyBooks(true, { whileProcessing: true });

  // Pull to refresh: the native spinner until all three are back.
  const [pulled, setPulled] = useState(false);
  const anyLoading = progress.loading || targets.loading || books.loading;
  useEffect(() => {
    if (pulled && !anyLoading) setPulled(false);
  }, [pulled, anyLoading]);
  // Adding a book (a PDF from the device) and removing one: core's, the web's.
  const lib = LIBRARY_WORDS[lang];
  const upload = useBookUpload({ lang, onChanged: books.refresh });
  const removal = useBookRemoval({ lang, onChanged: books.refresh });
  const addBook = async () => {
    const picked = await pickPdf();
    if (picked === 'unavailable') return void showMessage({ tone: 'info', title: lib.addBook, description: t.rebuild });
    if (!picked) return;
    try {
      upload.upload(await (await fetch(picked.uri)).blob(), picked.name);
    } catch (err) {
      void showMessage({ tone: 'danger', title: lib.uploadError, description: errorMessage(err, lang) });
    }
  };
  // Asked first in the app's dialog (the web's, the design system's).
  const confirmRemove = async (uid: string, title: string) => {
    const choice = await showMessage({
      tone: 'danger',
      icon: TrashIcon,
      title: lib.removeTitle,
      description: lib.removeDescription(title),
      actions: [
        { id: 'cancel', label: lib.cancel, variant: 'secondary' },
        { id: 'remove', label: lib.removeConfirm, variant: 'danger' },
      ],
    });
    if (choice !== 'remove') return;
    const failed = await removal.remove(uid);
    if (failed) void showMessage({ tone: 'danger', title: lib.removeError, description: failed });
  };

  const refresh = () => {
    setPulled(true);
    progress.reload();
    history.reload();
    targets.reload();
    practices.reload();
    books.reload();
  };

  // The avatar opens the account (its profiles, appearance, sign out).
  const openAccount = () => router.push('/account');

  // Scrolled past the greeting, the slim header slides in (HomeV2Scrolled),
  // its pills on the section in view (plans, library), a tap scrolling to it.
  const scroll = useAnimatedRef<Animated.ScrollView>();
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler(event => {
    scrollY.value = event.contentOffset.y;
  });
  const [sectionY, setSectionY] = useState<Partial<Record<HomeSection, number>>>({});
  const [compact, setCompact] = useState(false);
  const [current, setCurrent] = useState<HomeSection>('plans');
  const headerBottom = insets.top + COMPACT_HEADER;
  useAnimatedReaction(
    () => scrollY.value > GREETING_HEIGHT,
    (now, before) => {
      if (now !== before) runOnJS(setCompact)(now);
    },
  );
  const practiceY = sectionY.practice;
  const libraryY = sectionY.library;
  useAnimatedReaction(
    (): HomeSection => {
      const at = scrollY.value + headerBottom + 24;
      if (libraryY !== undefined && at >= libraryY) return 'library';
      if (practiceY !== undefined && at >= practiceY) return 'practice';
      return 'plans';
    },
    (now, before) => {
      if (now !== before) runOnJS(setCurrent)(now);
    },
    [practiceY, libraryY, headerBottom],
  );
  // The banner's companion icon, while in view, is the companion: the corner
  // icon waits until it has scrolled under the header, and goes again as it
  // comes back (one icon at a time). Only while home shows.
  // Only this (useCompanionPick): home re-rendered with every change in the
  // companion otherwise.
  const setCornerHidden = useCompanionPick(c => c.setCornerHidden);
  const [bannerY, setBannerY] = useState<number>();
  const [iconBox, setIconBox] = useState<{ y: number; height: number }>();
  const iconBottom = bannerY !== undefined && iconBox ? bannerY + BANNER_PADDING + iconBox.y + iconBox.height : undefined;
  const [iconGone, setIconGone] = useState(false);
  useAnimatedReaction(
    () => iconBottom !== undefined && scrollY.value + headerBottom > iconBottom - 8,
    (now, before) => {
      if (now !== before) runOnJS(setIconGone)(now);
    },
    [iconBottom, headerBottom],
  );
  useFocusEffect(
    useCallback(() => {
      setCornerHidden(!iconGone);
      return () => setCornerHidden(false);
    }, [iconGone, setCornerHidden]),
  );

  const toSection = (key: HomeSection) => {
    const y = sectionY[key];
    if (y !== undefined) scroll.current?.scrollTo({ y: Math.max(0, y - headerBottom + 4), animated: true });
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
  const onIconLayout = useCallback((event: LayoutChangeEvent) => {
    const { y, height } = event.nativeEvent.layout;
    setIconBox(box => (box?.y === y && box.height === height ? box : { y, height }));
  }, []);
  const weekStart = progress.data?.week.start;
  const openWeek = useCallback(() => weekStart && router.push({ pathname: '/learning', params: { period: weekStart } }), [weekStart]);
  const removeBook = useRef(confirmRemove);
  removeBook.current = confirmRemove;
  const onRemoveBook = useCallback((uid: string, title: string) => void removeBook.current(uid, title), []);
  // Every subject of the learner (core's userSubjects), learned in or not.
  const listedSubjects = useSubjects();
  const subjects = useMemo(() => userSubjects(listedSubjects, progress.data?.subjects), [listedSubjects, progress.data?.subjects]);
  const retry = (load: { reload: () => void }) => ({ label: t.retry, onPress: load.reload });
  // The plans, each with its book (the plan's, else the library's copy).
  const p = PLAN_WORDS[lang];
  // Practice: the latest sessions, each named by its plan or subject (core's).
  const pw = PRACTICE_WORDS[lang];
  const practices = useRecentPractices();
  const practiceName = usePracticeName(lang);
  const plans = useMemo(
    () => targets.data?.map(target => (target.book || !target.bookUid ? target : { ...target, book: books.data?.find(book => book.uid === target.bookUid) })),
    [targets.data, books.data],
  );

  return (
    <View className="flex-1 bg-bg">
    <Animated.ScrollView
      ref={scroll}
      onScroll={onScroll}
      scrollEventThrottle={16}
      className="flex-1 bg-bg"
      contentContainerStyle={{ paddingTop: insets.top + (tablet ? 28 : 12), paddingBottom: insets.bottom + 96, paddingHorizontal: layout.inset, gap }}
      // Android's spinner on the surface colour (its own disc is white, and the
      // light arrow on it in dark mode read as a white blob).
      refreshControl={<RefreshControl refreshing={pulled} onRefresh={refresh} tintColor={colors['text-muted']} colors={[colors.text]} progressBackgroundColor={colors.surface} progressViewOffset={insets.top} />}
    >
      <Tile i={0} entrance={entrance}>
      <View className="flex-row items-center justify-between px-1 pb-2">
        <View className="shrink">
          <Text className="font-body text-[13px] text-text-muted">{new Date().getHours() < 12 ? t.morning : t.evening}</Text>
          <Text numberOfLines={1} className={`font-title text-text ${tablet ? 'text-[30px]' : 'text-[26px]'}`}>
            {name || t.welcome}
          </Text>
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
      </Tile>

      {tablet ? (
        // Side by side, as tall as each other; the journey under them.
        <>
          <View className="flex-row" style={{ gap }} onLayout={event => setBannerY(event.nativeEvent.layout.y)}>
            <Tile i={1} entrance={entrance} grow>
              <CompanionBanner lang={lang} onIconLayout={onIconLayout} continueAt={bannerContinue} fill />
            </Tile>
            <Tile i={2} entrance={entrance} grow>
              <Loaded fill loading={progress.loading && !progress.data} placeholder={<Skeleton className="flex-1" />}>
                {progress.data ? (
                  <WeekTile progress={progress.data} lang={lang} onPress={openWeek} fill />
                ) : (
                  !!progress.error && <Notice text={errorMessage(progress.error, lang)} action={retry(progress)} />
                )}
              </Loaded>
            </Tile>
          </View>
          {progress.data && history.data && history.data.total > 0 && (
            <Tile i={2} entrance={entrance}>
              <JourneyTile history={history.data} lang={lang} />
            </Tile>
          )}
        </>
      ) : (
        <>
          <Tile i={1} entrance={entrance} onLayout={event => setBannerY(event.nativeEvent.layout.y)}>
          <CompanionBanner lang={lang} onIconLayout={onIconLayout} continueAt={bannerContinue} />

          </Tile>

          <Tile i={2} entrance={entrance}>
          <Loaded loading={progress.loading && !progress.data} placeholder={<Skeleton className="h-60" />}>
            {progress.data ? (
              <View className="gap-2.5">
                <WeekTile progress={progress.data} lang={lang} onPress={openWeek} />
                {history.data && history.data.total > 0 && <JourneyTile history={history.data} lang={lang} />}
              </View>
            ) : (
              !!progress.error && <Notice text={errorMessage(progress.error, lang)} action={retry(progress)} />
            )}
          </Loaded>

          </Tile>
        </>
      )}

      <Tile i={3} entrance={entrance} onLayout={placed('plans')}>
      <SectionHeader
        title={p.title}
        action={
          !!plans?.length && (
            <Pressable
              accessibilityRole="button"
              onPress={() => openPlanForm()}
              className="h-10 flex-row items-center gap-1.5 rounded-full bg-surface px-3.5 active:scale-97"
            >
              <PlusIcon color={colors.text} size={16} />
              <Text className="font-body-medium text-sm text-text">{p.newPlan}</Text>
            </Pressable>
          )
        }
      />
      <Loaded loading={targets.loading && !targets.data} placeholder={<Skeleton className="h-32 rounded-xl" />}>
        {plans ? (
          plans.length > 0 ? (
            tablet ? (
              // TabletHome: three across.
              <View style={{ gap }}>
                {rows(plans, 3).map(row => (
                  <View key={row[0].uid} className="flex-row" style={{ gap }}>
                    {row.map(target => (
                      <PlanTile key={target.uid} target={target} lang={lang} />
                    ))}
                    {Array.from({ length: 3 - row.length }, (_, i) => (
                      <View key={i} className="flex-1" />
                    ))}
                  </View>
                ))}
              </View>
            ) : (
            // HomeV2: the first plan large, the others as tiles two across.
            <View className="gap-2.5">
              <PlanCard target={plans[0]} lang={lang} />
              {pairs(plans.slice(1)).map(pair => (
                <View key={pair[0].uid} className="flex-row gap-2.5">
                  {pair.map(target => (
                    <PlanTile key={target.uid} target={target} lang={lang} />
                  ))}
                  {pair.length === 1 && <View className="flex-1" />}
                </View>
              ))}
            </View>
            )
          ) : (
            // None yet: one card inviting to make one.
            <View className="gap-3 rounded-2xl bg-surface p-4.5">
              <Text className="font-body-semibold text-base text-text">{p.emptyTitle}</Text>
              <Text className="font-body text-[13px] leading-5 text-text-muted">{p.emptyText}</Text>
              <Button className="mt-1 self-start" onPress={() => openPlanForm()}>
                {p.newPlan}
              </Button>
            </View>
          )
        ) : (
          !!targets.error && <Notice text={errorMessage(targets.error, lang)} action={retry(targets)} />
        )}
      </Loaded>

      </Tile>

      <Tile i={4} entrance={entrance} onLayout={placed('practice')}>
      <SectionHeader
        title={pw.myPractice}
        action={
          !!practices.data?.length && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={pw.practiceLabel(pw.everything)}
              onPress={() => openPracticeStart({}, pw.everything)}
              className="h-10 flex-row items-center gap-1.5 rounded-full bg-surface px-3.5 active:scale-97"
            >
              <PlusIcon color={colors.text} size={16} />
              <Text className="font-body-medium text-sm text-text">{pw.practice}</Text>
            </Pressable>
          )
        }
      />
      <Loaded loading={practices.loading && !practices.data} placeholder={<Skeleton className="h-24 rounded-xl" />}>
        {practices.data ? (
          <PracticeSection sessions={practices.data} whatOf={practiceName} lang={lang} />
        ) : (
          !!practices.error && <Notice text={errorMessage(practices.error, lang)} action={retry(practices)} />
        )}
      </Loaded>
      </Tile>

      <Tile i={5} entrance={entrance} onLayout={placed('library')}>
      <SectionHeader
        title={t.library}
        action={
          <Pressable
            accessibilityRole="button"
            disabled={upload.state === 'uploading'}
            onPress={() => void addBook()}
            className={`h-10 flex-row items-center gap-1.5 rounded-full bg-surface px-3.5 active:scale-97 ${upload.state === 'uploading' ? 'opacity-45' : ''}`}
          >
            <PlusIcon color={colors.text} size={16} />
            <Text className="font-body-medium text-sm text-text">{lib.addBook}</Text>
          </Pressable>
        }
      />
      <UploadStatus state={upload.state} fileName={upload.fileName} progress={upload.progress} error={upload.error} lang={lang} />
      <Loaded
        loading={books.loading && !books.data}
        placeholder={
          <View className="flex-row gap-2.5">
            <Skeleton className="h-53 w-38 rounded-xl" />
            <Skeleton className="h-53 w-38 rounded-xl" />
          </View>
        }
      >
        {books.data ? (
          books.data.length > 0 ? (
            tablet ? (
              // TabletHome: a grid, four across.
              <View style={{ gap }}>
                {rows(books.data, 4).map(row => (
                  <View key={row[0].uid} className="flex-row" style={{ gap }}>
                    {row.map(book => (
                      <BookCard
                        key={book.uid}
                        book={book}
                        learned={learnedByBook.get(book.uid)}
                        at={continueAt && continueAt.resourceUid === book.uid ? continueAt.pageIndex : undefined}
                        lang={lang}
                        onRemove={onRemoveBook}
                        width={bookWidth}
                      />
                    ))}
                  </View>
                ))}
              </View>
            ) : (
            // Edge to edge, the first card lined up with the page's gutter.
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-3.5" contentContainerClassName="gap-2.5 px-3.5">
              {books.data.map(book => (
                <BookCard
                  key={book.uid}
                  book={book}
                  learned={learnedByBook.get(book.uid)}
                  at={continueAt && continueAt.resourceUid === book.uid ? continueAt.pageIndex : undefined}
                  lang={lang}
                  onRemove={onRemoveBook}
                />
              ))}
            </ScrollView>
            )
          ) : (
            <Notice text={t.libraryEmpty} />
          )
        ) : (
          !!books.error && <Notice text={errorMessage(books.error, lang)} action={retry(books)} />
        )}
      </Loaded>

      </Tile>

      {progress.data && listedSubjects.status !== 'loading' && (
        <Tile i={6} entrance={entrance}>
          <SectionHeader
            title={t.subjects}
            action={
              subjects.length > 0 && (
                <Pressable
                  accessibilityRole="link"
                  onPress={() => router.push('/subjects')}
                  className="h-10 justify-center rounded-full bg-surface px-3.5 active:scale-97"
                >
                  <Text className="font-body-medium text-sm text-text">{LEARNING_WORDS[lang].seeAll}</Text>
                </Pressable>
              )
            }
          />
          {subjects.length > 0 ? (
            tablet ? (
              // TabletHome's bento: the most learned wide beside the next two,
              // then four across.
              <View style={{ gap }}>
                {[subjects.slice(0, 3), ...rows(subjects.slice(3), 4)].map((row, r) => (
                  <View key={row[0].subjectKey} className="flex-row" style={{ gap }}>
                    {row.map((subject, i) => (
                      <SubjectTile key={subject.subjectKey} subject={subject} lang={lang} tablet wide={r === 0 && i === 0} />
                    ))}
                    {Array.from({ length: (r === 0 ? 3 : 4) - row.length }, (_, i) => (
                      <View key={i} className="flex-1" />
                    ))}
                  </View>
                ))}
              </View>
            ) : (
            <View className="flex-row flex-wrap gap-2.5">
              {subjects.map(subject => (
                <SubjectTile key={subject.subjectKey} subject={subject} lang={lang} />
              ))}
            </View>
            )
          ) : (
            <Notice text={t.nothingYet} />
          )}
        </Tile>
      )}
    </Animated.ScrollView>
    <CompactHeader
      shown={compact}
      top={insets.top}
      sections={[
        { key: 'plans', label: p.title },
        { key: 'practice', label: pw.myPractice },
        { key: 'library', label: t.library },
      ]}
      current={current}
      onSection={toSection}
      profile={active}
      onProfile={openAccount}
      profileLabel={t.profile}
      inset={layout.inset}
    />
    </View>
  );
}

// The greeting's height: scrolled past it, the slim header comes.
const GREETING_HEIGHT = 72;
// The banner's padding above its icon's row (p-4.5).
const BANNER_PADDING = 18;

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

// Two by two, for the tiles' rows.
function pairs<T>(list: T[]): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < list.length; i += 2) rows.push(list.slice(i, i + 2));
  return rows;
}
