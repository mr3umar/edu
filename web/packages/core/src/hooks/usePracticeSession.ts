import { useCallback, useEffect, useRef, useState } from 'react';
import {
  KNOWN_QUESTION_TYPES, answerQuizQuestion, cardsOf, hasEnded, questionDone, finishPractice, getPractice, questionsOf, questionsOfRaw, rateFlashcard, skipQuizQuestion, waitForPractice, withResult,
  type Flashcard, type FlashcardRating, type PracticeDetails, type PracticeSession, type QuizQuestion,
} from '../api/practice';
import { practicesChanged } from '../api/learning';
import { ApiError } from '../api/rest/apiError';
import type { KnowledgeItem } from '../api/knowledgeItem';
import type { AppLang } from '../lang';
import { setCompanionResting, setCompanionThinking } from '../lib/companionRest';
import { answerOf, emptyDraft, isComplete, type QuizDraft } from '../lib/quizDraft';
import { useViewContext } from '../lib/viewContext';
import { practiceErrorText } from './usePracticeStart';

// A practice session on screen (docs/practice.md), for every platform: it
// waits while the session is prepared (getPractice at an interval), then
// goes through its cards (turn, and back if wanted, rate; 'again' adds the card at the end) or
// questions (answer, check, see why, next; hint, skip; a type the app can't
// show is skipped), from the first not yet done (a session resumed carries
// on), to its summary. While a card's back is unseen or a question unanswered,
// the companion rests, eyes closed (lib/companionRest).

export type PracticePhase = 'loading' | 'card' | 'question' | 'done' | 'failed';
type Busy = 'rate' | 'check' | 'skip' | 'finish';

// Where cards carry on: the first not rated after the last rated (else the
// first not rated anywhere).
const firstCard = (cards: Flashcard[]) => {
  let last = -1;
  cards.forEach((card, i) => { if (card.rating) last = i; });
  const after = cards.findIndex((card, i) => i > last && !card.rating);
  return after >= 0 ? after : cards.findIndex(card => !card.rating);
};
const firstQuestion = (questions: QuizQuestion[]) => questions.findIndex(question => !questionDone(question));

// Everything in it done but the server not told (it ended before the app
// ended sessions itself, or the call failed): ended there now, quietly, so
// lists stop offering it to carry on.
function settle(session: PracticeSession, ended: boolean) {
  if (!ended || session.status === 'finished' || session.status === 'abandoned') return;
  finishPractice(session.uid, session.kind).then(
    () => practicesChanged(),
    (err: unknown) => console.warn('[practice] finish (settling) failed', err),
  );
}

export function usePracticeSession(uid: string, lang: AppLang) {
  const [session, setSession] = useState<PracticeSession>();
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<PracticePhase>('loading');
  const [loadError, setLoadError] = useState<string>();
  const [flipped, setFlipped] = useState(false);
  // Its back seen once (the ratings stay, turned back to the front or not).
  const [turned, setTurned] = useState(false);
  const [draft, setDraft] = useState<QuizDraft>();
  const [hintOpen, setHintOpen] = useState(false);
  const [busy, setBusy] = useState<Busy>();
  const [actionError, setActionError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  // Opened already ended (from a list): its summary to look back at.
  const [endedBefore, setEndedBefore] = useState(false);
  // Still showing (an answer arriving after it's gone is dropped). Set again
  // on each mount: React's development double mount ran the cleanup once,
  // leaving it false for good (every answer dropped: a rated card stuck).
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  // Where a session's state puts the screen.
  const show = useCallback((details: Pick<PracticeDetails, 'session'> & Partial<PracticeDetails>) => {
    const next = details.session;
    setSession(next);
    if (details.knowledgeItems) setItems(details.knowledgeItems);
    if (next.status === 'failed') {
      setLoadError(practiceErrorText(new ApiError(next.error?.code ?? 'GenerationFailed', next.error?.description), lang));
      setPhase('failed');
      return;
    }
    if (next.kind === 'flashcards') {
      const list = cardsOf(next);
      setCards(list);
      const at = firstCard(list);
      const done = list.filter(c => !!c.rating).length;
      const ended = hasEnded(next.status, done, list.length - done);
      console.log(`[practice] loaded ${next.uid}: ${next.status}, finishedAt ${next.finishedAt ?? '-'}, ${done}/${list.length} rated`);
      setEndedBefore(ended);
      settle(next, ended);
      if (ended) setPhase('done');
      else {
        setIndex(at);
        setFlipped(false);
        setTurned(false);
        setPhase('card');
      }
    } else {
      const list = questionsOf(next);
      setQuestions(list);
      const at = firstQuestion(list);
      const done = list.filter(questionDone).length;
      const ended = hasEnded(next.status, done, list.length - done);
      const raw = questionsOfRaw(next);
      console.log(`[practice] loaded ${next.uid}: ${next.status}, finishedAt ${next.finishedAt ?? '-'}, ${done}/${list.length} done (sent: ${raw.filter(q => q.answer != null).length} answers, ${raw.filter(q => q.result != null).length} results, ${raw.filter(q => !!q.skipped).length} skipped, ${raw.filter(q => q.answeredAt != null).length} answeredAt)`);
      setEndedBefore(ended);
      settle(next, ended);
      if (ended) setPhase('done');
      else {
        setIndex(at);
        setDraft(emptyDraft(list[at].content));
        setHintOpen(false);
        setPhase('question');
      }
    }
  }, [lang]);

  // Loaded, waiting while it's prepared.
  useEffect(() => {
    const abort = new AbortController();
    setPhase('loading');
    setLoadError(undefined);
    waitForPractice(uid, { signal: abort.signal }).then(
      details => { if (!abort.signal.aborted) show(details); },
      err => {
        if (abort.signal.aborted) return;
        console.warn('[practice] load failed', err);
        setLoadError(practiceErrorText(err, lang));
        setPhase('failed');
      },
    );
    return () => abort.abort();
  }, [uid, attempt, lang, show]);

  const card = phase === 'card' ? cards[index] : undefined;
  const question = phase === 'question' ? questions[index] : undefined;
  const answered = !!question && questionDone(question);

  // What the learner's looking at, sent with what they ask the companion
  // (lib/viewContext): a question once answered (until the next shows); a
  // card once turned, else the one just rated (until the next is turned).
  const [lastRated, setLastRated] = useState<string>();
  useViewContext({
    quizQuestionUid: answered ? question?.uid : undefined,
    flashcardUid: card && turned ? card.uid : lastRated,
  });

  // Resting while the learner works it out alone; awake otherwise, and when
  // the screen goes.
  const resting = (phase === 'card' && !turned) || (phase === 'question' && !answered);
  useEffect(() => { setCompanionResting(resting); }, [resting]);
  // While it's prepared, the companion thinks (it's writing them).
  const preparing = phase === 'loading';
  useEffect(() => { setCompanionThinking(preparing); }, [preparing]);
  // Leaving: awake, and the lists of sessions (home's) load again.
  useEffect(() => () => {
    setCompanionResting(false);
    setCompanionThinking(false);
    practicesChanged();
  }, []);

  // After an action: the session as the server has it, when its answer
  // didn't carry the cards or questions.
  const refetch = async () => {
    const details = await getPractice(uid);
    if (alive.current) show(details);
  };

  const run = (kind: Busy, action: () => Promise<void>): Promise<void> => {
    if (busy) return Promise.resolve();
    setBusy(kind);
    setActionError(undefined);
    return action()
      .catch(async (err: unknown) => {
        console.warn(`[practice] ${kind} failed`, err);
        const code = err instanceof ApiError ? err.code : undefined;
        // Already answered, or the session ended meanwhile: as the server has it.
        if (code === 'AlreadyAnswered' || code === 'SessionFinished') await refetch().catch(() => undefined);
        else if (alive.current) setActionError(practiceErrorText(err, lang));
      })
      .then(() => {
        if (alive.current) setBusy(undefined);
      });
  };

  // The last one done: the summary, the session ended on the server too (so
  // it's listed as done, its numbers final; quietly, the summary shows what
  // there is meanwhile).
  const complete = () => {
    setPhase('done');
    if (!session) return;
    finishAndLoad(session.kind).then(
      ended => { if (alive.current) setSession(ended); },
      (err: unknown) => console.warn('[practice] finish failed', err),
    );
  };

  // Ends it: the server answers with the session, finished.
  const finishAndLoad = (kind: PracticeSession['kind']): Promise<PracticeSession> => finishPractice(uid, kind);

  // --- Cards ------------------------------------------------------------------------

  // Over, and back again (the ratings stay once its back was seen).
  const flip = () => {
    if (phase !== 'card') return;
    setFlipped(f => !f);
    setTurned(true);
  };

  const rate = (rating: FlashcardRating) => card && run('rate', async () => {
    const { session: next, repeat } = await rateFlashcard(card.uid, rating);
    if (!alive.current) return;
    setLastRated(card.uid);
    setSession(next);
    const fromServer = cardsOf(next);
    // The card just rated counts as rated whatever the session sent back
    // (it may not have it yet), and a repeat it gave is in the list.
    const base = fromServer.length ? fromServer : cards;
    const withRepeat = repeat && !base.some(c => c.uid === repeat.uid) ? [...base, repeat] : base;
    const list = withRepeat.map(c => (c.uid === card.uid && !c.rating ? { ...c, rating } : c));
    setCards(list);
    // The next one not yet rated: after this card where it now is in the
    // list (its order may have moved with a repeat), else any left before it
    // (never this one again: it was stuck showing it).
    const pos = list.findIndex(c => c.uid === card.uid);
    let at = list.findIndex((c, i) => i > pos && !c.rating && c.uid !== card.uid);
    if (at < 0) at = list.findIndex(c => !c.rating && c.uid !== card.uid);
    if (at < 0) complete();
    else {
      setIndex(at);
      setFlipped(false);
      setTurned(false);
    }
  });

  // --- Questions ----------------------------------------------------------------------

  const canCheck = !!question && !!draft && !answered && isComplete(question.content, draft);

  // The answer marked: its question as the server sent it back (else as
  // the session has it now). No result either way: said, and Check again.
  const check = () => question && draft && canCheck && run('check', async () => {
    const answer = answerOf(draft);
    const answeredSession = await answerQuizQuestion(question.uid, answer, hintOpen);
    if (!alive.current) return;
    // This one with the answer sent, should the server leave it off.
    const withAnswer = (list: QuizQuestion[]) => list.map(q => (q.uid === question.uid && q.answer == null ? withResult({ ...q, answer }) : q));
    let latest = answeredSession;
    let list = withAnswer(questionsOf(latest));
    if (!list.find(q => q.uid === question.uid)?.result) {
      latest = (await getPractice(uid)).session;
      if (!alive.current) return;
      list = withAnswer(questionsOf(latest));
    }
    setSession(latest);
    // What the server sent for it, and the result made of it (to tell a
    // server's solution from the app's drawing of it).
    const sent = questionsOfRaw(latest).find(q => q.uid === question.uid);
    console.log(`[practice] checked ${question.content.type}: asked ${JSON.stringify(answer)}; sent ${JSON.stringify({ answer: sent?.answer, solution: sent?.solution, result: sent?.result })}; shown ${JSON.stringify(list.find(q => q.uid === question.uid)?.result)}`);
    if (!list.find(q => q.uid === question.uid)?.result) {
      console.warn('[practice] answered, but no result came back', JSON.stringify(answeredSession).slice(0, 1200));
      throw new ApiError('NoResult');
    }
    setQuestions(list);
  });

  const goNext = (list: QuizQuestion[]) => {
    const at = list.findIndex((q, i) => i > index && !questionDone(q));
    if (at < 0) complete();
    else {
      setIndex(at);
      setDraft(emptyDraft(list[at].content));
      setHintOpen(false);
    }
  };

  const next = () => { if (answered) goNext(questions); };

  const skip = () => question && !answered && run('skip', async () => {
    const nextSession = await skipQuizQuestion(question.uid);
    if (!alive.current) return;
    setSession(nextSession);
    const fromServer = questionsOf(nextSession);
    const list = fromServer.length ? fromServer : questions.map(q => (q.uid === question.uid ? { ...q, skipped: true } : q));
    setQuestions(list);
    goNext(list);
  });

  // A question of a type the app can't show: skipped, as the API asks.
  const unknownType = !!question && !answered && !KNOWN_QUESTION_TYPES.includes(question.content.type);
  useEffect(() => {
    if (unknownType && !busy) void skip();
  }, [unknownType, busy, skip]);

  // --- Ending ---------------------------------------------------------------------------

  // Ended early: what's left stays unanswered; the summary.
  const finish = () => session && run('finish', async () => {
    const ended = await finishAndLoad(session.kind);
    if (!alive.current) return;
    setSession(ended);
    setPhase('done');
  });

  const total = session?.kind === 'flashcards' ? cards.length : questions.length;
  const itemsByUid = new Map(items.map(item => [item.uid, item]));

  return {
    phase, session, kind: session?.kind, loadError, retry: () => setAttempt(n => n + 1),
    // Where it is: 0-based, of how many.
    index, total,
    // A card
    card, flipped, turned, flip, rate,
    // A question
    question, draft, setDraft, answered, canCheck, check, next, skip, hintOpen, openHint: () => setHintOpen(true),
    questions,
    busy, actionError,
    finish,
    endedBefore,
    // The items practised (names, Explain).
    itemsByUid,
    // Whether anything was done yet (leaving asks first only then).
    started: cards.some(c => !!c.rating) || questions.some(questionDone),
  };
}
