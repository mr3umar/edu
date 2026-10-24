import { useEffect, useRef, useState } from 'react';
import { LoaderCircle, RefreshCw } from 'lucide-react';
import { loadConversationImages, type ChatImage } from '../api/conversationImages';
import { errorMessage } from '../api/rest/apiError';
import { requestSent } from '../lib/conversationEvents';
import { useLoadingPlaceholder } from '../lib/useLoadingPlaceholder';
import { useKeepScroll } from '../lib/useKeepScroll';

// How long after an upload to reload, so the backend has it by then.
const REFRESH_AFTER_REQUEST_MS = 700;

// How long a load can take before its spinner shows.
const LOADING_DELAY_MS = 300;

type Load =
  | { status: 'loading' }
  | { status: 'ready'; images: ChatImage[]; conversationUid: string | undefined }
  | { status: 'error'; message: string; conversationUid: string | undefined };

const LOADING: Load = { status: 'loading' };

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
  const [loaded, setLoad] = useState<Load>(LOADING);
  // Another conversation's files never show, even for the frame before its
  // own load starts.
  const load: Load = loaded.status !== 'loading' && loaded.conversationUid !== conversationUid ? LOADING : loaded;
  // Without flicker (see useLoadingPlaceholder): once loading has taken a
  // moment, then up at least a while, then faded out.
  const placeholder = useLoadingPlaceholder(load.status === 'loading', { delayMs: LOADING_DELAY_MS });
  const [retries, setRetries] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const t = TEXT[lang];
  const gridRef = useRef<HTMLDivElement>(null);
  useKeepScroll(gridRef, active, load.status === 'ready' && load.images.length > 0);

  useEffect(() => {
    if (!active) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = requestSent.subscribe(() => {
      clearTimeout(timer);
      timer = setTimeout(() => setRefreshKey(key => key + 1), REFRESH_AFTER_REQUEST_MS);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [active]);

  useEffect(() => {
    if (loadKey === 0) return;
    if (!conversationUid) {
      setLoad({ status: 'ready', images: [], conversationUid });
      return;
    }
    let cancelled = false;
    setLoad(current => (current.status === 'ready' && current.conversationUid === conversationUid
      ? current
      : { status: 'loading' }));
    loadConversationImages(conversationUid)
      .then(images => { if (!cancelled) setLoad({ status: 'ready', images, conversationUid }); })
      .catch(err => { if (!cancelled) setLoad({ status: 'error', message: errorMessage(err, lang), conversationUid }); });
    return () => {
      cancelled = true;
    };
  }, [loadKey, conversationUid, retries, refreshKey]);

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
        <button type='button' className='conv-history-retry' onClick={() => setRetries(n => n + 1)}>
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
