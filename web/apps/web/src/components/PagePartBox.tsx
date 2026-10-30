import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { VersionedPart } from '../api/book-page/provider';
import { inlineHtml, looksLikeHtml } from '../lib/inlineHtml';
import { mathRtlHtml } from '../lib/mathRtl';


// The part as its `index`th version shows it (0: its own), or undefined when
// it doesn't have that version (it isn't shown then): that version's text,
// rendered image (if it has one) and key.
export function partVersion(part: VersionedPart, index: number): VersionedPart | undefined {
  if (index === 0) return part;
  const version = part.versions?.[index - 1];
  return version ? { ...part, content: version.content, rendered: version.rendered, versionKey: version.key } : undefined;
}

// The text's size, as a multiple of the label's: where it starts, and the
// smallest it shrinks to (to fit the box) before the card grows instead.
const TEXT_SCALE = 1.5;
const MIN_TEXT_SCALE = 1;

const escapeText = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// A part's extracted text as HTML to show: its HTML cleaned (inlineHtml, its
// lines kept), or plain text escaped (maths like x<y isn't a tag). Then its
// bbcodes: [word]…[/word] dropped (content kept), [label]…[/label] a
// highlighted span, [shape]…[/shape] a bordered one. Done after cleaning, so
// those spans are the only markup added (the cleaner strips classes). Last,
// its maths right to left in an RTL book, and, when `mathFixes` (toggled in
// the panel), mixed numbers and arrows the Arabic way round (mathRtlHtml, as
// on the board).
function partHtml(content: string, rtl: boolean, mathFixes: boolean): string {
  const html = looksLikeHtml(content) ? inlineHtml(content, { keepLines: true }) : escapeText(content);
  return mathRtlHtml(html
    .replace(/\[\/?word(?:[\s=][^\]]*)?\]/gi, '')
    .replace(/\[label(?:[\s=][^\]]*)?\]([\s\S]*?)\[\/label\]/gi, '<span class="page-part-label">$1</span>')
    .replace(/\[\/?label(?:[\s=][^\]]*)?\]/gi, '')
    .replace(/\[shape(?:[\s=][^\]]*)?\]([\s\S]*?)\[\/shape\]/gi, '<span class="page-part-shape">$1</span>')
    .replace(/\[\/?shape(?:[\s=][^\]]*)?\]/gi, ''), rtl, { fixes: mathFixes });
}

// A rendered image as the API sends it (base64, or already a data URL) as a
// data URL, its type told by its first bytes.
function imageDataUrl(base64: string) {
  if (base64.startsWith('data:')) return base64;
  const type = base64.startsWith('iVBOR') ? 'image/png'
    : base64.startsWith('/9j/') ? 'image/jpeg'
    : base64.startsWith('UklGR') ? 'image/webp'
    : base64.startsWith('PHN2Zy') || base64.startsWith('PD94') ? 'image/svg+xml'
    : 'image/png';
  return `data:${type};base64,${base64}`;
}

// Each rendered image's height for its width, once it has loaded (by its
// data URL): the hovered part's copy (see ReaderPage) knows its card's full
// height at once, instead of showing blank and growing as its image decodes
// (it flickered).
const renderRatios = new Map<string, number>();

// One part extracted from the page, outlined where it is (toggled from the
// panel, see ReaderPage) in its type's colour (see .page-part-box), with its
// extracted text inside on
// white, so it reads apart from the print under it. The text starts big and
// shrinks until it fits the box, but never below a readable size: past that
// it's cut at the box, and shown whole (the card growing down out of the box)
// while hovered. All in the
// page's units (drawn in the page's SVG), so it zooms with the page.
export default function PagePartBox({ part, labelSize, rtl, mathFixes, rendered = false, crop = false, onHover, expanded = false }: {
  part: VersionedPart;
  labelSize: number;
  rtl: boolean;
  mathFixes: boolean;
  // A mouse over it (its id) or off it (undefined), for its type and id tag.
  onHover?: (partId: string | undefined) => void;
  // Its card shows whole, past the box when its text overflows it (the
  // hovered part's copy on top, see ReaderPage); otherwise cut at the box.
  expanded?: boolean;
  // Its rendered image in place of its text, if it has one (page tools).
  rendered?: boolean;
  // Its crop of the page's image (its source) in place of its text, if it
  // has one; over `rendered` (page tools).
  crop?: boolean;
}) {
  const { x, y, width, height } = part.coordinates;
  const isGroup = part.type === 'question_group';
  const textRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<SVGForeignObjectElement>(null);
  const [textSize, setTextSize] = useState(labelSize * TEXT_SCALE);
  const [cardHeight, setCardHeight] = useState(height);
  const image = useMemo(() => {
    const source = crop ? part.crop : rendered ? part.rendered : undefined;
    return source ? imageDataUrl(source) : undefined;
  }, [crop, rendered, part.crop, part.rendered]);
  const html = useMemo(() => (part.content && !image ? partHtml(part.content, rtl, mathFixes) : ''), [part.content, rtl, mathFixes, image]);
  // Bumped as its image loads, to measure the card again.
  const [imageLoads, setImageLoads] = useState(0);
  const imageRatio = image ? renderRatios.get(image) : undefined;

  useLayoutEffect(() => {
    const el = textRef.current;
    const card = cardRef.current;
    if (!el || !card) return;
    // Measured in the box's own height first.
    card.setAttribute('height', String(height));
    // Measured, the card's height set here too: if it's the same as before,
    // React doesn't render again, and the box's height set above would stay
    // (the hovered copy's overflow showed, then vanished as its image loaded).
    const settle = (full: number) => {
      setCardHeight(full);
      card.setAttribute('height', String(expanded ? full : height));
    };
    // An image: as tall as it is at the box's width (known once it's
    // loaded, see renderRatios).
    if (image) {
      settle(Math.max(height, imageRatio ? width * imageRatio : el.scrollHeight));
      return;
    }
    let size = labelSize * TEXT_SCALE;
    el.style.fontSize = `${size}px`;
    while (el.scrollHeight > el.clientHeight + 1 && size > labelSize * MIN_TEXT_SCALE) {
      size = Math.max(size * 0.9, labelSize * MIN_TEXT_SCALE);
      el.style.fontSize = `${size}px`;
    }
    setTextSize(size);
    settle(Math.max(height, el.scrollHeight));
  }, [html, image, imageRatio, imageLoads, width, height, labelSize, expanded]);

  return (
    <g
      className={`page-part-box ${isGroup ? 'group' : ''} ${part.content || image ? 'has-text' : ''} ${expanded ? 'expanded' : ''}`}
      // Only a mouse (see .page-part-box): touch passes through to the page.
      onPointerEnter={e => { if (e.pointerType === 'mouse') onHover?.(part.id) }}
      onPointerLeave={e => { if (e.pointerType === 'mouse') onHover?.(undefined) }}
    >
      {(part.content || image) && (
        <foreignObject ref={cardRef} x={x} y={y} width={width} height={expanded ? cardHeight : height}>
          {image ? (
            <div ref={textRef} className='page-part-text'>
              <img
                className='page-part-render'
                src={image}
                alt=''
                // Decoded with the frame it's drawn in (a data URL already
                // in memory), so the copy shown on hover isn't blank first.
                decoding='sync'
                style={imageRatio ? { aspectRatio: `1 / ${imageRatio}` } : undefined}
                onLoad={event => {
                  const img = event.currentTarget;
                  if (img.naturalWidth) renderRatios.set(image, img.naturalHeight / img.naturalWidth);
                  setImageLoads(n => n + 1);
                }}
              />
            </div>
          ) : (
            <div
              ref={textRef}
              className='page-part-text'
              // The book's direction (its text is the book's), so it lines up
              // on the side the print does, even when it opens with maths.
              dir={rtl ? 'rtl' : 'ltr'}
              style={{ fontSize: textSize, padding: 3 }}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          )}
        </foreignObject>
      )}
      {/* Its edge over the white, so the card doesn't hide it. */}
      <rect x={x} y={y} width={width} height={height} />
    </g>
  );
}

// While its box is hovered: a tag at the box's starting corner, just above
// it, with the part's type and id (and the version's key, while one shows). Drawn after everything else on the page's
// SVG (see ReaderPage), so no card covers it; it lets taps through.
export function PagePartTag({ part, labelSize, rtl, isEnglish }: {
  part: VersionedPart;
  labelSize: number;
  rtl: boolean;
  isEnglish: boolean;
}) {
  const { x, y, width } = part.coordinates;
  const height = labelSize * 1.4;
  const name = part.type === 'question_group'
    ? (isEnglish ? 'Question group' : 'مجموعة أسئلة')
    : (isEnglish ? 'Question' : 'سؤال');

  return (
    // Wide enough for any id; the tag itself only as wide as its text, from
    // the corner.
    <foreignObject
      x={rtl ? x + width - TAG_WIDTH * labelSize : x}
      y={y - height - labelSize * 0.25}
      width={TAG_WIDTH * labelSize}
      height={height}
    >
      <div className='page-part-tag-row' style={{ justifyContent: rtl ? 'flex-end' : 'flex-start' }}>
        <span className='page-part-tag' dir='auto' style={{ fontSize: labelSize * 0.85, borderRadius: height * 0.3 }}>
          {name} · <bdi>{part.id}</bdi>
          {part.versionKey && <> · <bdi>{part.versionKey}</bdi></>}
        </span>
      </div>
    </foreignObject>
  );
}

// The type and id tag's room, as a multiple of the label size.
const TAG_WIDTH = 30;
