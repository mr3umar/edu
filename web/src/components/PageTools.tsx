import { createPortal } from 'react-dom';
import {
  setPageOverlay,
  setPartMarkersHidden,
  setPartsCrop,
  setPartsMathFixes,
  setPartsRendered,
  setPartsVersion,
  usePageOverlay,
  usePageVersionCount,
  usePartMarkersHidden,
  usePartsCrop,
  usePartsMathFixes,
  usePartsRendered,
  usePartsVersion,
} from '../lib/partsOverlay';
import DesignLab from './DesignLab';
import './PageTools.css';

// The page's analysis tools, in a vertical bar at the screen's side (opened
// from the tutor panel's bar, see Panel): the parts outlined, with their
// source crops, maths fixes, rendered images and versions while they show; the words outlined instead; the
// parts' markers hidden; and the Design lab. Over the page, beside the panel (a portal, so the
// panel's own transforms don't move it).
export default function PageTools({ isEnglish }: { isEnglish: boolean }) {
  const pageOverlay = usePageOverlay();
  const partsShown = pageOverlay === 'parts';
  const wordsShown = pageOverlay === 'words';
  const partsMathFixes = usePartsMathFixes();
  const partsVersion = usePartsVersion();
  const pageVersionCount = usePageVersionCount();
  const markersHidden = usePartMarkersHidden();
  const partsRendered = usePartsRendered();
  // While the source crops show, the other parts' tools are off (disabled).
  const partsCrop = usePartsCrop();
  const t = (en: string, ar: string) => (isEnglish ? en : ar);

  return createPortal(
    <div className='page-tools' role='toolbar' aria-orientation='vertical' aria-label={t('Page analysis', 'تحليل الصفحة')}>
      {/* The parts outlined over the page (or nothing). */}
      <button
        className={`page-tools-btn ${partsShown ? 'on' : ''}`}
        onClick={() => setPageOverlay(partsShown ? 'off' : 'parts')}
        aria-pressed={partsShown}
        aria-label={t('Show page parts', 'إظهار أجزاء الصفحة')}
        title={t('Show page parts', 'إظهار أجزاء الصفحة')}
      >
        <svg viewBox='0 0 24 24' aria-hidden='true'>
          <path d='M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3' />
          <path d='M8 9h8M8 12h8M8 15h5' />
        </svg>
      </button>

      {/* While the parts show: their source cropped from the page's image in
          place of their text, where they have one; the other parts' tools
          off while it's on (the crop is the print, before any of them). */}
      {partsShown && (
        <button
          className={`page-tools-btn ${partsCrop ? 'on' : ''}`}
          onClick={() => setPartsCrop(!partsCrop)}
          aria-pressed={partsCrop}
          aria-label={t('Show source crops', 'إظهار المقاطع الأصلية')}
          title={t('Show source crops', 'إظهار المقاطع الأصلية')}
        >
          <svg viewBox='0 0 24 24' aria-hidden='true'>
            <path d='M6 2v14a2 2 0 0 0 2 2h14' />
            <path d='M18 22V8a2 2 0 0 0-2-2H2' />
          </svg>
        </button>
      )}

      {/* While the parts show: the RTL maths fixes (mixed numbers, arrows;
          see mathRtl) on their text, on or off, to compare. */}
      {partsShown && (
        <button
          className={`page-tools-btn ${partsMathFixes && !partsCrop ? 'on' : ''}`}
          onClick={() => setPartsMathFixes(!partsMathFixes)}
          disabled={partsCrop}
          aria-pressed={partsMathFixes}
          aria-label={t('Fix RTL maths in parts', 'تصحيح الرياضيات من اليمين لليسار في الأجزاء')}
          title={t('Fix RTL maths in parts', 'تصحيح الرياضيات من اليمين لليسار في الأجزاء')}
        >
          <svg viewBox='0 0 24 24' aria-hidden='true'>
            <path d='M17 4l3 3-3 3M20 7H8M7 14l-3 3 3 3M4 17h12' />
          </svg>
        </button>
      )}

      {/* While the parts show: their rendered images (the part's, or the
          version's showing) in place of their text, where they have one. */}
      {partsShown && (
        <button
          className={`page-tools-btn ${partsRendered && !partsCrop ? 'on' : ''}`}
          onClick={() => setPartsRendered(!partsRendered)}
          disabled={partsCrop}
          aria-pressed={partsRendered}
          aria-label={t('Show rendered images', 'إظهار الصور المعروضة')}
          title={t('Show rendered images', 'إظهار الصور المعروضة')}
        >
          <svg viewBox='0 0 24 24' aria-hidden='true'>
            <rect x='3' y='4' width='18' height='16' rx='2' />
            <circle cx='9' cy='10' r='1.8' />
            <path d='M21 16l-5-5-8 9' />
          </svg>
        </button>
      )}

      {/* While the parts show, when the page's parts have versions: the next
          version on every part (their own, 1, 2… and round again; parts
          without it hidden), the one showing in its badge. */}
      {partsShown && pageVersionCount > 0 && (
        <button
          className={`page-tools-btn ${partsVersion > 0 && !partsCrop ? 'on' : ''}`}
          onClick={() => setPartsVersion((partsVersion + 1) % (pageVersionCount + 1))}
          disabled={partsCrop}
          aria-label={t(
            `Parts version: ${partsVersion === 0 ? 'original' : partsVersion}`,
            `نسخة الأجزاء: ${partsVersion === 0 ? 'الأصلية' : partsVersion}`,
          )}
          title={t('Next parts version', 'النسخة التالية من الأجزاء')}
        >
          <svg viewBox='0 0 24 24' aria-hidden='true'>
            <rect x='8' y='3' width='13' height='13' rx='2' />
            <path d='M16 20H6a2 2 0 0 1-2-2V8' />
          </svg>
          {partsVersion > 0 && !partsCrop && <span className='page-tools-badge' aria-hidden='true'>{partsVersion}</span>}
        </button>
      )}

      <div className='page-tools-divider' role='separator' />

      {/* The words outlined instead of the parts. */}
      <button
        className={`page-tools-btn ${wordsShown ? 'on' : ''}`}
        onClick={() => setPageOverlay(wordsShown ? 'off' : 'words')}
        aria-pressed={wordsShown}
        aria-label={t('Show page words', 'إظهار كلمات الصفحة')}
        title={t('Show page words', 'إظهار كلمات الصفحة')}
      >
        <svg viewBox='0 0 24 24' aria-hidden='true'>
          <rect x='3' y='6' width='7' height='5' rx='1' />
          <rect x='13' y='6' width='8' height='5' rx='1' />
          <rect x='3' y='14' width='10' height='5' rx='1' />
          <rect x='16' y='14' width='5' height='5' rx='1' />
        </svg>
      </button>

      {/* The parts' sparkle markers (the "ask about this" spots) hidden. */}
      <button
        className={`page-tools-btn ${markersHidden ? 'on' : ''}`}
        onClick={() => setPartMarkersHidden(!markersHidden)}
        aria-pressed={markersHidden}
        aria-label={t('Hide part markers', 'إخفاء علامات الأجزاء')}
        title={t('Hide part markers', 'إخفاء علامات الأجزاء')}
      >
        <svg viewBox='0 0 24 24' aria-hidden='true'>
          <path d='M12 4c.6 4 2 5.4 6 6-4 .6-5.4 2-6 6-.6-4-2-5.4-6-6 4-.6 5.4-2 6-6Z' />
          <path d='M4 4l16 16' />
        </svg>
      </button>

      <div className='page-tools-divider' role='separator' />

      {/* The Design lab (design choices on trial), as a menu beside the bar. */}
      <DesignLab lang={isEnglish ? 'en' : 'ar'} />
    </div>,
    document.body,
  );
}
