import { pageSizeOf } from '@edu-ai/core/lib/pageSize';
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
import PagePartsGlare from './PagePartsGlare';
import PageGlareLayer from './PageGlareLayer';
import PagePartLift from './PagePartLift';
import type { PartLift } from '../lib/partLift';
import { pagePartsLook } from '../lib/pagePartsLook';
import { tappableParts } from '@edu-ai/core/lib/partActions';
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

    const { book } = useBook()
    const isEnglish = useDocumentLang() === 'en'
    const { laserZones, spotlightZones, teacherWritings, pageAnalysis } = useBookPage()
    const pageOverlay = usePageOverlay()
    const partsShown = pageOverlay === 'parts'
    const markersHidden = usePartMarkersHidden()
    // How the parts show (on trial): sparkle markers, or tapped themselves
    // with a glare over them.
    const partsLook = pagePartsLook.use() ?? 'glare'
    // The part lifted off the page in that look (its menu open, or answered about).
    const [partLift, setPartLift] = useState<PartLift>()
    // The parts' glare running in that look (0: none; see PagePartsGlare).
    const [glare, setGlare] = useState(0)
    const glareParts = useMemo(() => tappableParts(pageAnalysis?.parts as PagePart[] | undefined), [pageAnalysis])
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



      const img = imgRef.current;
      if (!img) return;

      const ro = new ResizeObserver(updateScale);
      ro.observe(img);


      // Cleanup function: cancels the update if the user switches pages quickly
      return () => {
        ro.disconnect();
      };
    }, [page.pageNumber]); // Dependencies: Hook re-runs whenever these change

    const imgRef = useRef<HTMLImageElement>(null);
    // The page's size, in its own units (the overlays' viewBox): as the book
    // gives it, else the image's own once it has loaded (some pages come
    // without one: a viewBox of "undefined" was rejected, the overlays lost).
    const [natural, setNatural] = useState<{ w: number; h: number }>();
    // (Core's pageSizeOf: its own, else its image's.)
    const size = pageSizeOf(page, natural);
    const viewBox = size ? `0 0 ${size.w} ${size.h}` : undefined;

    // (Read by the laser zones, drawn again once they're back: see below.)
    const [, setLaserScale] = useState({ x: 1, y: 1 });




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
          onLoad={event => {
            const img = event.currentTarget;
            // The real image (not the blank placeholder): its own size.
            if (showImage && img.naturalWidth > 2 && img.naturalHeight > 2) setNatural({ w: img.naturalWidth, h: img.naturalHeight });
          }}
          className="page-image"
          data-loading={placeholder !== 'hidden' ? '' : undefined}
          data-leaving={placeholder === 'leaving' ? '' : undefined}
          data-shown={showImage ? '' : undefined}
          draggable={false}
          style={{
            aspectRatio: size ? `${size.w} / ${size.h}` : undefined,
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

        {/* A part lifted off the page (the "glare" look): over the image,
            under the companion's writing and laser, which stay on top. */}
        {partsLook === 'glare' && size && (
          <svg xmlns="http://www.w3.org/2000/svg" viewBox={viewBox} className='page-part-lift-layer'>
            <PagePartLift lift={partLift} size={size} imageUrl={loadedUrl} pageUid={page.uid} warm={isActive && showImage} />
          </svg>
        )}

        <svg xmlns="http://www.w3.org/2000/svg"
          viewBox={viewBox}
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
        {size && (
          <LaserOverlay
            width={size.w}
            height={size.h}
            zones={spotlightZones}
            rtl={book?.language == "ar"}
            spotlight
          />
        )}

        {size && (
          <LaserOverlay
            width={size.w}
            height={size.h}
            zones={laserZones}
            rtl={book?.language == "ar"}
          />
        )}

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

        {/* The parts' glare (the "glare" look), in HTML so it animates
            without redrawing the page. Under the parts' tap areas. */}
        {partsLook === 'glare' && size && (
          <PageGlareLayer glare={glare} parts={glareParts} size={size} rtl={book?.language == "ar"} />
        )}

        <svg xmlns="http://www.w3.org/2000/svg"
          viewBox={viewBox}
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
          {partsLook === 'markers' && !partsShown && !markersHidden && (pageAnalysis?.parts as PagePart[] | undefined)
            ?.filter(part => part.coordinates && partKind(part.type))
            .map(part => (
              <PagePartMarker key={part.id} part={part} rtl={book?.language == "ar"} isEnglish={isEnglish} />
            ))}

          {/* The "glare" look (on trial, in place of the markers): the parts
              themselves tapped, a light sweeping over them. */}
          {partsLook === 'glare' && !partsShown && !markersHidden && size && (
            <PagePartsGlare
              parts={glareParts}
              size={size}
              isEnglish={isEnglish}
              settled={isActive && showImage}
              lift={partLift}
              setLift={setPartLift}
              glare={glare}
              setGlare={setGlare}
            />
          )}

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
              style={{ aspectRatio: size ? `${size.w} / ${size.h}` : undefined }}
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
