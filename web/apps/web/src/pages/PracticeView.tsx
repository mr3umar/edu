import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { RotateCcw, Sparkles } from 'lucide-react';
import type { PracticeKind } from '@edu-ai/core/api/practice';
import { usePracticeSession } from '@edu-ai/core/hooks/usePracticeSession';
import { practiceErrorText, redoPractice } from '@edu-ai/core/hooks/usePracticeStart';
import { explainToCompanion } from '@edu-ai/core/lib/explainToCompanion';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { Button } from '../components/h/Button';
import { Notice } from '../components/h/Notice';
import { FlashcardActions, FlashcardFace } from '../components/h/practice/Flashcard';
import { Preparing } from '../components/h/practice/Preparing';
import { QuestionPane } from '../components/h/practice/Question';
import { PracticeSummary } from '../components/h/practice/Summary';
import { PracticeTop } from '../components/h/practice/Top';
import { showMessage } from '../components/ui/message-dialog';
import { getAppLang } from '../lib/appLanguage';
import { requireConnection } from '../lib/connection';
import { cn } from '../lib/utils';
import { useAppStyle } from '../lib/appStyle';
import { CompanionFace } from '../components/sailor/SeaMarks';

// A practice session (docs/practice.md; the canvas's Practice* artboards;
// the phone's app/practice/[uid]): on a narrow screen the whole page, from
// 640 a centred card (at most 720 by 760, as the phone's tablet), clear of
// the companion's corner icon; its buttons at its bottom. What happens is
// core's (usePracticeSession: preparing, cards, questions, the summary, the
// companion resting and thinking); this draws it.
export default function PracticeView() {
  const { uid = '' } = useParams();
  const [search] = useSearchParams();
  const what = search.get('what') ?? '';
  const askedKind = (search.get('kind') as PracticeKind | null) ?? undefined;
  const navigate = useNavigate();
  const lang = getAppLang();
  const t = PRACTICE_WORDS[lang];
  // The session shown: the address's, then a restarted copy's in its place.
  const [sessionUid, setSessionUid] = useState(uid);
  const p = usePracticeSession(sessionUid, lang);
  const placeholder = useLoadingPlaceholder(p.phase === 'loading', { delayMs: 150 });
  // Back to the page it opened over (App's AppRoutes); opened straight from
  // its address (nothing of the app's before it), home.
  const leave = () => ((window.history.state as { idx?: number } | null)?.idx ? navigate(-1) : navigate('/', { replace: true }));

  // Leaving with something done: end it now (its summary) or carry on later.
  const close = async () => {
    if (p.phase === 'done' || p.phase === 'failed' || !p.started) return leave();
    const choice = await showMessage({
      title: t.leaveTitle,
      description: t.leaveText,
      actions: [
        { id: 'finish', label: t.finishNow },
        { id: 'later', label: t.later, variant: 'secondary' },
        { id: 'stay', label: t.stay, variant: 'secondary' },
      ],
    });
    if (choice === 'finish') void p.finish();
    else if (choice === 'later') leave();
  };

  // Explain the question's first item: the companion answers in its panel.
  const explainItem = (itemUid: string | undefined) => {
    if (itemUid) explainToCompanion({ knowledgeItemUid: itemUid }, () => { requireConnection(); });
  };

  // The same session again, cleared (the server's copy), in this one's place.
  const redo = () => {
    const session = p.session;
    if (!session) return;
    redoPractice(session.uid, session.kind).then(
      next => {
        setSessionUid(next);
        navigate(`/practice/${encodeURIComponent(next)}?${search.toString()}`, { replace: true });
      },
      (err: unknown) => void showMessage({ tone: 'warning', title: t.practice, description: practiceErrorText(err, lang) }),
    );
  };

  // The kids' theme «البحّار» (docs/kids-theme.md; the canvas's "Sailor ·
  // practice"): the sky's tint at the top, taller buttons with softer
  // corners, Explain on violet with the companion's face.
  const sailor = useAppStyle() === 'sailor';
  const big = sailor ? 'h-14 rounded-[18px] text-[17px] font-semibold' : undefined;
  const question = p.question;
  const last = p.index >= p.total - 1;
  const actions =
    p.phase === 'card' && p.card ? (
      <FlashcardActions big={big} turned={p.turned} onFlip={p.flip} onRate={rating => void p.rate(rating)} busy={p.busy === 'rate'} lang={lang} />
    ) : p.phase === 'question' && question ? (
      p.answered ? (
        <div className="flex gap-2">
          {!!question.knowledgeItemUids[0] && (
            <Button variant="tonal" className={sailor ? cn(big, 'bg-[var(--sailor-violet-tint)] text-[var(--sailor-violet-ink)] hover:bg-[var(--sailor-violet-tint)]') : 'bg-accent-tint text-accent hover:bg-accent-tint'} onClick={() => explainItem(question.knowledgeItemUids[0])}>
              {sailor ? <CompanionFace size={26} /> : <Sparkles className="size-4" strokeWidth={2} aria-hidden />}
              {t.explain}
            </Button>
          )}
          <Button className={cn('flex-1', big)} onClick={p.next}>{last ? t.seeResult : t.next}</Button>
        </div>
      ) : (
        <Button className={cn('w-full', big)} loading={p.busy === 'check'} disabled={!p.canCheck} onClick={() => void p.check()}>
          {p.busy === 'check' ? t.checking : t.check}
        </Button>
      )
    ) : p.phase === 'done' && p.session ? (
      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <Button className={cn('sm:flex-1', big)} onClick={leave}>{t.done}</Button>
        <Button variant="secondary" className={cn('sm:flex-1', big, sailor && 'border-0 shadow-[0_0_0_1px_var(--color-card-ring)]')} onClick={redo}>
          <RotateCcw className="size-[18px]" strokeWidth={2} aria-hidden />
          {p.endedBefore ? t.redo : t.again}
        </Button>
      </div>
    ) : null;

  return (
    // Over the page it opened from (App): narrow, the whole screen; from 640,
    // a card over that page dimmed by the scrim (a click on which asks as ×
    // does), framed as H's sheets are (components/h/Sheet: their scrim, edge,
    // shadow and entrance; 720 by 760). Its fill the page's, as the phone's,
    // its cards and answers on the surface.
    <div className="fixed inset-0 z-40 flex items-stretch justify-center bg-bg sm:items-center sm:bg-transparent sm:p-6" onKeyDown={event => event.key === 'Escape' && void close()}>
      <div aria-hidden className="h-practice-scrim absolute inset-0 hidden bg-scrim sm:block" onClick={() => void close()} />
      <div className={cn('h-practice-card relative flex h-dvh w-full max-w-[720px] flex-col bg-bg sm:h-[min(760px,calc(100dvh-48px))] sm:overflow-hidden sm:rounded-sheet sm:shadow-[var(--shadow-sheet)]', sailor && 'sailor-sky-page')}>
        <div className="px-3.5 pt-3 sm:px-6 sm:pt-5">
          <PracticeTop
            lang={lang}
            onClose={() => void close()}
            index={p.phase === 'card' || p.phase === 'question' ? p.index : undefined}
            total={p.total}
            questions={p.kind === 'quiz' && p.phase === 'question' ? p.questions : undefined}
          />
        </div>

        <div className="h-practice-scroll flex min-h-0 flex-1 flex-col overflow-y-auto px-3.5 pb-4 sm:px-6">
          {p.phase === 'loading' && placeholder !== 'hidden' && (
            <div className={cn('flex flex-1 flex-col transition-opacity duration-180', placeholder === 'leaving' && 'opacity-0')}>
              <Preparing title={t.preparing[p.kind ?? askedKind ?? 'quiz']} line={t.preparingLine} />
            </div>
          )}
          {p.phase === 'failed' && (
            <div className="pt-4"><Notice text={p.loadError ?? ''} action={{ label: t.tryAgain, onClick: p.retry }} /></div>
          )}
          {p.phase === 'card' && p.card && (
            // A card's shape (upright, 5 by 7 from 640; the whole room on a
            // phone), centred; the same height turned or not.
            <div key={p.card.uid} className="flex flex-1 justify-center pt-4 animate-[h-fade-in_180ms_var(--ease-enter)]">
              <div className="h-full min-h-80 w-full sm:aspect-[5/7] sm:w-auto sm:max-w-full">
                <FlashcardFace card={p.card} flipped={p.flipped} onFlip={p.flip} lang={lang} />
              </div>
            </div>
          )}
          {p.phase === 'question' && question && (
            <div key={question.uid} className="pt-4 animate-[h-fade-in_180ms_var(--ease-enter)]">
              <QuestionPane
                question={question}
                draft={p.draft}
                setDraft={p.setDraft}
                answered={p.answered}
                hintOpen={p.hintOpen}
                onHint={p.openHint}
                onSkip={() => void p.skip()}
                busy={!!p.busy}
                scope={what}
                lang={lang}
              />
            </div>
          )}
          {p.phase === 'done' && p.session && <PracticeSummary session={p.session} what={what} itemsByUid={p.itemsByUid} lang={lang} />}
        </div>

        {/* What went wrong, just over the buttons; the buttons, clear of the
            companion's corner icon on a narrow screen. */}
        {(p.phase === 'card' || p.phase === 'question') && !!p.actionError && (
          <p aria-live="polite" className="mx-3.5 mb-2 rounded-lg bg-warning-tint p-3.5 text-[14px] leading-6 text-warning-ink sm:mx-6">{p.actionError}</p>
        )}
        {actions && <div className="px-3.5 pb-[calc(16px+env(safe-area-inset-bottom))] pe-[96px] sm:px-6 sm:pb-6 lg:pe-6">{actions}</div>}
      </div>
    </div>
  );
}
