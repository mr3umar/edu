import { useEffect, useState } from 'react';
import { Lightbulb, LoaderCircle, RefreshCw, ScanSearch, Sparkles } from 'lucide-react';
import type { PageAnalysisState } from '../api/pageAnalysis';
import { messageForCode } from '../api/rest/apiError';
import { useLoadingPlaceholder } from '../lib/useLoadingPlaceholder';
import { explainKnowledge, type KnowledgeExplain } from '../api/books';
import { requireConnection } from '../lib/connection';
import { type KnowledgeLevel, type PageKnowledge as PageKnowledgeData, type PageKnowledgeItem, type KnowledgeTopic } from '../api/knowledge';
import { itemText, itemTypeName, topicLabel } from '../lib/learningLabels';
import { explainFor } from '../api/knowledgeItem';
import { LevelMeter } from './learning/LevelMeter';
import { htmlText, looksLikeHtml } from '../lib/inlineHtml';

// The page's items by topic (matched by `topicUid`, the topic's uid: its
// `id` is only local, docs/api.md), in the topics' order (`order`, else as
// the page has them); items without a known topic last.
type TopicGroup = { topic?: KnowledgeTopic; items: PageKnowledgeItem[] };
function topicGroups(items: PageKnowledgeItem[], topics: ReadonlyMap<string, KnowledgeTopic>): TopicGroup[] {
  const groups = new Map<string, TopicGroup>();
  for (const item of items) {
    const topic = item.topicUid ? topics.get(item.topicUid) : undefined;
    const key = topic?.uid ?? '';
    let group = groups.get(key);
    if (!group) {
      group = { topic, items: [] };
      groups.set(key, group);
    }
    group.items.push(item);
  }
  const rank = (group: TopicGroup) => (group.topic ? group.topic.order ?? Number.MAX_SAFE_INTEGER - 1 : Number.MAX_SAFE_INTEGER);
  // A stable sort: same rank keeps the page's order.
  return [...groups.values()].sort((a, b) => rank(a) - rank(b));
}


// The open page's knowledge items, in the tutor panel's knowledge tab: its
// icon a ring for the learner's progress in them on average, the tab one
// list of them (any type), each with its type, level and a button asking
// the tutor to explain it.


function ProgressRing({ progress, size = 20 }: { progress: number; size?: number }) {
  const stroke = 2.5;
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  return (
    <svg className='knowledge-ring' width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden='true'>
      <circle className='knowledge-ring-track' cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} />
      {/* Nothing known yet: no fill (a round cap would leave a dot). */}
      {progress > 0 && <circle
        className='knowledge-ring-fill'
        cx={size / 2}
        cy={size / 2}
        r={r}
        strokeWidth={stroke}
        strokeDasharray={length}
        strokeDashoffset={length * (1 - progress)}
        // From the top, clockwise (a ring reads the same in either direction).
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />}
    </svg>
  );
}

// One term or concept, laid out in its own text's direction (an English
// book's items read left to right in the Arabic app, all of a piece): its
// level and name, its definition, and at the end a button asking the tutor
// to explain it (the board tab then shows, for the answer).
function KnowledgeItem({ name, type, typeKey, text, level, explain, onExplained, isEnglish, tile = false }: {
  name: string;
  type: string;
  // The type's key, for its tint (Panel.css, "tinted by type").
  typeKey: string;
  text: string | undefined;
  level: KnowledgeLevel | undefined;
  explain: KnowledgeExplain;
  onExplained: () => void;
  isEnglish: boolean;
  // A tile in the terms' grid: the level goes to the bottom, across from
  // Explain, rather than before the name.
  tile?: boolean;
}) {
  const label = isEnglish ? 'Explain' : 'اشرح';
  const meter = <LevelMeter level={level} lang={isEnglish ? 'en' : 'ar'} className='knowledge-level' />;
  const explainButton = (
    <button
      type='button'
      className='knowledge-explain'
      aria-label={`${label}: ${name}`}
      title={label}
      onClick={() => {
        if (!requireConnection()) return;
        void explainKnowledge(explain);
        onExplained();
      }}
    >
      <Sparkles strokeWidth={2} aria-hidden='true' />
    </button>
  );
  return (
    <li className='knowledge-item' data-type={typeKey}>
      <div className='knowledge-item-main'>
        <div className='knowledge-item-title'>
          {!tile && meter}
          <span className='knowledge-item-type'>{type}</span>
          <span className='knowledge-item-name'>{name}</span>
        </div>
        {/* A tile's: two lines at most (the whole as its tooltip). */}
        {text && <p className='knowledge-item-text' title={tile ? text : undefined}>{text}</p>}
      </div>
      {tile ? (
        <div className='knowledge-item-foot'>
          {meter}
          {explainButton}
        </div>
      ) : explainButton}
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

// When the ring fills after a rise: as the bulb settles, its sway over and
// its glow still on (68% of its 2.8s, Panel.css `bulb-lit`: keep in step).
const RING_AFTER_BULB_MS = 1800;

// The knowledge tab's icon: the ring (empty with nothing on the page), a
// small bulb inside it saying what it's about. When the progress goes up
// on the same page (the tutor assessed more), the bulb lights up: it leans,
// glows and settles back (Panel.css, "bulb lights up"), played to its end.
// `progress`: undefined until loaded (its first value isn't a rise). On a
// rise the ring waits for the bulb: it keeps the old value until the bulb
// has settled (RING_AFTER_BULB_MS), then fills to the new one; anything else
// (a first load, another page, a drop) shows at once.
// `busy`: the page is being analysed (see api/pageAnalysis): the ring
// circles instead, an arc going round it (paced as loading indicators are,
// see useLoadingPlaceholder), the bulb staying.
export function KnowledgeTabIcon({ progress, pageKey, busy = false }: { progress: number | undefined; pageKey: string; busy?: boolean }) {
  const spinner = useLoadingPlaceholder(busy, { delayMs: 300 });
  const [seen, setSeen] = useState({ progress, pageKey });
  const [lit, setLit] = useState(0);
  const [ring, setRing] = useState(progress);
  if (seen.progress !== progress || seen.pageKey !== pageKey) {
    const rose = seen.pageKey === pageKey && seen.progress !== undefined && progress !== undefined && progress > seen.progress;
    if (rose) setLit(count => count + 1);
    else setRing(progress);
    // Development only: each change of the ring, to tell a first load (not a
    // rise, by design) from a real one when the bulb doesn't light.
    if (import.meta.env.DEV) {
      console.debug(`[knowledge] ${seen.pageKey === pageKey ? 'progress' : 'new page'}: ${seen.progress ?? 'not loaded'} → ${progress ?? 'not loaded'}${rose ? ' (bulb lights up)' : ''}`);
    }
    setSeen({ progress, pageKey });
  }
  // Caught up once the bulb has settled (a rise during it starts the wait
  // over, as it restarts the bulb).
  useEffect(() => {
    if (ring === progress) return;
    const timer = setTimeout(() => setRing(progress), RING_AFTER_BULB_MS);
    return () => clearTimeout(timer);
  }, [progress, ring]);
  return (
    <span className='knowledge-tab-icon'>
      {spinner === 'hidden'
        ? <ProgressRing progress={ring ?? 0} size={24} />
        : <SpinnerRing leaving={spinner === 'leaving'} />}
      {/* Keyed by each lighting up, so its animation plays again. */}
      <Lightbulb
        key={lit}
        className='knowledge-tab-bulb'
        data-lit={lit > 0 ? '' : undefined}
        strokeWidth={2.25}
        aria-hidden='true'
      />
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

// The tab's content: the page's terms, then its concepts; for a page not
// analysed yet, the offer to analyse it; or, for one with none (or not
// loaded yet), what goes here.
export function PageKnowledgeList({
  knowledge,
  active,
  analysis,
  onExplained,
  isEnglish,
  bookDir,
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

  return (
    <div className='knowledge-body'>
      {/* Under their topic (in the order the page has them; none last),
          each a grid of tiles, every type alike: its type a small badge
          before the name and the tile tinted by type. Laid out as the book
          reads (an English book's left to right in the Arabic app), its text
          in the book's language (topics' and types' names too). */}
      {topicGroups(knowledge.items, knowledge.topics).map(group => (
        <section key={group.topic?.uid ?? ''} className='knowledge-section' dir={bookDir}>
          <h3 className='knowledge-section-title'>
            {topicLabel(group.topic, itemLang)}
            <span className='knowledge-section-count'>{group.items.length}</span>
          </h3>
          <ul className='knowledge-list knowledge-grid'>
            {group.items.map(item => {
              const { name, description } = itemText(item, itemLang);
              return (
                <KnowledgeItem
                  tile
                  key={item.uid}
                  name={name}
                  type={itemTypeName(item.type, itemLang)}
                  typeKey={item.type}
                  text={description && looksLikeHtml(description) ? htmlText(description) : description}
                  level={item.level}
                  explain={explainFor(item)}
                  onExplained={onExplained}
                  isEnglish={isEnglish}
                />
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
