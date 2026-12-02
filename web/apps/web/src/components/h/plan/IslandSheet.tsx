import * as Dialog from '@radix-ui/react-dialog';
import { useNavigate } from 'react-router-dom';
import { BookOpen, ChevronLeft, ChevronRight, CircleHelp, Shapes, X } from 'lucide-react';
import { gemFill } from '@edu-ai/core/api/bookDetails';
import type { LearningTarget, TargetMilestone } from '@edu-ai/core/api/learning';
import type { AppLang } from '@edu-ai/core/lang';
import { PLAN_PAGE_WORDS } from '@edu-ai/core/lib/planPageWords';
import { milestonePracticeScope } from '@edu-ai/core/lib/planTrail';
import { PLAN_WORDS } from '@edu-ai/core/lib/planWords';
import { pageLabel } from '@edu-ai/core/lib/targetLabels';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { Fraction } from '../Fraction';
import { GemIcon } from '../GemIcon';
import { ProgressBar } from '../ProgressBar';
import { Sheet } from '../Sheet';
import { openPracticeStart } from '../practice/practiceStart';
import { topicHref } from '../../../lib/topicLink';

// An island opened (the canvas's PlanIslandSheet): its name, the gem with
// learned of all and a bar, then what to do there: read its pages (the book
// at the island's first page: section islands, which have a page range) and
// practise (the practice wizard on it: its section or topic within the plan);
// a topic island opens its topic's page instead of reading. Practising with
// the companion comes later.
export function IslandSheet({ target, milestone, books, lang, onClose }: {
  target: LearningTarget;
  milestone: TargetMilestone | undefined;
  books: { uid: string; pages?: { index: number }[] }[];
  lang: AppLang;
  onClose: () => void;
}) {
  const t = PLAN_PAGE_WORDS[lang];
  const p = PLAN_WORDS[lang];
  const navigate = useNavigate();
  const m = milestone;
  const book = m && books.find(b => b.uid === m.bookUid);
  const from = m?.fromPageIndex !== undefined ? pageLabel(book, m.fromPageIndex) : '';
  const to = m?.toPageIndex !== undefined ? pageLabel(book, m.toPageIndex) : from;
  const Chevron = lang === 'ar' ? ChevronLeft : ChevronRight;
  return (
    <Sheet open={!!m} onOpenChange={open => !open && onClose()} lang={lang}>
      {m && (
        <div className="flex flex-col gap-4 px-5 pb-6 pt-5 sm:px-5.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1.5">
              <Dialog.Title dir={textDirection(m.title)} className="font-title text-2xl font-semibold text-text">{m.title}</Dialog.Title>
              <span className="inline-flex items-center gap-1.5 text-[14px]">
                <GemIcon size={18} fill={gemFill(m.learnedCount, m.itemsCount)} />
                <span aria-hidden="true"><Fraction value={m.learnedCount} total={m.itemsCount} valueClass="font-title text-[15px] font-semibold text-done-ink" totalClass="text-text-muted" /></span>
                <span className="sr-only">{t.islandLabel(m.title, m.learnedCount, m.itemsCount, m.done)}</span>
                {m.done && <span className="ms-1 rounded-full bg-done-tint px-2 py-0.5 text-xs font-medium text-done-ink">{t.doneTag}</span>}
              </span>
            </div>
            <Dialog.Close aria-label={p.close} className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-text transition-transform duration-100 hover:bg-surface-3 active:scale-97">
              <X className="size-[18px]" strokeWidth={2.25} />
            </Dialog.Close>
          </div>
          <ProgressBar percent={m.itemsCount ? (m.learnedCount / m.itemsCount) * 100 : 0} fill="bg-done" />

          <div className="flex flex-col gap-2.5">
            {m.fromPageIndex !== undefined && (
              <Action
                icon={<BookOpen className="size-[22px]" strokeWidth={2} />}
                title={m.kind === 'section' ? t.readSection : t.readTopic}
                line={from ? t.pages(from, to || from) : undefined}
                chevron={<Chevron className="size-[18px]" strokeWidth={2} />}
                onClick={() => {
                  onClose();
                  navigate(`/book/${encodeURIComponent(m.bookUid)}?at=${m.fromPageIndex}`);
                }}
              />
            )}
            {m.kind === 'topic' && m.topicUid && (
              <Action
                icon={<Shapes className="size-[22px]" strokeWidth={2} />}
                title={t.openTopic}
                line={t.openTopicLine}
                chevron={<Chevron className="size-[18px]" strokeWidth={2} />}
                onClick={() => {
                  onClose();
                  navigate(topicHref(m.bookUid, m.topicUid!));
                }}
              />
            )}
            <Action
              icon={<CircleHelp className="size-[22px]" strokeWidth={2} />}
              title={t.practise}
              line={t.practiseLine}
              chevron={<Chevron className="size-[18px]" strokeWidth={2} />}
              onClick={() => {
                onClose();
                openPracticeStart({ from: 'scope', scope: milestonePracticeScope(target.scope, m), what: m.title });
              }}
            />
          </div>
        </div>
      )}
    </Sheet>
  );
}

function Action({ icon, title, line, chevron, onClick }: { icon: React.ReactNode; title: string; line?: string; chevron: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-19 items-center gap-3.5 rounded-[20px] bg-surface-2 px-4 py-3.5 text-start transition-[transform,background-color] duration-100 hover:bg-surface-3 active:scale-[0.99]"
    >
      <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-[15px] bg-surface text-text">{icon}</span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-base font-semibold text-text">{title}</span>
        {line && <span className="text-[13px] text-text-muted tabular-nums">{line}</span>}
      </span>
      <span aria-hidden="true" className="text-text-faint">{chevron}</span>
    </button>
  );
}
