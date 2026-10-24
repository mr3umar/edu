import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
      
            
      import { PageProvider } from '../api/book-page/provider';
import { useBook } from '../api/book/hook';
import ReaderPage from './ReaderPage';
import { PANEL_SPACE_CHANGE_EVENT, PANEL_SPACE_SHRINK_EVENT } from '../lib/panelSpace';
import { onLaserShown } from '../api/books';
import { bookDirection } from '../lib/bookDirection';
      
      type Props = {
      };

      // How long after the last wheel/scroll movement the pages settle, where
      // the browser doesn't say when scrolling ends ('scrollend').
      const SETTLE_MS = 80;
      // Zoomed, how far (a share of the view's width) a neighbouring page has
      // to be dragged in to move to it.
      const ZOOMED_SWITCH_SHARE = 0.25;
      // Where the browser doesn't say when a page centring scroll ends
      // ('scrollend'): how long to wait for it to start, and how long after
      // its last movement it's taken to be over.
      const AUTO_SCROLL_START_MS = 1000;
      const AUTO_SCROLL_IDLE_MS = 200;
      // How long a page scrolled into the tutor panel's room glides back as
      // the room shrinks: under the panel's wait before it goes (see Panel).
      const PANEL_SPACE_GLIDE_MS = 260;
      // What the laser and spotlight point at is kept in view above the tutor
      // panel, centred there, the page gliding over this long.
      const MARK_GLIDE_MS = 320;
      // How long to wait for their marks to show (they need the page's analysis).
      const MARK_CHECK_MS = 150;
      const MARK_CHECKS = 10;
      // A phone: the page zooms in on the spotlight's part (see Reader). As
      // narrow as the tutor panel goes full width at.
      const PHONE_QUERY = '(max-width: 600px)';
      // Zooming in or out, the page grows or shrinks into its new place over
      // this long (Material's emphasized deceleration).
      const ZOOM_MS = 320;
      // The spotlight gone, how long before the page zooms back out: a line
      // without a part in it, or the gap before the next line (or step, its
      // audio loading) puts one up again, keeps it zoomed in.
      const SPOTLIGHT_ZOOM_OUT_MS = 2500;
      const ZOOM_EASING = 'cubic-bezier(0.2, 0, 0, 1)';
      // Page images are fetched only this many pages either side of the
      // current one (and that one first), to save traffic; once loaded, kept.
      const PRELOAD_PAGES = 5;
      
    export default function Reader({
      }: Props) {

            const { currentPageIndex, book, setCurrentPageIndex, analyzingPages, analysisRevisions, zoomed, setZoomed } = useBook()
        

        const containerRef =
          useRef<HTMLDivElement>(null);

        const pageRefs =
          useRef<(HTMLDivElement | null)[]>([]);
        // Each page's ref callback, made once: a new one every render would
        // make every page render again (see ReaderPage's memo).
        const pageRefCallbacks = useRef<((el: HTMLDivElement | null) => void)[]>([]);
        const pageRefFor = (index: number) =>
          (pageRefCallbacks.current[index] ??= (el: HTMLDivElement | null) => { pageRefs.current[index] = el; });

        // The page being read. While the user drags, it stays the one they
        // started on; it changes once they let go (see settle).
        const activePage = currentPageIndex ?? 0;

        const [isDragging, setIsDragging] = useState(false);

        // Mouse drag in progress: where it started.
        const drag = useRef<{ x: number; y: number; scrollLeft: number; scrollTop: number } | undefined>(undefined);
        // A finger is on the pages (the browser scrolls them itself).
        const touching = useRef(false);
        // The page is scrolling to centre a page by itself: its scroll events
        // aren't the user's.
        const autoScrolling = useRef(false);
        const autoScrollEnd = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
        const settleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
        // Whether the reader has been put on its first page yet. Until then
        // it's hidden, and it goes there directly (no scrolling past the
        // pages before it), as soon as it has its size.
        const [positioned, setPositioned] = useState(false);
        const positionedRef = useRef(false);

        // Zoomed, read by the event handlers set up once per book.
        const zoomedRef = useRef(zoomed);
        zoomedRef.current = zoomed;
        const isRtl = bookDirection(book) === 'rtl';

        // Scrolls sideways by `delta`, to an absolute position, so asking
        // again on the way there doesn't overshoot. `instant` jumps there.
        const scrollByDelta = (delta: number, instant: boolean) => {
          const container = containerRef.current;
          if (!container || Math.abs(delta) < 1) return;
          autoScrolling.current = true;
          container.scrollTo({ left: container.scrollLeft + delta, behavior: instant ? 'instant' : 'smooth' });
          // It's over at 'scrollend'; the timer covers browsers without it.
          armAutoScrollEnd(AUTO_SCROLL_START_MS);
        };

        // (Re)starts the fallback for the end of the page's own scroll. Each
        // of its movements puts it off (see onScroll), so a long scroll isn't
        // taken for the user's part-way and settled on a page on the way.
        const armAutoScrollEnd = (ms: number) => {
          clearTimeout(autoScrollEnd.current);
          autoScrollEnd.current = setTimeout(() => { autoScrolling.current = false; }, ms);
        };

        // Glides the page up or down to `target` (scrollTop), and sideways to
        // `left` (scrollLeft) if given, over `ms`: its own ease-out, of a known
        // length (the browser's smooth scroll varies). A new glide, or the user
        // moving the page, stops the one before.
        const glideFrame = useRef(0);
        // A glide is running: its scrolls are ours, whatever 'scrollend'
        // says (phone browsers fire one after each of its steps, which ended
        // autoScrolling, so its next step was taken for the user's and
        // stopped it after one frame: the page barely moved).
        // Where the reader was last scrolled to (as its scroll events say):
        // what was on screen before a zoom, whose new layout may have cut
        // the scroll already (see the zoom's effect).
        const lastScroll = useRef<{ top: number; left: number } | undefined>(undefined);
        const gliding = useRef(false);
        const stopGlide = () => {
          cancelAnimationFrame(glideFrame.current);
          gliding.current = false;
        };
        const glideTop = (target: number, ms: number, left?: number, onDone?: () => void) => {
          const container = containerRef.current;
          if (!container) return;
          const from = container.scrollTop;
          const fromLeft = container.scrollLeft;
          const start = performance.now();
          const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          cancelAnimationFrame(glideFrame.current);
          gliding.current = true;
          autoScrolling.current = true;
          const step = (now: number) => {
            const k = reduce ? 1 : Math.min(1, (now - start) / ms);
            const eased = 1 - Math.pow(1 - k, 3);
            container.scrollTop = from + (target - from) * eased;
            if (left !== undefined) container.scrollLeft = fromLeft + (left - fromLeft) * eased;
            if (k < 1) glideFrame.current = requestAnimationFrame(step);
            else {
              gliding.current = false;
              armAutoScrollEnd(AUTO_SCROLL_IDLE_MS);
              onDone?.();
            }
          };
          glideFrame.current = requestAnimationFrame(step);
        };

        // Set by the marks' effect (below): centres them soon (see there).
        const checkMarks = useRef<(retries: number, force?: boolean) => void>(() => {});
        // Zoomed in for the spotlight: centred on its part as it zooms.
        const centreAfterZoom = useRef(false);

        // How far the page should move to centre the marks in the space
        // between the reader's top and the panel (taller than it, from their
        // top), and across on a page wider than the reader (zoomed), within
        // its edges; and whether they're all in that space already. Those of
        // the part in the spotlight if there's one (the words the laser points
        // at are in it, and centring on both would put it off centre), else
        // the laser's words. Undefined without any.
        const marksOffset = () => {
          const container = containerRef.current;
          if (!container) return undefined;
          const spotlightMarks = pageMarks('spotlight');
          const marks = spotlightMarks.length ? spotlightMarks : pageMarks('laser');
          if (marks.length === 0) return undefined;
          const top = Math.min(...marks.map(rect => rect.top));
          const bottom = Math.max(...marks.map(rect => rect.bottom));
          const left = Math.min(...marks.map(rect => rect.left));
          const right = Math.max(...marks.map(rect => rect.right));
          const view = container.getBoundingClientRect();
          const room = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--panel-space-bottom')) || 0;
          const shown = Math.min(view.bottom, window.innerHeight - room) - view.top;
          const inView = top >= view.top && bottom <= view.top + shown && left >= view.left && right <= view.right;
          const dy = bottom - top > shown
            ? top - view.top
            : (top + bottom) / 2 - (view.top + shown / 2);
          const page = pageRefs.current[activePageRef.current]?.querySelector('.page-image')?.getBoundingClientRect();
          let dx = 0;
          if (page && page.width > view.width + 1) {
            const across = (left + right) / 2 - (view.left + view.width / 2);
            dx = Math.max(page.left - view.left, Math.min(page.right - view.right, across));
          }
          return { dy, dx, inView };
        };
        // Centres the marks at once (no glide); false without any.
        const centreMarksNow = () => {
          const container = containerRef.current;
          const offset = marksOffset();
          if (!container || !offset) return false;
          autoScrolling.current = true;
          armAutoScrollEnd(AUTO_SCROLL_START_MS);
          container.scrollTop += offset.dy;
          container.scrollLeft += offset.dx;
          return true;
        };

        // The laser's and spotlight's marks on the current page, on screen
        // (only the spotlight's, or only the laser's, if asked).
        const pageMarks = (only?: 'spotlight' | 'laser') => [...pageRefs.current[activePageRef.current]
          ?.querySelectorAll(`.page-laser-overlay${only === 'spotlight' ? '.is-spotlight' : only === 'laser' ? ':not(.is-spotlight)' : ''} [data-laser-point] .laser-fill`) ?? []]
          .map(mark => mark.getBoundingClientRect())
          .filter(rect => rect.width > 0);

        // The page's and the reader's boxes on screen, once it's laid out.
        const measure = (index: number) => {
          const container = containerRef.current;
          const pageEl = pageRefs.current[index];
          if (!container || !pageEl || container.clientWidth === 0) return undefined;
          return { page: pageEl.getBoundingClientRect(), view: container.getBoundingClientRect() };
        };

        // Shows a page: in the middle, or, when it's wider than the reader
        // (zoomed), from its start side (right in an RTL book), unless
        // `centred`, which also centres it up and down. `instant` jumps there
        // instead of scrolling.
        const showPage = (index: number, instant = false, centred = false) => {
          const container = containerRef.current;
          // Not laid out yet: the resize observer below tries again.
          if (!container || container.clientWidth === 0) return;

          if (!positionedRef.current) {
            positionedRef.current = true;
            setPositioned(true);
            instant = true;
          }

          const box = measure(index);
          if (!box) return;
          const { page, view } = box;
          const delta = centred || page.width <= view.width + 1
            ? (page.left + page.width / 2) - (view.left + view.width / 2)
            : isRtl ? page.right - view.right : page.left - view.left;
          scrollByDelta(delta, instant);

          // Centred up and down too: on the page's picture, which can be
          // shorter than the page's box.
          if (centred) {
            const picture = pageRefs.current[index]?.querySelector('.page-image')?.getBoundingClientRect() ?? page;
            container.scrollTop += (picture.top + picture.height / 2) - (view.top + view.height / 2);
          }
        };

        // Keeps what's shown within a page, moving as little as possible: a
        // page no wider than the reader is centred; a wider one (zoomed) is
        // only brought back if the view has gone past one of its edges.
        const keepWithin = (index: number) => {
          const box = measure(index);
          if (!box) return;
          const { page, view } = box;
          if (page.width <= view.width + 1) {
            scrollByDelta((page.left + page.width / 2) - (view.left + view.width / 2), false);
          } else if (page.left > view.left) {
            scrollByDelta(page.left - view.left, false);
          } else if (page.right < view.right) {
            scrollByDelta(page.right - view.right, false);
          }
        };

        // The page the user moved to, once settled: shown with keepWithin
        // (from the edge they came in by), rather than from its start.
        const settledTo = useRef<number | undefined>(undefined);

        // Once the user stops moving the pages: stays on the page that fills
        // most of the view, or moves to the one that does. Zoomed (pages wider
        // than the view), dragging a neighbouring page a quarter of the way
        // in is enough to move to it; otherwise it's panning around the page.
        const settle = () => {
          clearTimeout(settleTimer.current);
          settleTimer.current = undefined;
          setIsDragging(false);

          const view = containerRef.current?.getBoundingClientRect();
          if (!view) return;
          const active = activePageRef.current;

          const overlaps = pageRefs.current.map(pageEl => {
            if (!pageEl) return 0;
            const rect = pageEl.getBoundingClientRect();
            return Math.max(0, Math.min(rect.right, view.right) - Math.max(rect.left, view.left));
          });
          let target = active;
          overlaps.forEach((overlap, index) => {
            if (overlap > overlaps[target]) target = index;
          });
          if (zoomedRef.current && target === active) {
            for (const neighbour of [active - 1, active + 1]) {
              if ((overlaps[neighbour] ?? 0) > view.width * ZOOMED_SWITCH_SHARE) target = neighbour;
            }
          }

          if (target !== active) {
            settledTo.current = target;
            setCurrentPageIndex(target);
          } else {
            keepWithin(active);
          }
        };

        const activePageRef = useRef(activePage);

        // Show the current page whenever it changes (after settling, or from
        // the keyboard, the URL, the page slider or the section list). The
        // next or previous page glides in; one further away is jumped to,
        // rather than scrolling past all the pages between.
        useEffect(() => {
          const changed = activePageRef.current !== activePage;
          const far = Math.abs(activePageRef.current - activePage) > 1;
          activePageRef.current = activePage;
          // A new page starts at its top (when zoomed, it can be scrolled).
          if (changed && containerRef.current) containerRef.current.scrollTop = 0;
          if (settledTo.current === activePage) keepWithin(activePage);
          else showPage(activePage, far);
          settledTo.current = undefined;
        }, [currentPageIndex, book]);

        // Zooming in or out (the header's button, or the spotlight on a
        // phone): the page is laid out at its new size and placed (centred
        // both ways; zoomed in for the spotlight, on its part), then grows or
        // shrinks there from where it was (its old box measured by laying it
        // out as before for a moment, unpainted), rather than jumping.
        const zoomChanges = useRef(0);
        useLayoutEffect(() => {
          if (zoomChanges.current++ === 0) return;
          const container = containerRef.current;
          const shell = pageRefs.current[activePageRef.current];
          const image = shell?.querySelector('.page-image');
          stopGlide();
          let before: DOMRect | undefined;
          if (container && image) {
            const now = { top: container.scrollTop, left: container.scrollLeft };
            const was = lastScroll.current ?? now;
            container.classList.toggle('zoomed', !zoomed);
            container.scrollTop = was.top;
            container.scrollLeft = was.left;
            before = image.getBoundingClientRect();
            container.classList.toggle('zoomed', zoomed);
          }
          // Ours, not the user's (see onScroll).
          autoScrolling.current = true;
          armAutoScrollEnd(AUTO_SCROLL_START_MS);
          if (container) container.scrollTop = 0;
          showPage(activePageRef.current, true, true);
          // Zoomed in for the spotlight: straight onto its part (its marks
          // drawn with the zoom); if they aren't there yet, once they are.
          if (centreAfterZoom.current) {
            centreAfterZoom.current = false;
            if (!centreMarksNow()) checkMarks.current(MARK_CHECKS, true);
          }
          if (!shell || !image || !before || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
          const after = image.getBoundingClientRect();
          if (after.width === 0 || before.width === 0) return;
          const box = shell.getBoundingClientRect();
          const origin = `${after.left - box.left}px ${after.top - box.top}px`;
          shell.animate(
            [
              { transformOrigin: origin, transform: `translate(${before.left - after.left}px, ${before.top - after.top}px) scale(${before.width / after.width})` },
              { transformOrigin: origin, transform: 'none' },
            ],
            { duration: ZOOM_MS, easing: ZOOM_EASING },
          );
        }, [zoomed]);

        // The user moved the pages (a drag, the wheel, a trackpad swipe).
        // Settle once they've stopped: when the mouse is let go, or shortly
        // after the last wheel/scroll movement.
        const onUserMove = () => {
          stopGlide();
          autoScrolling.current = false;
          setIsDragging(true);
          clearTimeout(settleTimer.current);
          if (!drag.current && !touching.current) settleTimer.current = setTimeout(settle, SETTLE_MS);
        };

        const onScroll = () => {
          const container = containerRef.current;
          if (container) lastScroll.current = { top: container.scrollTop, left: container.scrollLeft };
          if (gliding.current) return;
          if (autoScrolling.current) {
            armAutoScrollEnd(AUTO_SCROLL_IDLE_MS);
            return;
          }
          if (drag.current) return;
          onUserMove();
        };

        // Scrolling has stopped. The page's own centring is over; the user's
        // scrolling (once the finger or mouse is off) settles straight away,
        // without waiting for the timer.
        const onScrollEnd = () => {
          if (gliding.current) return;
          if (autoScrolling.current) {
            autoScrolling.current = false;
            clearTimeout(autoScrollEnd.current);
            return;
          }
          // A settle is pending (see onUserMove) until settle runs.
          if (!drag.current && !touching.current && settleTimer.current !== undefined) settle();
        };

        // The tutor panel is about to give back room under the pages (see
        // Panel): a page scrolled up glides back down first (back to its
        // place, normally; zoomed, or with the laser or spotlight showing,
        // only as far as the room it loses), rather than jumping as the room
        // goes.
        useEffect(() => {
          const onShrink = (event: Event) => {
            const container = containerRef.current;
            if (!container) return;
            // Back to its place (the top), unless zoomed, where scrolling up
            // and down is panning round the page, or something on it is
            // pointed at (kept in view, see below): then only as far as the
            // room it loses.
            const by = (event as CustomEvent<number>).detail;
            const max = container.scrollHeight - container.clientHeight - by;
            const target = zoomedRef.current || pageMarks().length
              ? Math.max(0, Math.min(container.scrollTop, max))
              : 0;
            if (target >= container.scrollTop - 1) return;
            // Done before the room goes (see Panel): the room going under a
            // longer glide snapped it the rest of the way.
            glideTop(target, PANEL_SPACE_GLIDE_MS);
          };
          window.addEventListener(PANEL_SPACE_SHRINK_EVENT, onShrink);
          return () => {
            stopGlide();
            window.removeEventListener(PANEL_SPACE_SHRINK_EVENT, onShrink);
          };
        }, []);

        // What the laser and spotlight point at is kept in view: when they
        // point somewhere new, or the panel's room changes (it opened for a
        // board, say) and they're not all in the space above the panel, the
        // page glides up or down to centre their marks in the space between
        // the reader's top and the panel (all of them if they fit, else from
        // their top), as far as the page can scroll (see .page-shell::after);
        // zoomed, sideways too, to centre them across, within the page. The
        // panel no longer moves out of their way. Not while the user is moving
        // the page. `force`: centred even if they're all in view already.
        //
        // On a phone, a part coming into the spotlight zooms the page in (as
        // the header's zoom button does) and centres the part, the spotlight
        // moving to another part centres that, and the spotlight going zooms
        // back out, if it was the one that zoomed in (zoomed already, or by
        // the user meanwhile, it's left as it is).
        const spotlightZoomed = useRef(false);
        useEffect(() => {
          let frame = 0;
          let retry: ReturnType<typeof setTimeout> | undefined;
          const check = (attempt: number, retries: number, force: boolean) => {
            const container = containerRef.current;
            if (!container) return;
            // Mid-zoom (see the zoom's effect) the marks aren't where they'll
            // be: once it's over.
            if (pageRefs.current[activePageRef.current]?.getAnimations().some(animation => animation.playState === 'running')) {
              retry = setTimeout(() => check(attempt, retries, force), ZOOM_MS);
              return;
            }
            // The page's own scroll (to a page just gone to) still running:
            // once it's over (a glide over it would stop it part-way).
            if (autoScrolling.current && !gliding.current) {
              retry = setTimeout(() => check(attempt, retries, force), MARK_CHECK_MS);
              return;
            }
            const offset = marksOffset();
            // They show once the page's analysis has them; wait a little.
            if (!offset) {
              if (attempt < retries) retry = setTimeout(() => check(attempt + 1, retries, force), MARK_CHECK_MS);
              return;
            }
            if (drag.current || touching.current) return;
            // Only when they aren't all in view already (behind the panel, or
            // above the top): the laser moving on from word to word doesn't
            // move the page.
            if (offset.inView && !force) return;
            // No further than the page goes: near its top, as near the centre
            // as it can (no room is made above the page for it).
            const max = container.scrollHeight - container.clientHeight;
            const target = Math.max(0, Math.min(max, container.scrollTop + offset.dy));
            const targetLeft = Math.abs(offset.dx) >= 1 ? container.scrollLeft + offset.dx : undefined;
            if (Math.abs(target - container.scrollTop) >= 1 || targetLeft !== undefined) {
              glideTop(target, MARK_GLIDE_MS, targetLeft);
            }
          };
          // After the marks (or the new room) have rendered.
          const checkSoon = (retries: number, force = false) => {
            cancelAnimationFrame(frame);
            clearTimeout(retry);
            frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => check(0, retries, force)); });
          };
          checkMarks.current = checkSoon;
          // The part in the spotlight, to tell when it changes.
          let spotlight: string | undefined;
          let zoomOut: ReturnType<typeof setTimeout> | undefined;
          const unsubscribe = onLaserShown((data, replayed) => {
            const changed = data.spotlight !== undefined && (data.spotlight ?? undefined) !== spotlight;
            if (changed) spotlight = data.spotlight ?? undefined;
            // A part in the spotlight to show afresh: a new one, or the one
            // already in it given to a page that has just become the current
            // one (the user went to the step's page as it played).
            const fresh = changed || (!!replayed && !!spotlight);
            // Back in the spotlight before the zoom out: stays zoomed in.
            if (fresh && spotlight) {
              clearTimeout(zoomOut);
              zoomOut = undefined;
            }
            // A new part in the spotlight is centred, even if it's in view
            // already; the laser moving on from word to word only keeps its
            // words in view.
            if (fresh && window.matchMedia(PHONE_QUERY).matches) {
              if (spotlight && !zoomedRef.current) {
                spotlightZoomed.current = true;
                centreAfterZoom.current = true;
                setZoomed(true);
                return;
              }
              if (!spotlight && spotlightZoomed.current) {
                clearTimeout(zoomOut);
                zoomOut = setTimeout(() => {
                  zoomOut = undefined;
                  if (spotlight || !spotlightZoomed.current) return;
                  spotlightZoomed.current = false;
                  if (zoomedRef.current) setZoomed(false);
                }, SPOTLIGHT_ZOOM_OUT_MS);
                return;
              }
              if (spotlight) {
                checkSoon(MARK_CHECKS, true);
                return;
              }
            }
            checkSoon(MARK_CHECKS, fresh && !!spotlight);
          });
          // The space above the panel changed: the part in the spotlight
          // centred in the new space; the laser's words only kept in it.
          const onRoomChange = () => checkSoon(0, !!spotlight);
          window.addEventListener(PANEL_SPACE_CHANGE_EVENT, onRoomChange);
          return () => {
            clearTimeout(zoomOut);
            unsubscribe();
            window.removeEventListener(PANEL_SPACE_CHANGE_EVENT, onRoomChange);
            cancelAnimationFrame(frame);
            clearTimeout(retry);
          };
        }, [setZoomed]);

        // When the reader changes size (it first gets its size, the window is
        // resized...), keep the current page in the middle, directly.
        useEffect(() => {
          const container = containerRef.current;
          if (!container) return;
          const observer = new ResizeObserver(() => {
            if (drag.current || touching.current) return;
            showPage(activePageRef.current, true);
          });
          observer.observe(container);
          return () => observer.disconnect();
        }, [book]);

        useEffect(() => {
          const container = containerRef.current;
          if (!container) return;

          const onMouseDown = (e: MouseEvent) => {
            if (e.button !== 0) return;
            drag.current = { x: e.pageX, y: e.pageY, scrollLeft: container.scrollLeft, scrollTop: container.scrollTop };
            onUserMove();
          };

          const onMouseMove = (e: MouseEvent) => {
            if (!drag.current) return;
            e.preventDefault();
            container.scrollLeft = drag.current.scrollLeft - (e.pageX - drag.current.x);
            // Zoomed, the page is taller than the reader: dragging also moves
            // up and down it.
            container.scrollTop = drag.current.scrollTop - (e.pageY - drag.current.y);
          };

          const onMouseUp = () => {
            if (!drag.current) return;
            drag.current = undefined;
            settle();
          };

          const onTouchStart = () => {
            stopGlide();
            touching.current = true;
            autoScrolling.current = false;
            clearTimeout(settleTimer.current);
            settleTimer.current = undefined;
          };

          // The page may still glide on after the finger lifts; settle once
          // it stops (scroll events keep putting it off).
          const onTouchEnd = () => {
            touching.current = false;
            onUserMove();
          };

          container.addEventListener('mousedown', onMouseDown);
          container.addEventListener('touchstart', onTouchStart, { passive: true });
          container.addEventListener('touchend', onTouchEnd);
          container.addEventListener('touchcancel', onTouchEnd);
          window.addEventListener('mousemove', onMouseMove);
          window.addEventListener('mouseup', onMouseUp);
          container.addEventListener('scrollend', onScrollEnd);

          return () => {
            container.removeEventListener('mousedown', onMouseDown);
            container.removeEventListener('touchstart', onTouchStart);
            container.removeEventListener('touchend', onTouchEnd);
            container.removeEventListener('touchcancel', onTouchEnd);
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
            container.removeEventListener('scrollend', onScrollEnd);
            clearTimeout(settleTimer.current);
            clearTimeout(autoScrollEnd.current);
          };
        }, [book]);


        useEffect(() => {
          const pageCount = book?.pages.length ?? 0;
          if (!pageCount) return;

          const onKeyDown = (e: KeyboardEvent) => {
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
            if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;

            const target = e.target as HTMLElement | null;
            if (
              target?.isContentEditable ||
              target?.closest('input, textarea, select, [role="textbox"]')
            ) {
              return;
            }

            // Pages are laid out in the book's direction (the container's
            // `dir`, not the page's), so in an RTL book the next page sits to the left.
            const isRtl = bookDirection(book) === 'rtl';
            const step = (e.key === 'ArrowRight') === !isRtl ? 1 : -1;

            e.preventDefault();
            setCurrentPageIndex((i) =>
              Math.min(pageCount - 1, Math.max(0, (i ?? 0) + step))
            );
          };

          window.addEventListener('keydown', onKeyDown);
          return () => window.removeEventListener('keydown', onKeyDown);
        }, [book, setCurrentPageIndex]);

              // While it loads, nothing here: the spinner shows over the
              // reader (see BookOpening in BookReaderView).
              if(!book)  {
                return null
              }
        return (
          <div
            ref={containerRef}
            // The page strip runs in the book's direction; the rest of the
            // page keeps the user's session language and direction.
            dir={bookDirection(book)}
            className={`reader-container ${isDragging ? 'dragging' : ''} ${positioned ? '' : 'positioning'} ${zoomed ? 'zoomed' : ''}`}
            onScroll={onScroll}
            onWheel={onUserMove}
          >
            {book.pages.map((page, index) => (

        <PageProvider key={page.pageNumber} pageNumber={page.pageNumber} pageUid={page.uid} analysisTaskUid={page.analysisTaskUid} analysisRevision={analysisRevisions[index] ?? 0} isActive={index === activePage}>
          <ReaderPage
            key={page.pageNumber}
            ref={pageRefFor(index)}
            page={page}
            isActive={index === activePage}
            isAnalyzing={analyzingPages.includes(index)}
            load={Math.abs(index - activePage) <= PRELOAD_PAGES}
          />
          </PageProvider>
        ))}

          </div>
        );
      }



      
