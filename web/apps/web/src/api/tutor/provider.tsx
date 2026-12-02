import { useRef, useState } from 'react';
import { useAnswerStatus } from '@edu-ai/core/hooks/useAnswerStatus';
import { useApp } from '../../App';
import { useLiveAnswer } from '@edu-ai/core/hooks/useLiveAnswer';
import { cancelAnswer, stopAiTask, pauseAnswer, resumeAnswer } from '../books';
import { TutorContext, type TutorContextType } from './context';
import { useWakeLock } from '../../lib/useWakeLock';
import { micErrorMessage } from '../../lib/micError';
import { MIC_ACTIONS } from '@edu-ai/core/lib/micWords';
import { showMessage } from '../../components/ui/message-dialog';
import { useDocumentLang } from '../../lib/useDocumentLang';

// The AI tutor's state: conversation, mic/speaking status and whiteboard.
// Mounted once for the whole app, so the tutor can be asked from any page;
// in the book reader, BookProvider adds the book/page it's about.


export function TutorProvider({ children }: { children: React.ReactNode }) {
  const { mic, micStatus, playingStatus, playback } = useApp()

  const [micStarting, setMicStarting] = useState(false)

  // What the AI icon shows (core's, shared with the mobile app): speaking
  // while audio plays, thinking while the backend is busy or audio is still
  // to come, listening once the backend says so with the mic on.
  const micRef = useRef(mic)
  micRef.current = mic
  const { status: aiStatus, onServerStatus, endBusy } = useAnswerStatus(
    () => micRef.current && {
      stop: micRef.current.endPlayback,
      answerComplete: micRef.current.answerComplete,
      getState: micRef.current.getPlaybackState,
      pause: micRef.current.stopPlaying,
    },
    { playing: playingStatus, playback, micOn: micStatus },
  )

  // What the live answer has put up (core's, shared with the mobile app):
  // its board, caption, options and tasks.
  const live = useLiveAnswer({ onServerStatus })
  const {
    isBoardOpen, setIsBoardOpen, setIsBoardHidden, boardContent, boardStepId, boardLines, boardWrites,
    captionText, captionLang, captionStepId, captionLineId, messages, aiTasks, dismissAiTask,
  } = live

  // The device stays awake while the tutor is talking.
  useWakeLock(aiStatus === "speaking")

  // The mic button only switches the mic; an answer that's playing keeps
  // playing, and the AI shows listening once the backend confirms it.
  // When it can't be turned on (blocked, missing, busy...), the user is
  // told why, and can try again from there.
  const lang = useDocumentLang() === 'en' ? 'en' : 'ar'
  const startMic: TutorContextType["startMic"] = async () => {
    setMicStarting(true)
    let failure: unknown
    try {
      // (Not started yet: said as a failure, as the mic's own are.)
      if (!mic) throw new Error('The voice is still starting')
      await mic.start();
    } catch (err) {
      failure = err
    } finally {
      setMicStarting(false)
    }
    if (failure === undefined) return

    const message = micErrorMessage(failure, lang)
    const words = MIC_ACTIONS[lang]
    const close = { id: 'close', label: words.close, variant: 'secondary' as const }
    const choice = await showMessage({
      tone: 'warning',
      title: message.title,
      description: message.description,
      actions: message.canRetry
        ? [close, { id: 'retry', label: words.retry }]
        : [close],
    })
    if (choice === 'retry') await startMic()
  }
  const stopMic: TutorContextType["stopMic"] = async () => {
    await mic?.stop(false);
  }

  // The user tapped the AI while it was thinking or speaking: stop the
  // answer here (including what the server is still sending) and there.
  const cancelRequest: TutorContextType["cancelRequest"] = async () => {
    mic?.cancelPlayback();
    void cancelAnswer();
    endBusy()
  }

  // Pause and resume the answer that's playing, and tell the backend. The
  // message goes out while the stream is playing (before pausing, after
  // resuming), so it carries that stream's stepId.
  const pauseRequest: TutorContextType["pauseRequest"] = async () => {
    void pauseAnswer();
    await mic?.stopPlaying();
  }
  const resumeRequest: TutorContextType["resumeRequest"] = async () => {
    await mic?.resumePlaying();
    void resumeAnswer();
  }

  const resetTutor: TutorContextType["resetTutor"] = () => {
    if (aiStatus === "thinking" || aiStatus === "speaking" || aiStatus === "paused") {
      mic?.cancelPlayback();
      void cancelAnswer();
    }
    endBusy()
    live.clear()
  }




  return (
    <TutorContext.Provider
      value={{
        isBoardOpen,
        setIsBoardOpen,
        setIsBoardHidden,
        boardContent,
        boardStepId,
        boardLines,
        boardWrites,
        captionText,
        captionStepId,
        captionLineId,
        captionLang,
        aiTasks,
        stopAiTask,
        dismissAiTask,
        messages,
        aiStatus,
        micStarting,
        startMic,
        stopMic,
        cancelRequest,
        pauseRequest,
        resumeRequest,
        resetTutor,
      }}
    >
      {children}
    </TutorContext.Provider>
  );
}
