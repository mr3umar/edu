import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { BookOpen, CalendarDays, ExternalLink, Sparkles, X } from 'lucide-react';
import type { AppLang } from '../../lib/appLanguage';
import type { KnowledgeItem, KnowledgeTopic } from '@edu-ai/core/api/knowledgeItem';
import { LevelMeter } from './LevelMeter';
import { SubjectIcon } from './SubjectIcon';
import { PracticeButton } from './PracticeButton';
import { useLibraryTitles } from '@edu-ai/core/api/learning';
import { explainFor } from '@edu-ai/core/api/knowledgeItem';
import { requireConnection } from '../../lib/connection';
import { explainToCompanion } from '@edu-ai/core/lib/explainToCompanion';
import { Button } from '../ui/button';
import { inlineHtml, looksLikeHtml } from '../../lib/inlineHtml';
import { textDirection } from '@edu-ai/core/lib/textDirection';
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
import { cn } from '../../lib/utils';

// What an item holds, by type (itemDetails): its description in full, a
// formula, a rule and its example, a skill's steps. Each in its own text's
// direction.
export function ItemDetailsView({ details, lang }: { details: ItemDetail[]; lang: AppLang }) {
  return (
    <div className="flex flex-col gap-3">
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
        </div>
      ))}
    </div>
  );
}

// The type's badge: its name, on a light tint of its colour (none for an
// unknown type).
export function TypeBadge({ type, lang }: { type: string; lang: AppLang }) {
  const color = itemTypeColor(type);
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
export function ItemTile({ item, lang, onOpen }: { item: KnowledgeItem; lang: AppLang; onOpen: () => void }) {
  const { name } = itemText(item, lang);
  const line = itemLine(item, lang);
  const color = itemTypeColor(item.type);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex h-full w-full flex-col gap-2 rounded-md p-3 text-start transition-[transform,filter] duration-150 hover:brightness-[0.98] active:scale-[0.98]"
      style={{ background: color ? `color-mix(in oklch, ${color} 9%, var(--color-surface))` : 'var(--color-surface-2)' }}
    >
      <span className="flex min-w-0 items-center gap-2">
        <TypeBadge type={item.type} lang={lang} />
        <span dir={textDirection(name)} className="truncate text-[14px] font-semibold text-text">{name}</span>
      </span>
      {line && ('html' in line ? (
        // MathML or a drawing, cleaned (inlineHtml), as the item view shows it.
        <span className="line-clamp-2 text-[12.5px] leading-relaxed text-text-muted" dangerouslySetInnerHTML={{ __html: inlineHtml(line.html) }} />
      ) : (
        <span dir={textDirection(line.text)} className="line-clamp-2 text-[12.5px] leading-relaxed text-text-muted">{line.text}</span>
      ))}
      {/* The level at the bottom, at the start, as the panel's tiles. */}
      {item.level && <LevelMeter level={item.level} lang={lang} className="mt-auto pt-1" />}
    </button>
  );
}


const DIALOG_COPY = {
  en: {
    close: 'Close',
    explain: 'Explain',
    openPage: 'Open page',
    book: 'Book',
    learned: 'Learned',
  },
  ar: {
    close: 'إغلاق',
    explain: 'اشرح',
    openPage: 'افتح الصفحة',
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
  const subjects = useSubjects();
  const navigate = useNavigate();
  const t = DIALOG_COPY[lang];
  // Keep the last item while the dialog animates closed.
  const [shown, setShown] = useState(item);
  if (item && item !== shown) setShown(item);
  const current = item ?? shown;

  const explain = current && explainFor(current);
  const firstPage = current?.pageIndexes?.[0];
  const canOpenPage = !!current?.resourceUid && firstPage !== undefined;
  // The book's title: given, else the library's (asked for once an item is
  // opened, not as the page loads).
  const titles = useLibraryTitles(!!current?.resourceUid && !bookTitle);
  const title = bookTitle ?? (current?.resourceUid ? titles.get(current.resourceUid) : undefined);

  const onExplain = () => {
    // Asked, the panel opening on the live answer (core's, shared with the mobile app).
    if (!explain || !explainToCompanion(explain, () => { requireConnection() })) return;
    onClose();
  };
  const onOpenPage = () => {
    if (!current?.resourceUid || firstPage === undefined) return;
    onClose();
    navigate(`/book/${encodeURIComponent(current.resourceUid)}?at=${firstPage}`);
  };

  return (
    <Dialog.Root open={!!item} onOpenChange={open => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content
          className={cn(
            'fixed z-50 max-h-[85dvh] overflow-y-auto bg-surface p-6 shadow-e3 focus:outline-none',
            'inset-x-0 bottom-0 rounded-t-xl',
            'sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-[calc(100%-32px)] sm:max-w-[480px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl',
          )}
        >
          {current && (
            <>
              <div aria-hidden="true" className="mx-auto -mt-2 mb-3 h-1 w-10 rounded-full bg-surface-3 sm:hidden" />
              <div className="flex items-start gap-3">
                <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                  <p className="text-xs font-semibold text-text-muted">
                    {subjectName(current.subjectKey, lang, subjects)}
                    {(topic || current.topicId) && <> › {topicLabel(topic, lang, current.topicId)}</>}
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <TypeBadge type={current.type} lang={lang} />
                    {current.level && <LevelMeter level={current.level} lang={lang} withName />}
                  </div>
                  <Dialog.Title dir={textDirection(itemText(current, lang).name)} className="text-[22px] font-extrabold leading-tight text-text">
                    {itemText(current, lang).name}
                  </Dialog.Title>
                </div>
                <Dialog.Close
                  aria-label={t.close}
                  className="-me-2 -mt-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface-2 hover:text-text"
                >
                  <X className="h-5 w-5" strokeWidth={2} />
                </Dialog.Close>
              </div>
              <Dialog.Description className="sr-only">{itemLineText(current, lang)}</Dialog.Description>

              <div className="mt-4 rounded-lg bg-surface-2 p-4">
                <ItemDetailsView details={itemDetails(current, lang)} lang={lang} />
              </div>

              {/* The book (only its title: its pages' printed numbers need the
                  book's pages, and the positions aren't them), and when. */}
              {((current.resourceUid && title) || current.learnedAt) && (
                <dl className="mt-3 flex flex-col divide-y divide-border text-[13px]">
                  {current.resourceUid && title && (
                    <div className="flex min-h-11 items-center gap-3">
                      <BookOpen className="h-[18px] w-[18px] shrink-0 text-text-faint" strokeWidth={2} aria-hidden="true" />
                      <dt className="sr-only">{t.book}</dt>
                      <dd className="min-w-0 flex-1 truncate text-text">{title}</dd>
                    </div>
                  )}
                  {current.learnedAt && (
                    <div className="flex min-h-11 items-center gap-3">
                      <CalendarDays className="h-[18px] w-[18px] shrink-0 text-text-faint" strokeWidth={2} aria-hidden="true" />
                      <dt className="flex-1 text-text">{t.learned}</dt>
                      <dd className="shrink-0 text-text-muted">
                        {new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short' }).format(new Date(current.learnedAt))}
                      </dd>
                    </div>
                  )}
                </dl>
              )}

              {(explain || canOpenPage) && (
                <div className="mt-5 grid auto-cols-fr grid-flow-col gap-2.5">
                  {explain && (
                    <Button variant="secondary" size="lg" onClick={onExplain}>
                      <Sparkles className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
                      {t.explain}
                    </Button>
                  )}
                  {canOpenPage && (
                    <Button size="lg" onClick={onOpenPage}>
                      <ExternalLink className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
                      {t.openPage}
                    </Button>
                  )}
                </div>
              )}
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// A topic as a card, the same on the subject page and the learning page: its
// name (with its subject's icon and name before it, `showSubject`, where the
// list mixes subjects), its description, its count and Practice (for now a
// placeholder, PracticeButton), and its items as tiles
// (1 across on a phone, 2 then 3). `children`: what goes under the tiles
// (Show all, Show more…).
export function TopicCard({
  name,
  description,
  countLabel,
  subjectKey,
  showSubject = false,
  items,
  lang,
  onOpen,
  children,
}: {
  name: string;
  description?: string;
  countLabel: string;
  subjectKey: string;
  showSubject?: boolean;
  items: KnowledgeItem[];
  lang: AppLang;
  onOpen: (item: KnowledgeItem) => void;
  children?: React.ReactNode;
}) {
  const subjects = useSubjects();
  return (
    <section className="flex flex-col gap-4 rounded-lg bg-surface p-5 shadow-card" aria-label={name}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          {showSubject && <SubjectIcon subjectKey={subjectKey} size={32} />}
          <div className="min-w-0">
            {showSubject && <p className="text-xs font-semibold text-text-muted">{subjectName(subjectKey, lang, subjects)}</p>}
            <h2 dir={textDirection(name)} className="text-[16px] font-bold text-text">{name}</h2>
            {description && (
              <p dir={textDirection(description)} className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-text-muted">{description}</p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <span className="pt-0.5 text-xs font-semibold text-text-faint">{countLabel}</span>
          <PracticeButton lang={lang} what={name} />
        </div>
      </div>

      {items.length > 0 && (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
