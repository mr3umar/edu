import { useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { ChatImage } from '@edu-ai/core/api/conversationImages';
import './ImageViewer.css';

type Props = {
  images: ChatImage[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  // Where the tutor panel is: the image starts from the other end of the
  // screen (a large one may still reach behind the panel).
  panelAt: 'up' | 'down';
  lang: 'ar' | 'en';
};

// The conversation's images, one at a time, over the page and under the tutor
// panel (which stays as it is and usable). Arrows, or the arrow keys, go
// through the conversation's images; the dimmed page, the close button or
// Escape close it.
export default function ImageViewer({ images, index, onIndexChange, onClose, panelAt, lang }: Props) {
  const image = images[index];
  const isEnglish = lang === 'en';
  const hasPrevious = index > 0;
  const hasNext = index < images.length - 1;
  const closeRef = useRef<HTMLButtonElement>(null);

  // The latest values, for the key handler registered once.
  const latest = useRef({ index, hasPrevious, hasNext, onIndexChange, onClose, isEnglish });
  useLayoutEffect(() => {
    latest.current = { index, hasPrevious, hasNext, onIndexChange, onClose, isEnglish };
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // Typing in the panel's input isn't for the viewer.
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, [contenteditable="true"]')) return;
      const { index, hasPrevious, hasNext, onIndexChange, onClose, isEnglish } = latest.current;
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      // Previous is on the reading side the conversation starts from: left in
      // English, right in Arabic.
      const back = isEnglish ? 'ArrowLeft' : 'ArrowRight';
      const forward = isEnglish ? 'ArrowRight' : 'ArrowLeft';
      if (event.key === back && hasPrevious) onIndexChange(index - 1);
      else if (event.key === forward && hasNext) onIndexChange(index + 1);
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Focus moves into the viewer (on its close button) without scrolling.
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, []);

  if (!image) return null;

  const t = isEnglish
    ? { label: 'Image', close: 'Close', previous: 'Previous image', next: 'Next image' }
    : { label: 'صورة', close: 'إغلاق', previous: 'الصورة السابقة', next: 'الصورة التالية' };

  return createPortal(
    <div
      className={`image-viewer ${panelAt === 'down' ? 'from-top' : 'from-bottom'}`}
      dir={isEnglish ? 'ltr' : 'rtl'}
      role='dialog'
      aria-label={t.label}
      // Only a tap on the dimmed page itself closes it.
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className='image-viewer-bar'>
        {images.length > 1 && (
          <span className='image-viewer-count' dir='ltr'>{index + 1} / {images.length}</span>
        )}
        <button ref={closeRef} type='button' className='image-viewer-btn' onClick={onClose} aria-label={t.close} title={t.close}>
          <X strokeWidth={2.25} />
        </button>
      </div>

      {/* Keyed, so each image fades in as it's shown. */}
      <img key={image.key} className='image-viewer-image' src={image.url} alt={image.text ?? t.label} />

      {hasPrevious && (
        <button
          type='button'
          className='image-viewer-btn image-viewer-nav previous'
          onClick={() => onIndexChange(index - 1)}
          aria-label={t.previous}
          title={t.previous}
        >
          {isEnglish ? <ChevronLeft strokeWidth={2.25} /> : <ChevronRight strokeWidth={2.25} />}
        </button>
      )}
      {hasNext && (
        <button
          type='button'
          className='image-viewer-btn image-viewer-nav next'
          onClick={() => onIndexChange(index + 1)}
          aria-label={t.next}
          title={t.next}
        >
          {isEnglish ? <ChevronRight strokeWidth={2.25} /> : <ChevronLeft strokeWidth={2.25} />}
        </button>
      )}
    </div>,
    document.body,
  );
}
