import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { ChatImage } from '@edu-ai/core/api/conversationImages';
import { useViewerKeys } from '../lib/useViewerKeys';
import './ImageViewer.css';

// The conversation's images in the docked sheet (design-system.md, Docked
// sheet; the user's call, 2026-11-16, both themes): in the knowledge sheet's
// place, one docked sheet at a time (core's lib/knowledgeCard). Its row: the
// attachments' title, where it is ("2 / 5") and ×; the image, ‹ › on its
// sides (and the arrow keys); dots under it. The Sheet around it is Panel's.
export function ImageSheetBody({ images, index, onIndexChange, onClose, lang }: {
  images: ChatImage[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  lang: 'ar' | 'en';
}) {
  const image = images[index];
  const isEnglish = lang === 'en';
  const hasPrevious = index > 0;
  const hasNext = index < images.length - 1;
  useViewerKeys({ index, hasPrevious, hasNext, onIndexChange, onClose, isEnglish });
  const t = isEnglish
    ? { title: 'Files', label: 'Image', close: 'Close', previous: 'Previous image', next: 'Next image' }
    : { title: 'المرفقات', label: 'صورة', close: 'إغلاق', previous: 'الصورة السابقة', next: 'الصورة التالية' };
  if (!image) return null;
  return (
    <div className='image-sheet'>
      <div className='knowledge-sheet-title-row image-sheet-row'>
        <h2 className='knowledge-sheet-title'>{t.title}</h2>
        {images.length > 1 && <span className='image-sheet-count' dir='ltr'>{index + 1} / {images.length}</span>}
        <button
          type='button'
          className='knowledge-tile flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-text-muted transition-transform duration-100 hover:text-text active:scale-97'
          onClick={onClose}
          aria-label={t.close}
          title={t.close}
        >
          <X className='size-5' strokeWidth={2} aria-hidden='true' />
        </button>
      </div>
      <div className='image-sheet-frame'>
        {/* Keyed, so each image fades in as it's shown. */}
        <img key={image.key} className='image-sheet-image' src={image.url} alt={image.text ?? t.label} />
        {hasPrevious && (
          <button type='button' className='image-sheet-nav previous' onClick={() => onIndexChange(index - 1)} aria-label={t.previous} title={t.previous}>
            {isEnglish ? <ChevronLeft strokeWidth={2.25} /> : <ChevronRight strokeWidth={2.25} />}
          </button>
        )}
        {hasNext && (
          <button type='button' className='image-sheet-nav next' onClick={() => onIndexChange(index + 1)} aria-label={t.next} title={t.next}>
            {isEnglish ? <ChevronRight strokeWidth={2.25} /> : <ChevronLeft strokeWidth={2.25} />}
          </button>
        )}
      </div>
      {images.length > 1 && (
        <div className='image-sheet-dots' aria-hidden='true'>
          {images.map((other, i) => <span key={other.key} className={i === index ? 'on' : undefined} />)}
        </div>
      )}
    </div>
  );
}
