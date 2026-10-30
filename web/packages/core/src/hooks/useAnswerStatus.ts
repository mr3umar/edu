import { useEffect, useMemo, useRef, useState } from 'react';
import { markThinkingStarted } from '../lib/aiThinking';
import { answerComplete } from '../lib/conversationEvents';
import { markVadEvent } from '../lib/vadDiagnostics';
import type { AiAgentStatus } from '../types/book';
import type { PlaybackState } from '../types/playback';

// What the companion is doing, for its icon, from the server's statuses and
// its live voice (core's audioStreamPlayer), the same on every platform
// (moved from the web's TutorProvider, where it was tested).
//
// Speaking while audio plays; paused while the answer is; otherwise thinking
// while the server is busy (its "thinking" until its "ready"), while audio
// received is still to play, or while playback waits on a late line;
// otherwise listening once the server says so (or the mic sends the start of
// the user's speech) with the mic on; else ready.
//
// The server's "ready" only means no more streams are coming: audio already
// received (or still arriving for the last stream) can still be waiting to
// play, so the gaps before it keep showing thinking. A paused answer isn't
// counted, so it doesn't look busy.

// How long "thinking" can last with no audio before it's assumed the server
// won't send "ready".
const THINKING_TIMEOUT_MS = 30_000;

// After the server's "ready", how long to keep thinking for an answer's first
// audio, when none has arrived yet (e.g. "ready" sent before the speech is).
const AUDIO_GRACE_MS = 3_000;

// The player's controls the statuses act on.
export type AnswerPlayer = {
  // A new answer is on its way: the one before it stops.
  stop: () => void;
  // No more streams for this answer (the audio may still be playing).
  answerComplete: () => void;
  getState: () => PlaybackState;
  pause: () => unknown;
};

export function useAnswerStatus(
  player: () => AnswerPlayer | undefined,
  { playing, playback, micOn }: { playing: boolean; playback: PlaybackState; micOn: boolean },
) {
  const [serverBusy, setServerBusy] = useState(false);
  // Listening has been confirmed: by the server's "listening" status, or by
  // the mic sending the start of the user's speech (core's recordingSender).
  // Turning the mic on doesn't show listening by itself. Cleared when the
  // server says "ready", or when the mic goes off.
  const [serverListening, setServerListening] = useState(false);
  useEffect(() => {
    if (!micOn) setServerListening(false);
  }, [micOn]);

  const audioPending = playback.pending && !playback.paused;
  const status: AiAgentStatus = playing
    ? 'speaking'
    : playback.paused && playback.active
      ? 'paused'
      // (Also while playback waits on a late line, see the player's `waiting`.)
      : serverBusy || audioPending || playback.waiting
        ? 'thinking'
        : micOn && serverListening ? 'listening' : 'ready';

  const playerRef = useRef(player);
  playerRef.current = player;
  const busyRef = useRef(serverBusy);
  busyRef.current = serverBusy;
  // Whether any audio has arrived for the current request (since its
  // "thinking"), and whether its "ready" came before that audio did.
  const sawAudioRef = useRef(false);
  const readyBeforeAudioRef = useRef(false);
  const graceTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Audio for the request has arrived. If "ready" already came, the audio now
  // carries the status (speaking, or thinking while more is pending).
  useEffect(() => {
    if (!playing && !playback.pending) return;
    sawAudioRef.current = true;
    if (readyBeforeAudioRef.current) actions.endBusy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, playback.pending]);

  // Safety net: if the server never says "ready" (it failed, or the
  // connection dropped), don't spin forever. Resets whenever audio plays.
  useEffect(() => {
    if (!serverBusy || playing) return;
    const timer = setTimeout(() => setServerBusy(false), THINKING_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [serverBusy, playing]);

  // The same functions from render to render (registered once, as the
  // server's status handler).
  const actions = useMemo(() => {
    // The answer is over here (cancelled, or the conversation reset).
    const endBusy = () => {
      readyBeforeAudioRef.current = false;
      clearTimeout(graceTimerRef.current);
      setServerBusy(false);
    };
    // A status from the server (the books delegate's setAiAgentStatus).
    const onServerStatus = (next: AiAgentStatus) => {
      const current = playerRef.current();
      if (next === 'thinking') {
        // A new request has started: stop whatever older answer is still
        // playing. Only on the change to busy, so a repeated "thinking"
        // can't cut off the answer it's producing.
        if (!busyRef.current) {
          // The AI icon's thinking gesture (see lib/aiThinking).
          markThinkingStarted();
          markVadEvent('playback stopped (new answer)');
          current?.stop();
          sawAudioRef.current = false;
          readyBeforeAudioRef.current = false;
          clearTimeout(graceTimerRef.current);
        }
        busyRef.current = true;
        setServerBusy(true);
      } else if (next === 'listening') {
        endBusy();
        setServerListening(true);
      } else if (next === 'ready') {
        current?.answerComplete();
        answerComplete.emit();
        setServerListening(false);
        if (!busyRef.current || sawAudioRef.current) {
          endBusy();
        } else {
          // "ready" came before any of the answer's audio: keep thinking
          // until it arrives (the effect above), or give up after a grace
          // period if the answer has no speech.
          readyBeforeAudioRef.current = true;
          clearTimeout(graceTimerRef.current);
          graceTimerRef.current = setTimeout(endBusy, AUDIO_GRACE_MS);
        }
      } else if (next === 'paused') {
        // The server paused the answer: pause its playback (resumable from
        // the AI icon). No 'pause' message back, since the server asked for
        // it. Only if it's actually playing, so nothing sits paused with
        // nothing to resume.
        const state = current?.getState();
        if (state?.active && !state.paused) void current?.pause();
      }
      // "speaking" comes from the audio itself, so the server's is ignored.
    };
    return { endBusy, onServerStatus };
  }, []);

  return { status, ...actions };
}
