import { cn } from '../../../lib/utils';

export type HomeSection = 'plans' | 'library' | 'map';

// Home's slim header once scrolled (look H's HomeV2Scrolled, design-system.md
// "Home, scrolled"; the phone's): 64 tall, the page colour at 96% with a
// hairline under it; the sections as pills (the one in view in ink, a tap
// scrolling to it) and the profile's menu at the end. It slides down as the
// greeting goes, and back up as it returns.
export function CompactHeader({ shown, sections, current, onSection, end }: {
  shown: boolean;
  sections: { key: HomeSection; label: string }[];
  // None until its section is reached (the header can come in before the first one).
  current: HomeSection | undefined;
  onSection: (key: HomeSection) => void;
  end?: React.ReactNode;
}) {
  return (
    <div
      aria-hidden={!shown}
      inert={!shown || undefined}
      className={cn(
        'compact-header fixed inset-x-0 top-0 z-40 h-16 border-b border-border bg-bg/[0.96] backdrop-blur-sm transition-[translate,opacity] duration-[var(--duration-standard)]',
        shown ? 'translate-y-0 opacity-100 ease-[var(--ease-enter)]' : '-translate-y-full opacity-0 ease-[var(--ease-exit)]',
      )}
    >
      <div className="mx-auto flex h-full w-full max-w-[834px] items-center gap-2 px-3.5 sm:px-8">
        {/* The pills scroll when they don't fit (four of them on a phone), so they never push the profile off the bar. */}
        <div role="tablist" className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {sections.map(section => {
            const selected = section.key === current;
            return (
              <button
                key={section.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onSection(section.key)}
                className={cn('h-10 shrink-0 rounded-full px-4 font-title text-sm transition-transform duration-100 active:scale-97', selected ? 'bg-primary font-semibold text-primary-foreground' : 'font-medium text-text hover:bg-surface-2')}
              >
                {section.label}
              </button>
            );
          })}
        </div>
        <div className="shrink-0">{end}</div>
      </div>
    </div>
  );
}
