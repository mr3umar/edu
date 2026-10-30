import { useRef } from 'react';
import { LoaderCircle, RefreshCw } from 'lucide-react';
import type { ChatImage } from '@edu-ai/core/api/conversationImages';
import { useConversationFiles } from '@edu-ai/core/hooks/useConversationFiles';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { useKeepScroll } from '../lib/useKeepScroll';

// How long a load can take before its spinner shows.
const LOADING_DELAY_MS = 300;


const TEXT = {
  en: {
    title: 'Files',
    empty: 'No attachments yet. Images you upload or photograph show here.',
    loading: 'Loading attachments…',
    retry: 'Try again',
    image: 'Image',
  },
  ar: {
    title: 'المرفقات',
    empty: 'لا توجد مرفقات بعد. تظهر هنا الصور التي ترفعها أو تلتقطها.',
    loading: 'جارٍ تحميل المرفقات…',
    retry: 'حاول مرة أخرى',
    image: 'صورة',
  },
};

type Props = {
  // Bumped each time the tab is opened, to load it afresh.
  loadKey: number;
  conversationUid: string | undefined;
  // The tab is showing (laid out): an upload meanwhile reloads it, and its
  // scroll offset is kept while it isn't.
  active: boolean;
  lang: 'ar' | 'en';
  onOpenImage: (images: ChatImage[], index: number) => void;
};

// The Files tab: what the user attached to the conversation (images for
// now), as a grid; tapping one opens the image viewer.
export default function ConversationFiles({ loadKey, conversationUid, active, lang, onOpenImage }: Props) {
  // What's loaded and when (core's, the phone's too: kept per conversation,
  // refreshed in the background).
  const { load, retry } = useConversationFiles({ loadKey, conversationUid, active, lang });
  // Without flicker (see useLoadingPlaceholder): once loading has taken a
  // moment, then up at least a while, then faded out.
  const placeholder = useLoadingPlaceholder(load.status === 'loading', { delayMs: LOADING_DELAY_MS });
  const t = TEXT[lang];
  const gridRef = useRef<HTMLDivElement>(null);
  useKeepScroll(gridRef, active, load.status === 'ready' && load.images.length > 0);


  if (placeholder !== 'hidden') {
    return (
      <div className={`conv-history-state ${placeholder === 'leaving' ? 'leaving' : ''}`} role='status'>
        <LoaderCircle className='conv-history-spinner' strokeWidth={2.25} aria-hidden='true' />
        {t.loading}
      </div>
    );
  }
  if (load.status === 'loading') return null;

  if (load.status === 'error') {
    return (
      <div className='conv-history-state' role='alert'>
        <span>{load.message}</span>
        <button type='button' className='conv-history-retry' onClick={retry}>
          <RefreshCw strokeWidth={2.25} aria-hidden='true' />
          {t.retry}
        </button>
      </div>
    );
  }

  if (load.images.length === 0) {
    return <div className='conv-history-state'>{t.empty}</div>;
  }

  // Newest first, like the conversations list.
  const images = load.images;
  return (
    <div ref={gridRef} className='conv-files'>
      {[...images].reverse().map(image => (
        <button
          key={image.key}
          type='button'
          className='conv-file'
          onClick={() => onOpenImage(images, images.indexOf(image))}
          aria-label={image.text ?? t.image}
          title={image.text ?? undefined}
        >
          <img src={image.url} alt='' loading='lazy' />
        </button>
      ))}
    </div>
  );
}
