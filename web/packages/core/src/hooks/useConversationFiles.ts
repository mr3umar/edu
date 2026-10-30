import { useEffect, useState } from 'react';
import { loadConversationImages, type ChatImage } from '../api/conversationImages';
import { errorMessage } from '../api/rest/apiError';
import { requestSent } from '../lib/conversationEvents';
import { sameData } from '../lib/sameData';

// The conversation's files (the images attached to it), for every platform
// (moved from the web's ConversationFiles; the phone's FilesArea used its own
// copy): loaded each time the tab is opened (`loadKey`), and again after an
// upload while it's showing (`active`). The last ones of each conversation
// are kept, so the tab opened again shows them at once and refreshes in the
// background, changing only if something did (a failed refresh keeps them).

// How long after an upload to reload, so the backend has it by then.
const REFRESH_AFTER_REQUEST_MS = 700;

export type ConversationFilesLoad =
  | { status: 'loading' }
  | { status: 'ready'; images: ChatImage[]; conversationUid: string | undefined }
  | { status: 'error'; message: string; conversationUid: string | undefined };

const LOADING: ConversationFilesLoad = { status: 'loading' };
const _lastImages = new Map<string, ChatImage[]>();

export function useConversationFiles({ loadKey, conversationUid, active, lang }: {
  loadKey: number;
  conversationUid: string | undefined;
  active: boolean;
  lang: 'ar' | 'en';
}) {
  const [loaded, setLoad] = useState<ConversationFilesLoad>(() => {
    const last = conversationUid ? _lastImages.get(conversationUid) : undefined;
    return last ? { status: 'ready', images: last, conversationUid } : LOADING;
  });
  const [retries, setRetries] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  // Another conversation's files never show, even for the frame before its
  // own load starts.
  const load: ConversationFilesLoad = loaded.status !== 'loading' && loaded.conversationUid !== conversationUid ? LOADING : loaded;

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
    // Kept while it reloads: the same conversation's, or its last ones.
    setLoad(current => {
      if (current.status === 'ready' && current.conversationUid === conversationUid) return current;
      const last = _lastImages.get(conversationUid);
      return last ? { status: 'ready', images: last, conversationUid } : LOADING;
    });
    loadConversationImages(conversationUid)
      .then(images => {
        if (cancelled) return;
        const last = _lastImages.get(conversationUid);
        const kept = last && sameData(last, images) ? last : images;
        _lastImages.set(conversationUid, kept);
        setLoad(current => (current.status === 'ready' && current.conversationUid === conversationUid && current.images === kept
          ? current
          : { status: 'ready', images: kept, conversationUid }));
      })
      .catch(err => {
        if (!cancelled) setLoad(current => (current.status === 'ready' && current.conversationUid === conversationUid
          ? current
          : { status: 'error', message: errorMessage(err, lang), conversationUid }));
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadKey, conversationUid, retries, refreshKey]);

  return { load, retry: () => setRetries(n => n + 1) };
}
