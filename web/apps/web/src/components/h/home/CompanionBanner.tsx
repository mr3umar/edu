import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AppLang } from '@edu-ai/core/lang';
import { COMPANION_WORDS } from '@edu-ai/core/lib/companionWords';
import { useHomeWords } from '@edu-ai/core/lib/homeWords';
import { useTutor } from '../../../api/tutor/hook';
import { setBannerIconShown } from '../../../lib/bannerIcon';
import { useSocketConnected } from '../../../lib/connection';
import { requestPanelChat } from '../../../lib/panelRequest';
import { cn } from '../../../lib/utils';
import AiCharacter from '../../AiCharacter';
import { Button } from '../Button';
import { Aurora } from './Aurora';

// The companion's banner (look H's HomeV2; the phone's): its aurora behind,
// what the companion suggests with its live icon (its status) at the end, where to
// go on (the progress's `continue`, opening the book at that page). A tap on
// the icon opens the conversation in the panel. While the icon is in view,
// the panel's own steps back (one icon at a time: lib/bannerIcon).
export function CompanionBanner({ lang, continueAt, className }: {
  lang: AppLang;
  continueAt?: { title: string; page?: string; bookUid: string; position: number };
  className?: string;
}) {
  const t = useHomeWords(lang);
  const navigate = useNavigate();
  const { aiStatus } = useTutor();
  const connected = useSocketConnected();
  const icon = useRef<HTMLButtonElement>(null);

  // In view: the panel's icon steps back; out of view (scrolled under the
  // header) or home left, it's back.
  useEffect(() => {
    const element = icon.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setBannerIconShown(entry.isIntersecting), { rootMargin: '-64px 0px 0px 0px' });
    observer.observe(element);
    return () => {
      observer.disconnect();
      setBannerIconShown(false);
    };
  }, []);

  return (
    <div className={cn('relative flex flex-col gap-3.5 overflow-hidden rounded-2xl bg-surface p-4.5 sm:p-5.5', className)}>
      <Aurora />
      <div className="relative flex items-center gap-3">
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-xs text-text-muted">{t.suggests}</span>
          <span className="text-base font-semibold leading-6 text-text">{continueAt ? t.continueBook(continueAt.title, continueAt.page) : t.startBook}</span>
        </span>
        {/* The icon at the end (the user's call, 2026-10-30). */}
        <button
          ref={icon}
          type="button"
          aria-label={COMPANION_WORDS[lang].open}
          onClick={requestPanelChat}
          className="relative size-14 shrink-0 transition-transform duration-100 active:scale-97"
        >
          {/* The panel's own icon at the banner's size (tokens' ai.iconSize.banner). */}
          <span className="ai-core character h-banner-icon">
            <AiCharacter status={connected ? aiStatus : 'offline'} rtl={lang === 'ar'} />
          </span>
        </button>
      </div>
      {continueAt && (
        <Button className="relative mt-auto" onClick={() => navigate(`/book/${encodeURIComponent(continueAt.bookUid)}?at=${continueAt.position}`)}>
          {t.continueReading}
        </Button>
      )}
    </div>
  );
}
