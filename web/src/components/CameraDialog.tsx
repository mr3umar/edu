import { useEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Camera, RefreshCw, SwitchCamera, X } from 'lucide-react';
import { Button } from './ui/button';

type Lang = 'ar' | 'en';

type Props = {
  open: boolean;
  lang: Lang;
  onCapture: (file: File) => void;
  onClose: () => void;
};

type State =
  | { status: 'starting' }
  | { status: 'live' }
  | { status: 'captured'; blob: Blob; url: string }
  | { status: 'error'; reason: ErrorReason };

type ErrorReason = 'blocked' | 'notFound' | 'inUse' | 'insecure' | 'unknown';

const TEXT = {
  en: {
    title: 'Take a photo',
    capture: 'Take photo',
    retake: 'Retake',
    use: 'Use photo',
    close: 'Close',
    switchCamera: 'Switch camera',
    starting: 'Starting the camera…',
    tryAgain: 'Try again',
    errors: {
      blocked: ['Camera access is blocked', "Allow the camera for this site in your browser's settings (the icon next to the address), then try again."],
      notFound: ['No camera found', 'Connect a camera, or check that your device has one turned on, then try again.'],
      inUse: ['The camera is busy', 'Another app or tab may be using it. Close it, then try again.'],
      insecure: ["The camera isn't available here", 'The browser only allows the camera on a secure (https) connection.'],
      unknown: ["Couldn't start the camera", 'Something went wrong while starting the camera. Try again.'],
    },
  },
  ar: {
    title: 'التقاط صورة',
    capture: 'التقاط',
    retake: 'إعادة الالتقاط',
    use: 'استخدام الصورة',
    close: 'إغلاق',
    switchCamera: 'تبديل الكاميرا',
    starting: 'جارٍ تشغيل الكاميرا…',
    tryAgain: 'حاول مرة أخرى',
    errors: {
      blocked: ['الوصول إلى الكاميرا محظور', 'اسمح باستخدام الكاميرا لهذا الموقع من إعدادات المتصفح (الرمز بجانب العنوان)، ثم حاول مرة أخرى.'],
      notFound: ['لم يتم العثور على كاميرا', 'قم بتوصيل كاميرا أو تأكد من تفعيلها في جهازك، ثم حاول مرة أخرى.'],
      inUse: ['الكاميرا مشغولة', 'قد يكون تطبيق أو تبويب آخر يستخدمها. أغلقه ثم حاول مرة أخرى.'],
      insecure: ['الكاميرا غير متاحة هنا', 'يسمح المتصفح باستخدام الكاميرا فقط عبر اتصال آمن (https).'],
      unknown: ['تعذّر تشغيل الكاميرا', 'حدث خطأ أثناء تشغيل الكاميرا. حاول مرة أخرى.'],
    },
  },
} satisfies Record<Lang, unknown>;

// Why the camera couldn't start, from getUserMedia's DOMException names.
const errorReason = (err: unknown): ErrorReason => {
  const name = err instanceof DOMException || err instanceof Error ? err.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'blocked';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'notFound';
  if (name === 'NotReadableError' || name === 'AbortError') return 'inUse';
  return 'unknown';
};

// The camera in a dialog, for devices whose file picker can't take a photo
// itself (desktops; phones and tablets use their own camera app). Live view,
// then the shot to keep or retake. Opens on the back camera when there is
// one, since it's mostly for photographing a page or the user's work.
export default function CameraDialog({ open, lang, onCapture, onClose }: Props) {
  const t = TEXT[lang];
  const [state, setState] = useState<State>({ status: 'starting' });
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [canSwitch, setCanSwitch] = useState(false);
  // Bumped to start the camera again (after an error, or to retake).
  const [attempt, setAttempt] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | undefined>(undefined);

  const stopStream = () => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = undefined;
  };

  // The camera runs while the dialog is open and showing the live view.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setState({ status: 'starting' });

    if (!navigator.mediaDevices?.getUserMedia) {
      setState({ status: 'error', reason: window.isSecureContext ? 'notFound' : 'insecure' });
      return;
    }

    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      })
      .then(async stream => {
        if (cancelled) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => {});
        }
        if (cancelled) return;
        setState({ status: 'live' });
        // Labels and the list of cameras are only there once allowed.
        const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        if (!cancelled) setCanSwitch(devices.filter(device => device.kind === 'videoinput').length > 1);
      })
      .catch(err => {
        if (!cancelled) setState({ status: 'error', reason: errorReason(err) });
      });

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [open, facing, attempt]);

  // A captured shot's preview url is freed once it's no longer shown.
  const capturedUrl = state.status === 'captured' ? state.url : undefined;
  useEffect(() => () => { if (capturedUrl) URL.revokeObjectURL(capturedUrl); }, [capturedUrl]);

  const capture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    // As the camera sees it: the front camera's preview is mirrored, the
    // photo isn't (so text in it reads the right way).
    canvas.getContext('2d')?.drawImage(video, 0, 0);
    canvas.toBlob(blob => {
      if (!blob) return;
      stopStream();
      setState({ status: 'captured', blob, url: URL.createObjectURL(blob) });
    }, 'image/jpeg', 0.92);
  };

  const confirmPhoto = () => {
    if (state.status !== 'captured') return;
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    onCapture(new File([state.blob], `photo-${stamp}.jpg`, { type: 'image/jpeg' }));
  };

  const retake = () => setAttempt(n => n + 1);

  return (
    <Dialog.Root open={open} onOpenChange={next => { if (!next) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className='message-dialog-overlay fixed inset-0 z-[400] bg-black/70' />
        <Dialog.Content
          dir={lang === 'en' ? 'ltr' : 'rtl'}
          onOpenAutoFocus={e => e.preventDefault()}
          className='message-dialog fixed left-1/2 top-1/2 z-[400] flex w-[min(720px,calc(100%-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-[#111] text-white shadow-e3 focus:outline-none'
        >
          <div className='flex items-center justify-between px-4 py-3'>
            <Dialog.Title className='text-[15px] font-semibold'>{t.title}</Dialog.Title>
            <Dialog.Description className='sr-only'>{t.title}</Dialog.Description>
            <Dialog.Close
              className='flex h-10 w-10 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70'
              aria-label={t.close}
              title={t.close}
            >
              <X className='h-5 w-5' strokeWidth={2.25} />
            </Dialog.Close>
          </div>

          {/* The view: the camera live, or the shot taken. */}
          <div className='relative flex aspect-[4/3] max-h-[65dvh] w-full items-center justify-center bg-black'>
            <video
              ref={videoRef}
              playsInline
              muted
              className={`h-full w-full object-contain ${state.status === 'live' || state.status === 'starting' ? '' : 'hidden'} ${facing === 'user' ? '-scale-x-100' : ''}`}
            />
            {state.status === 'captured' && (
              <img src={state.url} alt={t.title} className='h-full w-full object-contain' />
            )}
            {state.status === 'starting' && (
              <span className='absolute text-[14px] text-white/70' role='status'>{t.starting}</span>
            )}
            {state.status === 'error' && (
              <div className='absolute flex max-w-[360px] flex-col items-center gap-2 px-6 text-center' role='alert'>
                <Camera className='mb-1 h-8 w-8 text-white/60' strokeWidth={2} aria-hidden='true' />
                <p className='text-[15px] font-semibold'>{t.errors[state.reason][0]}</p>
                <p className='text-[13px] leading-relaxed text-white/70'>{t.errors[state.reason][1]}</p>
                {state.reason !== 'insecure' && (
                  <Button variant='secondary' size='sm' className='mt-2' onClick={retake}>
                    <RefreshCw className='h-4 w-4' strokeWidth={2.25} aria-hidden='true' />
                    {t.tryAgain}
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* Controls: the shutter in the middle, switching camera at the end;
              once taken, retake or use it. */}
          <div className='flex min-h-[88px] items-center justify-center gap-3 px-4 py-4'>
            {state.status === 'captured' ? (
              <>
                <Button variant='secondary' onClick={retake}>{t.retake}</Button>
                <Button onClick={confirmPhoto}>{t.use}</Button>
              </>
            ) : (
              <div className='grid w-full grid-cols-[1fr_auto_1fr] items-center'>
                <span />
                <button
                  type='button'
                  onClick={capture}
                  disabled={state.status !== 'live'}
                  aria-label={t.capture}
                  title={t.capture}
                  className='h-16 w-16 rounded-full border-4 border-white/90 bg-white/90 shadow-[inset_0_0_0_3px_#111] transition-transform hover:scale-[1.03] active:scale-95 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111]'
                />
                <div className='flex justify-end'>
                  {canSwitch && state.status === 'live' && (
                    <button
                      type='button'
                      onClick={() => setFacing(current => (current === 'environment' ? 'user' : 'environment'))}
                      aria-label={t.switchCamera}
                      title={t.switchCamera}
                      className='flex h-11 w-11 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70'
                    >
                      <SwitchCamera className='h-5 w-5' strokeWidth={2.25} />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
