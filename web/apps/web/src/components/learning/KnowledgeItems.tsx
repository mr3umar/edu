import { memo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { BookOpen, CalendarDays, ChevronRight, Sparkles, X } from 'lucide-react';
import type { AppLang } from '../../lib/appLanguage';
import type { ItemDifficulty, KnowledgeItem, KnowledgeTopic } from '@edu-ai/core/api/knowledgeItem';
import { SubjectIcon } from './SubjectIcon';
import { PracticeButton } from './PracticeButton';
import { useItemPages, useLibraryTitles } from '@edu-ai/core/api/learning';
import { explainFor, explainTopicFor, itemSubjectKey } from '@edu-ai/core/api/knowledgeItem';
import { BOOK_WORDS } from '@edu-ai/core/lib/bookWords';
import { requireConnection } from '../../lib/connection';
import { explainToCompanion } from '@edu-ai/core/lib/explainToCompanion';
import { Button } from '../h/Button';
import { Sheet } from '../h/Sheet';
import { GemIcon } from '../h/GemIcon';
import { GEM_LEVEL_INK } from '../h/gemLevelInk';
import { DIFFICULTY_WORDS } from '@edu-ai/core/lib/itemDifficulty';
import { itemGemFill } from '@edu-ai/core/api/bookDetails';
import { practicePath } from '../h/practice/practiceStart';
import { topicsScope } from '@edu-ai/core/api/practice';
import { practiceErrorText, startTestMe } from '@edu-ai/core/hooks/usePracticeStart';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { useLearnerUid } from '@edu-ai/core/api/knowledge';
import { showMessage } from '../ui/message-dialog';
import { inlineHtml, looksLikeHtml } from '../../lib/inlineHtml';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { ITEM_PAGE_WORDS } from '@edu-ai/core/lib/learningNames';
import { presentationView } from '@edu-ai/core/lib/presentation';
import { PresentationView } from './PresentationView';
import { cn } from '../../lib/utils';
import { useAppStyle } from '../../lib/appStyle';
import { sailorTypeTint } from '@edu-ai/core/lib/sailorTypeTint';
import { useViewContext } from '@edu-ai/core/lib/viewContext';
import {
  itemDetails,
  itemLine,
  itemLineText,
  itemText,
  itemTypeColor,
  itemTypeName,
  subjectName,
  topicLabel,
  type ItemDetail,
} from '../../lib/learningLabels';
import { useSubjects } from '@edu-ai/core/api/subjects';

// What an item holds (core's itemDetails: its
// presentation as text, a formula, steps, a list or label/value pairs). Each
// in its own text's direction.
export function ItemDetailsView({ details, lang }: { details: ItemDetail[]; lang: AppLang }) {
  return (
    <div className="item-details flex flex-col gap-2">
      {details.map((detail, i) => (
        <div key={i} className="flex flex-col gap-1">
          <span className="text-[11px] font-bold uppercase tracking-wide text-text-faint">{detail.label[lang]}</span>
          {detail.kind === 'text' && (
            <p dir={textDirection(detail.text)} className="text-[13.5px] leading-relaxed text-text">{detail.text}</p>
          )}
          {detail.kind === 'math' && (looksLikeHtml(detail.html) ? (
            <div className="py-1 text-center text-[17px] text-text" dangerouslySetInnerHTML={{ __html: inlineHtml(detail.html) }} />
          ) : (
            <p dir="ltr" className="py-1 text-center font-mono text-[15px] text-text">{detail.html}</p>
          ))}
          {detail.kind === 'steps' && (
            <ol className="list-decimal space-y-1 ps-5 text-[13.5px] leading-relaxed text-text">
              {detail.steps.map((step, j) => <li key={j} dir={textDirection(step)}>{step}</li>)}
            </ol>
          )}
          {detail.kind === 'list' && (
            <ul className="list-disc space-y-1 ps-5 text-[13.5px] leading-relaxed text-text">
              {detail.items.map((entry, j) => <li key={j} dir={textDirection(entry)}>{entry}</li>)}
            </ul>
          )}
          {detail.kind === 'pairs' && (
            <dl className="flex flex-col gap-1.5 text-[13.5px] leading-relaxed">
              {detail.pairs.map((pair, j) => (
                <div key={j} className="flex flex-wrap gap-x-2">
                  {pair.label && <dt dir={textDirection(pair.label)} className="font-semibold text-text">{pair.label}</dt>}
                  {pair.value && <dd dir={textDirection(pair.value)} className="text-text-muted">{pair.value}</dd>}
                </div>
              ))}
            </dl>
          )}
        </div>
      ))}
    </div>
  );
}

// The type's badge: its name, on a light tint of its colour (none for an
// unknown type).
export function TypeBadge({ type, lang }: { type: string; lang: AppLang }) {
  const color = itemTypeColor(type);
  // (the kids' theme: the world's tints, core's sailorTypeTint)
  if (useAppStyle() === 'sailor') return <span className="sailor-tag" data-tint={sailorTypeTint(type)}>{itemTypeName(type, lang)}</span>;
  return (
    <span
      className="shrink-0 rounded-sm px-1.5 py-0.5 text-[11px] font-bold text-text"
      style={{ background: color ? `color-mix(in oklch, ${color} 20%, transparent)` : 'var(--color-surface-2)' }}
    >
      {itemTypeName(type, lang)}
    </span>
  );
}

// An item as a tile (the subject page's grids): its type badge and name,
// its line cut to 2 lines (core's itemLine; MathML drawn), its level at the bottom (when it has one), the
// tile lightly tinted by type. Tapping it opens
// the item (ItemDialog).
// Drawn again only when its item or the language changes, not each time the
// page does (opening an item re-rendered every tile: Chrome's slow-tap
// warning). `onOpen` is left out of the comparison: the one it was drawn with
// stays valid, as it only opens this same item.
export const ItemTile = memo(ItemTileView, (a, b) => a.item === b.item && a.lang === b.lang);

function ItemTileView({ item, lang, onOpen }: { item: KnowledgeItem; lang: AppLang; onOpen: () => void }) {
  const { name } = itemText(item, lang);
  const line = itemLine(item, lang);
  // Look H's tile (the phone's ItemTile): any type alike, on the surface's
  // second tone; its type's badge says which.
  return (
    <button
      type="button"
      onClick={onOpen}
      // (knowledge-tile: its fill on the docked sheet's tint, styles.css.)
      className="knowledge-tile flex h-full w-full flex-col gap-2 rounded-md bg-surface-2 p-3.5 text-start transition-[transform,background-color] duration-100 hover:bg-surface-3 active:scale-97"
    >
      <span className="flex min-w-0 items-start gap-2">
        <span className="pt-[3px]"><TypeBadge type={item.type} lang={lang} /></span>
        <span dir={textDirection(name)} className="line-clamp-2 text-[15.5px] font-semibold leading-6 text-text">{name}</span>
      </span>
      {/* Its line and level, its progress beside them at the end, on their
          last line (core's itemGemFill: outline, half, full), not a row of
          its own. */}
      <span className="flex flex-1 items-end gap-2">
        <span className="flex min-w-0 flex-1 flex-col gap-2 self-stretch">
          {line && ('html' in line ? (
            // MathML or a drawing, cleaned (inlineHtml), as the item view shows it.
            <span className="line-clamp-2 text-[14.5px] leading-6 text-text-muted" dangerouslySetInnerHTML={{ __html: inlineHtml(line.html) }} />
          ) : (
            <span dir={textDirection(line.text)} className="line-clamp-2 text-[14.5px] leading-6 text-text-muted">{line.text}</span>
          ))}
        </span>
        <span className="shrink-0 pb-0.5"><GemIcon size={20} fill={itemGemFill(item.level)} level={item.difficulty} /></span>
      </span>
    </button>
  );
}


const DIALOG_COPY = {
  en: {
    close: 'Close',
    explain: 'Explain',
    book: 'Book',
    learned: 'Learned',
  },
  ar: {
    close: 'إغلاق',
    explain: 'اشرح',
    book: 'الكتاب',
    learned: 'تعلّمته في',
  },
} as const;

// An item opened, as the phone design's sheet: where it belongs (subject ›
// topic), its type and level, its name, all it holds; the book and when it
// was learned; and its actions: Explain (asks the tutor, the panel opening
// on the answer) and Open page (its book at its first page). An action shows
// only when it can work (Open page needs the item's book).
// A centred dialog; on a phone, a sheet from the bottom.
export function ItemDialog({
  item,
  topic,
  lang,
  bookTitle,
  onClose,
}: {
  item: KnowledgeItem | undefined;
  topic?: KnowledgeTopic;
  lang: AppLang;
  // The item's book's title, when known (its `resourceUid` in the library).
  bookTitle?: string;
  onClose: () => void;
}) {
  // Keep the last item while the dialog animates closed.
  const [shown, setShown] = useState(item);
  if (item && item !== shown) setShown(item);
  const current = item ?? shown;
  return (
    <Sheet open={!!item} onOpenChange={open => !open && onClose()} lang={lang}>
      <div className="px-5 pb-6 pt-5 sm:px-6 sm:pt-6">
        {current && <ItemContent item={current} topic={topic} lang={lang} bookTitle={bookTitle} active={!!item} onLeave={onClose} inDialog />}
      </div>
    </Sheet>
  );
}

// What the item dialog shows, on its own: the dialog's, and the reader
// panel's knowledge tab's item view (its own Back above it). `onLeave`:
// before an action takes the learner elsewhere (Explain, Test me, a page);
// `onExplained`: after Explain was asked (the panel shows the answer).
export function ItemContent({
  item,
  topic,
  lang,
  bookTitle,
  active = true,
  onLeave,
  onExplained,
  inDialog = false,
}: {
  item: KnowledgeItem;
  topic?: KnowledgeTopic;
  lang: AppLang;
  bookTitle?: string;
  // Showing (its pages and book title are looked up only then).
  active?: boolean;
  onLeave: () => void;
  onExplained?: () => void;
  inDialog?: boolean;
}) {
  const subjects = useSubjects();
  const navigate = useNavigate();
  const t = DIALOG_COPY[lang];
  // Open: what the learner's looking at (sent with what they ask: lib/viewContext).
  useViewContext({ knowledgeItemUid: active ? item.uid : undefined });
  const Title = inDialog ? Dialog.Title : 'h2';

  const explain = explainFor(item);
  const view = presentationView(item);
  // Its pages, one button each (its page references, as printed in the book).
  const pages = useItemPages(item, active);
  // The book's title: given, else the library's (asked for once an item is
  // opened, not as the page loads).
  const titles = useLibraryTitles(!!item.resourceUid && !bookTitle);
  const title = bookTitle ?? (item.resourceUid ? titles.get(item.resourceUid) : undefined);

  const learner = useLearnerUid();
  const [testing, setTesting] = useState(false);
  const testMe = async () => {
    if (!learner || testing) return;
    setTesting(true);
    const started = await startTestMe(learner, item.uid, lang).catch((err: unknown) => {
      void showMessage({ tone: 'warning', title: PRACTICE_WORDS[lang].testMe, description: practiceErrorText(err, lang) });
      return undefined;
    });
    setTesting(false);
    if (!started) return;
    onLeave();
    navigate(practicePath(started, itemText(item, lang).name, 'quiz'));
  };

  const sailor = useAppStyle() === 'sailor';
  const onExplain = () => {
    // Asked, the panel opening on the live answer (core's, shared with the mobile app).
    if (!explain || !explainToCompanion(explain, () => { requireConnection() })) return;
    onLeave();
    onExplained?.();
  };
  const openPage = (pageIndex: number) => {
    if (!item.resourceUid) return;
    onLeave();
    navigate(`/book/${encodeURIComponent(item.resourceUid)}?at=${pageIndex}`);
  };

  return (
    <>
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <p className="text-xs font-medium text-text-muted">
            {[subjectName(itemSubjectKey(item, topic), lang, subjects), (topic || item.topicId) ? topicLabel(topic, lang, item.topicId) : '']
              .filter(Boolean)
              .join(' › ')}
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <TypeBadge type={item.type} lang={lang} />
          </div>
        </div>
        {inDialog && (
          <Dialog.Close
            aria-label={t.close}
            className="-me-1.5 -mt-1 flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-text-muted transition-transform duration-100 hover:text-text active:scale-97"
          >
            <X className="size-5" strokeWidth={2} />
          </Dialog.Close>
        )}
      </div>
      {/* Its name the whole width, its progress at the end of the same
          line, larger, a little in from the edge (core's
          itemGemFill: outline, half, full). */}
      <div className="mt-2.5 flex items-start gap-3">
        <Title dir={textDirection(itemText(item, lang).name)} className="min-w-0 flex-1 text-[22px] font-semibold leading-8 text-text">
          {itemText(item, lang).name}
        </Title>
        <span className="me-1 mt-px flex shrink-0 items-center gap-1.5">
          <DifficultyLabel difficulty={item.difficulty} lang={lang} />
          <GemIcon size={30} fill={itemGemFill(item.level)} level={item.difficulty} />
        </span>
      </div>
      {inDialog && <Dialog.Description className="sr-only">{itemLineText(item, lang)}</Dialog.Description>}

      <div className="mt-4 rounded-xl bg-surface-2 p-4">
        {/* Its own view for the kinds that have one (definition, rule,
            formula, comparison, list: core's presentationView); else
            the generic shapes (itemDetails). */}
        {view ? (
          <PresentationView view={view} lang={lang} dir={textDirection(itemText(item, lang).name)} />
        ) : (
          <ItemDetailsView details={itemDetails(item, lang)} lang={lang} />
        )}
      </div>

      {/* The book (only its title: its pages' printed numbers need the
          book's pages, and the positions aren't them), and when. */}
      {((item.resourceUid && title) || item.learnedAt) && (
        <dl className="mt-3 flex flex-col divide-y divide-surface-3 text-[13px]">
          {item.resourceUid && title && (
            <div className="flex min-h-11 items-center gap-3">
              <BookOpen className="h-[18px] w-[18px] shrink-0 text-text-faint" strokeWidth={2} aria-hidden="true" />
              <dt className="sr-only">{t.book}</dt>
              <dd dir={textDirection(title)} className="min-w-0 flex-1 truncate text-start text-text">{title}</dd>
            </div>
          )}
          {item.learnedAt && (
            <div className="flex min-h-11 items-center gap-3">
              <CalendarDays className="h-[18px] w-[18px] shrink-0 text-text-faint" strokeWidth={2} aria-hidden="true" />
              <dt className="flex-1 text-text">{t.learned}</dt>
              <dd className="shrink-0 text-text-muted">
                {new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short' }).format(new Date(item.learnedAt))}
              </dd>
            </div>
          )}
        </dl>
      )}

      {/* Test me: a short quiz on this item, at once (core's startTestMe). */}
      <Button variant="secondary" className="mt-5 w-full" loading={testing} onClick={() => void testMe()}>
        {PRACTICE_WORDS[lang].testMe}
      </Button>

      {explain && (sailor ? (
        // (the kids' theme: on violet)
        <button type="button" onClick={onExplain} className="sailor-explain mt-2.5 h-12 w-full justify-center text-[16px]">
          <Sparkles className="size-[18px]" strokeWidth={2} aria-hidden="true" />
          {t.explain}
        </button>
      ) : (
        <Button variant="tonal" className="mt-2.5 w-full bg-accent-tint text-accent hover:bg-accent-tint" onClick={onExplain}>
          <Sparkles className="size-[18px]" strokeWidth={2} aria-hidden="true" />
          {t.explain}
        </Button>
      ))}

      {/* Read in the book: a button per page it's on, in book order. */}
      {pages.length > 0 && (
        <div className="mt-5 flex flex-col gap-2">
          <span className="text-[13px] font-medium text-text-muted">{ITEM_PAGE_WORDS[lang].readInBook}</span>
          <div className="flex flex-wrap gap-2">
            {pages.map(page => (
              <Button
                key={page.pageIndex}
                variant="tonal"
                className="h-10 rounded-full px-4 text-sm"
                aria-label={ITEM_PAGE_WORDS[lang].openPage(page.label)}
                onClick={() => openPage(page.pageIndex)}
              >
                <BookOpen className="size-4" strokeWidth={2} aria-hidden="true" />
                {ITEM_PAGE_WORDS[lang].page(page.label)}
              </Button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

// A topic as a card, the same on the subject page and the learning page: its
// name (with its subject's icon and name before it, `showSubject`, where the
// list mixes subjects) with its count under it, its description, Practice
// beside them (the practice wizard, PracticeButton), and its items as tiles
// (1 across on a phone, 2 then 3). `children`: what goes under the tiles
// (Show all, Show more…).
// Drawn again only when what it shows changes (opening an item redrew every
// card: Chrome's slow-tap warning); `onOpen` is left out, as the tile's.
type TopicCardProps = Parameters<typeof TopicCardView>[0];
export const TopicCard = memo(TopicCardView, (a: TopicCardProps, b: TopicCardProps) =>
  a.name === b.name && a.description === b.description && a.countLabel === b.countLabel && a.subjectKey === b.subjectKey &&
  a.topicUid === b.topicUid && a.showSubject === b.showSubject && a.items === b.items && a.lang === b.lang && a.href === b.href && a.explainBookUid === b.explainBookUid && a.children === b.children);

function TopicCardView({
  name,
  description,
  countLabel,
  subjectKey,
  topicUid,
  showSubject = false,
  items,
  lang,
  onOpen,
  href,
  explainBookUid,
  children,
}: {
  name: string;
  description?: string;
  countLabel: string;
  subjectKey: string;
  // The topic's uid, for its Practice (none: the subject's).
  topicUid?: string;
  showSubject?: boolean;
  items: KnowledgeItem[];
  lang: AppLang;
  onOpen: (item: KnowledgeItem) => void;
  // Where its name leads (the book's items: the topic's page); none, plain.
  href?: string;
  // The book it's in: an Explain beside Practise (the companion explains
  // the topic as a whole, as the topic page's header does).
  explainBookUid?: string;
  children?: React.ReactNode;
}) {
  const subjects = useSubjects();
  return (
    <section className="flex flex-col gap-3.5 rounded-xl bg-surface p-4 sm:p-5" aria-label={name}>
      {/* Its name with its count under it, Practise beside them, centred on
          them (no column of its own: the header stays as tall as its title). */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          {showSubject && <SubjectIcon subjectKey={subjectKey} size={32} />}
          <div className="min-w-0">
            {showSubject && <p className="text-xs font-medium text-text-muted">{subjectName(subjectKey, lang, subjects)}</p>}
            <h2 dir={textDirection(name)} className="text-base font-semibold text-text">
              {href ? (
                <Link to={href} className="inline-flex items-center gap-1 transition-opacity duration-100 hover:opacity-80 active:opacity-70">
                  {name}
                  <ChevronRight className="size-4 shrink-0 text-text-faint rtl:-scale-x-100" strokeWidth={2} aria-hidden="true" />
                </Link>
              ) : name}
            </h2>
            <p className="mt-0.5 text-xs font-medium text-text-faint tabular-nums">{countLabel}</p>
            {description && (
              <p dir={textDirection(description)} className="mt-1 line-clamp-2 text-[13px] leading-5 text-text-muted">{description}</p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <PracticeButton lang={lang} what={name} entry={topicUid ? { from: 'scope', scope: topicsScope([topicUid], subjectKey), what: name } : { from: 'subject', subjectKey }} />
          {topicUid && explainBookUid && (
            <button
              type="button"
              onClick={() => explainToCompanion(explainTopicFor(topicUid), () => { requireConnection() })}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-accent-tint px-3.5 text-[14px] font-semibold text-accent transition-transform duration-100 active:scale-97"
            >
              <Sparkles className="size-[17px]" strokeWidth={2.25} aria-hidden="true" />
              {BOOK_WORDS[lang].explainTopic}
            </button>
          )}
        </div>
      </div>

      {items.length > 0 && (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(item => (
            <li key={item.uid}>
              <ItemTile item={item} lang={lang} onOpen={() => onOpen(item)} />
            </li>
          ))}
        </ul>
      )}

      {children}
    </section>
  );
}

// An item open in place (the topic page's summary mode): read like a
// section's summary, one after another; its type and name, its gem, then
// what it holds (its own view for the kinds that have one, else the generic
// shapes, as the item dialog shows them), and Explain (the companion). No
// Test me, book or pages: the topic page has those.
// `compact`: the reader panel's (the chat's font and size, no zoom; its
// tile tint for a card; its white boxes flat; no pages: the reader is
// there), `onExplained`: after Explain was asked.
export function ItemSummary({ item, lang, compact = false, onExplained }: {
  item: KnowledgeItem;
  lang: AppLang;
  compact?: boolean;
  onExplained?: () => void;
}) {
  const { name } = itemText(item, lang);
  const view = presentationView(item);
  const explain = explainFor(item);
  const sailorCard = useAppStyle() === 'sailor';
  // Its pages (as printed in the book; core's useItemPages).
  const itemPages = useItemPages(item, !compact);
  const pages = compact ? [] : itemPages;
  const ask = () => {
    if (explain && explainToCompanion(explain, () => { requireConnection() })) onExplained?.();
  };
  return (
    <article className={compact ? 'knowledge-card relative flex min-w-0 flex-col gap-3 px-[18px] py-4' : 'relative flex flex-col gap-2 rounded-xl bg-surface p-4 sm:p-5'}>
      {/* As the topic summary's heading: the name, its type and gem beside it. */}
      <header className="flex items-center gap-2.5">
        <h3 dir={textDirection(name)} className={compact ? 'min-w-0 font-semibold text-text' : 'min-w-0 font-title text-lg font-semibold text-text'}>{name}</h3>
        <TypeBadge type={item.type} lang={lang} />
        <span className="ms-auto me-1 flex shrink-0 items-center gap-1.5">
          <DifficultyLabel difficulty={item.difficulty} lang={lang} />
          <GemIcon size={compact ? 24 : 30} fill={itemGemFill(item.level)} level={item.difficulty} />
        </span>
      </header>
      {/* Its content at the topic summary's reading size: the dialog's views
          (sized for a sheet, about 14.5px) scaled up as a whole (zoom), so
          their labels, gaps and line heights keep their proportions. */}
      <div className={cn('min-w-0', !compact && '[zoom:1.17]')}>
        {view ? (
          <PresentationView view={view} lang={lang} dir={textDirection(name)} flat />
        ) : (
          <ItemDetailsView details={itemDetails(item, lang)} lang={lang} />
        )}
      </div>
      {/* Explain: an icon in the card's bottom trailing corner (no line of
          its own), lined up under the gem. The kids' theme: the board's pill
          under the content, on violet. */}
      {explain && sailorCard && (
        <button type="button" onClick={ask} className="sailor-explain self-start">
          <Sparkles className="size-4" strokeWidth={2} aria-hidden="true" />
          {DIALOG_COPY[lang].explain}
        </button>
      )}
      {explain && !sailorCard && (
        <button
          type="button"
          onClick={ask}
          aria-label={DIALOG_COPY[lang].explain}
          title={DIALOG_COPY[lang].explain}
          // In from the edges as the gem above it (the card's padding, and
          // the gem's 4px more at the side): one inset for the card's corners.
          className={cn(
            'absolute flex size-8 items-center justify-center rounded-full bg-accent-tint text-accent transition-transform duration-100 active:scale-97',
            compact ? 'bottom-4 end-[22px]' : 'bottom-4 end-5 sm:bottom-5 sm:end-6',
          )}
        >
          <Sparkles className="size-4" strokeWidth={2} aria-hidden="true" />
        </button>
      )}
      {/* The pages it's on, each opening the book there (none in the panel:
          the reader is there). */}
      {pages.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {pages.map(page => (
            <Link
              key={page.pageIndex}
              to={`/book/${encodeURIComponent(item.resourceUid!)}?at=${page.pageIndex}`}
              aria-label={ITEM_PAGE_WORDS[lang].openPage(page.label)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-surface-2 px-3.5 text-sm font-medium text-text transition-transform duration-100 hover:bg-surface-3 active:scale-97"
            >
              <BookOpen className="size-4" strokeWidth={2} aria-hidden="true" />
              {ITEM_PAGE_WORDS[lang].page(page.label)}
            </Link>
          ))}
        </div>
      )}
    </article>
  );
}

// An item's difficulty in words, a chip in its colours (tint and ink, no
// border; the gem outside it: how hard, apart from how much learned), beside
// its gem (its own views only: the popover, the detailed card).
function DifficultyLabel({ difficulty, lang }: { difficulty?: ItemDifficulty; lang: AppLang }) {
  if (!difficulty) return null;
  return <span className={cn('rounded-full px-2 py-0.5 text-[12px] font-semibold', GEM_LEVEL_INK[difficulty])}>{DIFFICULTY_WORDS[lang][difficulty]}</span>;
}
