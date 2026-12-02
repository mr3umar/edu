import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLearningProgress, useMyBooks } from '@edu-ai/core/api/learning';
import { useProfiles } from '@edu-ai/core/api/profiles';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { useHomeWords } from '@edu-ai/core/lib/homeWords';
import { userSubjects } from '@edu-ai/core/lib/learningWords';
import { useSubjects } from '@edu-ai/core/api/subjects';
import { PLAN_WORDS } from '@edu-ai/core/lib/planWords';
import { AccountButton } from '../components/h/account/AccountSheet';
import { Loaded, Skeleton } from '../components/h/Loaded';
import { Notice } from '../components/h/Notice';
import { CompactHeader, type HomeSection } from '../components/h/home/CompactHeader';
import { CompanionBanner } from '../components/h/home/CompanionBanner';
import { HOME_COMPANION_BANNER } from '@edu-ai/core/lib/homeBlocks';
import { cn } from '../lib/utils';
import { HomeLibrary } from '../components/h/home/Library';
import { HomePlans } from '../components/h/home/Plans';
import { SubjectCard } from '../components/h/SubjectCard';
import { SectionHeader } from '../components/h/SectionHeader';
import { LearningDays } from '../components/h/home/LearningDays';
import { getAppLang, type AppLang } from '../lib/appLanguage';
import { useAppStyle, useAppStylePicked } from '../lib/appStyle';
import { useScheme } from '../components/h/useScheme';
import { sailorV2Hero } from '../lib/sailorV2Archive';
import { nHomeHeight, nSkyTop } from '@edu-ai/core/lib/sailorNScene';
import { useWindowWidth } from '../lib/useWindowWidth';
import { WelcomeScene } from '../components/sailor/WelcomeScene';

// The web's own words (its footer, the guest's name); the rest is core's HOME_WORDS.
const COPY = {
  ar: {
    brand: 'المعلّم الذكي',
    guest: 'زائر',
    footerTagline: 'منصّة تعليمية مدعومة بالذكاء الاصطناعي',
    footerRights: `© ${new Date().getFullYear()} جميع الحقوق محفوظة`,
  },
  en: {
    brand: 'AI Tutor',
    guest: 'Guest',
    footerTagline: 'An AI-powered learning platform',
    footerRights: `© ${new Date().getFullYear()} All rights reserved`,
  },
} as const;

// The knowledge map section is hidden on the home page in all themes (the user, 2026-11-30); kept in code.
// The slim header (scrolled past the greeting: the section pills, the profile button) off, every look (the user,
// 2026-11-30: home is short now, three blocks); kept in code. The greeting still fades as the week card reaches it.
const SHOW_SLIM_HEADER = false;
const SHOW_MAP = false;

// Home in look H (docs/design-system.md; the phone's home and its
// tablet's: the canvas's HomeV2, HomeV2Scrolled, TabletHome), the web's
// behaviour kept: its bar (brand; the avatar opening the account sheet,
// language in it: the user's call) and greeting, the
// five blocks (the user's call, 2026-10-30, the phone's too): the
// companion's banner (where to go on) and this week, the plans (each with
// Continue, its sheet and form the web's), the library (a grid, options,
// upload and remove dialogs), my practice (only a session to carry on, else
// the row to every session); the journey and the subjects are the learning
// page's; the subjects at the end (with See all); the footer. Scrolled past the greeting, the slim header with Plans
// / Library / Practice / Map (the phone's). Each section loads on its own, without
// flicker.
export default function HomeView() {
  // The language: chosen in the account sheet (it reloads the page in it).
  const lang: AppLang = getAppLang();
  const t = COPY[lang];
  const h = useHomeWords(lang);
  const { active } = useProfiles();
  const name = active?.user?.name || t.guest;

  const progress = useLearningProgress();
  const library = useMyBooks(true, { whileProcessing: true });
  const books = library.data;
  const learnedByBook = useMemo(() => new Map((progress.data?.resources ?? []).map(r => [r.resourceUid, r.learned])), [progress.data]);
  const listed = useSubjects();
  const subjects = userSubjects(listed, progress.data?.subjects);

  // Where to go on: the progress's, the page as printed (the library's copy).
  const continueAt = progress.data?.continue;
  const continueBook = continueAt && books?.find(book => book.uid === continueAt.resourceUid);
  const banner = continueAt && {
    title: continueBook?.title || continueAt.resourceTitle || '',
    page: String(continueBook?.pages?.[continueAt.pageIndex]?.index ?? continueAt.pageIndex + 1),
    bookUid: continueAt.resourceUid,
    position: continueAt.pageIndex,
  };

  // The week card meeting the pinned greeting: the slim header, its pill on the section in view.
  const weekRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const plansRef = useRef<HTMLDivElement>(null);
  const libraryRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  // No pill until its section is reached: the header comes in on the week card, before خططي (the user, 2026-11-25).
  const [current, setCurrent] = useState<HomeSection>();
  useEffect(() => {
    const onScroll = () => {
      // The home hero's depth (the kids' theme's scene, H's light; styles.css), as a CSS variable (no re-render).
      document.documentElement.style.setProperty('--home-scroll', String(Math.min(window.scrollY, 420)));
      // The greeting stays pinned (below): the slim header comes in as the week card reaches the bar's foot, before
      // the card passes over it (the user, 2026-11-25).
      const pinnedBottom = headerRef.current?.getBoundingClientRect().bottom ?? 0;
      setCompact((weekRef.current?.getBoundingClientRect().top ?? Infinity) < pinnedBottom + 8);
      const at = (ref: React.RefObject<HTMLDivElement | null>) => (ref.current?.getBoundingClientRect().top ?? Infinity) <= 64 + 24;
      // Scrolled to the end: the last section, the map, or the plans while the map is hidden (it may never reach the top).
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      setCurrent(atEnd ? (mapRef.current ? 'map' : 'plans') : at(mapRef) ? 'map' : at(plansRef) ? 'plans' : at(libraryRef) ? 'library' : undefined);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.documentElement.style.removeProperty('--home-scroll');
    };
  }, []);
  const toSection = (key: HomeSection) => {
    const element = { plans: plansRef, library: libraryRef, map: mapRef }[key].current;
    if (!element) return;
    window.scrollTo({ top: element.getBoundingClientRect().top + window.scrollY - 64 - 4, behavior: 'smooth' });
  };

  const retry = (load: { reload: () => void }) => ({ label: h.retry, onClick: load.reload });
  // The kids' theme «البحّار» (docs/kids-theme.md): the welcome scene behind (H: the tinted hero)
  // the bar and the greeting, the weekly card over its bottom edge.
  const sailor = useAppStyle() === 'sailor';
  // Sailor 2 by day with the N hero: the scene is trimmed (core nHomeHeight), so the weekly card and the page sit higher.
  const windowWidth = useWindowWidth();
  const picked = useAppStylePicked();
  const scheme = useScheme();
  const heroPick = sailorV2Hero.use() ?? 'n';
  const nHero = picked === 'sailorV2' && scheme !== 'dark' && heroPick === 'n';
  const greetingRoom = nHero ? { minHeight: Math.max(0, nHomeHeight(windowWidth) - 86 - 94) } : undefined;
  // Over the top of the page (a fast scroll bouncing past it), the sky's own top colour, not the page's (the user,
  // 2026-11-29): set on <html>, which the browser paints beyond the page; the body keeps the page's colour.
  const skyTop = nHero ? nSkyTop(windowWidth) : undefined;
  useEffect(() => {
    if (!skyTop) return;
    const root = document.documentElement;
    // the colour itself the scene's top line (what shows in a bounce past the top), the page's own colour under the
    // foot where a browser paints the picture there too (the bounce kept)
    root.style.backgroundColor = skyTop;
    root.style.backgroundImage = 'linear-gradient(180deg, transparent 50%, var(--color-bg) 50%)';
    return () => { root.style.backgroundColor = ''; root.style.backgroundImage = ''; };
  }, [skyTop]);

  return (
    <div className="relative flex min-h-dvh flex-col bg-bg">
      {sailor ? <WelcomeScene className="pointer-events-none absolute inset-x-0 top-0" /> : (
        // H's hero (the user's pick 2026-11-25, option O of the canvas's "Home hero · H"): the page's colour at the
        // top, the accent's light rising to a straight edge at its foot; the weekly card over that edge, as on Sailor's scene.
        // Depth as Sailor's scene (the user, 2026-11-25): the edge scrolls with the page, the light inside lags behind.
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[268px] overflow-hidden">
          <div className="h-hero h-hero-depth absolute inset-0" />
        </div>
      )}
      {/* The boards' fade under the deck, so cards slip under it softly. */}
      {sailor && <div aria-hidden className="sailor-deck-fade pointer-events-none fixed inset-x-0 bottom-0 z-[5] h-[132px]" />}
      {/* The web's bar, in H: on the page's colour, its content in the column. */}
      {/* The greeting, the total and the profile button stay put while the page slides over them (the user, 2026-11-25,
          both looks: the bar and the greeting below sticky; main isolated with the greeting under its cards, so the cards
          slide over both), until the slim header comes in (as the week card reaches them, before it covers them);
          then they fade out. */}
      <header ref={headerRef} className={cn('sticky top-0 shrink-0 transition-opacity duration-200', compact && 'pointer-events-none opacity-0')}>
        <div className="mx-auto flex h-[84px] w-full max-w-[834px] items-center justify-between gap-4 px-3.5 pt-5 sm:px-8">
          {/* The greeting where the brand was, beside the profile picture (Sailor's boards; H's too since 2026-11-25).
              One greeting at every hour (the user's call, 2026-11-15): the scene follows light / dark, not
              the clock, so «مساء الخير» over the sunrise would contradict it. */}
          <span className="flex min-w-0 flex-col px-1">
            <span className="text-[15px] text-text-muted">{h.welcome}</span>
            <span className="truncate font-title text-[28px] font-semibold leading-tight text-text">{name}</span>
          </span>
          {/* The picture itself rides the layer below (over the cards, so it stays tappable); this keeps its room. */}
          <span aria-hidden className={cn('shrink-0', sailor ? 'size-12' : 'size-11')} />
        </div>
      </header>
      {/* main is isolated and paints over the bar, so a card sliding up takes the taps meant for the profile
          picture. It rides its own layer in the bar's place, over the cards, and fades out with the greeting. */}
      <div
        inert={compact || undefined}
        className={cn('pointer-events-none fixed inset-x-0 top-0 z-30 transition-opacity duration-200', compact && 'opacity-0')}
      >
        <div className="mx-auto flex h-[84px] w-full max-w-[834px] items-center justify-end px-3.5 pt-5 sm:px-8">
          <span className="pointer-events-auto"><AccountButton lang={lang} /></span>
        </div>
      </div>

      <main className="relative isolate mx-auto flex w-full max-w-[834px] flex-1 flex-col gap-2.5 px-3.5 pb-28 sm:gap-3.5 sm:px-8">
        <div style={greetingRoom} className={cn('sticky top-[84px] -z-10 flex flex-col px-1 pb-2 pt-1 transition-opacity duration-200', sailor ? 'sailor-greeting' : 'h-greeting', compact && 'pointer-events-none opacity-0')}>
          {/* (The greeting is in the bar; this keeps the room down to the weekly card. No total of what's learned under
              the name any more: the user, 2026-11-29, every look.) */}
        </div>

        {/* The five-block home (the user's call, 2026-10-30, the phone's
            too): the banner (the one thing to do next) beside this week (as
            tall as each other; on a narrow screen one under the other, the
            banner first), the plans, the library, practice to carry on (the
            journey and the subjects are the learning page's). */}
        {/* (The banner hidden for now: core's HOME_COMPANION_BANNER; this week alone, full width.) */}
        <div ref={weekRef} className={cn('grid gap-2.5 sm:gap-3.5', HOME_COMPANION_BANNER && 'sm:grid-cols-2')}>
          <Loaded loading={progress.loading && !progress.data} placeholder={<Skeleton className="h-[176px] rounded-3xl sm:w-[400px] sm:justify-self-start" />}>
            {progress.data ? (
              <LearningDays progress={progress.data} lang={lang} className="sm:h-full sm:w-[400px] sm:justify-self-start" />
            ) : (
              !!progress.error && <Notice text={errorMessage(progress.error, lang)} action={retry(progress)} />
            )}
          </Loaded>
          {HOME_COMPANION_BANNER && <CompanionBanner lang={lang} continueAt={banner} className="order-first sm:order-none sm:h-full" />}
        </div>

        <div ref={libraryRef}>
          <HomeLibrary
            lang={lang}
            books={books}
            loading={library.loading && !library.data}
            error={library.error}
            reload={library.reload}
            learnedByBook={learnedByBook}
          />
        </div>

        {/* the plans under the library (the user, 2026-11-30) */}
        <div ref={plansRef}>
          <HomePlans lang={lang} />
        </div>

        {/* (the practice section moved to the book page, the user 2026-11-30) */}

        {/* The knowledge map, at the end (the user's call, 2026-10-31): the
            subjects as the wizards' subject cards (2026-11-18), each opening
            its map in 3D; the whole list (the subjects page). */}
        {SHOW_MAP && progress.data && listed.status !== 'loading' && (
          <section ref={mapRef} aria-label={h.subjects} className="flex flex-col gap-2.5 sm:gap-3.5">
            <SectionHeader
              title={h.subjects}
              subtitle={h.mapLine}
              action={subjects.length > 0 && (
                <Link to="/subjects" className="inline-flex h-10 shrink-0 items-center rounded-full bg-surface px-3.5 text-sm font-medium text-text transition-transform duration-100 hover:bg-surface-2 active:scale-97">
                  {h.seeMap}
                </Link>
              )}
            />
            {subjects.length > 0 ? (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3.5">
                {/* the same subject cards as the plan and practice wizards (the user, 2026-11-18); each opens its map in 3D */}
                {subjects.map((subject, i) => <SubjectCard key={subject.subjectKey} subjectKey={subject.subjectKey} learned={subject.learned} index={i} lang={lang} to={`/map/${encodeURIComponent(subject.subjectKey)}`} />)}
              </div>
            ) : (
              <Notice text={h.nothingYet} />
            )}
          </section>
        )}

      </main>

      <footer className="shrink-0 py-6">
        <div className="mx-auto flex max-w-[834px] flex-col items-start gap-1 px-4.5 sm:px-9">
          <p className="text-xs font-medium text-text-muted">{t.brand} · {t.footerTagline}</p>
          <p className="text-xs text-text-faint">{t.footerRights}</p>
        </div>
      </footer>

      {SHOW_SLIM_HEADER && <CompactHeader
        shown={compact}
        sections={[
          { key: 'library', label: h.library },
          { key: 'plans', label: PLAN_WORDS[lang].title },
          ...(SHOW_MAP && progress.data ? [{ key: 'map' as const, label: h.mapPill }] : []),
        ]}
        current={current}
        onSection={toSection}
        end={<AccountButton lang={lang} />}
      />}
    </div>
  );
}
