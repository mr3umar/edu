import { useEffect, useState } from 'react';
import { errorMessage, messageForCode } from '../api/rest/apiError';
import { archiveBook, updateBook } from '../api/rest/services/books';
import { uploadPdf } from '../api/uploadPdf';
import type { AppLang } from '../lang';

// Adding and removing a book, for every platform (moved from the web's
// HomeView). Adding: the PDF goes up with its progress; done, it says so a
// moment (900ms) and the library loads again (`onChanged`); failed, it says
// why a little longer (1800ms); then it's idle again. Removing: the book
// goes, and the library loads again; a failure says why (the platform asks
// first).

export type UploadState = 'idle' | 'uploading' | 'done' | 'error';

export function useBookUpload({ lang, onChanged }: { lang: AppLang; onChanged: () => void }) {
  const [state, setState] = useState<UploadState>('idle');
  const [fileName, setFileName] = useState<string>();
  // 0–100.
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (state !== 'done' && state !== 'error') return;
    const timer = setTimeout(() => {
      setState('idle');
      setFileName(undefined);
      if (state === 'done') onChanged();
    }, state === 'done' ? 900 : 1800);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const upload = (file: Blob, name?: string) => {
    if (state === 'uploading') return;
    setFileName(name ?? (file as File).name);
    setState('uploading');
    setProgress(0);
    setError(undefined);
    uploadPdf({ file, name, onProgress: fraction => setProgress(fraction * 100) })
      .then(() => setState('done'))
      .catch(err => {
        setError(errorMessage(err, lang));
        setState('error');
      });
  };
  // Back to idle (the platform's dialog closed); not while it uploads.
  const dismiss = () => state !== 'uploading' && setState('idle');

  return { state, fileName, progress, error, upload, dismiss };
}

// Remove: the book is archived (the product's call, 2026-11-06: restoreBook
// can bring it back; deleting for good may come later as its own option).
export function useBookRemoval({ lang, onChanged }: { lang: AppLang; onChanged: () => void }) {
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string>();
  // Resolves to why it failed, or undefined once it's gone (also in `error`).
  const remove = async (uid: string): Promise<string | undefined> => {
    setRemoving(true);
    setError(undefined);
    let failed: string | undefined;
    try {
      const result = await archiveBook({ uid }, {});
      if (result.error) failed = messageForCode(result.error.code, lang, result.error.description);
      else onChanged();
    } catch (err) {
      failed = errorMessage(err, lang);
    } finally {
      setError(failed);
      setRemoving(false);
    }
    return failed;
  };
  return { removing, error, setError, remove };
}

// Rename (the book page's ⋯ › Rename): the trimmed title, empty refused;
// the same title (`NoChanges`) counts as done. Resolves to why it failed, or
// undefined once renamed (also in `error`); `onChanged` reloads what shows it.
export function useBookRename({ lang, onChanged }: { lang: AppLang; onChanged: () => void }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const rename = async (uid: string, title: string): Promise<string | undefined> => {
    const trimmed = title.trim();
    if (!trimmed) return undefined;
    setSaving(true);
    setError(undefined);
    let failed: string | undefined;
    try {
      const result = await updateBook({ uid, title: trimmed }, {});
      if (result.error && result.error.code !== 'NoChanges') failed = messageForCode(result.error.code, lang, result.error.description);
      else onChanged();
    } catch (err) {
      failed = errorMessage(err, lang);
    } finally {
      setError(failed);
      setSaving(false);
    }
    return failed;
  };
  return { saving, error, setError, rename };
}
