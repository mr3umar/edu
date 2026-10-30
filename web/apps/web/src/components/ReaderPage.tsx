import type React from 'react';
import {
  forwardRef,
  memo,
  useMemo,
  useEffect,
  useRef,
  useState
} from 'react';

import { useBookPage } from '../api/book-page/hook';
import { sendText } from '../api/books';
import { useBook } from '../api/book/hook';
import type { PageM } from '@edu-ai/core/domain';
import { useDocumentLang } from '../lib/useDocumentLang';
import { useLoadedImage } from '../lib/useLoadedImage';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { usePageOverlay, usePartMarkersHidden, usePartsCrop, usePartsMathFixes, usePartsRendered, usePartsVersion } from '../lib/partsOverlay';
import { bookDirection } from '@edu-ai/core/lib/bookDirection';
import LaserOverlay from './LaserOverlay';
import PagePartMarker, { partKind, type PagePart } from './PagePartMarker';
import PagePartBox, { PagePartTag, partVersion } from './PagePartBox';
import type { VersionedPart } from '../api/book-page/provider';

type Props = {
  page: PageM;
  isActive: boolean;
  // The backend is analysing this page (shows a scan over it).
  isAnalyzing: boolean;
  // Its image is fetched only once the reader is near it (see Reader); the
  // current page's first.
  load: boolean;
};

const ReaderPage = forwardRef<
  HTMLDivElement,
  Props
>(
  (
    {
      page,
      isActive,
      isAnalyzing,
      load,
    },
    ref
  ) => {
    const loadedUrl = useLoadedImage(page.imageUrl, { load, priority: isActive ? 'high' : 'low' });
    // Its placeholder without flicker (see useLoadingPlaceholder): only once
    // the image has taken a moment (a quick one just fades in), then up at
    // least a while, then faded out before the page fades in.
    const placeholder = useLoadingPlaceholder(!loadedUrl);
    const showImage = !!loadedUrl && placeholder === 'hidden';
    const [data, setData] = useState(null);

    const { book } = useBook()
    const isEnglish = useDocumentLang() === 'en'
    const { laserZones, spotlightZones, teacherWritings, pageAnalysis } = useBookPage()
    const pageOverlay = usePageOverlay()
    const partsShown = pageOverlay === 'parts'
    const markersHidden = usePartMarkersHidden()
    // The parts' source crops in their cards; while they show, the other
    // parts' tools are off (no version, rendered image or maths fixes).
    const partsCrop = usePartsCrop()
    const partsRendered = usePartsRendered() && !partsCrop
    // The part a mouse is over (its type and id show at its corner).
    const [hoveredPartId, setHoveredPartId] = useState<string>()
    // The parts as the version picked in the panel shows them (each in its
    // own direction, or the book's); those without that version left out.
    const pickedVersion = usePartsVersion()
    const partsVersionIndex = partsCrop ? 0 : pickedVersion
    const shownParts = useMemo(
      () => (pageAnalysis?.parts ?? [])
        .map(part => partVersion(part, partsVersionIndex))
        .filter((part): part is VersionedPart => !!part?.coordinates),
      [pageAnalysis, partsVersionIndex],
    )
    const partsMathFixes = usePartsMathFixes() && !partsCrop
    // The outlines' label size, in the page's units (it zooms with the page).
    const partLabelSize = Math.max(12, (page.width || 1000) * 0.018)

    // This hook is REACTIVE. It watches the `isActive` variable.
    useEffect(() => {
      if (!isActive) return; // Do nothing if this page isn't active

      let isMounted = true;


      const img = imgRef.current;
      if (!img) return;

      const ro = new ResizeObserver(updateScale);
      ro.observe(img);


      // Cleanup function: cancels the update if the user switches pages quickly
      return () => {
        isMounted = false;
        ro.disconnect();
      };
    }, [page.pageNumber]); // Dependencies: Hook re-runs whenever these change

    const imgRef = useRef<HTMLImageElement>(null);

    const [laserScale, setLaserScale] = useState({ x: 1, y: 1 });




    const updateScale = () => {
      const img = imgRef.current;
      if (!img) return;

      if (!img.naturalWidth || !img.clientWidth) return;

      setLaserScale({
        x: img.clientWidth / img.naturalWidth,
        y: img.clientHeight / img.naturalHeight,
      });
    };

    return (
      <div
        ref={ref}
        className="page-shell"
        // What's drawn over the page (markers, writing, laser) shows with
        // the page itself, not over its empty box or its placeholder.
        data-page-shown={showImage ? '' : undefined}
        style={{
          position: 'relative',
          display: 'inline-block',
          '--page-ratio': page.width && page.height ? page.width / page.height : 0.75,
        } as React.CSSProperties}
      >
        {/* Shown whole once it's loaded and decoded (see useLoadedImage):
            until then a placeholder of the page's size (a blank image of its
            dimensions, as an <img> with no src isn't drawn at all), rather
            than the image coming in strip by strip as it downloads. */}
        <img
          ref={imgRef}
          src={showImage ? loadedUrl : blankImage(page.width, page.height)}
          className="page-image"
          data-loading={placeholder !== 'hidden' ? '' : undefined}
          data-leaving={placeholder === 'leaving' ? '' : undefined}
          data-shown={showImage ? '' : undefined}
          draggable={false}
          style={{
            aspectRatio: `${page.width} / ${page.height}`,
          }}
        />
        {/* <div
          style={{
            position: 'absolute',
            inset: 0,
          }}>
          {laserZones.map(lz => (
            <div key={lz.x}
              style={{
                position: 'absolute',
                backgroundColor: 'yellow',
                left: `${lz.x * laserScale.x}px`,
                top: `${lz.y * laserScale.y}px`,
                width: lz.width + 10,
                height: lz.height + 10,
                minWidth: 30,
                minHeight: 30,
                transform: 'translate(-50%, -50%)',
                borderRadius: "50%",
                background: "cyan",
                boxShadow:
                  `0 0 2px white,
                  0 0 8px cyan,
                  0 0 16px cyan`,
                  opacity: 0.3,
              }}></div>
          ))}
        </div> */}

        <svg xmlns="http://www.w3.org/2000/svg"
          viewBox={"0 0 " + page.width + " " + page.height}
          className='page-writings' data-s={teacherWritings.length}>
          {/* <circle cx="25" cy="25" r="20" fill="black"></circle> */}

          {teacherWritings.map((writing, i) => (
            <svg width={writing.width} height={writing.height} x={writing.x} y={writing.y} viewBox={writing.viewBox}
              key={i} // <-- Keeps React happy
              dangerouslySetInnerHTML={{ __html: writing.innerHtml }} // <-- Renders your inner SVG string
            />

          ))}
        </svg>

        {/* The spotlight: the part being discussed, drawn as the laser's
            marks, under the laser's words (its own layer, so they don't merge
            into it). */}
        <LaserOverlay
          width={page.width}
          height={page.height}
          zones={spotlightZones}
          rtl={book?.language == "ar"}
          spotlight
        />

        <LaserOverlay
          width={page.width}
          height={page.height}
          zones={laserZones}
          rtl={book?.language == "ar"}
        />

        {/* The laser before LaserOverlay: a cyan glowing ellipse over each word.
        <svg xmlns="http://www.w3.org/2000/svg"
          viewBox={"0 0 " + page.width + " " + page.height}
          className='page-laser-overlay'>
          <defs>
            <filter id="glow" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="2" result="blur1" />
              <feGaussianBlur stdDeviation="6" result="blur2" />
              <feGaussianBlur stdDeviation="12" result="blur3" />

              <feMerge>
                <feMergeNode in="blur3" />
                <feMergeNode in="blur2" />
                <feMergeNode in="blur1" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {/ * <circle cx="25" cy="25" r="20" fill="black"></circle> * /}

          {laserZones.map((lz, i) => (
            <ellipse key={`${i}`}
              cx={lz.x + (lz.width) / 2}
              cy={lz.y + lz.height / 2}
              rx={(lz.width + 20) / 2}
              ry={(lz.height + 15) / 2}
              fill="cyan"
              filter="url(#glow)"
            />


          ))}
        </svg> */}

        <svg xmlns="http://www.w3.org/2000/svg"
          viewBox={"0 0 " + page.width + " " + page.height}
          className='page-parts'>

          {/* Toggled from the panel: every part extracted from the page
              outlined, with its text on white, under the markers. Groups
              first, so the questions in them lie on top. Each type its own
              colour. (The hovered one's tag comes last, over everything.) */}
          {partsShown && shownParts
            .slice()
            .sort((a, b) => Number(b.type === 'question_group') - Number(a.type === 'question_group'))
            .map(part => (
              <PagePartBox key={part.id} part={part} labelSize={partLabelSize} rtl={(part.dir ?? bookDirection(book)) === 'rtl'} mathFixes={partsMathFixes} rendered={partsRendered} crop={partsCrop} onHover={setHoveredPartId} />
            ))}

          {/* Toggled from the panel, in place of the parts: every word
              extracted from the page outlined. */}
          {pageOverlay === 'words' && pageAnalysis?.words
            .filter(word => word.x != null && word.y != null)
            .map(word => (
              <rect
                key={word.id}
                className='page-word-box'
                x={word.x}
                y={word.y}
                width={word.width}
                height={word.height}
                rx={Math.min(word.height, word.width) * 0.15}
              >
                <title>{word.text}</title>
              </rect>
            ))}

          {/* The parts the tutor can help with, all with the same marker. (Each
              type used to have its own: a small target for questions, an
              orange circle for concepts, a green one for examples.) */}
          {/* Hidden while the parts are outlined (they'd sit on the cards),
              or when hidden from the panel. */}
          {!partsShown && !markersHidden && (pageAnalysis?.parts as PagePart[] | undefined)
            ?.filter(part => part.coordinates && partKind(part.type))
            .map(part => (
              <PagePartMarker key={part.id} part={part} rtl={book?.language == "ar"} isEnglish={isEnglish} />
            ))}

          {/* The hovered part again, last so it's over the cards: its card
              whole (past its box if its text overflows), and its type and id.
              The copy lets the mouse through, so the hover stays with the
              part under it. */}
          {partsShown && shownParts
            .filter(part => part.id === hoveredPartId)
            .map(part => (
              <g key={part.id} className='page-part-raised'>
                <PagePartBox part={part} labelSize={partLabelSize} rtl={(part.dir ?? bookDirection(book)) === 'rtl'} mathFixes={partsMathFixes} rendered={partsRendered} crop={partsCrop} expanded />
                <PagePartTag part={part} labelSize={partLabelSize} rtl={(part.dir ?? bookDirection(book)) === 'rtl'} isEnglish={isEnglish} />
              </g>
            ))}
          </svg>

          {/* Page analysis running: a light scan sweeping down the page, over the
              image and its overlays. Same box as the overlays (full width, the
              page's own proportions), so it covers exactly the page image. */}
          {isAnalyzing && (
            <div
              className='page-scan'
              style={{ aspectRatio: `${page.width} / ${page.height}` }}
              role='status'
            >
              <span className='sr-only'>{isEnglish ? 'Analyzing page…' : 'جارٍ تحليل الصفحة…'}</span>
              <div className='page-scan-beam' />
            </div>
          )}

        
          {/* {isBoardOpen && (
            <div className='page-board' dangerouslySetInnerHTML={{ __html: boardContent }}>
            </div>
          )} */}
      </div>
    );
  }
);

// Rendered again only when its own props change (it becomes the current
// page, comes near enough to load, starts being analysed), not on every
// render of the reader: a book has hundreds of pages, and redoing them all
// on every update kept the browser too busy to respond (a tap on the panel
// took seconds after a page turn).
export default memo(ReaderPage);

// A transparent image of the given size, standing in for a page still
// loading; a book page's usual 3:4 without one.
function blankImage(width: number | undefined, height: number | undefined) {
  const [w, h] = width && height ? [width, height] : [600, 800];
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"/>`)}`;
}
