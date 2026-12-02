import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { Captions, HelpCircle } from 'lucide-react';
import { lineDirection, textDirection } from '@edu-ai/core/lib/textDirection';
import { CaptionWords } from './CaptionText';

export type BubbleOption = { html: string; title: string; text: string };
export type BubbleCaption = { text: string; lang?: 'ar' | 'en' };

// The caption: two lines at most, the one with the word being said kept in
// view (the next line moving up as the speech reaches it).
function BubbleCaptionText({ caption }: { caption: BubbleCaption }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const follow = () => {
      const word = box.querySelector<HTMLElement>('.caption-word.active');
      if (!word) {
        if (!box.querySelector('.caption-word')) box.scrollTop = 0;
        return;
      }
      const top = word.offsetTop;
      const bottom = top + word.offsetHeight;
      if (bottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom - box.clientHeight;
      else if (top < box.scrollTop) box.scrollTop = top;
    };
    const observer = new MutationObserver(follow);
    observer.observe(box, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  // A new line starts at its top.
  useLayoutEffect(() => {
    if (ref.current) ref.current.scrollTop = 0;
  }, [caption.text]);
  return (
    <div ref={ref} className='companion-bubble-caption' dir={lineDirection(caption.lang)} aria-live='polite'>
      <CaptionWords text={caption.text} />
    </div>
  );
}

// The tail (8 x 7 on screen; drawn for the bubble going right of the icon,
// mirrored going left): carrying on the bubble's edge from its square bottom
// corner, bending out past it (2px) to a rounded tip over the icon's middle,
// its inner side one concave sweep back into the bubble's bottom. Its edge
// path leaves out the join, which the fill covers (with the bubble's
// hairline there).
const TAIL_FILL = 'M1 0 C1 3.4 0 6.6 -2.6 8.8 C-3.2 9.3 -2.9 9.9 -2.1 9.9 C2.6 9.8 8 6.8 11 0 Z';
const TAIL_EDGE = 'M1 0 C1 3.4 0 6.6 -2.6 8.8 C-3.2 9.3 -2.9 9.9 -2.1 9.9 C2.6 9.8 8 6.8 11 0';

function Tail() {
  return (
    <svg className='companion-bubble-tail' viewBox='-4 0 16 10' aria-hidden='true'>
      <path className='companion-bubble-tail-fill' d={TAIL_FILL} />
      <path className='companion-bubble-tail-edge' d={TAIL_EDGE} />
    </svg>
  );
}

// The companion's bubble over its icon (docs/tutor-panel.md, Options and captions; core's usePanelFlow: optionsInBubble,
// captionInBubble): the answer's options to pick from, or the caption while muted with no board up. Its middle over
// the icon and its tail in its middle (kept inside the panel near its edges). Open until collapsed: a tap outside or
// Escape folds it to a tab (core's useCompanionBubble keeps which), the tab opens it again; options and caption swap,
// never both.
export default function CompanionBubble({
  options,
  caption,
  collapsed,
  onCollapse,
  onExpand,
  onPick,
  iconRef,
  anchorKey,
  hidden,
  lang,
}: {
  options: BubbleOption[] | undefined;
  caption?: BubbleCaption;
  collapsed: boolean;
  onCollapse: () => void;
  onExpand: () => void;
  onPick: (text: string) => void;
  // The AI icon it speaks from.
  iconRef: RefObject<HTMLElement | null>;
  // Changes when the icon moves to another place (the bar, or above the
  // open panel): measured again from the new one.
  anchorKey?: string;
  // The icon itself is hidden (home's banner shows the companion).
  hidden?: boolean;
  lang: 'en' | 'ar';
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Kept while it fades away after the options and captions end.
  const last = useRef<{ options?: BubbleOption[]; caption?: BubbleCaption } | undefined>(undefined);
  if (options || caption) last.current = { options, caption };
  const kept = last.current;
  const gone = (!options && !caption) || hidden;
  const shows = !!kept;

  // Where the icon's middle is in the bar (the bubble's offset parent): the
  // bubble's middle over it, its tail in its middle, always (the user,
  // 2026-11-20, over leaning towards the panel's middle with its tail at a
  // corner); kept inside the panel near its edges (its tail still its middle).
  // Its bottom too, from the icon's top (wherever the icon is: in the bar,
  // or above the open panel), not the bar's top: with the panel open it sat
  // far from the icon.
  const [place, setPlace] = useState<{ x: number; bottom: number; min: number; max: number; toward: 'centre' }>();
  // The open content's size and the tab's (both kept, measured): the one bubble takes the one in use's, and changes
  // between them folding (2026-12-01: one bubble changing size, not two faces).
  const contentRef = useRef<HTMLDivElement>(null);
  const tabRef = useRef<HTMLButtonElement>(null);
  const [contentSize, setContentSize] = useState({ width: 0, height: 0 });
  const [tabSize, setTabSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const sizeOf = (el: HTMLElement | null) => ({ width: el?.offsetWidth ?? 0, height: el?.offsetHeight ?? 0 });
    const same = (a: { width: number; height: number }, b: { width: number; height: number }) => a.width === b.width && a.height === b.height;
    const measure = () => {
      const content = sizeOf(contentRef.current), tab = sizeOf(tabRef.current);
      setContentSize(current => (same(current, content) ? current : content));
      setTabSize(current => (same(current, tab) ? current : tab));
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (contentRef.current) observer.observe(contentRef.current);
    if (tabRef.current) observer.observe(tabRef.current);
    return () => observer.disconnect();
  }, [shows]);
  const size = collapsed ? tabSize : contentSize;
  // Each fold or unfold (while it's up) runs its little pop again (Panel.css, companion-bubble-pop).
  const [pop, setPop] = useState<'a' | 'b'>();
  const [wasCollapsed, setWasCollapsed] = useState(collapsed);
  if (wasCollapsed !== collapsed) {
    setWasCollapsed(collapsed);
    if (!gone && last.current) setPop(current => (current === 'a' ? 'b' : 'a'));
  }
  const boxWidth = size.width;
  useLayoutEffect(() => {
    const icon = iconRef.current;
    const parent = ref.current?.offsetParent as HTMLElement | null;
    if (!icon || !parent) return;
    const measure = () => {
      const iconBox = icon.getBoundingClientRect();
      const parentBox = parent.getBoundingClientRect();
      const middle = iconBox.left + iconBox.width / 2;
      // Kept inside the panel (the bar's buttons, its offset parent, can be far narrower, and the icon outside them:
      // above the open panel, 2026-12-01), as offsets from the parent.
      const bounds = (parent.closest('.panel') as HTMLElement | null)?.getBoundingClientRect() ?? parentBox;
      setPlace({ x: middle - parentBox.left, bottom: parentBox.bottom - iconBox.top + 4, min: bounds.left - parentBox.left, max: bounds.right - parentBox.left, toward: 'centre' });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(icon);
    if (ref.current) observer.observe(ref.current);
    const panel = parent.closest('.panel');
    if (panel) observer.observe(panel);
    // The icon moving without resizing (the panel opening or closing, the
    // window resized).
    const row = icon.parentElement;
    if (row) observer.observe(row);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [iconRef, shows, anchorKey]);

  // Open: a tap anywhere outside collapses it (a click, so a scroll or a
  // drag doesn't), as does Escape.
  const open = !gone && !collapsed;
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) onCollapse();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCollapse();
    };
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onCollapse]);

  if (!kept) return null;
  const isEnglish = lang === 'en';
  const keptOptions = kept.options;
  // Its middle over the icon's, inside the panel (8 from its edges).
  const half = boxWidth / 2, edge = 8;
  const left = place && boxWidth && place.max - place.min > boxWidth + 2 * edge
    ? Math.min(place.max - half - edge, Math.max(place.min + half + edge, place.x)) : place?.x ?? 0;
  // Pushed in from the panel's edge, its tail still points at the icon (kept clear of the rounded corners).
  const tailShift = place ? Math.max(-(half - 24), Math.min(half - 24, place.x - left)) : 0;
  const style = place
    ? { left: `${left}px`, bottom: `${place.bottom}px`, transform: 'translateX(-50%)', '--tail-shift': `${tailShift}px`, '--bubble-w': `${size.width}px`, '--bubble-h': `${size.height}px` } as React.CSSProperties
    : { visibility: 'hidden' as const };

  return (
    <div
      ref={ref}
      className='companion-bubble'
      data-caption-only={keptOptions ? undefined : ''}
      style={style}
      data-toward={place?.toward ?? 'right'}
      data-collapsed={collapsed ? '' : undefined}
      data-gone={gone ? '' : undefined}
      data-pop={pop}
      dir={isEnglish ? 'ltr' : 'rtl'}
    >
      <div
        className='companion-bubble-box'
        role='group'
        aria-label={keptOptions
          ? (isEnglish ? "The companion's question" : 'سؤال من الرفيق')
          : (isEnglish ? 'What the companion is saying' : 'ما يقوله الرفيق')}
        aria-hidden={gone || undefined}
      >
        {/* (Its content and the tab's inside it, not clipped as it changes size: each fades across first, as the
            phone's; the tail outside.) */}
        <div ref={contentRef} className='companion-bubble-content' aria-hidden={!open || undefined}>
        {/* The caption, as the options' question when they're up. */}
        {kept.caption && <BubbleCaptionText caption={kept.caption} />}
        {keptOptions && !kept.caption && <div className='companion-bubble-label'>{isEnglish ? 'Choose:' : 'اختر:'}</div>}
        {/* Options can be simple HTML (MathML, simple SVG); each as wide as
            what it says, wrapping when long. */}
        {keptOptions && <div className='companion-bubble-options'>
          {keptOptions.map((option, i) => (
            <button
              key={i}
              type='button'
              // Its first letter's direction; none (a sign, a number): the
              // bubble's, as the board's (dir="auto" made a lone < or >
              // left to right, unmirrored: the opposite of the board's).
              dir={textDirection(option.title)}
              className='companion-bubble-option'
              tabIndex={open ? undefined : -1}
              onClick={() => onPick(option.text)}
              title={option.title}
              dangerouslySetInnerHTML={{ __html: option.html }}
            />
          ))}
        </div>}
        </div>
      <button
        ref={tabRef}
        type='button'
        className='companion-bubble-tab'
        tabIndex={collapsed && !gone ? undefined : -1}
        aria-hidden={!collapsed || gone || undefined}
        aria-label={keptOptions
          ? (isEnglish ? `Show the question, ${keptOptions.length} options` : `أظهر السؤال، ${keptOptions.length} خيارات`)
          : (isEnglish ? 'Show the captions' : 'أظهر الترجمة')}
        onClick={onExpand}
      >
        {keptOptions ? (
          <>
            <HelpCircle strokeWidth={2.25} aria-hidden='true' />
            <span>{isEnglish ? 'Choose' : 'اختر'}</span>
            <span className='companion-bubble-count'>{keptOptions.length}</span>
          </>
        ) : <Captions strokeWidth={2.25} aria-hidden='true' />}
      </button>
        <Tail />
      </div>
    </div>
  );
}
