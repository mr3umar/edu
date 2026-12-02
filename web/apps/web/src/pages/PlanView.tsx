import { startTransition, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ArrowLeft, BookOpen, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { deleteTarget, usePlan, type TargetMilestone } from '@edu-ai/core/api/learning';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { lastReadPageIndex } from '@edu-ai/core/api/readingPosition';
import { PLAN_PAGE_WORDS } from '@edu-ai/core/lib/planPageWords';
import { milestonesDone, planContinueAt, trailLayout } from '@edu-ai/core/lib/planTrail';
import { PLAN_WORDS, planOutlook, planPlace, planTitle, planWhenLong } from '@edu-ai/core/lib/planWords';
import { STATUS_TONE, pageLabel } from '@edu-ai/core/lib/targetLabels';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/h/Button';
import { GemIcon } from '../components/h/GemIcon';
import { Notice } from '../components/h/Notice';
import { IslandSheet } from '../components/h/plan/IslandSheet';
import { PlanTrail } from '../components/h/plan/PlanTrail';
import { PracticeButton } from '../components/learning/PracticeButton';
import { TargetDialog } from '../components/learning/Targets';
import { showMessage } from '../components/ui/message-dialog';
import { getAppLang } from '../lib/appLanguage';
import { cn } from '../lib/utils';
import { goBack } from '../lib/goBack';
import { useAppStylePicked } from '../lib/appStyle';
import { MilestonePath } from '../components/h/plan/MilestonePath';
import { IslandsVoyage } from '../components/sailor/v2/IslandsVoyage';
import { NVoyage, useNSkyTop } from '../components/sailor/v2/NVoyage';
import { sailorV2Plan } from '../lib/sailorV2Archive';

// A plan's page (/plans/:uid; docs/plan-trail.md; the canvas's
// PlanTrailSimple): its header (what it covers, its name, its status and
// when it's due; tiles for the stops done and what's learned, with the gem;
// Continue reading, Practise, and ⋯ for Edit and Delete), then its trail
// across the page: an island per milestone (getTarget's, core's usePlan),
// any island opened in any order (IslandSheet). What it shows is core's;
// this draws it.
export default function PlanView() {
  const { uid } = useParams();
  const navigate = useNavigate();
  const lang = getAppLang();
  const t = PLAN_PAGE_WORDS[lang];
  const p = PLAN_WORDS[lang];
  const plan = usePlan(uid);
  const data = plan.data;
  const phase = useLoadingPlaceholder(plan.loading && !data);
  const [opened, setOpened] = useState<TargetMilestone>();
  // The trail after the header's first paint, in a transition: a tap that
  // opens the page shows it at once, the trail drawn just after (INP).
  const [trailReady, setTrailReady] = useState(false);
  // The slim header, once the plan's own has scrolled away (watched, not
  // computed on every scroll).
  const headerRef = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const el = headerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setCompact(!entry.isIntersecting && entry.boundingClientRect.top < 0));
    observer.observe(el);
    return () => observer.disconnect();
  }, [data]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => startTransition(() => setTrailReady(true)));
    return () => cancelAnimationFrame(frame);
  }, []);
  const [editing, setEditing] = useState(false);
  // The new plan page (2026-11-28): the standard look's milestone path, «البحّار ٢»'s islands; «البحّار» keeps the
  // trail below. Both new ones show core's sample plan (lib/planDemo) until the backend sends stops' tasks; the header's
  // ⋯ (Edit, Delete) still acts on this plan.
  const picked = useAppStylePicked();
  // Sailor 2's plan page in N; the painted islands kept as an archived option (lib/sailorV2Archive, Design lab).
  const v2Plan = sailorV2Plan.use() ?? 'n';
  const path = picked === 'standard' ? 'milestones' : picked === 'sailorV2' ? 'islands' : undefined;

  // Sailor 2's N page by day: the page's background is the sky's colour at the scene's top (no edge between them).
  const skyBg = useNSkyTop(path === 'islands' && v2Plan === 'n');
  const target = data?.target;
  const title = target ? planTitle(target, lang) : '';
  useEffect(() => {
    if (title) document.title = title;
  }, [title]);

  // The trail's layout (core's): the sections' and books' names from the plan's books.
  const layout = useMemo(() => {
    if (!data) return undefined;
    const byUid = new Map(data.books.map(book => [book.uid, book]));
    return trailLayout(data.milestones, {
      section: (bookUid, index) => byUid.get(bookUid)?.sections?.find((section: { index: number; title?: string }) => section.index === index)?.title?.trim() || undefined,
      book: bookUid => byUid.get(bookUid)?.title || undefined,
    });
  }, [data]);

  const back = () => goBack(navigate, '/');

  const remove = async () => {
    if (!target) return;
    const choice = await showMessage({
      tone: 'danger',
      title: p.removeTitle,
      description: p.removeText(title),
      actions: [
        { id: 'remove', label: p.remove, variant: 'danger' },
        { id: 'cancel', label: p.cancel, variant: 'secondary' },
      ],
    });
    if (choice !== 'remove') return;
    try {
      await deleteTarget(target.uid);
      navigate('/', { replace: true });
    } catch (err) {
      void showMessage({ tone: 'danger', title: p.removeError, description: errorMessage(err, lang) });
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-bg" style={skyBg ? { background: skyBg } : undefined}>
      <PageHeader
        onBack={back}
        backLabel={t.back}
        wide
        action={target && <PlanMenu lang={lang} onEdit={() => setEditing(true)} onRemove={() => void remove()} />}
      />
      {/* No bottom padding under the trail: its ending beach runs to the
          page's end (it's only shore under the companion's corner); other
          content keeps the room. */}
      <main className={cn('flex flex-1 flex-col pt-2', path || data?.milestones.length ? 'pb-0' : 'pb-28')}>
        {path === 'milestones' ? <MilestonePath lang={lang} />
        : path === 'islands' ? (v2Plan === 'painted' ? <IslandsVoyage lang={lang} /> : <NVoyage lang={lang} />)
        : data && target && layout ? (
          <div className="flex flex-col gap-3.5 animate-[h-fade-in_220ms_var(--ease-enter)]">
            <div ref={headerRef} className="mx-auto w-full max-w-[834px] px-3.5 sm:px-8">
              <PlanHeader data={data} lang={lang} />
            </div>
            {data.milestones.length ? (
              // The trail scales with its width (its islands, labels' room and
              // height with it): edge to edge on a phone and a tablet upright;
              // from lg (1024) as wide as the header's column (the user's
              // call, 2026-11-14; the phone's too; it was 960 across), the
              // page's colour either side.
              <div className="mx-auto w-full lg:max-w-[834px] lg:px-8">
                <div className="w-full" style={{ aspectRatio: `${layout.width} / ${layout.height}` }}>
                  {trailReady && <PlanTrail layout={layout} lang={lang} onOpen={setOpened} />}
                </div>
              </div>
            ) : (
              <div className="mx-auto w-full max-w-[834px] px-3.5 sm:px-8"><Notice text={t.noStops} /></div>
            )}
          </div>
        ) : phase !== 'hidden' ? (
          <div className={cn('mx-auto flex w-full max-w-[834px] flex-col gap-3.5 px-3.5 transition-opacity duration-150 sm:px-8', phase === 'leaving' && 'opacity-0')} aria-hidden>
            <div className="h-44 rounded-[28px] bg-surface" />
            <div className="h-96 rounded-[28px] bg-surface" />
          </div>
        ) : plan.error ? (
          <div className="mx-auto w-full max-w-[834px] px-3.5 sm:px-8">
            <Notice text={`${t.loadError}: ${errorMessage(plan.error, lang)}`} action={{ label: t.retry, onClick: plan.reload }} />
          </div>
        ) : null}
      </main>

      {data && !path && <CompactBar data={data} lang={lang} shown={compact} onBack={back} />}
      {target && data && !path && (
        <IslandSheet target={target} milestone={opened} books={data.books} lang={lang} onClose={() => setOpened(undefined)} />
      )}
      {target && editing && <TargetDialog key={target.uid} open onClose={() => setEditing(false)} books={[]} lang={lang} editing={target} />}
    </div>
  );
}

// The slim header (home's slim header's way): once the plan's own header has
// scrolled away it slides down from the top (220ms, the enter ease) with
// back, the plan's name, a small progress line and Continue; it slides back
// up as the header returns. Hidden: out of reach (inert). No motion for
// reduced motion (it just shows).
function CompactBar({ data, lang, shown, onBack }: { data: NonNullable<ReturnType<typeof usePlan>['data']>; lang: 'ar' | 'en'; shown: boolean; onBack: () => void }) {
  const t = PLAN_PAGE_WORDS[lang];
  const p = PLAN_WORDS[lang];
  const navigate = useNavigate();
  const { target } = data;
  const title = planTitle(target, lang);
  const { status, percent, learned, total } = planOutlook(target);
  const tone = status ? STATUS_TONE[status] : undefined;
  const at = status === 'done' ? undefined : planContinueAt(target, target.bookUid ? lastReadPageIndex(target.bookUid) : undefined);
  return (
    <div
      inert={!shown}
      aria-hidden={!shown}
      className={cn(
        'fixed inset-x-0 top-0 z-30 bg-bg/90 pt-[env(safe-area-inset-top,0px)] shadow-[0_6px_18px_-12px_rgba(18,20,28,0.35)] backdrop-blur-md transition-transform duration-[220ms] ease-[var(--ease-enter)] motion-reduce:transition-none',
        shown ? 'translate-y-0' : '-translate-y-full',
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-[834px] items-center gap-3 px-3.5 sm:px-8">
        <button type="button" onClick={onBack} aria-label={t.back} className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-text shadow-[0_0_0_1px_var(--color-card-ring)] transition-transform duration-100 active:scale-97">
          <ArrowLeft className="size-5 rtl:-scale-x-100" strokeWidth={2} />
        </button>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span dir={textDirection(title)} className="truncate text-[15px] font-semibold text-text">{title}</span>
          {total > 0 && (
            <span className="flex items-center gap-2">
              <span role="progressbar" aria-label={p.itemsLearned(learned, total)} aria-valuemin={0} aria-valuemax={total} aria-valuenow={learned} className="block h-1.5 w-28 overflow-hidden rounded-full bg-surface-3">
                <span className={cn('block h-full rounded-full', tone?.bar ?? 'bg-live')} style={{ width: `${percent}%` }} />
              </span>
              <span className="text-xs tabular-nums text-text-muted">{percent}%</span>
            </span>
          )}
        </div>
        {at !== undefined && target.bookUid && (
          <Button className="h-10 rounded-full px-4 text-sm" onClick={() => navigate(`/book/${encodeURIComponent(target.bookUid!)}?at=${at}`)}>
            <BookOpen className="size-4" strokeWidth={2} aria-hidden="true" />
            {t.continueReading}
          </Button>
        )}
      </div>
    </div>
  );
}

// The header: what it covers, its name, its status and when it's due, then
// the tiles (stops done of all; learned of all, with the gem) and Continue
// reading (the book where the learner last read in the plan's pages, else
// its first page) and Practise (the whole plan).
function PlanHeader({ data, lang }: { data: NonNullable<ReturnType<typeof usePlan>['data']>; lang: 'ar' | 'en' }) {
  const t = PLAN_PAGE_WORDS[lang];
  const p = PLAN_WORDS[lang];
  const navigate = useNavigate();
  const { target, milestones } = data;
  const title = planTitle(target, lang);
  const place = planPlace(target, lang);
  const { status, learned, total } = planOutlook(target);
  const tone = status ? STATUS_TONE[status] : undefined;
  const stops = milestonesDone(milestones);
  const at = status === 'done' ? undefined : planContinueAt(target, target.bookUid ? lastReadPageIndex(target.bookUid) : undefined);
  const atLabel = at !== undefined ? pageLabel(target.book, at) : '';
  return (
    <section className="flex flex-col gap-3.5">
      <div className="flex flex-col gap-2.5 px-1">
        {place && <span className="text-sm text-text-faint tabular-nums">{place}</span>}
        <h1 dir={textDirection(title)} className="font-title text-[28px] font-semibold leading-snug text-text">{title}</h1>
        <span className="flex flex-wrap items-center gap-2.5">
          {status && tone && <span className={cn('rounded-full px-2.5 py-0.5 text-[13px] font-medium', tone.chip, tone.ink)}>{p.status[status]}</span>}
          <span className="text-sm text-text-muted tabular-nums">{planWhenLong(target, lang)}</span>
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <Tile label={t.stops} value={stops.done} total={stops.total} lang={lang} />
        <Tile label={t.learned} value={learned} total={total} lang={lang} gem />
        <div className="col-span-2 flex flex-wrap items-center gap-2.5 sm:col-span-1">
          {at !== undefined && target.bookUid && (
            <Button className="flex-1 sm:flex-none" onClick={() => navigate(`/book/${encodeURIComponent(target.bookUid!)}?at=${at}`)}>
              <BookOpen className="size-[18px]" strokeWidth={2} aria-hidden="true" />
              {atLabel ? t.continueAt(atLabel) : t.continueReading}
            </Button>
          )}
          <PracticeButton lang={lang} what={title} entry={{ from: 'scope', scope: { targetUid: target.uid }, what: title }} className="h-13 flex-1 justify-center rounded-button sm:flex-none" />
        </div>
      </div>
    </section>
  );
}

function Tile({ label, value, total, lang, gem = false }: { label: string; value: number; total: number; lang: 'ar' | 'en'; gem?: boolean }) {
  const t = PLAN_PAGE_WORDS[lang];
  return (
    <div className="flex flex-col gap-1 rounded-[20px] bg-surface px-4 py-3.5">
      <span className="text-[13px] text-text-muted">{label}</span>
      <span className="flex items-center gap-1.5">
        {gem && <GemIcon size={22} />}
        <span className="font-title text-[28px] font-medium leading-none tabular-nums text-text">{value}</span>
        <span className="text-sm text-text-muted">{t.ofTotal(total)}</span>
      </span>
    </div>
  );
}

// ⋯: Edit (the plan form: its name, pages, how long) and Delete.
function PlanMenu({ lang, onEdit, onRemove }: { lang: 'ar' | 'en'; onEdit: () => void; onRemove: () => void }) {
  const t = PLAN_PAGE_WORDS[lang];
  const p = PLAN_WORDS[lang];
  return (
    <DropdownMenu.Root dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={t.options}
          className="flex size-11 items-center justify-center rounded-full bg-surface text-text shadow-[0_0_0_1px_var(--color-card-ring)] transition-transform duration-100 active:scale-97"
        >
          <MoreHorizontal className="size-5" strokeWidth={2} />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} className="z-50 w-56 rounded-[18px] bg-surface p-1.5 shadow-[var(--shadow-floating)]">
          <DropdownMenu.Item onSelect={onEdit} className="flex h-11 cursor-pointer items-center gap-2.5 rounded-xl px-3 text-[15px] text-text outline-none data-[highlighted]:bg-surface-2">
            <Pencil className="size-[18px]" strokeWidth={2} />
            {p.edit}
          </DropdownMenu.Item>
          <DropdownMenu.Item onSelect={onRemove} className="flex h-11 cursor-pointer items-center gap-2.5 rounded-xl px-3 text-[15px] text-danger-ink outline-none data-[highlighted]:bg-danger-tint">
            <Trash2 className="size-[18px]" strokeWidth={2} />
            {p.remove}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
