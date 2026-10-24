import { useSyncExternalStore } from 'react';
import { createRestService } from './rest/createRestService';
import { pageAnalyzed } from './books';
import { refreshKnowledge } from './knowledge';
import { getActiveProfileUid, getStoredUser } from './rest/token';
import type { AnalyzePage, GetTask } from '../domain';

// Analysing a page (asked for from the tutor panel's knowledge tab, or
// started elsewhere, as the socket's 'page-analysis' events tell):
// analyzePage starts the page's 'analyze-page' task and returns its uid;
// its events (or, as a fallback, getTask) say how it's going until it's done. Then the reader takes the
// page's analysis task (pageAnalyzed: the page loads its analysis), and the
// knowledge is loaded again, for what the analysis found.
//
// analyzePage answers LOCKED while the page is already being analysed (it
// stays locked a few minutes): the user is asked to wait and try again.

const analyzePageService = createRestService<AnalyzePage>('analyzePage', params => ({
  method: 'POST',
  path: '/api/analyzePage',
  body: { params },
}));
const getTaskService = createRestService<GetTask>('getTask', params => ({
  method: 'POST',
  path: '/api/getTask',
  body: { params },
}));

// How often the task is asked about while it runs (an analysis takes a
// minute or two; the knowledge tab's ring circles meanwhile).
const POLL_MS = 10_000;
// The knowledge may come a little after the analysis (a task of its own):
// loaded again at these delays after it completes, too.
const KNOWLEDGE_AGAIN_MS = [10_000, 30_000];

export type PageAnalysisState =
  | { status: 'idle' }
  | { status: 'starting' }
  | { status: 'running'; taskUid: string }
  | { status: 'completed'; taskUid: string }
  // The task failed or was canceled: the user can try again.
  | { status: 'failed' }
  // analyzePage said LOCKED: already being analysed; wait, then try again.
  | { status: 'locked' }
  // The request itself failed (code: a service error code, see apiError).
  | { status: 'error'; code: string; description?: string };

const IDLE: PageAnalysisState = { status: 'idle' };

// By page uid, so a page keeps its state across tabs and views.
let _states: Readonly<Record<string, PageAnalysisState>> = {};
const _listeners = new Set<() => void>();
const set = (pageUid: string, state: PageAnalysisState) => {
  _states = { ..._states, [pageUid]: state };
  _listeners.forEach(listener => listener());
};
const subscribe = (listener: () => void) => {
  _listeners.add(listener);
  return () => {
    _listeners.delete(listener);
  };
};

export type AnalyzeTarget = {
  pageUid: string;
  // The page's position in the book (as getCurrentPageIndex), for the reader.
  pageIndex: number;
  bookUid: string;
};

// The learner acting now (the active profile, else the account), whose
// knowledge summary is loaded again.
const learnerUid = () => getActiveProfileUid() ?? getStoredUser()?.uid;

// Done: the reader takes the page's task (the page loads its analysis), and
// the knowledge loads again (and again a little later). Once per task.
function finish({ pageUid, pageIndex, bookUid }: AnalyzeTarget, taskUid: string) {
  const current = _states[pageUid];
  if (current?.status === 'completed' && current.taskUid === taskUid) return;
  set(pageUid, { status: 'completed', taskUid });
  pageAnalyzed(pageIndex, taskUid);
  const userUid = learnerUid();
  if (userUid) {
    void refreshKnowledge(userUid, bookUid);
    for (const delay of KNOWLEDGE_AGAIN_MS) setTimeout(() => void refreshKnowledge(userUid, bookUid), delay);
  }
}

// While the page's task runs: asked about every POLL_MS until it's done, a
// fallback for the socket's 'page-analysis' events (see onPageAnalysisEvent),
// which usually settle it first (then this stops). One watch per page; a
// failed request is tried again on the next round.
const _watching = new Set<string>();
async function watch(target: AnalyzeTarget, taskUid: string) {
  if (_watching.has(target.pageUid)) return;
  _watching.add(target.pageUid);
  try {
    for (;;) {
      await new Promise(resolve => setTimeout(resolve, POLL_MS));
      const current = _states[target.pageUid];
      if (current?.status !== 'running' || current.taskUid !== taskUid) return;
      let status: string | undefined;
      try {
        const result = await getTaskService({ uid: taskUid }, {});
        status = result.error ? undefined : result.data?.task?.status;
      } catch {
        status = undefined;
      }
      const now = _states[target.pageUid];
      if (now?.status !== 'running' || now.taskUid !== taskUid) return;
      if (status === 'completed') {
        finish(target, taskUid);
        return;
      }
      if (status === 'failed' || status === 'canceled') {
        set(target.pageUid, { status: 'failed' });
        return;
      }
    }
  } finally {
    _watching.delete(target.pageUid);
  }
}

// Analysing a page, asked for from the knowledge tab.
export async function analyzePage(target: AnalyzeTarget): Promise<void> {
  const { pageUid } = target;
  const current = _states[pageUid]?.status;
  if (current === 'starting' || current === 'running') return;
  set(pageUid, { status: 'starting' });

  let taskUid: string;
  try {
    const result = await analyzePageService({ uid: pageUid }, {});
    if (result.error) {
      set(pageUid, result.error.code === 'LOCKED'
        ? { status: 'locked' }
        : { status: 'error', code: result.error.code, description: result.error.description });
      return;
    }
    taskUid = result.data.taskUid;
  } catch (err) {
    set(pageUid, { status: 'error', code: 'NetworkError', description: (err as Error)?.message });
    return;
  }
  // Its 'started' event may have come first (same task): it's running.
  const now = _states[pageUid];
  if (now?.status === 'completed' && now.taskUid === taskUid) return;
  set(pageUid, { status: 'running', taskUid });
  void watch(target, taskUid);
}

// The socket's 'page-analysis' events (an 'ai-task'), from the reader, for
// the open book's page: whoever started it (the user here, the tutor, an
// earlier visit), its state follows: started, running (the ring circles,
// the knowledge tab says so); completed, done (as finish); failed, failed
// (Try again). Without a taskUid (older backends) only failed is taken; a
// completion then comes through the reader's own handling.
export function onPageAnalysisEvent(target: AnalyzeTarget, status: 'started' | 'completed' | 'failed' | 'stopped', taskUid: string | undefined) {
  if (status === 'failed' || status === 'stopped') {
    const current = _states[target.pageUid];
    if (!taskUid || !current || !('taskUid' in current) || current.taskUid === taskUid) set(target.pageUid, { status: 'failed' });
    return;
  }
  if (!taskUid) return;
  if (status === 'completed') {
    finish(target, taskUid);
    return;
  }
  const current = _states[target.pageUid];
  if (current?.status === 'running' && current.taskUid === taskUid) return;
  set(target.pageUid, { status: 'running', taskUid });
  void watch(target, taskUid);
}

// The page's analysis from the panel, as it goes (idle until asked).
export function usePageAnalysis(pageUid: string | undefined): PageAnalysisState {
  const states = useSyncExternalStore(subscribe, () => _states);
  return (pageUid && states[pageUid]) || IDLE;
}
