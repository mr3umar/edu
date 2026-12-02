import { useEffect, useState } from 'react';
import { pageTopicGroups } from '@edu-ai/core/api/knowledge';
import { explainToCompanion } from '@edu-ai/core/lib/explainToCompanion';
import { ChevronLeft, ChevronRight, LayoutGrid, LoaderCircle, Rows3, RefreshCw, ScanSearch, Sparkles } from 'lucide-react';
import type { PageAnalysisState } from '../api/pageAnalysis';
import { messageForCode } from '@edu-ai/core/api/rest/apiError';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import type { KnowledgeExplain } from '../api/books';
import { requireConnection } from '../lib/connection';
import { type KnowledgeLevel, type PageKnowledge as PageKnowledgeData } from '@edu-ai/core/api/knowledge';
import { itemLine, itemText, itemTypeName, topicLabel } from '../lib/learningLabels';
import { explainFor } from '@edu-ai/core/api/knowledgeItem';
import { GemIcon, type GemLevel } from './h/GemIcon';
import { cn } from '../lib/utils';
import { useAppStyle } from '../lib/appStyle';
import { sailorTypeTint } from '@edu-ai/core/lib/sailorTypeTint';
import { itemGemFill, topicPages, type GemFill } from '@edu-ai/core/api/bookDetails';
import { htmlText } from '../lib/inlineHtml';
import { topicSummary } from '@edu-ai/core/lib/learningNames';
import { ItemSummary } from './learning/KnowledgeItems';
import type { ItemsView } from '@edu-ai/core/lib/itemsView';
import { BOOK_WORDS } from '@edu-ai/core/lib/bookWords';
import { KNOWLEDGE_WORDS, SAILOR_ANALYSE_WORDS } from '@edu-ai/core/lib/knowledgeWords';

// The knowledge tab's header, as the conversation's (the same band): what
// it shows (the open page's sub-section, else its section) at the start,
// and one icon button switching detailed / brief, showing the other's
// icon. An item open (`onBack`): the way back to the list at the start, as
// the conversation's, and no toggle.
export function KnowledgeHeader({ title, view, onView, onBack, isEnglish, toggle = true }: {
  title: string;
  view: ItemsView;
  onView: (next: ItemsView) => void;
  onBack?: () => void;
  isEnglish: boolean;
  // The detailed / brief toggle at its end (false: it's elsewhere, the
  // docked sheet's title row).
  toggle?: boolean;
}) {
  const backLabel = isEnglish ? 'Back' : 'رجوع';
  return (
    <div className='conv-head knowledge-head'>
      {onBack && (
        <button type='button' className='conv-header-back icon-only' onClick={onBack} aria-label={backLabel} title={backLabel}>
          {isEnglish ? <ChevronLeft strokeWidth={2.25} aria-hidden='true' /> : <ChevronRight strokeWidth={2.25} aria-hidden='true' />}
        </button>
      )}
      <span className='knowledge-head-title'>{title}</span>
      {!onBack && toggle && <KnowledgeViewToggle view={view} onView={onView} isEnglish={isEnglish} />}
    </div>
  );
}

// Detailed / brief: one icon button, showing the other's icon.
export function KnowledgeViewToggle({ view, onView, isEnglish }: { view: ItemsView; onView: (next: ItemsView) => void; isEnglish: boolean }) {
  const words = BOOK_WORDS[isEnglish ? 'en' : 'ar'];
  const next: ItemsView = view === 'summary' ? 'tiles' : 'summary';
  const label = next === 'tiles' ? words.viewTiles : words.viewSummary;
  return (
    <button type='button' className='conv-header-back icon-only' onClick={() => onView(next)} aria-label={label} title={label}>
      {next === 'tiles' ? <LayoutGrid strokeWidth={2.25} aria-hidden='true' /> : <Rows3 strokeWidth={2.25} aria-hidden='true' />}
    </button>
  );
}

// The page's items by topic: core's (shared with the mobile app).
const topicGroups = pageTopicGroups;


// The open page's knowledge items, in the tutor panel's knowledge tab: its
// icon a ring for the learner's progress in them on average, the tab one
// list of them (any type), each with its type, level and a button asking
// the tutor to explain it.


// One term or concept, laid out in its own text's direction (an English
// book's items read left to right in the Arabic app, all of a piece): its
// level and name, its definition, and at the end a button asking the tutor
// to explain it (the board tab then shows, for the answer).
function KnowledgeItem({ name, type, typeKey, text, level, difficulty, explain, onExplained, onOpen, isEnglish, tile = false }: {
  name: string;
  type: string;
  // The type's key, for its tint (Panel.css, "tinted by type").
  typeKey: string;
  text: string | undefined;
  level: KnowledgeLevel | undefined;
  // Its difficulty (its gem's colour).
  difficulty?: GemLevel;
  explain: KnowledgeExplain;
  onExplained: () => void;
  // Tapping it opens the item's view (the tab's, in place of the list).
  onOpen?: () => void;
  isEnglish: boolean;
  // A tile in the terms' grid: Explain at the bottom (its progress is the
  // gem by its name), rather than beside the name.
  tile?: boolean;
}) {
  const label = isEnglish ? 'Explain' : 'اشرح';
  // (the kids' theme: its type tag in the world's tint)
  const sailor = useAppStyle() === 'sailor';
  const explainButton = (
    <button
      type='button'
      className='knowledge-explain'
      aria-label={`${label}: ${name}`}
      title={label}
      onClick={() => {
        if (!explainToCompanion(explain, () => { requireConnection() })) return;
        onExplained();
      }}
    >
      <Sparkles strokeWidth={2} aria-hidden='true' />
    </button>
  );
  return (
    <li
      className='knowledge-item'
      data-type={typeKey}
      data-sailor-tint={sailor ? sailorTypeTint(typeKey) : undefined}
      data-opens={onOpen ? '' : undefined}
      role={onOpen ? 'button' : undefined}
      tabIndex={onOpen ? 0 : undefined}
      aria-label={onOpen ? name : undefined}
      onClick={onOpen}
      onKeyDown={onOpen && (event => {
        if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return;
        event.preventDefault();
        onOpen();
      })}
    >
      <div className='knowledge-item-main'>
        <div className='knowledge-item-title'>
          <span className={sailor ? 'sailor-tag' : 'knowledge-item-type'} data-tint={sailor ? sailorTypeTint(typeKey) : undefined}>{type}</span>
          <span className='knowledge-item-name'>{name}</span>
          {/* Its progress at the end: core's itemGemFill (outline, half, full). */}
          <GemIcon size={18} fill={itemGemFill(level)} level={difficulty} className='ms-auto' />
        </div>
        {/* A tile's text: two lines at most (the whole as its tooltip). No
            Explain on a tile: it's in the item's own view (tap the tile). */}
        {text && <p className='knowledge-item-text' title={tile ? text : undefined}>{text}</p>}
      </div>
      {!tile && explainButton}
    </li>
  );
}

// The ring while the page is being analysed: its track, and an arc going
// round (Panel.css, "ring circling").
function SpinnerRing({ leaving }: { leaving: boolean }) {
  const size = 24;
  const stroke = 2.5;
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  return (
    <svg className='knowledge-ring knowledge-ring-busy' data-leaving={leaving ? '' : undefined} width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden='true'>
      <circle className='knowledge-ring-track' cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} />
      <circle
        className='knowledge-ring-fill'
        cx={size / 2}
        cy={size / 2}
        r={r}
        strokeWidth={stroke}
        strokeDasharray={`${length * 0.28} ${length}`}
      />
    </svg>
  );
}

// The knowledge tab's icon: a gem filled as the items' progress (core's
// gemFill: an outline with nothing learned, a violet outline with some, full
// with all), as every other gem; its empty outline in the tab's colour
// (dark, white when on). When it fills further on the same page (the
// companion assessed more), it shines once (Panel.css, "gem shines"). `busy`:
// the page is being analysed (see api/pageAnalysis): a ring circles round it
// (paced as loading indicators are, see useLoadingPlaceholder). `count`: how
// many items (a badge on its corner; none at 0), in `lang`'s digits.
const GEM_RANK: Record<GemFill, number> = { empty: 0, half: 1, full: 2 };
export function KnowledgeTabIcon({ fill, pageKey, busy = false, count, lang = 'ar' }: { fill: GemFill | undefined; pageKey: string; busy?: boolean; count?: number; lang?: 'ar' | 'en' }) {
  const spinner = useLoadingPlaceholder(busy, { delayMs: 300 });
  const [seen, setSeen] = useState({ fill, pageKey });
  const [shone, setShone] = useState(0);
  if (seen.fill !== fill || seen.pageKey !== pageKey) {
    if (seen.pageKey === pageKey && seen.fill && fill && GEM_RANK[fill] > GEM_RANK[seen.fill]) setShone(n => n + 1);
    setSeen({ fill, pageKey });
  }
  return (
    <span className='knowledge-tab-icon'>
      {spinner !== 'hidden' && <SpinnerRing leaving={spinner === 'leaving'} />}
      {/* Keyed by each rise, so its shine plays again. */}
      <GemIcon
        key={shone}
        size={spinner === 'hidden' ? 19 : 12}
        fill={fill ?? 'empty'}
        // Nothing learned: its outline in the tab's colour (dark, white when on).
        className={cn('knowledge-tab-gem', (fill ?? 'empty') === 'empty' && 'text-current', shone > 0 && 'knowledge-tab-gem-shine')}
      />
      {!!count && <span className='knowledge-tab-count' aria-hidden='true'>{count.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en')}</span>}
    </span>
  );
}

// A page not analysed yet: what's on it is found by analysing it (see
// api/pageAnalysis), offered here, its progress shown as it runs: a spinner
// (paced, see useLoadingPlaceholder) and what's happening; a failed task or
// request with Try again; LOCKED (being analysed already) asks to wait.
function AnalyzePagePrompt({ state, onAnalyze, isEnglish }: {
  state: PageAnalysisState;
  onAnalyze: () => void;
  isEnglish: boolean;
}) {
  const working = state.status === 'starting' || state.status === 'running';
  const placeholder = useLoadingPlaceholder(working);
  const lang = isEnglish ? 'en' : 'ar';
  const text =
    working || placeholder !== 'hidden'
      ? (isEnglish ? 'Analysing this page… This can take a minute or two.' : 'جارٍ تحليل هذه الصفحة… قد يستغرق ذلك دقيقة أو دقيقتين.')
    : state.status === 'completed'
      ? (isEnglish ? 'Finding the page’s terms and concepts…' : 'جارٍ استخراج مصطلحات الصفحة ومفاهيمها…')
    : state.status === 'failed'
      ? (isEnglish ? 'The analysis didn’t finish.' : 'لم يكتمل التحليل.')
    : state.status === 'locked'
      ? messageForCode('LOCKED', lang)
    : state.status === 'error'
      ? messageForCode(state.code, lang, state.description)
      : (isEnglish
        ? 'This page hasn’t been analysed yet. Analyse it to see its terms and concepts.'
        : 'لم تُحلَّل هذه الصفحة بعد. حلّلها لترى مصطلحاتها ومفاهيمها.');
  const again = state.status === 'failed' || state.status === 'locked' || state.status === 'error';
  if (useAppStyle() === 'sailor') {
    // The kids' theme (the canvas's "Sailor · docked sheet", a page not analysed yet): the empty gem on a white raised
    // tile, what it is in two lines, the button, then while it works the sea's bar going (no spinner).
    const busy = working || placeholder !== 'hidden'
    const words = SAILOR_ANALYSE_WORDS[lang]
    const [title, line]: [string, string | undefined] = busy ? words.working : state.status === 'idle' ? words.idle : [text, undefined]
    return (
      <div className='flex flex-col items-center gap-2.5 px-4 pb-5 pt-3 text-center' role='status' aria-live='polite'>
        <span className='flex size-[72px] items-center justify-center rounded-[22px] bg-surface shadow-[var(--sailor-shadow-float)]'><GemIcon size={36} fill='empty' /></span>
        <span className='text-[17px] font-semibold text-text'>{title}</span>
        {line && <span className='text-[15px] text-text-muted'>{line}</span>}
        {!busy && state.status !== 'completed' && (
          <button type='button' onClick={onAnalyze} className='mt-1 flex h-12 items-center gap-2 rounded-[18px] bg-primary px-5 text-[16px] font-semibold text-primary-foreground transition-transform duration-100 active:scale-97'>
            {again ? <RefreshCw className='size-5' strokeWidth={2} aria-hidden='true' /> : <ScanSearch className='size-5' strokeWidth={2} aria-hidden='true' />}
            {again ? (isEnglish ? 'Try again' : 'حاول مرة أخرى') : (isEnglish ? 'Analyse this page' : 'حلّل هذه الصفحة')}
          </button>
        )}
        {(busy || state.status === 'completed') && <span className='sailor-analyse-bar mt-1 w-[220px] max-w-full'><span /></span>}
      </div>
    )
  }
  return (
    <div className='knowledge-analyze' role='status' aria-live='polite'>
      {placeholder !== 'hidden' && (
        <LoaderCircle className='knowledge-analyze-spinner' data-leaving={placeholder === 'leaving' ? '' : undefined} strokeWidth={2.25} aria-hidden='true' />
      )}
      <p className='knowledge-empty'>{text}</p>
      {!working && placeholder === 'hidden' && state.status !== 'completed' && (
        <button type='button' className='knowledge-analyze-btn' onClick={onAnalyze}>
          {again ? <RefreshCw strokeWidth={2} aria-hidden='true' /> : <ScanSearch strokeWidth={2} aria-hidden='true' />}
          <span>{again
            ? (isEnglish ? 'Try again' : 'حاول مرة أخرى')
            : (isEnglish ? 'Analyse this page' : 'حلّل هذه الصفحة')}</span>
        </button>
      )}
    </div>
  );
}

// The tab's content: the page's items under their topics (each topic's
// summary under its name), detailed (each item open, a card: the default)
// or brief (tiles), as on the topic page; for a page not
// analysed yet, the offer to analyse it; or, for one with none (or not
// loaded yet), what goes here.
export function PageKnowledgeList({
  knowledge,
  active,
  analysis,
  onExplained,
  isEnglish,
  bookDir,
  view,
  openedUid,
  onOpenItem,
  openPageIndex,
  onGoToPage,
}: {
  knowledge: PageKnowledgeData | undefined;
  // The tab showing: loaded again as it opens (the tutor may have assessed
  // more since).
  active: boolean;
  // The page hasn't been analysed (no analysis task): `state` how analysing
  // it from here is going, `onAnalyze` starts it. Undefined once it has been.
  analysis: { state: PageAnalysisState; onAnalyze: () => void } | undefined;
  onExplained: () => void;
  isEnglish: boolean;
  // The open book's direction: the items are laid out as it reads.
  bookDir?: 'rtl' | 'ltr';
  // Detailed or brief (the header's toggle).
  view: ItemsView;
  // Brief: a tile opens its item on its own (its detailed card, in place
  // of the list; the header's Back closes it). The panel holds which.
  openedUid?: string;
  onOpenItem: (uid: string) => void;
  // The page open in the reader (its topic's pages mark it), and turning
  // the reader to another of them.
  openPageIndex?: number;
  onGoToPage: (pageIndex: number) => void;
}) {
  const lang = isEnglish ? 'en' : 'ar';
  // The items' language: the book's (by its direction), else the app's.
  const itemLang = bookDir === 'ltr' ? 'en' : bookDir === 'rtl' ? 'ar' : lang;
  const refresh = knowledge?.refresh;
  useEffect(() => {
    if (active) refresh?.();
    // Only as it opens, not each time the data comes back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  if (!knowledge && analysis) {
    return <AnalyzePagePrompt state={analysis.state} onAnalyze={analysis.onAnalyze} isEnglish={isEnglish} />;
  }

  if (!knowledge) {
    return (
      <p className='knowledge-empty'>
        {isEnglish
          ? 'Nothing to learn found on this page yet.'
          : 'لم يُعثر على ما يُتعلَّم في هذه الصفحة بعد.'}
      </p>
    );
  }

  // An item open: its detailed card alone (gone from the list, e.g. another
  // page: the list).
  const opened = openedUid ? knowledge.items.find(item => item.uid === openedUid) : undefined;
  if (opened) {
    return (
      <div className='knowledge-body' dir={bookDir}>
        <div className='knowledge-cards'>
          <ItemSummary item={opened} lang={itemLang} compact onExplained={onExplained} />
        </div>
      </div>
    );
  }

  return (
    <div className='knowledge-body'>
      {/* Under their topic (in the order the page has them; none last),
          each a grid of tiles, every type alike: its type a small badge
          before the name and the tile tinted by type. Laid out as the book
          reads (an English book's left to right in the Arabic app), its text
          in the book's language (topics' and types' names too). */}
      {topicGroups(knowledge.items, knowledge.topics, knowledge.topicOrder).map(group => (
        <section key={group.topic?.uid ?? ''} className='knowledge-section' dir={bookDir}>
          <h3 className='knowledge-section-title'>
            {topicLabel(group.topic, itemLang)}
          </h3>
          {/* The topic's summary, under its name. */}
          {topicSummary(group.topic, itemLang) && <p className='knowledge-section-summary'>{topicSummary(group.topic, itemLang)}</p>}
          {/* Its pages (where its items are), in book order: the open one
              marked "this page", the others turning the reader there. */}
          <TopicPages
            pages={topicPages(group.items, knowledge.pageLabel ?? (index => String(index + 1)))}
            openPageIndex={openPageIndex}
            onGoToPage={onGoToPage}
            lang={itemLang}
          />
          {view === 'summary' ? (
            <div className='knowledge-cards'>
              {group.items.map(item => <ItemSummary key={item.uid} item={item} lang={itemLang} compact onExplained={onExplained} />)}
            </div>
          ) : (
            <ul className='knowledge-list knowledge-grid'>
              {group.items.map(item => {
                const { name } = itemText(item, itemLang);
                // Its description, else what its presentation says (core's itemLine).
                const line = itemLine(item, itemLang);
                return (
                  <KnowledgeItem
                    tile
                    key={item.uid}
                    name={name}
                    type={itemTypeName(item.type, itemLang)}
                    typeKey={item.type}
                    text={line ? ('html' in line ? htmlText(line.html) : line.text) : undefined}
                    level={item.level}
                    difficulty={item.difficulty}
                    explain={explainFor(item)}
                    onExplained={onExplained}
                    onOpen={() => onOpenItem(item.uid)}
                    isEnglish={isEnglish}
                  />
                );
              })}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}

// A topic's pages in the knowledge tab: a pill each ("ص ١٢" / "p. 12"), the
// page open now solid and saying so, the others turning the reader there.
function TopicPages({ pages, openPageIndex, onGoToPage, lang }: {
  pages: { pageIndex: number; label: string }[];
  openPageIndex?: number;
  onGoToPage: (pageIndex: number) => void;
  lang: 'ar' | 'en';
}) {
  if (!pages.length) return null;
  const words = KNOWLEDGE_WORDS[lang];
  return (
    <ul className='knowledge-topic-pages'>
      {pages.map(page => {
        const here = page.pageIndex === openPageIndex;
        return (
          <li key={page.pageIndex}>
            {here ? (
              <span className='knowledge-topic-page' data-here='' aria-current='page'>
                {words.page(page.label)} · {words.here}
              </span>
            ) : (
              <button type='button' className='knowledge-topic-page' onClick={() => onGoToPage(page.pageIndex)} aria-label={words.goToPage(page.label)}>
                {words.page(page.label)}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
