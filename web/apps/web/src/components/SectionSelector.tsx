import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Check, ChevronDown, List } from 'lucide-react';

import { useBook } from '../api/book/hook';
import { cn } from '../lib/utils';
import { useDocumentLang } from '../lib/useDocumentLang';
import { sectionAt, sectionDepths, sectionLabel as labelFor, sectionStarts, sortedSections, type Section as SectionM } from '@edu-ai/core/lib/bookSections';
import { contentDirection, textDirection } from '@edu-ai/core/lib/textDirection';
import { bookUi } from '@edu-ai/core/lib/bookDirection';
import { getAppLang } from '../lib/appLanguage';
import { readerContents } from '../lib/readerContents';
import { ReaderContents } from './ReaderContents';

// Longest the book's title and the section's name are shown (in characters);
// longer ones are cut with an ellipsis, and shown whole on hover.
const TITLE_MAX_CHARS = 32;
const SECTION_MAX_CHARS = 28;

function limit(text: string, max: number): string {
  const chars = [...text];
  return chars.length > max ? chars.slice(0, max - 1).join('').trimEnd() + '…' : text;
}

// The reader header's title: the book's title with the current section under
// it, as one button that opens the list of sections (pick one to jump to its
// first page). The current section is the nearest one whose first page is at
// or before the page being viewed (not only the exact marker page), so it
// stays accurate while paging through the middle of a section. Without
// sections (or with `titleOnly`, while the book is still being processed),
// it's just the title.
export default function SectionSelector({ title, titleOnly = false }: { title: string; titleOnly?: boolean }) {
  const { book, currentPageIndex, setCurrentPageIndex } = useBook();
  const { bookId } = useParams();
  // On trial: the title opens the book page's contents in a popover.
  const contentsView = readerContents.use() ?? 'list';
  const [contentsOpen, setContentsOpen] = useState(false);
  // UI labels follow the session language; section titles are the book's own.
  const isEnglish = useDocumentLang() === 'en';

  const sections = useMemo(() => sortedSections(book), [book?.sections]);
  const firstPageIndexBySection = useMemo(() => sectionStarts(book, sections), [book, sections]);
  // Sub-sections indented under their parents (core's sectionDepths).
  const depths = useMemo(() => sectionDepths(sections), [sections]);
  const currentSection = useMemo(
    () => sectionAt(sections, firstPageIndexBySection, currentPageIndex ?? 0),
    [sections, firstPageIndexBySection, currentPageIndex],
  );

  const sectionLabel = (section: SectionM, index: number) => labelFor(section, index, isEnglish ? 'en' : 'ar');

  const goToSection = (section: SectionM) => {
    const firstPageIndex = firstPageIndexBySection.get(section.id);
    if (firstPageIndex !== undefined) setCurrentPageIndex(firstPageIndex);
  };

  const titleText = (
    // max-w-full: in the column it would otherwise be as long as its one line
    // (it can't wrap), never reaching its ellipsis and running under the
    // page slider beside it.
    <span dir={contentDirection(title, book)} className="max-w-full truncate text-start text-[15px] font-semibold leading-tight text-text" title={title}>
      {limit(title, TITLE_MAX_CHARS)}
    </span>
  );

  if (!book || sections.length === 0 || titleOnly) {
    return <div className="flex min-w-0 items-center px-1">{titleText}</div>;
  }

  const currentIndex = currentSection ? sections.indexOf(currentSection) : -1;
  const sectionText =
    currentIndex >= 0 ? sectionLabel(sections[currentIndex], currentIndex) : isEnglish ? 'Sections' : 'الأقسام';

  if (contentsView === 'contents' && bookId) {
    const ui = bookUi(book, getAppLang());
    return (
      <>
        <button
          type="button"
          onClick={() => setContentsOpen(true)}
          aria-label={`${title} — ${isEnglish ? 'choose section' : 'اختر القسم'}: ${sectionText}`}
          className="group flex min-w-0 max-w-full flex-col items-start gap-0.5 rounded-xl px-3 py-1.5 text-start outline-none transition-colors hover:bg-surface-2 data-[state=open]:bg-surface-2"
        >
          {titleText}
          {/* The current section, under the title. */}
          <span className="flex min-w-0 max-w-full items-center gap-1 text-text-muted group-hover:text-text">
            <List className="h-3 w-3 shrink-0" strokeWidth={2} />
            <span className="truncate text-xs leading-tight" title={sectionText}>
              {limit(sectionText, SECTION_MAX_CHARS)}
            </span>
            <ChevronDown className="h-3 w-3 shrink-0" strokeWidth={2} />
          </span>
        </button>
        <ReaderContents open={contentsOpen} onOpenChange={setContentsOpen} bookUid={bookId} lang={ui.lang} onOpenPage={setCurrentPageIndex} />
      </>
    );
  }

  return (
    // The session's direction (Radix lays a menu out left to right unless told).
    <DropdownMenu.Root dir={isEnglish ? 'ltr' : 'rtl'}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={`${title} — ${isEnglish ? 'choose section' : 'اختر القسم'}: ${sectionText}`}
          className="group flex min-w-0 max-w-full flex-col items-start gap-0.5 rounded-xl px-3 py-1.5 text-start outline-none transition-colors hover:bg-surface-2 data-[state=open]:bg-surface-2"
        >
          {titleText}
          {/* The current section, under the title. */}
          <span className="flex min-w-0 max-w-full items-center gap-1 text-text-muted group-hover:text-text">
            <List className="h-3 w-3 shrink-0" strokeWidth={2} />
            <span className="truncate text-xs leading-tight" title={sectionText}>
              {limit(sectionText, SECTION_MAX_CHARS)}
            </span>
            <ChevronDown className="h-3 w-3 shrink-0" strokeWidth={2} />
          </span>
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={8}
          className="z-50 max-h-[60vh] w-72 overflow-y-auto rounded-2xl bg-surface p-1.5 shadow-[var(--shadow-floating)]"
        >
          {sections.map((section, index) => {
            const isActive = section.id === currentSection?.id;
            const depth = Math.min(depths.get(section.id) ?? 0, 3);
            const label = sectionLabel(section, index);
            return (
              <DropdownMenu.Item
                key={section.uid}
                onSelect={() => goToSection(section)}
                // A sub-section a step in per level, a touch smaller and quieter.
                style={{ paddingInlineStart: `${12 + depth * 16}px` }}
                className={cn(
                  'flex cursor-pointer items-center justify-between gap-2 rounded-xl py-2.5 pe-3 outline-none transition-colors',
                  depth > 0 ? 'text-[13px]' : 'text-[14px]',
                  isActive ? 'bg-accent-tint font-semibold text-accent' : depth > 0 ? 'text-text-muted hover:bg-surface-2 hover:text-text' : 'text-text hover:bg-surface-2'
                )}
              >
                <span dir={textDirection(label)} className="min-w-0 truncate text-start">{label}</span>
                {isActive && <Check className="h-4 w-4 shrink-0" strokeWidth={2.5} />}
              </DropdownMenu.Item>
            );
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
