import { createContext } from 'react';
import type { AiAgentStatus, BoardData, BoardLines, Message, StepId } from '../../types/book';
import type { AiTaskItem } from '@edu-ai/core/hooks/useLiveAnswer';
export type { AiTaskItem };

export type TutorContextType = {
  isBoardOpen: boolean,
  setIsBoardOpen: React.Dispatch<React.SetStateAction<boolean>>,
  // Set by the panel while it's minimized: the board is open but hidden.
  setIsBoardHidden: (hidden: boolean) => void,
  boardContent: BoardData | undefined,
  // The step whose board that is (a tap on its buttons says it).
  boardStepId: StepId | undefined,
  // The line its step is at, for revealing the board's parts.
  boardLines: BoardLines | undefined,
  // Counts the boards written (the same one written again too, e.g. gone
  // back to with Previous), so options in the board's place give it back.
  boardWrites: number,
  // Closed caption for the stream being heard.
  captionText: string | undefined,
  // The step the line being heard is of (core's useLiveAnswer).
  captionStepId: string | undefined,
  captionLineId: string | undefined,
  // The language it's in, for its direction.
  captionLang: 'ar' | 'en' | undefined,
  // Background tasks the AI is running (or just finished), for the panel.
  aiTasks: AiTaskItem[],
  stopAiTask: (task: AiTaskItem) => void,
  dismissAiTask: (key: string) => void,
  messages: Message<any>[],
  aiStatus: AiAgentStatus,
  // True while the mic is starting (its button waits).
  micStarting: boolean,
  startMic: () => Promise<void>,
  stopMic: () => Promise<void>,
  cancelRequest: () => Promise<void>,
  // Pause / resume the answer that's playing, here and on the backend.
  pauseRequest: () => Promise<void>,
  resumeRequest: () => Promise<void>,
  // Leaving the conversation (switching to another, or starting a new one):
  // stops its answer, here and on the backend, and clears what it left in
  // the panel (board, caption, options, tasks).
  resetTutor: () => void,
};

export const TutorContext =
  createContext<TutorContextType | null>(null);
