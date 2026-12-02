import { createRestService } from './rest/createRestService';
import { unwrap } from './auth';
import { ApiError } from './rest/apiError';
import type {
  AnswerQuizQuestion, CreateFlashcardsPractice, CreateQuizPractice, FinishFlashcardsPractice, FinishQuizPractice, GetPractice, ListPractices,
  RateFlashcard, RestartFlashcardsPractice, RestartQuizPractice, RichText, ServiceDef, SkipQuizQuestion,
  DistributiveOmit, FlashcardE, FlashcardRating, PracticeFocus, PracticeKind, PracticeScope, PracticeStatus,
  QuizAnswer, QuizOption, QuizQuestionContent, QuizQuestionE, QuizQuestionType, QuizSolution,
} from '../domain';
import type { KnowledgeItem, KnowledgeLevel, KnowledgeTopic } from './knowledgeItem';

// Practice (docs/practice.md): flashcards and quizzes over the learner's
// items. A session is made for a scope (a subject, a topic, a plan, a page
// range, given items) and may come back 'preparing' while the AI writes its
// cards or questions; then it's ready, rated or answered one at a time, and
// finished with its numbers. The learner acting now is `userUid` (the active
// profile, else the account), as in learning.ts.
//
// The sessions, cards and questions are written out here, as the domain's
// (PracticeM, FlashcardM, QuizQuestionM) resolve to `any` in this app (their
// MetaData comes from a backend package that isn't installed). Keep in step
// with PracticeE, FlashcardE and QuizQuestionE.

// The domain's own types, where they hold no MetaData.
export type { FlashcardRating, PracticeFocus, PracticeKind, PracticeScope, PracticeStatus, QuizAnswer, QuizOption, QuizQuestionContent, QuizQuestionType, QuizSolution };
// QuizResult and FlashcardFace aren't exported: taken from where they're used.
// The result as the screens read it: the server's (score, correct, parts,
// explanation), with the question's solution put on it (withResult; the
// server sends the solution on the question, not in the result, since
// 2026-11-09).
export type QuizResult = NonNullable<QuizQuestionE['data']['result']> & { solution?: QuizSolution };
export type FlashcardFace = FlashcardE['data']['front'];

export type Flashcard = {
  uid: string;
  knowledgeItemUids: string[];
  // 0-based position in the session.
  order: number;
  front: FlashcardFace;
  back: FlashcardFace;
  reversed?: boolean;
  rating?: FlashcardRating;
  ratedAt?: string;
};

export type QuizQuestion = {
  uid: string;
  knowledgeItemUids: string[];
  order: number;
  prompt: RichText;
  hint?: RichText;
  content: QuizQuestionContent;
  // Only once answered (the server leaves it out until then); its type is
  // the content's.
  solution?: DistributiveOmit<QuizSolution, 'type'>;
  answer?: QuizAnswer | null;
  result?: QuizResult | null;
  hintUsed?: boolean | null;
  skipped?: boolean | null;
  answeredAt?: string | null;
};

// Per item: its level before and after the session.

// An item's level before the session and after it (the session's
// `knowledgeItemsStates`): the summary's before → after.
export type PracticeItemChange = { knowledgeItemUid: string; from?: KnowledgeLevel; to?: KnowledgeLevel };

// The session's numbers (and its cards or questions), in `extra`.
export type FlashcardsExtra = {
  flashcards?: Flashcard[];
  total: number;
  done: number;
  // First ratings, not repeats.
  ratings?: Record<FlashcardRating, number>;
};
export type QuizExtra = {
  quizQuestions?: QuizQuestion[];
  total: number;
  done: number;
  score?: number;
};

export type PracticeSession<ExtraT = FlashcardsExtra | QuizExtra> = {
  uid: string;
  userUid: string;
  kind: PracticeKind;
  scope?: PracticeScope;
  focus?: PracticeFocus;
  language: string;
  timeZone: string;
  status: PracticeStatus;
  // The items picked, in order.
  knowledgeItemUids: string[];
  count: number;
  questionTypes?: QuizQuestionType[];
  finishedAt?: string | null;
  error?: { code: 'NoItems' | 'GenerationFailed'; description: string };
  // Seconds from start to the last answer.
  durationSeconds: number;
  // The items this session made learned (medium or high).
  learnedItemUids?: string[];
  // Each item's level before it and after (after: once it's been practised).
  // ('not-begin': not started on it.)
  knowledgeItemsStates?: { uid: string; before?: KnowledgeLevel | 'not-begin' | null; after?: KnowledgeLevel | 'not-begin' | null }[];
  createdAt?: string;
  extra?: ExtraT;
};
export type FlashcardsSession = PracticeSession<FlashcardsExtra>;
export type QuizSession = PracticeSession<QuizExtra>;

// --- Services ------------------------------------------------------------------------

const post = <TDef extends ServiceDef>(name: string) =>
  createRestService<TDef>(name, params => ({ method: 'POST', path: `/api/${name}`, body: { params } }));

const createFlashcardsPracticeService = post<CreateFlashcardsPractice>('createFlashcardsPractice');
const createQuizPracticeService = post<CreateQuizPractice>('createQuizPractice');
const getPracticeService = post<GetPractice>('getPractice');
const listPracticesService = post<ListPractices>('listPractices');
const rateFlashcardService = post<RateFlashcard>('rateFlashcard');
const answerQuizQuestionService = post<AnswerQuizQuestion>('answerQuizQuestion');
const skipQuizQuestionService = post<SkipQuizQuestion>('skipQuizQuestion');
// Ending a session: one service a kind (2026-11-09; was finishPractice).
const finishFlashcardsService = post<FinishFlashcardsPractice>('finishFlashcardsPractice');
const finishQuizService = post<FinishQuizPractice>('finishQuizPractice');
const restartFlashcardsService = post<RestartFlashcardsPractice>('restartFlashcardsPractice');
const restartQuizService = post<RestartQuizPractice>('restartQuizPractice');

// Defaults the backend documents: 20 cards, 10 questions (max 50).
// The scope to practise one or more topics (the scope takes `topicUids`, a
// list, since 2026-11-06), within a subject when given.
export function topicsScope(topicUids: string[], subjectKey?: string): PracticeScope {
  return { ...(subjectKey && { subjectKey }), topicUids };
}

export const FLASHCARDS_COUNT = 20;
export const QUIZ_COUNT = 10;

export type StartPractice = {
  userUid: string;
  scope: PracticeScope;
  focus?: PracticeFocus;
  count?: number;
  // A quiz's question types; by default the server picks per item.
  questionTypes?: QuizQuestionType[];
  language: string;
  timeZone: string;
};

// Errors: NotFound, NoItems, InvalidScope, LOCKED (not on the learner's plan,
// or out of energy). Warnings (FewerItems, PagesNotAnalysed) aren't errors.
export async function startFlashcards(params: StartPractice): Promise<FlashcardsSession> {
  const { questionTypes: _, ...rest } = params;
  // createFlashcardsPractice wants a focus and a count (no defaults there).
  const data = await unwrap(createFlashcardsPracticeService({ ...rest, focus: rest.focus ?? 'all', count: rest.count ?? FLASHCARDS_COUNT }, {}));
  return data.item as FlashcardsSession;
}

export async function startQuiz(params: StartPractice): Promise<QuizSession> {
  const data = await unwrap(createQuizPracticeService({ ...params, count: params.count ?? QUIZ_COUNT }, {}));
  return data.item as QuizSession;
}

export type PracticeDetails = {
  session: PracticeSession;
  // The items practised and their topics (names, Explain, Open page).
  knowledgeItems: KnowledgeItem[];
  knowledgeTopics: KnowledgeTopic[];
};

// Error: NotFound.
export async function getPractice(uid: string): Promise<PracticeDetails> {
  const data = await unwrap(getPracticeService({ uid, include: ['knowledge'] }, {}));
  return { session: data.item as PracticeSession, knowledgeItems: data.knowledgeItems ?? [], knowledgeTopics: data.knowledgeTopics ?? [] };
}

// Newest first; e.g. status ['ready', 'inProgress'] for one to resume.
// `offset`: the `next` of the page before (the next page).
export async function listPractices(userUid: string, filter: { kind?: PracticeKind; status?: PracticeStatus[]; subjectKey?: string; bookUid?: string; targetUid?: string; topicUids?: string[] } = {}, limit = 20, offset?: string): Promise<{ items: PracticeSession[]; next?: string }> {
  const data = await unwrap(listPracticesService({ userUid, query: { filter, limit, ...(offset ? { offset } : {}) } }, {}));
  return { items: data.items as PracticeSession[], next: data.next };
}

// Errors: NotFound, SessionFinished. 'again' adds the card once more at the
// end (`repeat`).
export async function rateFlashcard(uid: string, rating: FlashcardRating): Promise<{ session: FlashcardsSession; repeat?: Flashcard }> {
  const data = await unwrap(rateFlashcardService({ uid, rating }, {}));
  return { session: data.practice as FlashcardsSession, repeat: data.repeat as Flashcard | undefined };
}

// Errors: NotFound, SessionFinished, AlreadyAnswered, InvalidAnswer. The
// result comes back on the question, in the session's `extra.quizQuestions`.
export async function answerQuizQuestion(uid: string, answer: QuizAnswer, hintUsed?: boolean): Promise<QuizSession> {
  const data = await unwrap(answerQuizQuestionService({ uid, answer, hintUsed }, {}));
  return data.practice as QuizSession;
}

// For a question skipped, or of a type the app can't show. Errors: NotFound,
// SessionFinished, AlreadyAnswered.
export async function skipQuizQuestion(uid: string): Promise<QuizSession> {
  const data = await unwrap(skipQuizQuestionService({ uid }, {}));
  return data.practice as QuizSession;
}

// Ends a session early (the last card or question also ends it), by its kind.
export async function finishPractice(uid: string, kind: PracticeKind): Promise<PracticeSession> {
  const data = kind === 'flashcards'
    ? await unwrap(finishFlashcardsService({ uid }, {}))
    : await unwrap(finishQuizService({ uid }, {}));
  return data.item as PracticeSession;
}

// Whether a session has ended, by what's in it: every card or question
// done, or closed (finished, abandoned) with something done. Its status
// alone isn't enough: a restarted session is the server's copy with the
// learner's part cleared (ratings, answers, results null), and its status
// and end time may still be the original's; nothing done in it, it's to be
// done again.
export function hasEnded(status: PracticeStatus, done: number, left: number): boolean {
  if (left === 0) return true;
  return (status === 'finished' || status === 'abandoned') && done > 0;
}

// The same session again: the server copies its cards or questions (none
// written anew) into a new session with the learner's answers and ratings
// cleared. Errors: NotFound.
export async function restartPractice(uid: string, kind: PracticeKind): Promise<PracticeSession> {
  const data = kind === 'quiz'
    ? await unwrap(restartQuizService({ practiceUid: uid }, {}))
    : await unwrap(restartFlashcardsService({ practiceUid: uid }, {}));
  return data.newPractice as PracticeSession;
}

// The question types the apps can show; any other is skipped.
export const KNOWN_QUESTION_TYPES: readonly string[] = ['singleChoice', 'multipleChoice', 'trueFalse', 'fillBlank', 'order', 'match', 'shortAnswer'] satisfies QuizQuestionType[];

// A preparing session, asked for every `intervalMs` until it's ready (or
// failed), as no message says so (decided 2026-10-30). Gives up after
// `timeoutMs` (PreparingTimeout); `signal` stops it (the screen left).
export const PRACTICE_POLL_MS = 2000;
export const PRACTICE_POLL_TIMEOUT_MS = 2 * 60 * 1000;

export async function waitForPractice(uid: string, { signal, intervalMs = PRACTICE_POLL_MS, timeoutMs = PRACTICE_POLL_TIMEOUT_MS }: { signal?: AbortSignal; intervalMs?: number; timeoutMs?: number } = {}): Promise<PracticeDetails> {
  const until = Date.now() + timeoutMs;
  for (;;) {
    const details = await getPractice(uid);
    if (details.session.status !== 'preparing') return details;
    if (Date.now() + intervalMs > until) throw new ApiError('PreparingTimeout');
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, intervalMs);
      signal?.addEventListener('abort', () => { clearTimeout(timer); reject(new DOMException('Aborted', 'AbortError')); }, { once: true });
    });
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  }
}

// A session's cards and questions, in their order. They come in its `extra`
// (FlashcardsPractice, QuizPractice); also read at its top level, in case
// they're sent there.
export function cardsOf(session: PracticeSession): Flashcard[] {
  const extra = session.extra as FlashcardsExtra | undefined;
  const cards = extra?.flashcards ?? (session as { flashcards?: Flashcard[] }).flashcards ?? [];
  return [...cards].sort((a, b) => a.order - b.order);
}

export function questionsOf(session: PracticeSession): QuizQuestion[] {
  return questionsOfRaw(session).map(withResult).sort((a, b) => a.order - b.order);
}

// As the server sent them (the log's, to see what it sent).
export function questionsOfRaw(session: PracticeSession): QuizQuestion[] {
  const extra = session.extra as QuizExtra | undefined;
  return extra?.quizQuestions ?? (session as { quizQuestions?: QuizQuestion[] }).quizQuestions ?? [];
}

// A question answered as the screens read it: with its `result`, whose
// solution has its type. The server may send the answer and the solution on
// the question (its `solution` coming once answered) without a `result`:
// then one is made from them (an explanation only the server can give).
export function withResult(question: QuizQuestion): QuizQuestion {
  // Not answered (a restarted copy clears the answer, its time and skipped,
  // and may leave the old result): no result.
  // Not answered (a restarted copy's answers are null; an old result there
  // isn't this one's): no result.
  if (!questionDone(question)) {
    return question.result ? { ...question, result: undefined } : question;
  }
  const typed = question.solution ? ({ ...question.solution, type: question.content.type } as QuizSolution) : undefined;
  if (question.result) {
    return question.result.solution?.type || !typed ? question : { ...question, result: { ...question.result, solution: typed } };
  }
  if (!typed || question.skipped || question.answer == null) return question;
  return { ...question, result: { ...grade(question.answer, typed), solution: typed, explanation: '' } };
}

// Done: answered (its answer set; null until then) or skipped.
export function questionDone(question: QuizQuestion): boolean {
  return question.answer != null || !!question.skipped;
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

// How an answer went against the solution (score 0..1, parts by id).
function grade(answer: QuizAnswer, solution: QuizSolution): { score: number; correct: boolean; parts?: Record<string, boolean> } {
  const whole = (ok: boolean) => ({ score: ok ? 1 : 0, correct: ok });
  const byParts = (parts: Record<string, boolean>) => {
    const marks = Object.values(parts);
    const score = marks.length ? marks.filter(Boolean).length / marks.length : 0;
    return { score, correct: score === 1, parts };
  };
  if (answer.type === 'singleChoice' && solution.type === 'singleChoice') return whole(answer.optionId === solution.optionId);
  if (answer.type === 'multipleChoice' && solution.type === 'multipleChoice') {
    const right = new Set(solution.optionIds);
    return whole(answer.optionIds.length === right.size && answer.optionIds.every(id => right.has(id)));
  }
  if (answer.type === 'trueFalse' && solution.type === 'trueFalse') return whole(answer.value === solution.value);
  if (answer.type === 'fillBlank' && solution.type === 'fillBlank') {
    return byParts(Object.fromEntries(solution.blanks.map(blank => [blank.id, same(answer.blanks[blank.id] ?? '', blank.choiceId)])));
  }
  if (answer.type === 'order' && solution.type === 'order') {
    return byParts(Object.fromEntries(answer.optionIds.map((id, i) => [id, solution.optionIds[i] === id])));
  }
  if (answer.type === 'match' && solution.type === 'match') {
    return byParts(Object.fromEntries(solution.pairs.map(pair => [pair.leftId, answer.pairs[pair.leftId] === pair.rightId])));
  }
  // A short answer is marked by the server alone.
  return whole(false);
}
