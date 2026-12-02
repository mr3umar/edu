import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../ui/text';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { Link, router } from 'expo-router';
import { gemFill, levelCounts, sectionCounts, type BookDetails, type BookSection } from '@edu-ai/core/api/bookDetails';
import { useBookPlans, useBookPractices } from '@edu-ai/core/api/learning';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { usePracticeName } from '@edu-ai/core/hooks/usePracticeName';
import { useSectionFold } from '@edu-ai/core/hooks/useSectionFold';
import type { AppLang } from '@edu-ai/core/lang';
import { BOOK_WORDS } from '@edu-ai/core/lib/bookWords';
import { PLAN_WORDS, planPlace } from '@edu-ai/core/lib/planWords';
import { ringPractices } from '@edu-ai/core/lib/practiceList';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import type { LearningTarget } from '@edu-ai/core/api/learning';
import { motion } from '../../lib/motion';
import { openPlanWizard } from '../../lib/openedPlan';
import { openPracticeStart } from '../../lib/openedPractice';
import { useSailorColors, useThemeColors } from '../../lib/theme';
import { useSailor } from '../../lib/appStyle';
import { useSailorRing } from '../../lib/sailor';
import { BackIcon, BookOpenIcon, ChevronDownIcon, FlagIcon, QuestionIcon } from '../companion/icons';
import { Cover } from '../home/BookCard';
import { SailorCover } from '../sailor/SailorBook';
import { useLibraryIndex } from '@edu-ai/core/hooks/useLibraryIndex';
import { planNatures, planSeas } from '@edu-ai/core/lib/sailorPlanLayers';
import { PlanCard, PlanRow } from '../home/PlanCard';
import { PracticeCards } from '../home/PracticeSection';
import { GemIcon } from '../learning/GemIcon';
import { Loaded, Skeleton } from '../ui/loaded';
import { Notice } from '../ui/notice';
import { SectionHeader } from '../ui/section-header';
import { Fraction, LearnedPanel } from './LearnedPanel';
import { textDirStyle } from '../../lib/textDir';

// The book page's parts (docs/book-details.md; the web's
// components/h/book/BookParts), drawn in look H. What they show is core's
// (api/bookDetails, useBookPlans, useBookPractices); they only draw it.

// --- The header card -------------------------------------------------------

// New plan in the book's header: hidden for now (the user, 2026-11-30, the web's); kept in code.
const BOOK_NEW_PLAN = false;
// Practise hidden too (the user, 2026-12-01, the web's: practice is the page's own section now); kept in code. With Open
// alone, the foot is one row: Open, then what's learned.
const BOOK_PRACTISE = false;
const BOOK_OPEN_ALONE = !BOOK_NEW_PLAN && !BOOK_PRACTISE;

// The cover beside the title and subtitle and the learned card (with All
// items), then Practise, New plan and Open (the main one, last), equal, in
// one row across the card.
export function BookHero({ details, lang }: { details: BookDetails; lang: AppLang }) {
  const t = BOOK_WORDS[lang];
  const colors = useThemeColors();
  const { book } = details;
  const title = book.title ?? '';
  const subtitle = book.subtitle?.trim();
  // The kids' theme (docs/kids-theme.md, The book page): the library's cover (its colour by its place there), the
  // buttons on the sea's tint (Practise) and sand (New plan), the card with the hairline.
  const sailor = useSailor(), ring = useSailorRing(), pairs = useSailorColors().pairs;
  const index = useLibraryIndex(book.uid);
  const counts = levelCounts(details.items);
  const learned = counts.high + counts.medium;
  return (
    <View className="gap-3.5 rounded-[28px] bg-surface p-4" style={sailor && ring ? { boxShadow: ring } : undefined}>
      <View className="flex-row gap-4">
        {sailor ? (
          <View className="self-start"><SailorCover uid={book.uid} title={title} url={book.thumbnailUrl} index={index} width={92} bare /></View>
        ) : (
        <View className="w-24 self-start overflow-hidden rounded-2xl">
          <Cover url={book.thumbnailUrl} height={134} />
        </View>
        )}
        <View className="flex-1 gap-2.5">
          <Text accessibilityRole="header" className="font-title text-[22px] leading-8 text-text" style={textDirStyle(textDirection(title))}>{title}</Text>
          {!!subtitle && <Text className="-mt-1 font-body text-[15px] leading-6 text-text-muted" style={textDirStyle(textDirection(subtitle))}>{subtitle}</Text>}
        </View>
      </View>
      {/* The book's knowledge (the user, 2026-11-30, the web's; in place of the learned panel and its bar): a link to its
          items, the gem and a line of how many are learned (medium or high). */}
      {/* (Open alone: one row, Open first (the main action, its own width), then what's learned, short, taking the rest:
          the user, 2026-12-01, the canvas's "Book header" B with the two swapped; the web's) */}
      <View className="flex-row gap-2">
      {BOOK_OPEN_ALONE && (
        <HeroButton label={t.openBook} primary alone onPress={() => router.push({ pathname: '/book/[uid]', params: { uid: book.uid } })}>
          <BookOpenIcon color={colors['primary-foreground']} size={16} />
        </HeroButton>
      )}
      <Link href={{ pathname: '/books/[uid]/items', params: { uid: book.uid } }} asChild>
        <Pressable accessibilityRole="link" className={`min-h-12 flex-1 flex-row items-center gap-2.5 px-4 active:scale-[0.98] ${sailor ? 'rounded-[20px]' : 'rounded-[18px] bg-surface-2'}`} style={sailor ? { backgroundColor: pairs['sea-tint'] } : undefined}>
          <GemIcon size={sailor ? 22 : 20} />
          <Text numberOfLines={1} className="flex-1 font-body-semibold text-[15px] text-text" style={{ fontVariant: ['tabular-nums'] }}>{BOOK_OPEN_ALONE ? t.learnedHere(learned) : t.learnedInBook(learned)}</Text>
          <BackIcon color={colors['text-muted']} size={16} rtl={lang !== 'ar'} />
        </Pressable>
      </Link>
      </View>
      {!BOOK_OPEN_ALONE && <View className="flex-row gap-2">
        {BOOK_PRACTISE && <HeroButton label={t.practise} tint={sailor ? { bg: pairs['sea-tint'], ink: pairs['sea-ink'] } : undefined} onPress={() => openPracticeStart({ from: 'book', bookUid: book.uid })}>
          <QuestionIcon color={sailor ? pairs['sea-ink'] : colors.text} size={16} />
        </HeroButton>}
        {BOOK_NEW_PLAN && (
          <HeroButton label={PLAN_WORDS[lang].newPlan} tint={sailor ? { bg: pairs['sand-tint'], ink: pairs['sand-ink'] } : undefined} onPress={() => openPlanWizard({ from: 'book', bookUid: book.uid })}>
            <FlagIcon color={sailor ? pairs['sand-ink'] : colors.text} size={16} />
          </HeroButton>
        )}
        <HeroButton label={t.openBook} primary onPress={() => router.push({ pathname: '/book/[uid]', params: { uid: book.uid } })}>
          <BookOpenIcon color={colors['primary-foreground']} size={16} />
        </HeroButton>
      </View>}
    </View>
  );
}

// (`alone`: its own width, not a share of a row)
function HeroButton({ label, onPress, primary = false, alone = false, tint, children }: { label: string; onPress: () => void; primary?: boolean; alone?: boolean; tint?: { bg: string; ink: string }; children: React.ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={`flex-row items-center justify-center gap-1.5 rounded-[18px] active:scale-97 ${alone ? 'h-12 px-5' : 'h-13 flex-1 px-2'} ${primary ? 'bg-primary' : tint ? '' : 'bg-surface-2'}`}
      style={tint ? { backgroundColor: tint.bg } : undefined}
    >
      {children}
      <Text numberOfLines={1} className={`shrink font-body-semibold text-sm ${primary ? 'text-primary-foreground' : 'text-text'}`} style={tint ? { color: tint.ink } : undefined}>{label}</Text>
    </Pressable>
  );
}

// --- خططي: this book's plans -------------------------------------------------

// Home's plan cards narrowed to the book, in a row to swipe, each headed by what it covers in the book (the book's
// title would repeat the page's); hidden when it has none.
export function BookPlans({ book, lang }: { book: BookDetails['book']; lang: AppLang }) {
  const t = PLAN_WORDS[lang];
  const b = BOOK_WORDS[lang];
  const plans = useBookPlans(book.uid);
  const withBook = useMemo(
    () => plans.data?.map(plan => (plan.book || plan.scope.books.length > 1 ? plan : ({ ...plan, book } as LearningTarget))),
    [plans.data, book],
  );
  // (the kids' theme: the picture cards one across, each its own sea and nature, as home's)
  const sailorPlans = useSailor();
  const seas = useMemo(() => planSeas((withBook ?? []).map(plan => plan.uid)), [withBook]);
  const natures = useMemo(() => planNatures((withBook ?? []).map(plan => plan.uid)), [withBook]);
  if (!withBook?.length && !plans.error) return null;
  return (
    <View className="gap-2.5">
      <SectionHeader title={t.title} subtitle={b.plansLine} />
      <Loaded loading={plans.loading && !plans.data} placeholder={<Skeleton className="h-[132px] rounded-3xl" />}>
        {withBook ? (
          // One row to swipe, both looks (as home's); each headed by what it covers (its sections or topics), else the
          // plan's name: no page range on the cards (the user, 2026-11-25).
          <PlanRow single={withBook.length === 1}>
            {withBook.map((plan, i) => (
              <PlanCard key={plan.uid} target={plan} lang={lang} title={planPlace(plan, lang, { pages: false })} tile seaAt={sailorPlans ? seas[i] : undefined} nature={sailorPlans ? natures[i] : undefined} />
            ))}
          </PlanRow>
        ) : (
          !!plans.error && <Notice text={errorMessage(plans.error, lang)} action={{ label: b.retry, onPress: plans.reload }} />
        )}
      </Loaded>
    </View>
  );
}

// --- تماريني: this book's practice --------------------------------------------

// As home's: the sessions as a row of rings, ending with a tile to every session; hidden when the book has none.
export function BookPractice({ bookUid, lang }: { bookUid: string; lang: AppLang }) {
  const t = PRACTICE_WORDS[lang];
  const b = BOOK_WORDS[lang];
  const practices = useBookPractices(bookUid);
  const whatOf = usePracticeName(lang);
  // Home's section, moved here (the user, 2026-11-30, the web's): a card to start each type on this book, then the row
  // to every session; no + in its header (the cards start one); shown at once (the start cards need no list; waiting,
  // the contents came first and were pushed down as it loaded, the user 2026-11-30, the web's).
  return (
    <View className="gap-2.5">
      <SectionHeader title={t.myPractice} subtitle={b.practiceLine} />
      {practices.error && !practices.data ? (
        <Notice text={errorMessage(practices.error, lang)} action={{ label: b.retry, onPress: practices.reload }} />
      ) : (
        <PracticeCards rings={practices.data ? ringPractices(practices.data) : []} whatOf={whatOf} lang={lang} entry={{ from: 'book', bookUid }} />
      )}
    </View>
  );
}

// --- الأقسام: the sections ---------------------------------------------------

// The book's sections in one card, a divider between them: each its title
// with its learned of all and gem, and its pages (a pill opening the book at
// its start); its sub-sections as indented lines (folding: the title with a
// chevron, on its leading edge, opens them, core's useSectionFold). No topics (2026-11-13, the
// user's call, both apps: the book page and the reader's contents; topics
// are on the items page). `onOpenPage`: in the reader's contents (it turns
// its own page) instead of opening the reader. `bare`: no heading of its own.
export function BookSections({ details, lang, onOpenPage, bare = false }: {
  details: BookDetails;
  lang: AppLang;
  onOpenPage?: (pageIndex: number) => void;
  bare?: boolean;
}) {
  const t = BOOK_WORDS[lang];
  const bookUid = details.book.uid;
  const fold = useSectionFold(details);
  const sailor = useSailor();
  const openPage = onOpenPage ?? ((pageIndex: number) => router.push({ pathname: '/book/[uid]', params: { uid: bookUid, at: String(pageIndex) } }));
  if (details.sections.length === 0) return <Notice text={t.noTopics} />;
  if (sailor && !bare) return <SailorSectionRoute details={details} lang={lang} onOpenPage={openPage} />;
  const anyFolds = details.sections.some(section => fold.foldable(section));
  return (
    <View className="gap-3.5">
      {!bare && <Text accessibilityRole="header" className="mt-2.5 px-1 font-title text-[22px] text-text">{t.sections}</Text>}
      {/* (Bare, in a sheet of its own surface: narrower sides, the sheet's own kept.) */}
      <View className={`rounded-3xl bg-surface ${bare ? 'px-3' : 'px-4'}`}>
        {details.sections.map((section, i) => {
          const foldable = fold.foldable(section);
          const open = foldable ? fold.isOpen(section) : true;
          return (
            <Animated.View key={`s${section.index}`} layout={LinearTransition.duration(motion.standard)} className={`py-2.5 ${i > 0 ? 'border-t border-border' : ''}`}>
              <SectionHead section={section} lang={lang} onOpenPage={openPage} fold={foldable ? { open, onToggle: () => fold.toggle(section) } : undefined} chevronRoom={anyFolds && !foldable} />
              {!!section.children?.length && open && (
                <Animated.View entering={FadeIn.duration(motion.standard)} exiting={FadeOut.duration(motion.quick)} className="ps-4 pt-2">
                  {section.children.map((child, c) => (
                    <View key={`c${child.index}`} className={`py-2 ${c > 0 ? 'border-t border-surface-3' : ''}`}>
                      <SectionHead section={child} lang={lang} onOpenPage={openPage} child />
                    </View>
                  ))}
                </Animated.View>
              )}
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}

// A section's heading: its title (a child's a step smaller), a main one's
// learned of all and gem, and its pages (a pill opening the book there).
function SectionHead({ section, lang, child = false, fold, onOpenPage, chevronRoom = false }: {
  section: BookSection;
  lang: AppLang;
  child?: boolean;
  fold?: { open: boolean; onToggle: () => void };
  onOpenPage: (pageIndex: number) => void;
  // Some sections in the card fold (their chevron leads): keep its room, so the titles line up.
  chevronRoom?: boolean;
}) {
  const t = BOOK_WORDS[lang];
  const colors = useThemeColors();
  const pages = section.fromPage ? t.pageRange(section.fromPage, section.toPage) : undefined;
  const counts = !child ? sectionCounts(section) : undefined;
  // The text font, regular: a row of the list, not a title (2026-11-13; the web's).
  const titleClass = child ? 'font-body text-[15px] text-text-muted' : 'font-body text-base leading-6 text-text';
  return (
    <View className="flex-row items-center justify-between gap-3">
      {fold ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: fold.open }}
          accessibilityLabel={`${fold.open ? t.hideSection(section.title) : t.showSection(section.title)} (${t.subSections(section.children?.length ?? 0)})`}
          onPress={fold.onToggle}
          className="-mx-1.5 min-h-11 shrink flex-row items-center gap-2 rounded-xl px-1.5 active:scale-[0.98]"
        >
          {/* The chevron on the leading edge, before the title. */}
          <View style={{ transform: [{ rotate: fold.open ? '180deg' : '0deg' }] }}>
            <ChevronDownIcon color={colors['text-muted']} />
          </View>
          <Text className={`shrink ${titleClass}`} style={textDirStyle(textDirection(section.title))}>{section.title}</Text>
        </Pressable>
      ) : (
        // Lined up with its folding neighbours' titles (`chevronRoom`: their chevron's room kept).
        // The same box as a folding one's (its 44 row, the name centred in it), without the button.
        <View className={`shrink justify-center ${child ? '' : 'min-h-11'}`} style={{ paddingStart: chevronRoom ? 26 : 0 }}>
          <Text accessibilityRole="header" className={titleClass} style={textDirStyle(textDirection(section.title))}>{section.title}</Text>
        </View>
      )}
      <View className="shrink-0 flex-row items-center gap-2.5">
        {counts && counts.total > 0 && (
          <View accessible accessibilityLabel={`${t.learned} ${counts.learned} ${t.learnedOf(counts.total)}`} className="flex-row items-center gap-1">
            <Fraction value={counts.learned} total={counts.total} />
            <GemIcon size={16} fill={gemFill(counts.learned, counts.total)} />
          </View>
        )}
        {pages &&
          (section.startIndex !== undefined ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.openSection(section.title, pages)}
              onPress={() => onOpenPage(section.startIndex!)}
              className={`flex-row items-center gap-1.5 rounded-full bg-surface-2 active:scale-97 ${child ? 'h-8 px-2.5' : 'h-9 px-3'}`}
            >
              <BookOpenIcon color={colors['text-muted']} size={child ? 14 : 16} />
              <Text className={`font-body-medium text-text ${child ? 'text-xs' : 'text-[13px]'}`} style={{ fontVariant: ['tabular-nums'] }}>{pages}</Text>
            </Pressable>
          ) : (
            <Text className="font-body text-[13px] text-text-faint" style={{ fontVariant: ['tabular-nums'] }}>{pages}</Text>
          ))}
      </View>
    </View>
  );
}

// The kids' theme «البحّار»'s contents as a route (docs/kids-theme.md, The book page; the web's SailorSectionRoute): each
// section its name (its numbered stop on a dotted line dropped, the user 2026-11-30: the titles get the width) with its
// pages at the line's end (opens the book there; lined up with its sub-sections' pages), the learned count right under
// it, then its sub-sections as the standard look's (indented rows with their pages, folding as there: the title with a
// chevron opens them; the user, 2026-11-20).
function SailorSectionRoute({ details, lang, onOpenPage }: { details: BookDetails; lang: AppLang; onOpenPage: (pageIndex: number) => void }) {
  const t = BOOK_WORDS[lang];
  const fold = useSectionFold(details);
  const colors = useThemeColors(), c = useSailorColors(), ring = useSailorRing();
  return (
    <View className="gap-3.5">
      <Text accessibilityRole="header" className="mt-2.5 px-1 font-title text-[20px] text-text">{t.sections}</Text>
      <View className="rounded-3xl bg-surface px-4 py-1.5" style={ring ? { boxShadow: ring } : undefined}>
        {details.sections.map(section => {
          const counts = sectionCounts(section);
          const pages = section.fromPage ? t.pageRange(section.fromPage, section.toPage) : undefined;
          const folds = fold.foldable(section), open = folds ? fold.isOpen(section) : true;
          return (
            // (no route or numbered stops any more, Sailor 1 & 2: their room given to the titles; the user, 2026-11-30, the web's)
            <Animated.View key={`s${section.index}`} layout={LinearTransition.duration(motion.standard)} className="flex-row items-start py-2.5">
              <View className="flex-1 gap-0.5">
                {/* its title and its pages on one line, the pages at the column's end (lined up with its sub-sections') */}
                <View className="min-h-9 flex-row items-center justify-between gap-3">
                  {folds ? (
                    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }}
                      accessibilityLabel={`${open ? t.hideSection(section.title) : t.showSection(section.title)} (${t.subSections(section.children?.length ?? 0)})`}
                      onPress={() => fold.toggle(section)} className="-mx-1.5 min-h-9 shrink flex-row items-center gap-1.5 rounded-xl px-1.5 active:scale-[0.98]">
                      <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}><ChevronDownIcon color={colors['text-muted']} /></View>
                      <Text className="shrink font-body text-base text-text" style={textDirStyle(textDirection(section.title))}>{section.title}</Text>
                    </Pressable>
                  ) : (
                    <Text accessibilityRole="header" className="shrink font-body text-base text-text" style={textDirStyle(textDirection(section.title))}>{section.title}</Text>
                  )}
                  {!!pages && (section.startIndex !== undefined ? (
                    <Pressable accessibilityRole="link" accessibilityLabel={t.openSection(section.title, pages)} onPress={() => onOpenPage(section.startIndex!)}
                      className="h-9 flex-row items-center gap-1.5 rounded-full px-3 active:scale-97" style={{ backgroundColor: c.pairs['sea-tint'] }}>
                      <BookOpenIcon color={c.pairs['sea-ink']} size={16} />
                      <Text className="font-body-semibold text-[13px]" style={{ color: c.pairs['sea-ink'], fontVariant: ['tabular-nums'] }}>{pages}</Text>
                    </Pressable>
                  ) : (
                    <Text className="font-body text-[13px] text-text-faint">{pages}</Text>
                  ))}
                </View>
                {counts.total > 0 && (
                  <View accessible accessibilityLabel={`${t.learned} ${counts.learned} ${t.learnedOf(counts.total)}`} className="flex-row items-center gap-1">
                    <GemIcon size={14} fill={gemFill(counts.learned, counts.total)} />
                    <Text className="font-body text-[13px] text-text-muted" style={{ fontVariant: ['tabular-nums'] }}>{counts.learned} {t.ofTotal(counts.total)}</Text>
                  </View>
                )}
                {/* its sub-sections, as the standard look's: folding with the title, or always shown */}
                {!!section.children?.length && open && (
                  <Animated.View entering={FadeIn.duration(motion.standard)} exiting={FadeOut.duration(motion.quick)} className="ps-4 pt-1.5">
                    {section.children.map((child, k) => (
                      <View key={`c${child.index}`} className={`py-2 ${k > 0 ? 'border-t border-surface-3' : ''}`}>
                        <SectionHead section={child} lang={lang} onOpenPage={onOpenPage} child />
                      </View>
                    ))}
                  </Animated.View>
                )}
              </View>
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}
